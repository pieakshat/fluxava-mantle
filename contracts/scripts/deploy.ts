import { ethers } from "hardhat";

interface DeployedContracts {
    mockUSDC: string;
    plasticCredit: string;
    plantStaking: string;
    greenVault: string;
    plasticCreditAMM: string;
    futureYieldToken: string;
    tradeFinancePool: string;
}

async function main() {
    console.log("🚀 Deploying Fluxava Yield System to Mantle...\n");

    const [deployer] = await ethers.getSigners();
    console.log("Deployer address:", deployer.address);

    const balance = await ethers.provider.getBalance(deployer.address);
    console.log("Deployer balance:", ethers.formatEther(balance), "MNT\n");

    if (balance === 0n) {
        console.error("❌ Deployer has no MNT! Get testnet MNT from https://faucet.sepolia.mantle.xyz");
        process.exit(1);
    }

    const deployed: DeployedContracts = {
        mockUSDC: "",
        plasticCredit: "",
        plantStaking: "",
        greenVault: "",
        plasticCreditAMM: "",
        futureYieldToken: "",
        tradeFinancePool: "",
    };

    // ============================================
    // 0. Deploy MockUSDC (for testnet)
    // ============================================
    console.log("📦 [0/6] Deploying MockUSDC...");
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    const mockUSDC = await MockUSDC.deploy();
    await mockUSDC.waitForDeployment();
    deployed.mockUSDC = await mockUSDC.getAddress();
    console.log("   ✅ MockUSDC:", deployed.mockUSDC);

    const USDC_ADDRESS = deployed.mockUSDC;

    // ============================================
    // 1. Deploy PlasticCredit (existing contract)
    // ============================================
    console.log("📦 [1/6] Deploying PlasticCredit...");
    const PlasticCredit = await ethers.getContractFactory("PlasticCredit");
    const plasticCredit = await PlasticCredit.deploy();
    await plasticCredit.waitForDeployment();
    deployed.plasticCredit = await plasticCredit.getAddress();
    console.log("   ✅ PlasticCredit:", deployed.plasticCredit);

    // ============================================
    // 2. Deploy PlantStaking (Method 1: Validator Model)
    // ============================================
    console.log("📦 [2/6] Deploying PlantStaking...");
    const PlantStaking = await ethers.getContractFactory("PlantStaking");
    const plantStaking = await PlantStaking.deploy(USDC_ADDRESS);
    await plantStaking.waitForDeployment();
    deployed.plantStaking = await plantStaking.getAddress();
    console.log("   ✅ PlantStaking:", deployed.plantStaking);

    // ============================================
    // 3. Deploy GreenVault (Method 3: RWA Lending)
    // ============================================
    console.log("📦 [3/6] Deploying GreenVault...");
    const GreenVault = await ethers.getContractFactory("GreenVault");
    const greenVault = await GreenVault.deploy(USDC_ADDRESS, deployed.plasticCredit);
    await greenVault.waitForDeployment();
    deployed.greenVault = await greenVault.getAddress();
    console.log("   ✅ GreenVault:", deployed.greenVault);

    // ============================================
    // 4. Deploy PlasticCreditAMM (Method 4: AMM)
    // ============================================
    console.log("📦 [4/6] Deploying PlasticCreditAMM...");
    const PlasticCreditAMM = await ethers.getContractFactory("PlasticCreditAMM");
    const plasticCreditAMM = await PlasticCreditAMM.deploy(USDC_ADDRESS, deployed.plasticCredit);
    await plasticCreditAMM.waitForDeployment();
    deployed.plasticCreditAMM = await plasticCreditAMM.getAddress();
    console.log("   ✅ PlasticCreditAMM:", deployed.plasticCreditAMM);

    // ============================================
    // 5. Deploy FutureYieldToken (Method 2: PT/YT)
    // ============================================
    console.log("📦 [5/6] Deploying FutureYieldToken...");
    const FutureYieldToken = await ethers.getContractFactory("FutureYieldToken");
    const futureYieldToken = await FutureYieldToken.deploy(USDC_ADDRESS);
    await futureYieldToken.waitForDeployment();
    deployed.futureYieldToken = await futureYieldToken.getAddress();
    console.log("   ✅ FutureYieldToken:", deployed.futureYieldToken);

    // ============================================
    // 6. Deploy TradeFinancePool (Method 5: Commodity Arb)
    // ============================================
    console.log("📦 [6/6] Deploying TradeFinancePool...");
    const TradeFinancePool = await ethers.getContractFactory("TradeFinancePool");
    const tradeFinancePool = await TradeFinancePool.deploy(USDC_ADDRESS);
    await tradeFinancePool.waitForDeployment();
    deployed.tradeFinancePool = await tradeFinancePool.getAddress();
    console.log("   ✅ TradeFinancePool:", deployed.tradeFinancePool);

    // ============================================
    // Summary
    // ============================================
    console.log("\n🎉 Deployment Complete!");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("MockUSDC:          ", deployed.mockUSDC);
    console.log("PlasticCredit:     ", deployed.plasticCredit);
    console.log("PlantStaking:      ", deployed.plantStaking);
    console.log("GreenVault:        ", deployed.greenVault);
    console.log("PlasticCreditAMM:  ", deployed.plasticCreditAMM);
    console.log("FutureYieldToken:  ", deployed.futureYieldToken);
    console.log("TradeFinancePool:  ", deployed.tradeFinancePool);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    console.log("📋 Environment Variables for Frontend:");
    console.log(`VITE_USDC_ADDRESS=${deployed.mockUSDC}`);
    console.log(`VITE_PLASTIC_CREDIT_ADDRESS=${deployed.plasticCredit}`);
    console.log(`VITE_PLANT_STAKING_ADDRESS=${deployed.plantStaking}`);
    console.log(`VITE_GREEN_VAULT_ADDRESS=${deployed.greenVault}`);
    console.log(`VITE_AMM_ADDRESS=${deployed.plasticCreditAMM}`);
    console.log(`VITE_FUTURE_YIELD_ADDRESS=${deployed.futureYieldToken}`);
    console.log(`VITE_TRADE_FINANCE_ADDRESS=${deployed.tradeFinancePool}`);

    console.log("\n📋 Verification Commands:");
    Object.entries(deployed).forEach(([name, address]) => {
        console.log(`npx hardhat verify --network mantleSepolia ${address}`);
    });
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Deployment failed:", error);
        process.exit(1);
    });
