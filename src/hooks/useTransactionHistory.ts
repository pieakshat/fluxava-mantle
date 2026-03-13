import { useState, useEffect, useCallback } from 'react';
import { Contract } from 'ethers';
import { useMantleWallet } from '@/contexts/MantleWalletContext';

interface Transaction {
    hash: string;
    from: string;
    to: string;
    value: string;
    timestamp: number;
    blockNumber: number;
    method?: string;
}

export function useTransactionHistory(address: string | null, limit: number = 10) {
    const { provider } = useMantleWallet();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchTransactions = useCallback(async () => {
        if (!provider || !address) {
            setTransactions([]);
            return;
        }

        setLoading(true);
        try {
            // Get current block number
            const currentBlock = await provider.getBlockNumber();
            const fromBlock = Math.max(0, currentBlock - 10000); // Last ~10k blocks

            // Fetch transaction history
            const history = await provider.getLogs({
                fromBlock,
                toBlock: 'latest',
                topics: [
                    null, // Any event
                    null,
                    null,
                    address.toLowerCase() // Filter by user address
                ]
            });

            // Parse and format transactions
            const txs: Transaction[] = await Promise.all(
                history.slice(0, limit).map(async (log) => {
                    const block = await provider.getBlock(log.blockNumber);
                    return {
                        hash: log.transactionHash,
                        from: log.address,
                        to: address,
                        value: '0',
                        timestamp: block?.timestamp || Date.now() / 1000,
                        blockNumber: log.blockNumber,
                    };
                })
            );

            setTransactions(txs);
        } catch (error) {
            console.error('Error fetching transaction history:', error);
            setTransactions([]);
        } finally {
            setLoading(false);
        }
    }, [provider, address, limit]);

    useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

    return { transactions, loading, refresh: fetchTransactions };
}
