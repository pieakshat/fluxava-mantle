import { expect } from "chai";
import { ethers } from "hardhat";
import { MockUSDC, PlantStaking } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("PlantStaking", function () {
    let mockUSDC: MockUSDC;
    let plantStaking: PlantStaking;
    let owner: SignerWithAddress;
    let staker: SignerWithAddress;
    let plant: SignerWithAddress;

    const PLANT_ID = ethers.encodeBytes32String("plant-001");
    const STAKE_AMOUNT = ethers.parseUnits("1000", 6); // 1000 USDC
    const MIN_STAKE = ethers.parseUnits("100", 6); // 100 USDC

    beforeEach(async function () {
        [owner, staker, plant] = await ethers.getSigners();

        // Deploy MockUSDC
        const MockUSDC = await ethers.getContractFactory("MockUSDC");
        mockUSDC = await MockUSDC.deploy();
        await mockUSDC.waitForDeployment();

        // Deploy PlantStaking
        const PlantStaking = await ethers.getContractFactory("PlantStaking");
        plantStaking = await PlantStaking.deploy(await mockUSDC.getAddress());
        await plantStaking.waitForDeployment();

        // Mint USDC to staker
        await mockUSDC.mint(staker.address, STAKE_AMOUNT * 10n);

        // Approve PlantStaking to spend staker's USDC
        await mockUSDC.connect(staker).approve(await plantStaking.getAddress(), ethers.MaxUint256);
    });

    describe("Pool Management", function () {
        it("should allow owner to create a pool", async function () {
            await plantStaking.createPool(PLANT_ID, 1000); // 10% APY
            const pool = await plantStaking.pools(PLANT_ID);
            expect(pool.isActive).to.be.true;
            expect(pool.rewardRate).to.equal(1000);
        });

        it("should not allow non-owner to create pool", async function () {
            await expect(
                plantStaking.connect(staker).createPool(PLANT_ID, 1000)
            ).to.be.revertedWithCustomError(plantStaking, "OwnableUnauthorizedAccount");
        });
    });

    describe("Staking", function () {
        beforeEach(async function () {
            // Create pool
            await plantStaking.createPool(PLANT_ID, 1000);
        });

        it("should allow staking above minimum", async function () {
            await expect(plantStaking.connect(staker).stake(PLANT_ID, STAKE_AMOUNT))
                .to.emit(plantStaking, "Staked")
                .withArgs(staker.address, PLANT_ID, STAKE_AMOUNT);

            const info = await plantStaking.getStakerInfo(PLANT_ID, staker.address);
            expect(info[0]).to.equal(STAKE_AMOUNT);
        });

        it("should reject staking below minimum", async function () {
            await expect(
                plantStaking.connect(staker).stake(PLANT_ID, MIN_STAKE - 1n)
            ).to.be.revertedWith("Below minimum stake");
        });

        it("should reject staking into inactive pool", async function () {
            const inactivePool = ethers.encodeBytes32String("inactive");
            await expect(
                plantStaking.connect(staker).stake(inactivePool, STAKE_AMOUNT)
            ).to.be.revertedWith("Pool not active");
        });
    });

    describe("Unstaking", function () {
        beforeEach(async function () {
            await plantStaking.createPool(PLANT_ID, 1000);
            await plantStaking.connect(staker).stake(PLANT_ID, STAKE_AMOUNT);
        });

        it("should reject unstaking during cooldown", async function () {
            await expect(
                plantStaking.connect(staker).unstake(PLANT_ID, STAKE_AMOUNT)
            ).to.be.revertedWith("Still in cooldown");
        });

        it("should allow unstaking after cooldown", async function () {
            // Fast forward 8 days
            await ethers.provider.send("evm_increaseTime", [8 * 24 * 60 * 60]);
            await ethers.provider.send("evm_mine", []);

            const balanceBefore = await mockUSDC.balanceOf(staker.address);
            await plantStaking.connect(staker).unstake(PLANT_ID, STAKE_AMOUNT);
            const balanceAfter = await mockUSDC.balanceOf(staker.address);

            expect(balanceAfter - balanceBefore).to.equal(STAKE_AMOUNT);
        });
    });

    describe("Rewards", function () {
        beforeEach(async function () {
            await plantStaking.createPool(PLANT_ID, 1000);
            await plantStaking.connect(staker).stake(PLANT_ID, STAKE_AMOUNT);

            // Deposit rewards
            await mockUSDC.mint(owner.address, ethers.parseUnits("10000", 6));
            await mockUSDC.approve(await plantStaking.getAddress(), ethers.MaxUint256);
            await plantStaking.depositRewards(PLANT_ID, ethers.parseUnits("1000", 6));
        });

        it("should accrue rewards over time", async function () {
            // Fast forward 30 days
            await ethers.provider.send("evm_increaseTime", [30 * 24 * 60 * 60]);
            await ethers.provider.send("evm_mine", []);

            const pending = await plantStaking.pendingRewards(PLANT_ID, staker.address);
            expect(pending).to.be.gt(0);
        });

        it("should allow claiming rewards", async function () {
            // Fast forward to earn rewards
            await ethers.provider.send("evm_increaseTime", [30 * 24 * 60 * 60]);
            await ethers.provider.send("evm_mine", []);

            const balanceBefore = await mockUSDC.balanceOf(staker.address);
            await plantStaking.connect(staker).claimRewards(PLANT_ID);
            const balanceAfter = await mockUSDC.balanceOf(staker.address);

            expect(balanceAfter).to.be.gt(balanceBefore);
        });
    });
});
