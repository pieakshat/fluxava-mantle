// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title PlantStaking
 * @dev Method 1: Validator Model - Users stake USDC into specific recycling plant pools
 *
 * Inspired by Lido/EigenLayer. Real yield from plant operations (~8-12% APY in USDC)
 * - Aligned incentives: Capital flows to most efficient operators
 * - Granular risk: Choose specific plants or regions
 * - Slashing: Bad actors can be penalized
 */
contract PlantStaking is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // USDC token for staking and rewards
    IERC20 public immutable stakeToken;

    // Stake pool for a specific plant
    struct StakePool {
        uint256 totalStaked;
        uint256 rewardRate; // Reward per second per staked token (scaled by 1e18)
        uint256 lastUpdateTime;
        uint256 rewardPerTokenStored;
        uint256 accumulatedRewards;
        bool isActive;
        bool isSlashed;
    }

    // Individual staker position
    struct StakerInfo {
        uint256 amount;
        uint256 rewardPerTokenPaid;
        uint256 rewards;
        uint256 stakedAt;
    }

    // Plant ID => StakePool
    mapping(bytes32 => StakePool) public pools;

    // Plant ID => Staker => StakerInfo
    mapping(bytes32 => mapping(address => StakerInfo)) public stakes;

    // Cooldown period for unstaking (7 days)
    uint256 public constant UNSTAKE_COOLDOWN = 7 days;

    // Minimum stake amount (100 USDC with 6 decimals)
    uint256 public constant MIN_STAKE = 100 * 1e6;

    // Events
    event PoolCreated(bytes32 indexed plantId, uint256 rewardRate);
    event PoolUpdated(bytes32 indexed plantId, uint256 newRewardRate);
    event Staked(
        address indexed staker,
        bytes32 indexed plantId,
        uint256 amount
    );
    event Unstaked(
        address indexed staker,
        bytes32 indexed plantId,
        uint256 amount
    );
    event RewardClaimed(
        address indexed staker,
        bytes32 indexed plantId,
        uint256 amount
    );
    event RewardsDeposited(bytes32 indexed plantId, uint256 amount);
    event Slashed(bytes32 indexed plantId, uint256 amount, string reason);

    constructor(address _stakeToken) Ownable(msg.sender) {
        require(_stakeToken != address(0), "Invalid token address");
        stakeToken = IERC20(_stakeToken);
    }

    // ============================================
    // ADMIN FUNCTIONS
    // ============================================

    /**
     * @dev Create a new stake pool for a verified plant
     * @param plantId Unique identifier for the plant (from Supabase UUID)
     * @param rewardRate Annual reward rate in basis points (1000 = 10%)
     */
    function createPool(
        bytes32 plantId,
        uint256 rewardRate
    ) external onlyOwner {
        require(pools[plantId].lastUpdateTime == 0, "Pool exists");
        require(rewardRate > 0 && rewardRate <= 5000, "Invalid rate"); // Max 50% APY

        // Convert annual rate to per-second rate (scaled by 1e18)
        uint256 ratePerSecond = (rewardRate * 1e18) / (365 days * 10000);

        pools[plantId] = StakePool({
            totalStaked: 0,
            rewardRate: ratePerSecond,
            lastUpdateTime: block.timestamp,
            rewardPerTokenStored: 0,
            accumulatedRewards: 0,
            isActive: true,
            isSlashed: false
        });

        emit PoolCreated(plantId, rewardRate);
    }

    /**
     * @dev Update reward rate for a pool
     */
    function updatePoolRate(
        bytes32 plantId,
        uint256 newRewardRate
    ) external onlyOwner {
        require(pools[plantId].lastUpdateTime > 0, "Pool not found");

        _updateReward(plantId, address(0));

        uint256 ratePerSecond = (newRewardRate * 1e18) / (365 days * 10000);
        pools[plantId].rewardRate = ratePerSecond;

        emit PoolUpdated(plantId, newRewardRate);
    }

    /**
     * @dev Deposit rewards into a pool (from plant operations)
     */
    function depositRewards(
        bytes32 plantId,
        uint256 amount
    ) external onlyOwner {
        require(pools[plantId].isActive, "Pool not active");
        require(amount > 0, "Zero amount");

        stakeToken.safeTransferFrom(msg.sender, address(this), amount);
        pools[plantId].accumulatedRewards += amount;

        emit RewardsDeposited(plantId, amount);
    }

    /**
     * @dev Slash a pool for verification failures
     */
    function slash(
        bytes32 plantId,
        uint256 amount,
        string calldata reason
    ) external onlyOwner {
        StakePool storage pool = pools[plantId];
        require(pool.isActive, "Pool not active");
        require(amount <= pool.totalStaked, "Amount exceeds staked");

        pool.totalStaked -= amount;
        pool.isSlashed = true;
        pool.isActive = false;

        // Transfer slashed funds to owner (for redistribution/burn)
        stakeToken.safeTransfer(owner(), amount);

        emit Slashed(plantId, amount, reason);
    }

    /**
     * @dev Pause/unpause a pool
     */
    function setPoolActive(bytes32 plantId, bool active) external onlyOwner {
        require(pools[plantId].lastUpdateTime > 0, "Pool not found");
        pools[plantId].isActive = active;
    }

    // ============================================
    // STAKER FUNCTIONS
    // ============================================

    /**
     * @dev Stake USDC into a plant pool
     */
    function stake(bytes32 plantId, uint256 amount) external nonReentrant {
        StakePool storage pool = pools[plantId];
        require(pool.isActive, "Pool not active");
        require(amount >= MIN_STAKE, "Below minimum stake");

        _updateReward(plantId, msg.sender);

        stakeToken.safeTransferFrom(msg.sender, address(this), amount);

        StakerInfo storage staker = stakes[plantId][msg.sender];
        staker.amount += amount;
        staker.stakedAt = block.timestamp;
        pool.totalStaked += amount;

        emit Staked(msg.sender, plantId, amount);
    }

    /**
     * @dev Unstake USDC from a plant pool
     */
    function unstake(bytes32 plantId, uint256 amount) external nonReentrant {
        StakerInfo storage staker = stakes[plantId][msg.sender];
        require(staker.amount >= amount, "Insufficient stake");
        require(
            block.timestamp >= staker.stakedAt + UNSTAKE_COOLDOWN,
            "Cooldown active"
        );

        _updateReward(plantId, msg.sender);

        staker.amount -= amount;
        pools[plantId].totalStaked -= amount;

        stakeToken.safeTransfer(msg.sender, amount);

        emit Unstaked(msg.sender, plantId, amount);
    }

    /**
     * @dev Claim accumulated rewards
     */
    function claimRewards(bytes32 plantId) external nonReentrant {
        _updateReward(plantId, msg.sender);

        StakerInfo storage staker = stakes[plantId][msg.sender];
        uint256 reward = staker.rewards;
        require(reward > 0, "No rewards");

        staker.rewards = 0;

        // Ensure pool has enough accumulated rewards
        StakePool storage pool = pools[plantId];
        require(pool.accumulatedRewards >= reward, "Insufficient pool rewards");
        pool.accumulatedRewards -= reward;

        stakeToken.safeTransfer(msg.sender, reward);

        emit RewardClaimed(msg.sender, plantId, reward);
    }

    // ============================================
    // VIEW FUNCTIONS
    // ============================================

    /**
     * @dev Get pending rewards for a staker
     */
    function pendingRewards(
        bytes32 plantId,
        address staker
    ) external view returns (uint256) {
        StakePool storage pool = pools[plantId];
        StakerInfo storage info = stakes[plantId][staker];

        uint256 rewardPerToken = pool.rewardPerTokenStored;
        if (pool.totalStaked > 0) {
            rewardPerToken +=
                ((block.timestamp - pool.lastUpdateTime) *
                    pool.rewardRate *
                    1e18) /
                pool.totalStaked;
        }

        return
            (info.amount * (rewardPerToken - info.rewardPerTokenPaid)) /
            1e18 +
            info.rewards;
    }

    /**
     * @dev Get staker info
     */
    function getStakerInfo(
        bytes32 plantId,
        address staker
    )
        external
        view
        returns (
            uint256 amount,
            uint256 rewards,
            uint256 stakedAt,
            uint256 cooldownEnds
        )
    {
        StakerInfo storage info = stakes[plantId][staker];
        return (
            info.amount,
            info.rewards,
            info.stakedAt,
            info.stakedAt + UNSTAKE_COOLDOWN
        );
    }

    /**
     * @dev Get pool info
     */
    function getPoolInfo(
        bytes32 plantId
    )
        external
        view
        returns (
            uint256 totalStaked,
            uint256 rewardRate,
            uint256 accumulatedRewards,
            bool isActive,
            bool isSlashed
        )
    {
        StakePool storage pool = pools[plantId];
        // Convert back to annual rate in basis points
        uint256 annualRate = (pool.rewardRate * 365 days * 10000) / 1e18;
        return (
            pool.totalStaked,
            annualRate,
            pool.accumulatedRewards,
            pool.isActive,
            pool.isSlashed
        );
    }

    // ============================================
    // INTERNAL FUNCTIONS
    // ============================================

    function _updateReward(bytes32 plantId, address staker) internal {
        StakePool storage pool = pools[plantId];

        if (pool.totalStaked > 0) {
            pool.rewardPerTokenStored +=
                ((block.timestamp - pool.lastUpdateTime) *
                    pool.rewardRate *
                    1e18) /
                pool.totalStaked;
        }
        pool.lastUpdateTime = block.timestamp;

        if (staker != address(0)) {
            StakerInfo storage info = stakes[plantId][staker];
            info.rewards +=
                (info.amount *
                    (pool.rewardPerTokenStored - info.rewardPerTokenPaid)) /
                1e18;
            info.rewardPerTokenPaid = pool.rewardPerTokenStored;
        }
    }
}
