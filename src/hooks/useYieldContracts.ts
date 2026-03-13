/**
 * React Hooks for Yield Contract Interactions
 * Uses ethers.js + wagmi-style patterns for contract calls
 */

import { useState, useCallback, useEffect } from 'react';
import { ethers, BrowserProvider, Contract } from 'ethers';
import { useMantleWallet } from '@/contexts/MantleWalletContext';
import {
    PLANT_STAKING_ABI,
    GREEN_VAULT_ABI,
    PLASTIC_CREDIT_AMM_ABI,
    FUTURE_YIELD_TOKEN_ABI,
    TRADE_FINANCE_POOL_ABI,
    ERC20_ABI,
    PLASTIC_CREDIT_ABI,
    CONTRACT_ADDRESSES,
    formatUSDC,
    parseUSDC,
    plantIdToBytes32,
    MANTLE_SEPOLIA,
} from '@/lib/yield-contracts';

// Provider and signer hooks - wraps MantleWalletContext for shared state
export function useProvider() {
    const walletContext = useMantleWallet();

    return {
        provider: walletContext.provider,
        signer: walletContext.signer,
        address: walletContext.address,
        chainId: walletContext.chainId,
        isConnected: walletContext.isConnected,
        error: walletContext.error,
        connect: walletContext.connect,
        disconnect: walletContext.disconnect,
        switchToMantle: walletContext.switchNetwork,
    };
}

// ============================================
// PLANT STAKING HOOKS
// ============================================

export interface StakePosition {
    amount: string;
    rewards: string;
    stakedAt: Date;
    cooldownEnds: Date;
}

export interface PoolInfo {
    totalStaked: string;
    rewardRate: string;
    isActive: boolean;
}

export function usePlantStaking() {
    const { signer, address } = useProvider();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const getContract = useCallback(() => {
        if (!signer || !CONTRACT_ADDRESSES.plantStaking) return null;
        return new Contract(CONTRACT_ADDRESSES.plantStaking, PLANT_STAKING_ABI, signer);
    }, [signer]);

    const stake = useCallback(async (plantId: string, amount: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            // Approve USDC first
            const usdc = new Contract(CONTRACT_ADDRESSES.usdc, ERC20_ABI, signer!);
            const amountWei = parseUSDC(amount);

            const allowance = await usdc.allowance(address!, CONTRACT_ADDRESSES.plantStaking);
            if (allowance < amountWei) {
                const approveTx = await usdc.approve(CONTRACT_ADDRESSES.plantStaking, amountWei);
                await approveTx.wait();
            }

            // Stake
            const tx = await contract.stake(plantIdToBytes32(plantId), amountWei);
            const receipt = await tx.wait();
            return receipt;
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract, signer, address]);

    const unstake = useCallback(async (plantId: string, amount: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            const tx = await contract.unstake(plantIdToBytes32(plantId), parseUSDC(amount));
            const receipt = await tx.wait();
            return receipt;
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract]);

    const claimRewards = useCallback(async (plantId: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            const tx = await contract.claimRewards(plantIdToBytes32(plantId));
            const receipt = await tx.wait();
            return receipt;
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract]);

    const getPosition = useCallback(async (plantId: string): Promise<StakePosition | null> => {
        const contract = getContract();
        if (!contract || !address) return null;

        try {
            const info = await contract.getStakerInfo(plantIdToBytes32(plantId), address);
            return {
                amount: formatUSDC(info[0]),
                rewards: formatUSDC(info[1]),
                stakedAt: new Date(Number(info[2]) * 1000),
                cooldownEnds: new Date(Number(info[3]) * 1000),
            };
        } catch {
            return null;
        }
    }, [getContract, address]);

    const getPendingRewards = useCallback(async (plantId: string): Promise<string> => {
        const contract = getContract();
        if (!contract || !address) return "0";

        try {
            const rewards = await contract.pendingRewards(plantIdToBytes32(plantId), address);
            return formatUSDC(rewards);
        } catch {
            return "0";
        }
    }, [getContract, address]);

    return { stake, unstake, claimRewards, getPosition, getPendingRewards, loading, error };
}

// ============================================
// GREEN VAULT HOOKS
// ============================================

export interface LoanInfo {
    principal: string;
    interest: string;
    collateralValue: string;
    healthFactor: number;
    maxBorrow: string;
}

export function useGreenVault() {
    const { signer, address } = useProvider();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const getContract = useCallback(() => {
        if (!signer || !CONTRACT_ADDRESSES.greenVault) return null;
        return new Contract(CONTRACT_ADDRESSES.greenVault, GREEN_VAULT_ABI, signer);
    }, [signer]);

    const deposit = useCallback(async (amount: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            // Approve USDC
            const usdc = new Contract(CONTRACT_ADDRESSES.usdc, ERC20_ABI, signer!);
            const amountWei = parseUSDC(amount);

            const allowance = await usdc.allowance(address!, CONTRACT_ADDRESSES.greenVault);
            if (allowance < amountWei) {
                const approveTx = await usdc.approve(CONTRACT_ADDRESSES.greenVault, amountWei);
                await approveTx.wait();
            }

            const tx = await contract.deposit(amountWei);
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract, signer, address]);

    const borrow = useCallback(async (amount: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            const tx = await contract.borrow(parseUSDC(amount));
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract]);

    const repay = useCallback(async (amount: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            // Approve USDC
            const usdc = new Contract(CONTRACT_ADDRESSES.usdc, ERC20_ABI, signer!);
            const amountWei = parseUSDC(amount);

            const allowance = await usdc.allowance(address!, CONTRACT_ADDRESSES.greenVault);
            if (allowance < amountWei) {
                const approveTx = await usdc.approve(CONTRACT_ADDRESSES.greenVault, amountWei);
                await approveTx.wait();
            }

            const tx = await contract.repay(amountWei);
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract, signer, address]);

    const getLoanInfo = useCallback(async (): Promise<LoanInfo | null> => {
        const contract = getContract();
        if (!contract || !address) return null;

        try {
            const info = await contract.getLoanInfo(address);
            return {
                principal: formatUSDC(info[0]),
                interest: formatUSDC(info[1]),
                collateralValue: formatUSDC(info[2]),
                healthFactor: Number(info[3]) / 100,
                maxBorrow: formatUSDC(info[4]),
            };
        } catch {
            return null;
        }
    }, [getContract, address]);

    const getVaultStats = useCallback(async () => {
        const contract = getContract();
        if (!contract) return null;

        try {
            const [totalDeposits, totalBorrowed, rate] = await Promise.all([
                contract.totalDeposits(),
                contract.totalBorrowed(),
                contract.getCurrentRate(),
            ]);
            return {
                totalDeposits: formatUSDC(totalDeposits),
                totalBorrowed: formatUSDC(totalBorrowed),
                borrowRate: Number(rate) / 100,
            };
        } catch {
            return null;
        }
    }, [getContract]);

    return { deposit, borrow, repay, getLoanInfo, getVaultStats, loading, error };
}

// ============================================
// AMM HOOKS
// ============================================

export function useAMM() {
    const { signer, address } = useProvider();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const getContract = useCallback(() => {
        if (!signer || !CONTRACT_ADDRESSES.plasticCreditAMM) return null;
        return new Contract(CONTRACT_ADDRESSES.plasticCreditAMM, PLASTIC_CREDIT_AMM_ABI, signer);
    }, [signer]);

    const swapStableForCredit = useCallback(async (poolId: string, amount: string, minOutput: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            // Approve USDC
            const usdc = new Contract(CONTRACT_ADDRESSES.usdc, ERC20_ABI, signer!);
            const amountWei = parseUSDC(amount);

            const allowance = await usdc.allowance(address!, CONTRACT_ADDRESSES.plasticCreditAMM);
            if (allowance < amountWei) {
                const approveTx = await usdc.approve(CONTRACT_ADDRESSES.plasticCreditAMM, amountWei);
                await approveTx.wait();
            }

            const tx = await contract.swapStableForCredit(poolId, amountWei, parseUSDC(minOutput));
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract, signer, address]);

    const swapCreditForStable = useCallback(async (poolId: string, creditAmount: string, minOutput: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            // Need to approve PlasticCredit NFTs for the AMM contract
            const creditContract = new Contract(CONTRACT_ADDRESSES.plasticCredit, PLASTIC_CREDIT_ABI, signer!);

            const isApproved = await creditContract.isApprovedForAll(address!, CONTRACT_ADDRESSES.plasticCreditAMM);
            if (!isApproved) {
                const approveTx = await creditContract.setApprovalForAll(CONTRACT_ADDRESSES.plasticCreditAMM, true);
                await approveTx.wait();
            }

            const tx = await contract.swapCreditForStable(poolId, BigInt(creditAmount), parseUSDC(minOutput));
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract, signer, address]);

    const addLiquidity = useCallback(async (poolId: string, creditAmount: string, stableAmount: string, minLPTokens: string = "0") => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            // Approve USDC
            const usdc = new Contract(CONTRACT_ADDRESSES.usdc, ERC20_ABI, signer!);
            const stableWei = parseUSDC(stableAmount);

            const usdcAllowance = await usdc.allowance(address!, CONTRACT_ADDRESSES.plasticCreditAMM);
            if (usdcAllowance < stableWei) {
                const approveTx = await usdc.approve(CONTRACT_ADDRESSES.plasticCreditAMM, stableWei);
                await approveTx.wait();
            }

            // Approve PlasticCredit
            const creditContract = new Contract(CONTRACT_ADDRESSES.plasticCredit, PLASTIC_CREDIT_ABI, signer!);
            const isApproved = await creditContract.isApprovedForAll(address!, CONTRACT_ADDRESSES.plasticCreditAMM);
            if (!isApproved) {
                const approveTx = await creditContract.setApprovalForAll(CONTRACT_ADDRESSES.plasticCreditAMM, true);
                await approveTx.wait();
            }

            const tx = await contract.addLiquidity(poolId, BigInt(creditAmount), stableWei, BigInt(minLPTokens));
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract, signer, address]);

    const removeLiquidity = useCallback(async (poolId: string, lpTokens: string, minCredit: string = "0", minStable: string = "0") => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            const tx = await contract.removeLiquidity(poolId, BigInt(lpTokens), BigInt(minCredit), parseUSDC(minStable));
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract]);

    const getQuote = useCallback(async (poolId: string, creditToStable: boolean, amount: string): Promise<string> => {
        const contract = getContract();
        if (!contract) return "0";

        try {
            const quote = await contract.quoteSwap(poolId, creditToStable, parseUSDC(amount));
            return formatUSDC(quote);
        } catch {
            return "0";
        }
    }, [getContract]);

    const getPoolInfo = useCallback(async (poolId: string) => {
        const contract = getContract();
        if (!contract) return null;

        try {
            const info = await contract.getPoolInfo(poolId);
            return {
                creditReserve: Number(info[0]),
                stableReserve: formatUSDC(info[1]),
                totalLPTokens: Number(info[2]),
                feeRate: Number(info[3]) / 100,
                isActive: info[4],
            };
        } catch {
            return null;
        }
    }, [getContract]);

    const getPositionValue = useCallback(async (poolId: string): Promise<{ creditValue: string; stableValue: string } | null> => {
        const contract = getContract();
        if (!contract || !address) return null;

        try {
            const values = await contract.getPositionValue(poolId, address);
            return {
                creditValue: values[0].toString(),
                stableValue: formatUSDC(values[1]),
            };
        } catch {
            return null;
        }
    }, [getContract, address]);

    return {
        swapStableForCredit,
        swapCreditForStable,
        addLiquidity,
        removeLiquidity,
        getQuote,
        getPoolInfo,
        getPositionValue,
        loading,
        error
    };
}

// ============================================
// TRADE FINANCE HOOKS
// ============================================

export function useTradeFinance() {
    const { signer, address } = useProvider();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const getContract = useCallback(() => {
        if (!signer || !CONTRACT_ADDRESSES.tradeFinancePool) return null;
        return new Contract(CONTRACT_ADDRESSES.tradeFinancePool, TRADE_FINANCE_POOL_ABI, signer);
    }, [signer]);

    const deposit = useCallback(async (amount: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            const usdc = new Contract(CONTRACT_ADDRESSES.usdc, ERC20_ABI, signer!);
            const amountWei = parseUSDC(amount);

            const allowance = await usdc.allowance(address!, CONTRACT_ADDRESSES.tradeFinancePool);
            if (allowance < amountWei) {
                const approveTx = await usdc.approve(CONTRACT_ADDRESSES.tradeFinancePool, amountWei);
                await approveTx.wait();
            }

            const tx = await contract.deposit(amountWei);
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract, signer, address]);

    const withdraw = useCallback(async (shares: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            const tx = await contract.withdraw(BigInt(shares));
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract]);

    const getPoolStats = useCallback(async () => {
        const contract = getContract();
        if (!contract) return null;

        try {
            const stats = await contract.getPoolStats();
            const apy = await contract.getCurrentAPY();
            return {
                totalCapital: formatUSDC(stats[0]),
                deployedCapital: formatUSDC(stats[1]),
                availableCapital: formatUSDC(stats[2]),
                totalProfit: formatUSDC(stats[3]),
                utilizationRate: Number(stats[4]) / 100,
                currentAPY: Number(apy) / 100,
            };
        } catch {
            return null;
        }
    }, [getContract]);

    const getInvestorValue = useCallback(async (): Promise<string> => {
        const contract = getContract();
        if (!contract || !address) return "0";

        try {
            const value = await contract.getInvestorValue(address);
            return formatUSDC(value);
        } catch {
            return "0";
        }
    }, [getContract, address]);

    return { deposit, withdraw, getPoolStats, getInvestorValue, loading, error };
}

// ============================================
// FUTURE YIELD TOKEN HOOKS
// ============================================

export interface PledgeInfo {
    id: number;
    plant: string;
    creditAmount: number;
    maturityDate: Date;
    principalValue: string;
    parValue: string;
    isPTSold: boolean;
    isYTSold: boolean;
    isPTRedeemed: boolean;
    isYTRedeemed: boolean;
}

export interface TokenValues {
    ptValue: string;
    ytValue: string;
}

export function useFutureYield() {
    const { signer, address } = useProvider();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const getContract = useCallback(() => {
        if (!signer || !CONTRACT_ADDRESSES.futureYieldToken) return null;
        return new Contract(CONTRACT_ADDRESSES.futureYieldToken, FUTURE_YIELD_TOKEN_ABI, signer);
    }, [signer]);

    const buyPT = useCallback(async (pledgeId: number) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            const tx = await contract.buyPT(pledgeId);
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract]);

    const buyYT = useCallback(async (pledgeId: number, price: string) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            const tx = await contract.buyYT(pledgeId, parseUSDC(price));
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract]);

    const redeemPT = useCallback(async (pledgeId: number) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            const tx = await contract.redeemPT(pledgeId);
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract]);

    const redeemYT = useCallback(async (pledgeId: number) => {
        const contract = getContract();
        if (!contract) throw new Error("Contract not available");

        setLoading(true);
        setError(null);
        try {
            const tx = await contract.redeemYT(pledgeId);
            return await tx.wait();
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [getContract]);

    const getPledgeInfo = useCallback(async (pledgeId: number): Promise<PledgeInfo | null> => {
        const contract = getContract();
        if (!contract) return null;

        try {
            const info = await contract.getPledgeInfo(pledgeId);
            return {
                id: pledgeId,
                plant: info[0],
                creditAmount: Number(info[1]),
                maturityDate: new Date(Number(info[2]) * 1000),
                principalValue: formatUSDC(info[3]),
                parValue: formatUSDC(info[4]),
                isPTSold: info[5],
                isYTSold: info[6],
                isPTRedeemed: info[7],
                isYTRedeemed: info[8],
            };
        } catch {
            return null;
        }
    }, [getContract]);

    const getTokenValues = useCallback(async (pledgeId: number): Promise<TokenValues | null> => {
        const contract = getContract();
        if (!contract) return null;

        try {
            const values = await contract.getTokenValues(pledgeId);
            return {
                ptValue: formatUSDC(values[0]),
                ytValue: formatUSDC(values[1]),
            };
        } catch {
            return null;
        }
    }, [getContract]);

    const getCreditPrice = useCallback(async (): Promise<string> => {
        const contract = getContract();
        if (!contract) return "0";

        try {
            const price = await contract.creditPriceUSD();
            return formatUSDC(price);
        } catch {
            return "0";
        }
    }, [getContract]);

    return {
        buyPT,
        buyYT,
        redeemPT,
        redeemYT,
        getPledgeInfo,
        getTokenValues,
        getCreditPrice,
        loading,
        error
    };
}

