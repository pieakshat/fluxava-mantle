import { ethers } from "hardhat";

/**
 * Deploy remaining contracts (FutureYieldToken and TradeFinancePool)
 * Run after main deployment if it failed partway through
 */
async function main() {
    console.log("🚀 Deploying Remaining Yield Contracts...\n");

    const [deployer] = await ethers.getSigners();
    console.log("Deployer address:", deployer.address);

    const balance = await ethers.provider.getBalance(deployer.address);
    console.log("Deployer balance:", ethers.formatEther(balance), "MNT\n");

    // Use deployed MockUSDC address - UPDATE THIS AFTER FIRST DEPLOYMENT
    const USDC_ADDRESS = process.env.USDC_ADDRESS || "";

    if (!USDC_ADDRESS) {
        console.error("❌ Set USDC_ADDRESS env var to deployed MockUSDC address");
        process.exit(1);
    }

    console.log("Using USDC at:", USDC_ADDRESS);

    // ============================================
    // Deploy FutureYieldToken (Method 2: PT/YT)
    // ============================================
    console.log("\n📦 Deploying FutureYieldToken...");
    const FutureYieldToken = await ethers.getContractFactory("FutureYieldToken");
    const futureYieldToken = await FutureYieldToken.deploy(USDC_ADDRESS);
    await futureYieldToken.waitForDeployment();
    const futureYieldAddress = await futureYieldToken.getAddress();
    console.log("   ✅ FutureYieldToken:", futureYieldAddress);

    // ============================================
    // Deploy TradeFinancePool (Method 5: Commodity Arb)
    // ============================================
    console.log("📦 Deploying TradeFinancePool...");
    const TradeFinancePool = await ethers.getContractFactory("TradeFinancePool");
    const tradeFinancePool = await TradeFinancePool.deploy(USDC_ADDRESS);
    await tradeFinancePool.waitForDeployment();
    const tradeFinanceAddress = await tradeFinancePool.getAddress();
    console.log("   ✅ TradeFinancePool:", tradeFinanceAddress);

    console.log("\n🎉 Remaining Contracts Deployed!");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("FutureYieldToken:  ", futureYieldAddress);
    console.log("TradeFinancePool:  ", tradeFinanceAddress);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    console.log("📋 Add to Frontend .env:");
    console.log(`VITE_FUTURE_YIELD_ADDRESS=${futureYieldAddress}`);
    console.log(`VITE_TRADE_FINANCE_ADDRESS=${tradeFinanceAddress}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Deployment failed:", error);
        process.exit(1);
    });
