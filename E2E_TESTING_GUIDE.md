# E2E Testing Guide for Mantle Hackathon Demo

## Quick Test Checklist

Run through this checklist before demo day to ensure everything works.

---

## Prerequisites

1. **MetaMask installed** with Mantle Sepolia network added
2. **Test MNT** in wallet from [faucet](https://faucet.sepolia.mantle.xyz)
3. **Demo data seeded** (run seed script)
4. **Dev server running** (`npm run dev`)

---

## Test Flow 1: Trader Dashboard (2 min)

### Steps:
1. Navigate to `http://localhost:5173/trader/overview`
2. Connect MetaMask wallet
3. Verify portfolio shows:
   - Total portfolio value
   - Active positions (if demo data seeded)
   - Contract links in sidebar

### Expected Results:
- ✅ Portfolio value displays correctly
- ✅ Positions show GreenVault lending/borrowing
- ✅ PlasticCredit NFT balances visible
- ✅ All Mantlescan links clickable

### Screenshots:
- [ ] Take screenshot of portfolio dashboard
- [ ] Take screenshot of active positions

---

## Test Flow 2: GreenVault Lending (5 min)

### Steps:
1. Navigate to `/plasticfi/vault`
2. Click "Lend" tab
3. Enter deposit amount (e.g., 100 USDC)
4. Click "Deposit USDC"
5. Approve transaction in MetaMask
6. Wait for success toast
7. Click Mantlescan link (auto-opens)

### Expected Results:
- ✅ Deposit form accepts input
- ✅ MetaMask popup appears
- ✅ Transaction confirms
- ✅ Success toast shows with ✅ emoji
- ✅ Mantlescan opens in new tab
- ✅ Dashboard updates with new balance

### Common Issues:
- **"Insufficient funds"** → Get more test USDC from faucet
- **"User rejected"** → Retry transaction
- **Mantlescan doesn't open** → Check popup blocker

---

## Test Flow 3: GreenVault Borrowing (5 min)

### Steps:
1. Go to "Borrow" tab in GreenVault
2. Deposit PlasticCredit NFT as collateral
   - Enter token ID (1-5 if demo seeded)
   - Enter amount (1)
   - Click "Deposit Collateral"
3. After collateral deposited, enter borrow amount
4. Click "Borrow USDC"
5. Verify health factor updates

### Expected Results:
- ✅ Collateral deposit succeeds
- ✅ Max borrow amount calculated (70% LTV)
- ✅ Borrow transaction succeeds
- ✅ Health factor displays correctly
- ✅ Mantlescan link works

### Screenshots:
- [ ] Collateral deposited
- [ ] Active borrow position
- [ ] Health factor display

---

## Test Flow 4: PlantStaking (5 min)

### Steps:
1. Navigate to `/plasticfi/staking`
2. Select a plant pool (click card)
3. Enter stake amount (min 100 USDC)
4. Click "Stake USDC"
5. Approve USDC spending (if first time)
6. Confirm stake transaction
7. Verify staked amount updates

### Expected Results:
- ✅ Pool selection highlights card
- ✅ APY displays correctly
- ✅ Stake transaction succeeds
- ✅ "Your Staked" updates
- ✅ Mantlescan link opens

---

## Test Flow 5: Mobile Responsive (3 min)

### Steps:
1. Open DevTools (F12)
2. Toggle device toolbar (Ctrl+Shift+M)
3. Select iPhone 12 Pro
4. Test navigation
5. Test wallet connect
6. Test transaction forms

### Expected Results:
- ✅ Layout doesn't break
- ✅ Buttons are tappable
- ✅ Forms are usable
- ✅ Wallet connect works

---

## Test Flow 6: Contract Verification (1 min)

### Steps:
1. Open any Mantlescan contract link
2. Click "Contract" tab
3. Verify "✓ Contract Source Code Verified" badge

### Expected Results:
- ✅ All 7 contracts show verified badge
- ✅ Source code is viewable
- ✅ "Read Contract" tab works
- ✅ "Write Contract" tab works

### Contract Links:
- [PlasticCredit](https://sepolia.mantlescan.xyz/address/0x2B07F89c9F574a890F5B8b7FddAfbBaE40f6Fde2)
- [GreenVault](https://sepolia.mantlescan.xyz/address/0xABc84968376556B5e5B3C3bda750D091a06De536)
- [PlantStaking](https://sepolia.mantlescan.xyz/address/0xCaC60200c1Cb424f2C1e438c7Ee1B98d487f0254)

---

## Performance Checklist

- [ ] Page loads in < 3 seconds
- [ ] No console errors
- [ ] Transactions confirm in < 30 seconds
- [ ] Mantlescan links open correctly
- [ ] Wallet connection is smooth
- [ ] UI is responsive on mobile

---

## Demo Day Preparation

### 30 Minutes Before:
1. ✅ Run verification script
2. ✅ Run seed data script
3. ✅ Test all flows above
4. ✅ Clear browser cache
5. ✅ Prepare backup demo video

### 5 Minutes Before:
1. ✅ Open trader dashboard
2. ✅ Connect wallet
3. ✅ Verify portfolio shows data
4. ✅ Have Mantlescan tabs ready

### During Demo:
1. **Start with trader dashboard** - shows portfolio
2. **Show GreenVault** - deposit or borrow
3. **Click Mantlescan link** - prove on-chain
4. **Show PlantStaking** - stake operation
5. **Highlight TVL** - $10k+ locked
6. **Show contract verification** - source code visible

---

## Troubleshooting

### Transaction Fails
1. Check wallet has MNT for gas
2. Check wallet has USDC for operations
3. Try increasing gas limit
4. Check network is Mantle Sepolia

### Mantlescan Link Doesn't Work
1. Check popup blocker
2. Manually copy transaction hash
3. Navigate to Mantlescan manually

### Demo Data Missing
1. Re-run seed script
2. Check deployer address matches
3. Verify contracts are deployed
4. Check wallet is connected to correct network

### UI Looks Broken
1. Clear browser cache (Ctrl+Shift+Delete)
2. Hard reload (Ctrl+Shift+R)
3. Check console for errors
4. Verify all dependencies installed

---

## Success Criteria

Before demo, verify:
- ✅ All 7 contracts verified on Mantlescan
- ✅ $10k+ TVL in GreenVault
- ✅ 5+ PlasticCredit NFTs minted
- ✅ Active borrow position exists
- ✅ All transaction links work
- ✅ Mobile responsive
- ✅ No console errors

---

## Backup Plan

If live demo fails:
1. Have **screenshots** ready
2. Have **recorded video** of working demo
3. Show **Mantlescan transactions** directly
4. Walk through **code** instead

---

## Post-Demo

After successful demo:
- [ ] Share Mantlescan links in chat
- [ ] Share GitHub repo
- [ ] Share deployed frontend URL
- [ ] Mention Mantle advantages (low gas, fast finality)

Good luck! 🚀
