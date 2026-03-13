// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title GreenVault
 * @dev Method 3: Collateral Model - RWA Lending against Plastic Credits
 * 
 * Inspired by Aave/MakerDAO. Treat verified credits as high-quality liquid assets.
 * - Depositors earn ~5-8% APY on stablecoin deposits
 * - Borrowers unlock liquidity from credit inventory without selling
 * - Conservative LTV (70%) with liquidation mechanism
 */
contract GreenVault is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // Stablecoin for deposits/borrowing (USDC)
    IERC20 public immutable stableToken;
    
    // Plastic Credit NFT contract
    IERC1155 public immutable creditToken;

    // Vault state
    uint256 public totalDeposits;
    uint256 public totalBorrowed;
    uint256 public totalShares;

    // Interest rate parameters (basis points)
    uint256 public baseRate = 300;       // 3% base APY
    uint256 public slopeRate = 1200;     // +12% at 100% utilization
    uint256 public constant MAX_LTV = 7000;           // 70% max loan-to-value
    uint256 public constant LIQUIDATION_THRESHOLD = 8000; // 80% triggers liquidation
    uint256 public constant LIQUIDATION_BONUS = 500;  // 5% bonus for liquidators

    // Credit price in stablecoins (can be updated by oracle)
    uint256 public creditPriceUSD = 15 * 1e6; // $15 per credit (USDC 6 decimals)

    // Depositor shares
    mapping(address => uint256) public depositShares;
    
    // Collateral deposits
    struct Collateral {
        uint256 tokenId;
        uint256 amount;
        uint256 valueAtDeposit;
    }
    mapping(address => Collateral[]) public userCollateral;
    mapping(address => uint256) public totalCollateralValue;

    // Loans
    struct Loan {
        uint256 principal;
        uint256 interestAccrued;
        uint256 lastAccrualTime;
        bool isActive;
    }
    mapping(address => Loan) public loans;

    // Events
    event Deposited(address indexed depositor, uint256 amount, uint256 shares);
    event Withdrawn(address indexed depositor, uint256 amount, uint256 shares);
    event CollateralDeposited(address indexed borrower, uint256 tokenId, uint256 amount, uint256 value);
    event CollateralWithdrawn(address indexed borrower, uint256 tokenId, uint256 amount);
    event Borrowed(address indexed borrower, uint256 amount);
    event Repaid(address indexed borrower, uint256 amount, uint256 interest);
    event Liquidated(address indexed borrower, address indexed liquidator, uint256 debtRepaid, uint256 collateralSeized);
    event CreditPriceUpdated(uint256 newPrice);

    constructor(address _stableToken, address _creditToken) Ownable(msg.sender) {
        require(_stableToken != address(0) && _creditToken != address(0), "Invalid address");
        stableToken = IERC20(_stableToken);
        creditToken = IERC1155(_creditToken);
    }

    // ============================================
    // ADMIN FUNCTIONS
    // ============================================

    /**
     * @dev Update credit price (would be oracle in production)
     */
    function setCreditPrice(uint256 newPrice) external onlyOwner {
        require(newPrice > 0, "Invalid price");
        creditPriceUSD = newPrice;
        emit CreditPriceUpdated(newPrice);
    }

    /**
     * @dev Update interest rate parameters
     */
    function setRateParams(uint256 _baseRate, uint256 _slopeRate) external onlyOwner {
        require(_baseRate <= 1000 && _slopeRate <= 3000, "Rate too high");
        baseRate = _baseRate;
        slopeRate = _slopeRate;
    }

    // ============================================
    // DEPOSITOR FUNCTIONS (Lenders)
    // ============================================

    /**
     * @dev Deposit stablecoins to earn yield
     */
    function deposit(uint256 amount) external nonReentrant {
        require(amount > 0, "Zero amount");

        uint256 shares = totalShares == 0 ? amount : (amount * totalShares) / totalDeposits;
        
        stableToken.safeTransferFrom(msg.sender, address(this), amount);
        
        depositShares[msg.sender] += shares;
        totalShares += shares;
        totalDeposits += amount;

        emit Deposited(msg.sender, amount, shares);
    }

    /**
     * @dev Withdraw stablecoins + yield
     */
    function withdraw(uint256 shares) external nonReentrant {
        require(shares > 0 && shares <= depositShares[msg.sender], "Invalid shares");

        uint256 amount = (shares * totalDeposits) / totalShares;
        uint256 available = stableToken.balanceOf(address(this));
        require(amount <= available, "Insufficient liquidity");

        depositShares[msg.sender] -= shares;
        totalShares -= shares;
        totalDeposits -= amount;

        stableToken.safeTransfer(msg.sender, amount);

        emit Withdrawn(msg.sender, amount, shares);
    }

    /**
     * @dev Get depositor's current value
     */
    function getDepositValue(address depositor) external view returns (uint256) {
        if (totalShares == 0) return 0;
        return (depositShares[depositor] * totalDeposits) / totalShares;
    }

    // ============================================
    // BORROWER FUNCTIONS
    // ============================================

    /**
     * @dev Deposit plastic credits as collateral
     */
    function depositCollateral(uint256 tokenId, uint256 amount) external nonReentrant {
        require(amount > 0, "Zero amount");

        creditToken.safeTransferFrom(msg.sender, address(this), tokenId, amount, "");

        uint256 value = amount * creditPriceUSD;
        userCollateral[msg.sender].push(Collateral({
            tokenId: tokenId,
            amount: amount,
            valueAtDeposit: value
        }));
        totalCollateralValue[msg.sender] += value;

        emit CollateralDeposited(msg.sender, tokenId, amount, value);
    }

    /**
     * @dev Borrow stablecoins against collateral
     */
    function borrow(uint256 amount) external nonReentrant {
        require(amount > 0, "Zero amount");
        
        // Accrue interest on existing loan
        _accrueInterest(msg.sender);

        Loan storage loan = loans[msg.sender];
        uint256 newPrincipal = loan.principal + amount;
        
        // Check LTV
        uint256 maxBorrow = (totalCollateralValue[msg.sender] * MAX_LTV) / 10000;
        require(newPrincipal <= maxBorrow, "Exceeds max LTV");

        // Check liquidity
        require(amount <= stableToken.balanceOf(address(this)), "Insufficient liquidity");

        loan.principal = newPrincipal;
        loan.isActive = true;
        loan.lastAccrualTime = block.timestamp;
        totalBorrowed += amount;

        stableToken.safeTransfer(msg.sender, amount);

        emit Borrowed(msg.sender, amount);
    }

    /**
     * @dev Repay loan
     */
    function repay(uint256 amount) external nonReentrant {
        _accrueInterest(msg.sender);

        Loan storage loan = loans[msg.sender];
        require(loan.isActive, "No active loan");

        uint256 totalDebt = loan.principal + loan.interestAccrued;
        uint256 repayAmount = amount > totalDebt ? totalDebt : amount;

        stableToken.safeTransferFrom(msg.sender, address(this), repayAmount);

        // Pay interest first, then principal
        uint256 interestPaid = repayAmount > loan.interestAccrued ? loan.interestAccrued : repayAmount;
        uint256 principalPaid = repayAmount - interestPaid;

        loan.interestAccrued -= interestPaid;
        loan.principal -= principalPaid;
        totalBorrowed -= principalPaid;

        // Add interest to deposits (yield for lenders)
        totalDeposits += interestPaid;

        if (loan.principal == 0 && loan.interestAccrued == 0) {
            loan.isActive = false;
        }

        emit Repaid(msg.sender, principalPaid, interestPaid);
    }

    /**
     * @dev Withdraw collateral (after repaying)
     */
    function withdrawCollateral(uint256 index) external nonReentrant {
        require(index < userCollateral[msg.sender].length, "Invalid index");
        
        _accrueInterest(msg.sender);
        
        Collateral storage col = userCollateral[msg.sender][index];
        
        // Check remaining collateral covers debt
        Loan storage loan = loans[msg.sender];
        if (loan.isActive) {
            uint256 remainingValue = totalCollateralValue[msg.sender] - col.valueAtDeposit;
            uint256 totalDebt = loan.principal + loan.interestAccrued;
            require(remainingValue * MAX_LTV / 10000 >= totalDebt, "Would breach LTV");
        }

        uint256 tokenId = col.tokenId;
        uint256 amount = col.amount;
        totalCollateralValue[msg.sender] -= col.valueAtDeposit;

        // Remove from array (swap with last and pop)
        userCollateral[msg.sender][index] = userCollateral[msg.sender][userCollateral[msg.sender].length - 1];
        userCollateral[msg.sender].pop();

        creditToken.safeTransferFrom(address(this), msg.sender, tokenId, amount, "");

        emit CollateralWithdrawn(msg.sender, tokenId, amount);
    }

    // ============================================
    // LIQUIDATION
    // ============================================

    /**
     * @dev Liquidate undercollateralized position
     */
    function liquidate(address borrower) external nonReentrant {
        _accrueInterest(borrower);

        Loan storage loan = loans[borrower];
        require(loan.isActive, "No active loan");

        uint256 totalDebt = loan.principal + loan.interestAccrued;
        uint256 healthFactor = getHealthFactor(borrower);
        require(healthFactor < 1e18, "Position healthy");

        // Liquidator repays debt
        stableToken.safeTransferFrom(msg.sender, address(this), totalDebt);

        // Calculate collateral to seize (debt + bonus)
        uint256 seizeValue = (totalDebt * (10000 + LIQUIDATION_BONUS)) / 10000;
        uint256 creditsToSeize = seizeValue / creditPriceUSD;

        // Transfer collateral to liquidator
        uint256 seized = 0;
        for (uint256 i = 0; i < userCollateral[borrower].length && seized < creditsToSeize; i++) {
            Collateral storage col = userCollateral[borrower][i];
            uint256 toSeize = col.amount > (creditsToSeize - seized) ? (creditsToSeize - seized) : col.amount;
            
            creditToken.safeTransferFrom(address(this), msg.sender, col.tokenId, toSeize, "");
            col.amount -= toSeize;
            seized += toSeize;
        }

        // Clear loan
        totalBorrowed -= loan.principal;
        totalDeposits += loan.interestAccrued;
        loan.principal = 0;
        loan.interestAccrued = 0;
        loan.isActive = false;
        totalCollateralValue[borrower] = 0;

        emit Liquidated(borrower, msg.sender, totalDebt, seized);
    }

    // ============================================
    // VIEW FUNCTIONS
    // ============================================

    /**
     * @dev Get current interest rate (APY in basis points)
     */
    function getCurrentRate() public view returns (uint256) {
        if (totalDeposits == 0) return baseRate;
        uint256 utilization = (totalBorrowed * 10000) / totalDeposits;
        return baseRate + (slopeRate * utilization) / 10000;
    }

    /**
     * @dev Get health factor (1e18 = healthy, <1e18 = liquidatable)
     */
    function getHealthFactor(address borrower) public view returns (uint256) {
        Loan storage loan = loans[borrower];
        if (!loan.isActive || loan.principal == 0) return type(uint256).max;

        uint256 collateralValue = totalCollateralValue[borrower];
        uint256 liquidationValue = (collateralValue * LIQUIDATION_THRESHOLD) / 10000;
        
        uint256 totalDebt = loan.principal + loan.interestAccrued;
        return (liquidationValue * 1e18) / totalDebt;
    }

    /**
     * @dev Get loan info
     */
    function getLoanInfo(address borrower) external view returns (
        uint256 principal,
        uint256 interest,
        uint256 collateralValue,
        uint256 healthFactor,
        uint256 maxBorrow
    ) {
        Loan storage loan = loans[borrower];
        return (
            loan.principal,
            loan.interestAccrued,
            totalCollateralValue[borrower],
            getHealthFactor(borrower),
            (totalCollateralValue[borrower] * MAX_LTV) / 10000
        );
    }

    // ============================================
    // INTERNAL FUNCTIONS
    // ============================================

    function _accrueInterest(address borrower) internal {
        Loan storage loan = loans[borrower];
        if (!loan.isActive || loan.lastAccrualTime == 0) return;

        uint256 elapsed = block.timestamp - loan.lastAccrualTime;
        if (elapsed == 0) return;

        uint256 rate = getCurrentRate();
        uint256 interest = (loan.principal * rate * elapsed) / (365 days * 10000);
        
        loan.interestAccrued += interest;
        loan.lastAccrualTime = block.timestamp;
    }

    // Required for ERC1155 receiver
    function onERC1155Received(address, address, uint256, uint256, bytes memory) public pure returns (bytes4) {
        return this.onERC1155Received.selector;
    }

    function onERC1155BatchReceived(address, address, uint256[] memory, uint256[] memory, bytes memory) public pure returns (bytes4) {
        return this.onERC1155BatchReceived.selector;
    }
}
