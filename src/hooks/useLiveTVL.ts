import { useState, useEffect, useCallback } from 'react';
import { Contract } from 'ethers';
import { useMantleWallet } from '@/contexts/MantleWalletContext';
import { CONTRACT_ADDRESSES, GREEN_VAULT_ABI, PLANT_STAKING_ABI, formatUSDC } from '@/lib/yield-contracts';

export interface TVLData {
    greenVault: number;
    plantStaking: number;
    total: number;
    loading: boolean;
}

export function useLiveTVL() {
    const { provider } = useMantleWallet();
    const [tvlData, setTvlData] = useState<TVLData>({
        greenVault: 0,
        plantStaking: 0,
        total: 0,
        loading: true,
    });

    const fetchTVL = useCallback(async () => {
        if (!provider) {
            setTvlData(prev => ({ ...prev, loading: false }));
            return;
        }

        try {
            let greenVaultTVL = 0;
            let plantStakingTVL = 0;

            // Fetch GreenVault TVL
            if (CONTRACT_ADDRESSES.greenVault) {
                try {
                    const greenVault = new Contract(
                        CONTRACT_ADDRESSES.greenVault,
                        GREEN_VAULT_ABI,
                        provider
                    );
                    const totalDeposits = await greenVault.totalDeposits();
                    greenVaultTVL = parseFloat(formatUSDC(totalDeposits));
                } catch (err) {
                    console.log('GreenVault TVL fetch failed:', err);
                }
            }

            // Fetch PlantStaking TVL
            if (CONTRACT_ADDRESSES.plantStaking) {
                try {
                    const plantStaking = new Contract(
                        CONTRACT_ADDRESSES.plantStaking,
                        PLANT_STAKING_ABI,
                        provider
                    );
                    const totalStaked = await plantStaking.totalStaked();
                    plantStakingTVL = parseFloat(formatUSDC(totalStaked));
                } catch (err) {
                    console.log('PlantStaking TVL fetch failed:', err);
                }
            }

            const total = greenVaultTVL + plantStakingTVL;

            setTvlData({
                greenVault: greenVaultTVL,
                plantStaking: plantStakingTVL,
                total,
                loading: false,
            });
        } catch (error) {
            console.error('Error fetching TVL:', error);
            setTvlData(prev => ({ ...prev, loading: false }));
        }
    }, [provider]);

    useEffect(() => {
        fetchTVL();

        // Refresh TVL every 30 seconds
        const interval = setInterval(fetchTVL, 30000);

        return () => clearInterval(interval);
    }, [fetchTVL]);

    return { ...tvlData, refresh: fetchTVL };
}
