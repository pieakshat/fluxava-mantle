import { ethers } from "hardhat";

/**
 * Seed demo data for hackathon presentation
 * Mints sample PlasticCredit NFTs and seeds DeFi protocols with liquidity
 * 
 * Run: npx hardhat run scripts/seed-demo-data.ts --network mantleSepolia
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
    console.log("🌱 Seeding demo data for hackathon...\n");

    const [deployer] = await ethers.getSigners();
    console.log("Seeding from:", deployer.address);

    // Get contract instances
    const mockUSDC = await ethers.getContractAt("MockUSDC", DEPLOYED_ADDRESSES.mockUSDC);
    const plasticCredit = await ethers.getContractAt("PlasticCredit", DEPLOYED_ADDRESSES.plasticCredit);
    const greenVault = await ethers.getContractAt("GreenVault", DEPLOYED_ADDRESSES.greenVault);

    // ============================================
    // 1. Mint test USDC
    // ============================================
    console.log("💰 [1/4] Minting test USDC...");
    const mintAmount = ethers.parseUnits("50000", 6); // 50k USDC
    let tx = await mockUSDC.mint(deployer.address, mintAmount);
    await tx.wait();
    console.log(`   ✅ Minted 50,000 USDC to ${deployer.address}\n`);

    // ============================================
    // 2. Mint sample PlasticCredit NFTs
    // ============================================
    console.log("🎨 [2/4] Minting sample PlasticCredit NFTs...");

    const sampleMetadata = [
        "ipfs://QmSampleMetadata1/PET-Recycled-100kg",
        "ipfs://QmSampleMetadata2/HDPE-Recycled-150kg",
        "ipfs://QmSampleMetadata3/PP-Recycled-200kg",
        "ipfs://QmSampleMetadata4/LDPE-Recycled-120kg",
        "ipfs://QmSampleMetadata5/Mixed-Recycled-180kg",
    ];

    for (let i = 0; i < sampleMetadata.length; i++) {
        tx = await plasticCredit.mintCredit(
            deployer.address,
            1, // 1 credit = 100kg
            sampleMetadata[i]
        );
        await tx.wait();
        console.log(`   ✅ Minted Credit #${i + 1}: ${sampleMetadata[i]}`);
    }
    console.log("");

    // ============================================
    // 3. Seed GreenVault with liquidity
    // ============================================
    console.log("🏦 [3/4] Seeding GreenVault with liquidity...");

    const depositAmount = ethers.parseUnits("10000", 6); // 10k USDC

    // Approve USDC
    tx = await mockUSDC.approve(DEPLOYED_ADDRESSES.greenVault, depositAmount);
    await tx.wait();
    console.log("   ✅ Approved USDC");

    // Deposit to GreenVault
    tx = await greenVault.deposit(depositAmount);
    await tx.wait();
    console.log("   ✅ Deposited 10,000 USDC to GreenVault\n");

    // ============================================
    // 4. Create sample borrow position
    // ============================================
    console.log("💳 [4/4] Creating sample borrow position...");

    // Approve PlasticCredit for GreenVault
    tx = await plasticCredit.setApprovalForAll(DEPLOYED_ADDRESSES.greenVault, true);
    await tx.wait();
    console.log("   ✅ Approved PlasticCredit NFTs");

    // Deposit 2 credits as collateral (token IDs 1 and 2)
    tx = await greenVault.depositCollateral(1, 1);
    await tx.wait();
    console.log("   ✅ Deposited Credit #1 as collateral");

    tx = await greenVault.depositCollateral(2, 1);
    await tx.wait();
    console.log("   ✅ Deposited Credit #2 as collateral");

    // Borrow against collateral (70% LTV = $21 max, borrow $15)
    const borrowAmount = ethers.parseUnits("15", 6);
    tx = await greenVault.borrow(borrowAmount);
    await tx.wait();
    console.log("   ✅ Borrowed 15 USDC against collateral\n");

    // ============================================
    // Summary
    // ============================================
    console.log("🎉 Demo data seeded successfully!");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("✅ 50,000 USDC minted");
    console.log("✅ 5 PlasticCredit NFTs minted");
    console.log("✅ 10,000 USDC deposited in GreenVault");
    console.log("✅ Sample borrow position created");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    console.log("📋 View on Mantlescan:");
    console.log(`Deployer: https://sepolia.mantlescan.xyz/address/${deployer.address}`);
    console.log(`GreenVault: https://sepolia.mantlescan.xyz/address/${DEPLOYED_ADDRESSES.greenVault}`);
    console.log(`PlasticCredit: https://sepolia.mantlescan.xyz/address/${DEPLOYED_ADDRESSES.plasticCredit}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Seeding failed:", error);
        process.exit(1);
    });
