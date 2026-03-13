# Hackathon Demo Scripts

This directory contains scripts for preparing the Fluxava platform for hackathon demonstration.

## Prerequisites

1. **Mantle Sepolia Testnet MNT**: Get from [https://faucet.sepolia.mantle.xyz](https://faucet.sepolia.mantle.xyz)
2. **Deployer Private Key**: Set in `contracts/.env`
3. **Mantlescan API Key** (optional): For contract verification

## Scripts

### 1. Verify Contracts on Mantlescan

Verifies all 7 deployed contracts on Mantlescan for transparency.

```bash
cd contracts
npx hardhat run scripts/verify-contracts.ts --network mantleSepolia
```

**What it does:**
- Verifies MockUSDC, PlasticCredit, GreenVault, PlantStaking, AMM, FutureYieldToken, TradeFinancePool
- Makes contract source code publicly viewable
- Enables "Read Contract" and "Write Contract" features on Mantlescan

**Note:** If you get "Already Verified" errors, that's fine - it means contracts are already verified.

---

### 2. Seed Demo Data

Creates sample data for impressive hackathon demonstration.

```bash
cd contracts
npx hardhat run scripts/seed-demo-data.ts --network mantleSepolia
```

**What it creates:**
- ✅ 50,000 test USDC
- ✅ 5 sample PlasticCredit NFTs with IPFS metadata
- ✅ 10,000 USDC deposited in GreenVault (creates TVL)
- ✅ Sample borrow position (2 credits as collateral, 15 USDC borrowed)

**Result:** Your dashboard will show real activity instead of $0 everywhere!

---

### 3. Deploy Contracts (Already Done)

Contracts are already deployed to Mantle Sepolia. If you need to redeploy:

```bash
cd contracts
npx hardhat run scripts/deploy.ts --network mantleSepolia
```

**Deployed Addresses:**
```
MockUSDC:          0xF01f4567586c3A707EBEC87651320b2dd9F4A287
PlasticCredit:     0x2B07F89c9F574a890F5B8b7FddAfbBaE40f6Fde2
PlantStaking:      0xCaC60200c1Cb424f2C1e438c7Ee1B98d487f0254
GreenVault:        0xABc84968376556B5e5B3C3bda750D091a06De536
PlasticCreditAMM:  0xFf8FA9381caf61cB3368a6ec0b3F5C788028D0Cd
FutureYieldToken:  0xE55cc27460B55c8aC7E73043F38b537758C9E51e
TradeFinancePool:  0x69eB226983E10D7318816134cd44BE3023dC74cd
```

---

## Quick Start for Demo Day

**5 minutes before demo:**

```bash
# 1. Verify contracts (if not done)
cd contracts
npx hardhat run scripts/verify-contracts.ts --network mantleSepolia

# 2. Seed demo data
npx hardhat run scripts/seed-demo-data.ts --network mantleSepolia

# 3. Start frontend
cd ..
npm run dev
```

**During demo:**
1. Navigate to `/trader/overview` - shows portfolio with real positions
2. Go to `/plasticfi/vault` - shows $10k TVL and active borrow
3. Click any Mantlescan link to prove on-chain activity
4. Show PlasticCredit NFTs in wallet (MetaMask → NFTs tab)

---

## Troubleshooting

### "Insufficient funds" error
- Get more MNT from faucet: https://faucet.sepolia.mantle.xyz
- Check balance: `npx hardhat run scripts/check-balance.ts --network mantleSepolia`

### "Nonce too high" error
- Wait 30 seconds and try again
- Or reset MetaMask: Settings → Advanced → Clear activity tab data

### Contracts not showing on Mantlescan
- Verification can take 1-2 minutes
- Check manually: https://sepolia.mantlescan.xyz/address/[CONTRACT_ADDRESS]

### Demo data not appearing in UI
- Refresh the page (Ctrl+R)
- Check wallet is connected to Mantle Sepolia
- Verify transactions on Mantlescan

---

## Environment Variables

Make sure these are set in `contracts/.env`:

```env
DEPLOYER_PRIVATE_KEY=0x...  # Your private key with MNT
MANTLE_EXPLORER_API_KEY=... # Optional, for verification
```

And in root `.env`:

```env
VITE_USDC_ADDRESS=0xF01f4567586c3A707EBEC87651320b2dd9F4A287
VITE_PLASTIC_CREDIT_ADDRESS=0x2B07F89c9F574a890F5B8b7FddAfbBaE40f6Fde2
VITE_GREEN_VAULT_ADDRESS=0xABc84968376556B5e5B3C3bda750D091a06De536
# ... (all other contract addresses)
```

---

## Mantlescan Links

**Deployer Address:**
https://sepolia.mantlescan.xyz/address/[YOUR_ADDRESS]

**Contracts:**
- [MockUSDC](https://sepolia.mantlescan.xyz/address/0xF01f4567586c3A707EBEC87651320b2dd9F4A287)
- [PlasticCredit](https://sepolia.mantlescan.xyz/address/0x2B07F89c9F574a890F5B8b7FddAfbBaE40f6Fde2)
- [GreenVault](https://sepolia.mantlescan.xyz/address/0xABc84968376556B5e5B3C3bda750D091a06De536)
- [PlantStaking](https://sepolia.mantlescan.xyz/address/0xCaC60200c1Cb424f2C1e438c7Ee1B98d487f0254)
- [AMM](https://sepolia.mantlescan.xyz/address/0xFf8FA9381caf61cB3368a6ec0b3F5C788028D0Cd)
- [FutureYieldToken](https://sepolia.mantlescan.xyz/address/0xE55cc27460B55c8aC7E73043F38b537758C9E51e)
- [TradeFinancePool](https://sepolia.mantlescan.xyz/address/0x69eB226983E10D7318816134cd44BE3023dC74cd)

---

## Tips for Impressive Demo

1. **Show the blockchain proof**: Always click "View on Mantlescan" after transactions
2. **Highlight the TVL**: "$10,000 locked in GreenVault" sounds better than "$0"
3. **Show NFTs in wallet**: Open MetaMask → NFTs tab to show PlasticCredit tokens
4. **Mention gas savings**: Mantle L2 = much cheaper than Ethereum mainnet
5. **Emphasize real-world utility**: These aren't just tokens, they represent real recycled plastic

---

## Next Steps After Hackathon

- [ ] Deploy to Mantle Mainnet
- [ ] Integrate real IPFS for metadata
- [ ] Add Chainlink price oracle
- [ ] Implement governance
- [ ] Launch public marketplace

Good luck! 🚀
