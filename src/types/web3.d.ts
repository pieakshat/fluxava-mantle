// TypeScript declarations for Web3

import { Eip1193Provider } from 'ethers';

declare global {
    interface Window {
        ethereum?: Eip1193Provider & {
            isMetaMask?: boolean;
            request: (args: { method: string; params?: any[] }) => Promise<any>;
        };
    }
}

export { };
