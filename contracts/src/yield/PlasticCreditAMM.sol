// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title PlasticCreditAMM
 * @dev Method 4: AMM Market Making for Plastic Credits
 * 
 * Inspired by Uniswap/Curve. Provides instant liquidity for credit trading.
 * - 0.3-1% trading fees distributed to LPs
 * - Solves the chicken-egg problem for corporate buyers
 * - Passive income for liquidity providers
 */
contract PlasticCreditAMM is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // Stablecoin (USDC)
    IERC20 public immutable stableToken;
    
    // Plastic Credit NFT
    IERC1155 public immutable creditToken;

    // Pool struct for each plastic type
    struct Pool {
        uint256 creditTokenId;      // ERC1155 token ID for this plastic type
        uint256 creditReserve;       // Credits in pool
        uint256 stableReserve;       // USDC in pool
        uint256 totalLPTokens;       // Total LP tokens issued
        uint256 feeRate;             // Fee in basis points (30 = 0.3%)
        uint256 accumulatedFees;     // Fees collected (in stable)
        bool isActive;
    }

    // LP position
    struct LPPosition {
        uint256 lpTokens;
        uint256 creditDeposited;
        uint256 stableDeposited;
    }

    // Pool ID => Pool
    mapping(bytes32 => Pool) public pools;
    
    // Pool ID => Provider => Position
    mapping(bytes32 => mapping(address => LPPosition)) public positions;

    // Minimum liquidity to prevent division issues
    uint256 public constant MINIMUM_LIQUIDITY = 1000;

    // Events
    event PoolCreated(bytes32 indexed poolId, uint256 creditTokenId, uint256 feeRate);
    event LiquidityAdded(bytes32 indexed poolId, address indexed provider, uint256 creditAmount, uint256 stableAmount, uint256 lpTokens);
    event LiquidityRemoved(bytes32 indexed poolId, address indexed provider, uint256 creditAmount, uint256 stableAmount, uint256 lpTokens);
    event Swap(bytes32 indexed poolId, address indexed trader, bool creditToStable, uint256 amountIn, uint256 amountOut, uint256 fee);

    constructor(address _stableToken, address _creditToken) Ownable(msg.sender) {
        require(_stableToken != address(0) && _creditToken != address(0), "Invalid address");
        stableToken = IERC20(_stableToken);
        creditToken = IERC1155(_creditToken);
    }

    // ============================================
    // ADMIN FUNCTIONS
    // ============================================

    /**
     * @dev Create a new liquidity pool for a plastic type
     */
    function createPool(bytes32 poolId, uint256 creditTokenId, uint256 feeRate) external onlyOwner {
        require(pools[poolId].creditTokenId == 0, "Pool exists");
        require(feeRate >= 10 && feeRate <= 300, "Fee 0.1-3%");

        pools[poolId] = Pool({
            creditTokenId: creditTokenId,
            creditReserve: 0,
            stableReserve: 0,
            totalLPTokens: 0,
            feeRate: feeRate,
            accumulatedFees: 0,
            isActive: true
        });

        emit PoolCreated(poolId, creditTokenId, feeRate);
    }

    /**
     * @dev Update pool fee rate
     */
    function setFeeRate(bytes32 poolId, uint256 newFeeRate) external onlyOwner {
        require(pools[poolId].isActive, "Pool not active");
        require(newFeeRate >= 10 && newFeeRate <= 300, "Fee 0.1-3%");
        pools[poolId].feeRate = newFeeRate;
    }

    /**
     * @dev Pause/unpause pool
     */
    function setPoolActive(bytes32 poolId, bool active) external onlyOwner {
        pools[poolId].isActive = active;
    }

    // ============================================
    // LIQUIDITY PROVIDER FUNCTIONS
    // ============================================

    /**
     * @dev Add liquidity to a pool
     */
    function addLiquidity(
        bytes32 poolId,
        uint256 creditAmount,
        uint256 stableAmount,
        uint256 minLPTokens
    ) external nonReentrant returns (uint256 lpTokens) {
        Pool storage pool = pools[poolId];
        require(pool.isActive, "Pool not active");
        require(creditAmount > 0 && stableAmount > 0, "Zero amount");

        // Transfer tokens
        creditToken.safeTransferFrom(msg.sender, address(this), pool.creditTokenId, creditAmount, "");
        stableToken.safeTransferFrom(msg.sender, address(this), stableAmount);

        // Calculate LP tokens
        if (pool.totalLPTokens == 0) {
            // First deposit
            lpTokens = _sqrt(creditAmount * stableAmount) - MINIMUM_LIQUIDITY;
            pool.totalLPTokens = MINIMUM_LIQUIDITY; // Lock minimum liquidity
        } else {
            // Proportional to existing liquidity
            uint256 lpFromCredit = (creditAmount * pool.totalLPTokens) / pool.creditReserve;
            uint256 lpFromStable = (stableAmount * pool.totalLPTokens) / pool.stableReserve;
            lpTokens = lpFromCredit < lpFromStable ? lpFromCredit : lpFromStable;
        }

        require(lpTokens >= minLPTokens, "Slippage exceeded");

        // Update state
        pool.creditReserve += creditAmount;
        pool.stableReserve += stableAmount;
        pool.totalLPTokens += lpTokens;

        LPPosition storage pos = positions[poolId][msg.sender];
        pos.lpTokens += lpTokens;
        pos.creditDeposited += creditAmount;
        pos.stableDeposited += stableAmount;

        emit LiquidityAdded(poolId, msg.sender, creditAmount, stableAmount, lpTokens);
    }

    /**
     * @dev Remove liquidity from a pool
     */
    function removeLiquidity(
        bytes32 poolId,
        uint256 lpTokens,
        uint256 minCredit,
        uint256 minStable
    ) external nonReentrant returns (uint256 creditAmount, uint256 stableAmount) {
        Pool storage pool = pools[poolId];
        LPPosition storage pos = positions[poolId][msg.sender];
        
        require(lpTokens > 0 && lpTokens <= pos.lpTokens, "Invalid LP amount");

        // Calculate shares
        creditAmount = (lpTokens * pool.creditReserve) / pool.totalLPTokens;
        stableAmount = (lpTokens * pool.stableReserve) / pool.totalLPTokens;

        require(creditAmount >= minCredit && stableAmount >= minStable, "Slippage exceeded");

        // Update state
        pool.creditReserve -= creditAmount;
        pool.stableReserve -= stableAmount;
        pool.totalLPTokens -= lpTokens;
        pos.lpTokens -= lpTokens;

        // Transfer tokens
        creditToken.safeTransferFrom(address(this), msg.sender, pool.creditTokenId, creditAmount, "");
        stableToken.safeTransfer(msg.sender, stableAmount);

        emit LiquidityRemoved(poolId, msg.sender, creditAmount, stableAmount, lpTokens);
    }

    // ============================================
    // SWAP FUNCTIONS
    // ============================================

    /**
     * @dev Swap credits for stablecoins
     */
    function swapCreditForStable(
        bytes32 poolId,
        uint256 creditAmountIn,
        uint256 minStableOut
    ) external nonReentrant returns (uint256 stableAmountOut) {
        Pool storage pool = pools[poolId];
        require(pool.isActive, "Pool not active");
        require(creditAmountIn > 0, "Zero amount");

        // Calculate output using constant product formula (x * y = k)
        uint256 creditAmountWithFee = creditAmountIn * (10000 - pool.feeRate);
        stableAmountOut = (creditAmountWithFee * pool.stableReserve) / (pool.creditReserve * 10000 + creditAmountWithFee);
        uint256 fee = (creditAmountIn * pool.stableReserve / pool.creditReserve) - stableAmountOut;

        require(stableAmountOut >= minStableOut, "Slippage exceeded");
        require(stableAmountOut < pool.stableReserve, "Insufficient liquidity");

        // Transfer tokens
        creditToken.safeTransferFrom(msg.sender, address(this), pool.creditTokenId, creditAmountIn, "");
        stableToken.safeTransfer(msg.sender, stableAmountOut);

        // Update reserves
        pool.creditReserve += creditAmountIn;
        pool.stableReserve -= stableAmountOut;
        pool.accumulatedFees += fee;

        emit Swap(poolId, msg.sender, true, creditAmountIn, stableAmountOut, fee);
    }

    /**
     * @dev Swap stablecoins for credits
     */
    function swapStableForCredit(
        bytes32 poolId,
        uint256 stableAmountIn,
        uint256 minCreditOut
    ) external nonReentrant returns (uint256 creditAmountOut) {
        Pool storage pool = pools[poolId];
        require(pool.isActive, "Pool not active");
        require(stableAmountIn > 0, "Zero amount");

        // Calculate output
        uint256 stableAmountWithFee = stableAmountIn * (10000 - pool.feeRate);
        creditAmountOut = (stableAmountWithFee * pool.creditReserve) / (pool.stableReserve * 10000 + stableAmountWithFee);
        uint256 fee = stableAmountIn - (creditAmountOut * pool.stableReserve / pool.creditReserve);

        require(creditAmountOut >= minCreditOut, "Slippage exceeded");
        require(creditAmountOut < pool.creditReserve, "Insufficient liquidity");

        // Transfer tokens
        stableToken.safeTransferFrom(msg.sender, address(this), stableAmountIn);
        creditToken.safeTransferFrom(address(this), msg.sender, pool.creditTokenId, creditAmountOut, "");

        // Update reserves
        pool.stableReserve += stableAmountIn;
        pool.creditReserve -= creditAmountOut;
        pool.accumulatedFees += fee;

        emit Swap(poolId, msg.sender, false, stableAmountIn, creditAmountOut, fee);
    }

    // ============================================
    // VIEW FUNCTIONS
    // ============================================

    /**
     * @dev Get pool info
     */
    function getPoolInfo(bytes32 poolId) external view returns (
        uint256 creditReserve,
        uint256 stableReserve,
        uint256 totalLPTokens,
        uint256 feeRate,
        bool isActive
    ) {
        Pool storage pool = pools[poolId];
        return (
            pool.creditReserve,
            pool.stableReserve,
            pool.totalLPTokens,
            pool.feeRate,
            pool.isActive
        );
    }

    /**
     * @dev Get current credit price in pool
     */
    function getPrice(bytes32 poolId) external view returns (uint256) {
        Pool storage pool = pools[poolId];
        if (pool.creditReserve == 0) return 0;
        return (pool.stableReserve * 1e18) / pool.creditReserve;
    }

    /**
     * @dev Get LP position value
     */
    function getPositionValue(bytes32 poolId, address provider) external view returns (
        uint256 creditValue,
        uint256 stableValue
    ) {
        Pool storage pool = pools[poolId];
        LPPosition storage pos = positions[poolId][provider];
        
        if (pool.totalLPTokens == 0 || pos.lpTokens == 0) return (0, 0);
        
        creditValue = (pos.lpTokens * pool.creditReserve) / pool.totalLPTokens;
        stableValue = (pos.lpTokens * pool.stableReserve) / pool.totalLPTokens;
    }

    /**
     * @dev Quote swap output
     */
    function quoteSwap(bytes32 poolId, bool creditToStable, uint256 amountIn) external view returns (uint256 amountOut) {
        Pool storage pool = pools[poolId];
        
        if (creditToStable) {
            uint256 amountWithFee = amountIn * (10000 - pool.feeRate);
            amountOut = (amountWithFee * pool.stableReserve) / (pool.creditReserve * 10000 + amountWithFee);
        } else {
            uint256 amountWithFee = amountIn * (10000 - pool.feeRate);
            amountOut = (amountWithFee * pool.creditReserve) / (pool.stableReserve * 10000 + amountWithFee);
        }
    }

    // ============================================
    // INTERNAL FUNCTIONS
    // ============================================

    function _sqrt(uint256 y) internal pure returns (uint256 z) {
        if (y > 3) {
            z = y;
            uint256 x = y / 2 + 1;
            while (x < z) {
                z = x;
                x = (y / x + x) / 2;
            }
        } else if (y != 0) {
            z = 1;
        }
    }

    // Required for ERC1155 receiver
    function onERC1155Received(address, address, uint256, uint256, bytes memory) public pure returns (bytes4) {
        return this.onERC1155Received.selector;
    }

    function onERC1155BatchReceived(address, address, uint256[] memory, uint256[] memory, bytes memory) public pure returns (bytes4) {
        return this.onERC1155BatchReceived.selector;
    }
}
