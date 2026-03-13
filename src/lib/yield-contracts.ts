/**
 * Yield Contract Integration Utilities
 * Connects frontend to deployed smart contracts on Mantle
 */

// Contract ABIs (minimal interfaces for frontend)
export const PLANT_STAKING_ABI = [
    "function stake(bytes32 plantId, uint256 amount) external",
    "function unstake(bytes32 plantId, uint256 amount) external",
    "function claimRewards(bytes32 plantId) external",
    "function pendingRewards(bytes32 plantId, address staker) view returns (uint256)",
    "function getStakerInfo(bytes32 plantId, address staker) view returns (uint256 amount, uint256 rewards, uint256 stakedAt, uint256 cooldownEnds)",
    "function getPoolInfo(bytes32 plantId) view returns (uint256 totalStaked, uint256 rewardRate, uint256 accumulatedRewards, bool isActive, bool isSlashed)",
    "event Staked(address indexed staker, bytes32 indexed plantId, uint256 amount)",
    "event Unstaked(address indexed staker, bytes32 indexed plantId, uint256 amount)",
    "event RewardClaimed(address indexed staker, bytes32 indexed plantId, uint256 amount)",
] as const;

export const GREEN_VAULT_ABI = [
    "function deposit(uint256 amount) external",
    "function withdraw(uint256 shares) external",
    "function depositCollateral(uint256 tokenId, uint256 amount) external",
    "function borrow(uint256 amount) external",
    "function repay(uint256 amount) external",
    "function withdrawCollateral(uint256 index) external",
    "function liquidate(address borrower) external",
    "function getDepositValue(address depositor) view returns (uint256)",
    "function getHealthFactor(address borrower) view returns (uint256)",
    "function getLoanInfo(address borrower) view returns (uint256 principal, uint256 interest, uint256 collateralValue, uint256 healthFactor, uint256 maxBorrow)",
    "function getCurrentRate() view returns (uint256)",
    "function totalDeposits() view returns (uint256)",
    "function totalBorrowed() view returns (uint256)",
    "event Deposited(address indexed depositor, uint256 amount, uint256 shares)",
    "event Borrowed(address indexed borrower, uint256 amount)",
    "event Repaid(address indexed borrower, uint256 amount, uint256 interest)",
    "event Liquidated(address indexed borrower, address indexed liquidator, uint256 debtRepaid, uint256 collateralSeized)",
] as const;

export const PLASTIC_CREDIT_AMM_ABI = [
    "function addLiquidity(bytes32 poolId, uint256 creditAmount, uint256 stableAmount, uint256 minLPTokens) external returns (uint256 lpTokens)",
    "function removeLiquidity(bytes32 poolId, uint256 lpTokens, uint256 minCredit, uint256 minStable) external returns (uint256 creditAmount, uint256 stableAmount)",
    "function swapCreditForStable(bytes32 poolId, uint256 creditAmountIn, uint256 minStableOut) external returns (uint256 stableAmountOut)",
    "function swapStableForCredit(bytes32 poolId, uint256 stableAmountIn, uint256 minCreditOut) external returns (uint256 creditAmountOut)",
    "function getPoolInfo(bytes32 poolId) view returns (uint256 creditReserve, uint256 stableReserve, uint256 totalLPTokens, uint256 feeRate, bool isActive)",
    "function getPrice(bytes32 poolId) view returns (uint256)",
    "function getPositionValue(bytes32 poolId, address provider) view returns (uint256 creditValue, uint256 stableValue)",
    "function quoteSwap(bytes32 poolId, bool creditToStable, uint256 amountIn) view returns (uint256 amountOut)",
    "event LiquidityAdded(bytes32 indexed poolId, address indexed provider, uint256 creditAmount, uint256 stableAmount, uint256 lpTokens)",
    "event LiquidityRemoved(bytes32 indexed poolId, address indexed provider, uint256 creditAmount, uint256 stableAmount, uint256 lpTokens)",
    "event Swap(bytes32 indexed poolId, address indexed trader, bool creditToStable, uint256 amountIn, uint256 amountOut, uint256 fee)",
] as const;

export const FUTURE_YIELD_TOKEN_ABI = [
    "function createPledge(uint256 creditAmount, uint256 maturityDate) external returns (uint256 pledgeId)",
    "function buyPT(uint256 pledgeId) external",
    "function buyYT(uint256 pledgeId, uint256 price) external",
    "function redeemPT(uint256 pledgeId) external",
    "function redeemYT(uint256 pledgeId) external",
    "function depositForRedemption(uint256 pledgeId) external",
    "function getPledgeInfo(uint256 pledgeId) view returns (address plant, uint256 creditAmount, uint256 maturityDate, uint256 principalValue, uint256 parValue, bool isPTSold, bool isYTSold, bool isPTRedeemed, bool isYTRedeemed)",
    "function getTokenValues(uint256 pledgeId) view returns (uint256 ptValue, uint256 ytValue)",
    "function creditPriceUSD() view returns (uint256)",
    "function defaultDiscountRate() view returns (uint256)",
    "event PledgeCreated(uint256 indexed pledgeId, address indexed plant, uint256 creditAmount, uint256 maturityDate)",
    "event PTMinted(uint256 indexed pledgeId, uint256 tokenId, address indexed buyer, uint256 principalPaid)",
    "event YTMinted(uint256 indexed pledgeId, uint256 tokenId, address indexed buyer, uint256 pricePaid)",
] as const;

export const TRADE_FINANCE_POOL_ABI = [
    "function deposit(uint256 amount) external",
    "function withdraw(uint256 shares) external",
    "function getInvestorValue(address investor) view returns (uint256)",
    "function getPoolStats() view returns (uint256 totalCapital, uint256 deployedCapital, uint256 availableCapital, uint256 totalProfit, uint256 utilizationRate)",
    "function getOrderInfo(uint256 orderId) view returns (bytes32 plantId, uint256 pelletKg, uint256 purchaseCost, uint256 expectedRevenue, uint256 actualRevenue, uint8 status)",
    "function getCurrentAPY() view returns (uint256)",
    "function investorShares(address) view returns (uint256)",
    "function totalShares() view returns (uint256)",
    "function totalCapital() view returns (uint256)",
    "event CapitalDeposited(address indexed investor, uint256 amount, uint256 shares)",
    "event CapitalWithdrawn(address indexed investor, uint256 amount, uint256 shares)",
    "event OrderFunded(uint256 indexed orderId, bytes32 plantId, uint256 pelletKg, uint256 cost)",
    "event OrderSold(uint256 indexed orderId, uint256 revenue, uint256 profit)",
] as const;

export const ERC20_ABI = [
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function balanceOf(address account) view returns (uint256)",
    "function decimals() view returns (uint8)",
    "function symbol() view returns (string)",
    "function transfer(address to, uint256 amount) external returns (bool)",
] as const;

// MockUSDC faucet ABI - for testnet token minting
export const MOCK_USDC_ABI = [
    "function faucet() external",
    "function mint(address to, uint256 amount) external",
    "function balanceOf(address account) view returns (uint256)",
    "function decimals() view returns (uint8)",
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)",
] as const;

export const PLASTIC_CREDIT_ABI = [
    "function mintCredit(address to, uint256 amount, string calldata metadataURI) external returns (uint256)",
    "function balanceOf(address account, uint256 id) view returns (uint256)",
    "function setApprovalForAll(address operator, bool approved) external",
    "function isApprovedForAll(address account, address operator) view returns (bool)",
    "function uri(uint256 tokenId) view returns (string)",
    "function getCurrentTokenId() view returns (uint256)",
] as const;

// Contract addresses - to be populated after deployment
export interface ContractAddresses {
    usdc: string;
    plasticCredit: string;
    plantStaking: string;
    greenVault: string;
    plasticCreditAMM: string;
    futureYieldToken: string;
    tradeFinancePool: string;
}

// Default addresses (update after deployment)
export const CONTRACT_ADDRESSES: ContractAddresses = {
    usdc: import.meta.env.VITE_USDC_ADDRESS || "",
    plasticCredit: import.meta.env.VITE_PLASTIC_CREDIT_ADDRESS || "",
    plantStaking: import.meta.env.VITE_PLANT_STAKING_ADDRESS || "",
    greenVault: import.meta.env.VITE_GREEN_VAULT_ADDRESS || "",
    plasticCreditAMM: import.meta.env.VITE_AMM_ADDRESS || "",
    futureYieldToken: import.meta.env.VITE_FUTURE_YIELD_ADDRESS || "",
    tradeFinancePool: import.meta.env.VITE_TRADE_FINANCE_ADDRESS || "",
};

// Mantle network configuration
export const MANTLE_SEPOLIA = {
    chainId: 5003,
    chainIdHex: "0x138B",
    name: "Mantle Sepolia",
    rpcUrl: "https://rpc.sepolia.mantle.xyz",
    explorerUrl: "https://sepolia.mantlescan.xyz",
    nativeCurrency: {
        name: "MNT",
        symbol: "MNT",
        decimals: 18,
    },
};

// Helper to convert plant UUID to bytes32
export function plantIdToBytes32(plantId: string): string {
    // Remove hyphens and pad to 32 bytes
    const cleanId = plantId.replace(/-/g, "");
    return "0x" + cleanId.padEnd(64, "0");
}

// Helper to format USDC amounts (6 decimals)
export function formatUSDC(amount: bigint): string {
    return (Number(amount) / 1e6).toFixed(2);
}

export function parseUSDC(amount: string): bigint {
    return BigInt(Math.floor(parseFloat(amount) * 1e6));
}

// Helper to format percentages from basis points
export function formatBasisPoints(bps: bigint | number): string {
    return (Number(bps) / 100).toFixed(2) + "%";
}

// Pool IDs for AMM (plastic type to bytes32)
export const POOL_IDS = {
    PET: "0x5045540000000000000000000000000000000000000000000000000000000000",
    HDPE: "0x4844504500000000000000000000000000000000000000000000000000000000",
    LDPE: "0x4c44504500000000000000000000000000000000000000000000000000000000",
    PP: "0x5050000000000000000000000000000000000000000000000000000000000000",
    PS: "0x5053000000000000000000000000000000000000000000000000000000000000",
    Mixed: "0x4d69786564000000000000000000000000000000000000000000000000000000",
};

// Check if contracts are deployed
export function areContractsDeployed(): boolean {
    return Object.values(CONTRACT_ADDRESSES).every(
        (addr) => addr && addr !== "" && addr !== "0x"
    );
}
