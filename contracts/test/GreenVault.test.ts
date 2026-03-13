import { expect } from "chai";
import { ethers } from "hardhat";
import { MockUSDC, GreenVault, PlasticCredit } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("GreenVault", function () {
    let mockUSDC: MockUSDC;
    let plasticCredit: PlasticCredit;
    let greenVault: GreenVault;
    let owner: SignerWithAddress;
    let lender: SignerWithAddress;
    let borrower: SignerWithAddress;

    const DEPOSIT_AMOUNT = ethers.parseUnits("10000", 6); // 10,000 USDC
    const BORROW_AMOUNT = ethers.parseUnits("5000", 6); // 5,000 USDC
    const CREDIT_AMOUNT = 100n; // 100 plastic credits
    const CREDIT_PRICE = ethers.parseUnits("15", 6); // $15 per credit

    beforeEach(async function () {
        [owner, lender, borrower] = await ethers.getSigners();

        // Deploy MockUSDC
        const MockUSDC = await ethers.getContractFactory("MockUSDC");
        mockUSDC = await MockUSDC.deploy();
        await mockUSDC.waitForDeployment();

        // Deploy PlasticCredit
        const PlasticCredit = await ethers.getContractFactory("PlasticCredit");
        plasticCredit = await PlasticCredit.deploy();
        await plasticCredit.waitForDeployment();

        // Deploy GreenVault
        const GreenVault = await ethers.getContractFactory("GreenVault");
        greenVault = await GreenVault.deploy(
            await mockUSDC.getAddress(),
            await plasticCredit.getAddress()
        );
        await greenVault.waitForDeployment();

        // Setup: Mint USDC to lender
        await mockUSDC.mint(lender.address, DEPOSIT_AMOUNT * 10n);
        await mockUSDC.connect(lender).approve(await greenVault.getAddress(), ethers.MaxUint256);

        // Setup: Mint plastic credits to borrower
        await plasticCredit.mintCredit(borrower.address, CREDIT_AMOUNT, "ipfs://test");
        await plasticCredit.connect(borrower).setApprovalForAll(await greenVault.getAddress(), true);
    });

    describe("Deposits", function () {
        it("should allow deposits and issue shares", async function () {
            await expect(greenVault.connect(lender).deposit(DEPOSIT_AMOUNT))
                .to.emit(greenVault, "Deposited");

            const shares = await greenVault.depositShares(lender.address);
            expect(shares).to.be.gt(0);
        });

        it("should update total deposits", async function () {
            await greenVault.connect(lender).deposit(DEPOSIT_AMOUNT);
            const total = await greenVault.totalDeposits();
            expect(total).to.equal(DEPOSIT_AMOUNT);
        });
    });

    describe("Collateral", function () {
        it("should allow depositing plastic credit collateral", async function () {
            const tokenId = await plasticCredit.getCurrentTokenId();

            await expect(
                greenVault.connect(borrower).depositCollateral(tokenId, CREDIT_AMOUNT)
            ).to.emit(greenVault, "CollateralDeposited");

            const value = await greenVault.totalCollateralValue(borrower.address);
            expect(value).to.be.gt(0);
        });
    });

    describe("Borrowing", function () {
        beforeEach(async function () {
            // Lender deposits liquidity
            await greenVault.connect(lender).deposit(DEPOSIT_AMOUNT);

            // Borrower deposits collateral
            const tokenId = await plasticCredit.getCurrentTokenId();
            await greenVault.connect(borrower).depositCollateral(tokenId, CREDIT_AMOUNT);
        });

        it("should allow borrowing within LTV", async function () {
            await expect(greenVault.connect(borrower).borrow(BORROW_AMOUNT))
                .to.emit(greenVault, "Borrowed")
                .withArgs(borrower.address, BORROW_AMOUNT);

            const loan = await greenVault.loans(borrower.address);
            expect(loan.principal).to.equal(BORROW_AMOUNT);
        });

        it("should reject borrowing above max LTV", async function () {
            // Max borrow = 100 credits * $15 * 70% = $1050
            const tooMuch = ethers.parseUnits("1100", 6);
            await expect(
                greenVault.connect(borrower).borrow(tooMuch)
            ).to.be.revertedWith("Exceeds max LTV");
        });
    });

    describe("Repayment", function () {
        beforeEach(async function () {
            await greenVault.connect(lender).deposit(DEPOSIT_AMOUNT);
            const tokenId = await plasticCredit.getCurrentTokenId();
            await greenVault.connect(borrower).depositCollateral(tokenId, CREDIT_AMOUNT);
            await greenVault.connect(borrower).borrow(BORROW_AMOUNT);

            // Give borrower USDC to repay
            await mockUSDC.mint(borrower.address, BORROW_AMOUNT * 2n);
            await mockUSDC.connect(borrower).approve(await greenVault.getAddress(), ethers.MaxUint256);
        });

        it("should allow partial repayment", async function () {
            const repayAmount = BORROW_AMOUNT / 2n;
            await expect(greenVault.connect(borrower).repay(repayAmount))
                .to.emit(greenVault, "Repaid");

            const loan = await greenVault.loans(borrower.address);
            expect(loan.principal).to.be.lt(BORROW_AMOUNT);
        });
    });

    describe("Health Factor", function () {
        beforeEach(async function () {
            await greenVault.connect(lender).deposit(DEPOSIT_AMOUNT);
            const tokenId = await plasticCredit.getCurrentTokenId();
            await greenVault.connect(borrower).depositCollateral(tokenId, CREDIT_AMOUNT);
        });

        it("should calculate health factor correctly", async function () {
            await greenVault.connect(borrower).borrow(ethers.parseUnits("500", 6));
            const healthFactor = await greenVault.getHealthFactor(borrower.address);
            expect(healthFactor).to.be.gt(150); // Should be > 1.5 (150 in basis points * 100)
        });
    });
});
