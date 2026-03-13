import { expect } from "chai";
import { ethers } from "hardhat";
import { MockUSDC, PlasticCreditAMM, PlasticCredit } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("PlasticCreditAMM", function () {
    let mockUSDC: MockUSDC;
    let plasticCredit: PlasticCredit;
    let amm: PlasticCreditAMM;
    let owner: SignerWithAddress;
    let lp: SignerWithAddress;
    let trader: SignerWithAddress;

    const POOL_ID = ethers.encodeBytes32String("PET");
    const CREDIT_TOKEN_ID = 1n;
    const CREDIT_AMOUNT = 1000n;
    const USDC_AMOUNT = ethers.parseUnits("15000", 6); // $15,000 = 1000 credits at $15 each

    beforeEach(async function () {
        [owner, lp, trader] = await ethers.getSigners();

        // Deploy MockUSDC
        const MockUSDC = await ethers.getContractFactory("MockUSDC");
        mockUSDC = await MockUSDC.deploy();
        await mockUSDC.waitForDeployment();

        // Deploy PlasticCredit  
        const PlasticCredit = await ethers.getContractFactory("PlasticCredit");
        plasticCredit = await PlasticCredit.deploy();
        await plasticCredit.waitForDeployment();

        // Deploy AMM
        const PlasticCreditAMM = await ethers.getContractFactory("PlasticCreditAMM");
        amm = await PlasticCreditAMM.deploy(
            await mockUSDC.getAddress(),
            await plasticCredit.getAddress()
        );
        await amm.waitForDeployment();

        // Create pool
        await amm.createPool(POOL_ID, CREDIT_TOKEN_ID, 30); // 0.3% fee

        // Setup LP
        await mockUSDC.mint(lp.address, USDC_AMOUNT * 10n);
        await plasticCredit.mintCredit(lp.address, CREDIT_AMOUNT * 10n, "ipfs://test");
        await mockUSDC.connect(lp).approve(await amm.getAddress(), ethers.MaxUint256);
        await plasticCredit.connect(lp).setApprovalForAll(await amm.getAddress(), true);

        // Setup trader
        await mockUSDC.mint(trader.address, USDC_AMOUNT);
        await mockUSDC.connect(trader).approve(await amm.getAddress(), ethers.MaxUint256);
    });

    describe("Pool Creation", function () {
        it("should create pool with correct parameters", async function () {
            const info = await amm.getPoolInfo(POOL_ID);
            expect(info[4]).to.be.true; // isActive
            expect(info[3]).to.equal(30); // feeRate
        });
    });

    describe("Liquidity", function () {
        it("should allow adding liquidity", async function () {
            await expect(
                amm.connect(lp).addLiquidity(POOL_ID, CREDIT_AMOUNT, USDC_AMOUNT, 0)
            ).to.emit(amm, "LiquidityAdded");

            const info = await amm.getPoolInfo(POOL_ID);
            expect(info[0]).to.equal(CREDIT_AMOUNT); // creditReserve
            expect(info[1]).to.equal(USDC_AMOUNT); // stableReserve
        });

        it("should allow removing liquidity", async function () {
            await amm.connect(lp).addLiquidity(POOL_ID, CREDIT_AMOUNT, USDC_AMOUNT, 0);

            const pos = await amm.positions(POOL_ID, lp.address);
            const lpTokens = pos.lpTokens;

            await expect(
                amm.connect(lp).removeLiquidity(POOL_ID, lpTokens, 0, 0)
            ).to.emit(amm, "LiquidityRemoved");
        });
    });

    describe("Swaps", function () {
        beforeEach(async function () {
            await amm.connect(lp).addLiquidity(POOL_ID, CREDIT_AMOUNT, USDC_AMOUNT, 0);
        });

        it("should swap stable for credits", async function () {
            const swapAmount = ethers.parseUnits("150", 6); // $150 = ~10 credits

            await expect(
                amm.connect(trader).swapStableForCredit(POOL_ID, swapAmount, 0)
            ).to.emit(amm, "Swap");

            // Check trader received credits
            const balance = await plasticCredit.balanceOf(trader.address, CREDIT_TOKEN_ID);
            expect(balance).to.be.gt(0);
        });

        it("should collect fees on swap", async function () {
            const swapAmount = ethers.parseUnits("1500", 6);

            await amm.connect(trader).swapStableForCredit(POOL_ID, swapAmount, 0);

            const info = await amm.getPoolInfo(POOL_ID);
            // Fees should be accumulated
            const pool = await amm.pools(POOL_ID);
            expect(pool.accumulatedFees).to.be.gt(0);
        });

        it("should quote swap correctly", async function () {
            const swapAmount = ethers.parseUnits("150", 6);
            const quote = await amm.quoteSwap(POOL_ID, false, swapAmount);
            expect(quote).to.be.gt(0);
        });
    });

    describe("Price", function () {
        it("should return correct price", async function () {
            await amm.connect(lp).addLiquidity(POOL_ID, CREDIT_AMOUNT, USDC_AMOUNT, 0);

            const price = await amm.getPrice(POOL_ID);
            // Price should be ~$15 per credit (15 * 1e18 / 1e6 adjustment)
            expect(price).to.be.gt(0);
        });
    });
});
