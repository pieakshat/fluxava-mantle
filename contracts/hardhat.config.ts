import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";

dotenv.config();

const PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY || "0x0000000000000000000000000000000000000000000000000000000000000000";

const config: HardhatUserConfig = {
    solidity: {
        version: "0.8.20",
        settings: {
            optimizer: {
                enabled: true,
                runs: 200,
            },
        },
    },
    networks: {
        // Mantle Sepolia Testnet
        mantleSepolia: {
            url: "https://rpc.sepolia.mantle.xyz",
            chainId: 5003,
            accounts: [PRIVATE_KEY],
        },
        // Mantle Mainnet (for future use)
        mantle: {
            url: "https://rpc.mantle.xyz",
            chainId: 5000,
            accounts: [PRIVATE_KEY],
        },
        // Local development
        localhost: {
            url: "http://127.0.0.1:8545",
        },
    },
    etherscan: {
        apiKey: {
            mantleSepolia: process.env.MANTLE_EXPLORER_API_KEY || "",
            mantle: process.env.MANTLE_EXPLORER_API_KEY || "",
        },
        customChains: [
            {
                network: "mantleSepolia",
                chainId: 5003,
                urls: {
                    apiURL: "https://api-sepolia.mantlescan.xyz/api",
                    browserURL: "https://sepolia.mantlescan.xyz",
                },
            },
            {
                network: "mantle",
                chainId: 5000,
                urls: {
                    apiURL: "https://api.mantlescan.xyz/api",
                    browserURL: "https://mantlescan.xyz",
                },
            },
        ],
    },
    paths: {
        sources: "./src",
        cache: "./cache",
        artifacts: "./artifacts",
    },
};

export default config;
