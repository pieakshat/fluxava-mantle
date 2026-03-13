import { ethers } from "hardhat";

/**
 * Verify all deployed contracts on Mantlescan
 * Run: npx hardhat run scripts/verify-contracts.ts --network mantleSepolia
 */

const DEPLOYED_ADDRESSES = {
    mockUSDC: "0xF01f4567586c3A707EBEC87651320b2dd9F4A287",
    plasticCredit: "0x2B07F89c9F574a890F5B8b7FddAfbBaE40f6Fde2",
    plantStaking: "0xCaC60200c1Cb424f2C1e438c7Ee1B98d487f0254",
    greenVault: "0xABc84968376556B5e5B3C3bda750D091a06De536",
    plasticCreditAMM: "0xFf8FA9381caf61cB3368a6ec0b3F5C788028D0Cd",
    futureYieldToken: "0xE55cc27460B55c8aC7E73043F38b537758C9E51e",
    tradeFinancePool: "0x69eB226983E10D7318816134cd44BE3023dC74cd",
};

async function main() {
    console.log("🔍 Verifying contracts on Mantlescan...\n");

    const USDC_ADDRESS = DEPLOYED_ADDRESSES.mockUSDC;

    try {
        // 1. Verify MockUSDC
        console.log("📦 [1/7] Verifying MockUSDC...");
        await ethers.run("verify:verify", {
            address: DEPLOYED_ADDRESSES.mockUSDC,
            constructorArguments: [],
        });
        console.log("   ✅ MockUSDC verified\n");
    } catch (error: any) {
        console.log("   ⚠️  MockUSDC:", error.message, "\n");
    }

    try {
        // 2. Verify PlasticCredit
        console.log("📦 [2/7] Verifying PlasticCredit...");
        await ethers.run("verify:verify", {
            address: DEPLOYED_ADDRESSES.plasticCredit,
            constructorArguments: [],
        });
        console.log("   ✅ PlasticCredit verified\n");
    } catch (error: any) {
        console.log("   ⚠️  PlasticCredit:", error.message, "\n");
    }

    try {
        // 3. Verify PlantStaking
        console.log("📦 [3/7] Verifying PlantStaking...");
        await ethers.run("verify:verify", {
            address: DEPLOYED_ADDRESSES.plantStaking,
            constructorArguments: [USDC_ADDRESS],
        });
        console.log("   ✅ PlantStaking verified\n");
    } catch (error: any) {
        console.log("   ⚠️  PlantStaking:", error.message, "\n");
    }

    try {
        // 4. Verify GreenVault
        console.log("📦 [4/7] Verifying GreenVault...");
        await ethers.run("verify:verify", {
            address: DEPLOYED_ADDRESSES.greenVault,
            constructorArguments: [USDC_ADDRESS, DEPLOYED_ADDRESSES.plasticCredit],
        });
        console.log("   ✅ GreenVault verified\n");
    } catch (error: any) {
        console.log("   ⚠️  GreenVault:", error.message, "\n");
    }

    try {
        // 5. Verify PlasticCreditAMM
        console.log("📦 [5/7] Verifying PlasticCreditAMM...");
        await ethers.run("verify:verify", {
            address: DEPLOYED_ADDRESSES.plasticCreditAMM,
            constructorArguments: [USDC_ADDRESS, DEPLOYED_ADDRESSES.plasticCredit],
        });
        console.log("   ✅ PlasticCreditAMM verified\n");
    } catch (error: any) {
        console.log("   ⚠️  PlasticCreditAMM:", error.message, "\n");
    }

    try {
        // 6. Verify FutureYieldToken
        console.log("📦 [6/7] Verifying FutureYieldToken...");
        await ethers.run("verify:verify", {
            address: DEPLOYED_ADDRESSES.futureYieldToken,
            constructorArguments: [USDC_ADDRESS],
        });
        console.log("   ✅ FutureYieldToken verified\n");
    } catch (error: any) {
        console.log("   ⚠️  FutureYieldToken:", error.message, "\n");
    }

    try {
        // 7. Verify TradeFinancePool
        console.log("📦 [7/7] Verifying TradeFinancePool...");
        await ethers.run("verify:verify", {
            address: DEPLOYED_ADDRESSES.tradeFinancePool,
            constructorArguments: [USDC_ADDRESS],
        });
        console.log("   ✅ TradeFinancePool verified\n");
    } catch (error: any) {
        console.log("   ⚠️  TradeFinancePool:", error.message, "\n");
    }

    console.log("🎉 Verification complete!");
    console.log("\n📋 View contracts on Mantlescan:");
    Object.entries(DEPLOYED_ADDRESSES).forEach(([name, address]) => {
        console.log(`${name}: https://sepolia.mantlescan.xyz/address/${address}`);
    });
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Verification failed:", error);
        process.exit(1);
    });
