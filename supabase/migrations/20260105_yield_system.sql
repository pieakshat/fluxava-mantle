-- Fluxava Yield System Database Schema
-- Migration: 20260105_yield_system.sql
-- Description: Adds tables for all 5 yield mechanisms

-- ============================================
-- PLANT STAKING (Method 1: Validator Model)
-- ============================================

-- Stake pools for each verified plant
CREATE TABLE plant_stake_pools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  total_staked DECIMAL DEFAULT 0,
  reward_rate DECIMAL DEFAULT 0.10, -- 10% base APY
  accumulated_rewards DECIMAL DEFAULT 0,
  last_update TIMESTAMPTZ DEFAULT NOW(),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Individual stake positions
CREATE TABLE plant_stakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staker_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pool_id UUID NOT NULL REFERENCES plant_stake_pools(id) ON DELETE CASCADE,
  amount DECIMAL NOT NULL CHECK (amount > 0),
  reward_debt DECIMAL DEFAULT 0,
  staked_at TIMESTAMPTZ DEFAULT NOW(),
  unstaked_at TIMESTAMPTZ,
  tx_hash TEXT,
  UNIQUE(staker_id, pool_id)
);

-- Staking reward claims
CREATE TABLE stake_reward_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stake_id UUID NOT NULL REFERENCES plant_stakes(id) ON DELETE CASCADE,
  amount DECIMAL NOT NULL,
  claimed_at TIMESTAMPTZ DEFAULT NOW(),
  tx_hash TEXT
);

-- ============================================
-- FUTURE YIELD TOKENIZATION (Method 2: PT/YT)
-- ============================================

-- Future credit pledges
CREATE TABLE future_pledges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  credit_amount INTEGER NOT NULL CHECK (credit_amount > 0),
  maturity_date DATE NOT NULL,
  discount_rate DECIMAL NOT NULL DEFAULT 0.20, -- 20% discount
  pt_token_id TEXT,
  yt_token_id TEXT,
  pt_holder UUID REFERENCES profiles(id),
  yt_holder UUID REFERENCES profiles(id),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'redeemed', 'defaulted')),
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- PT/YT token transfers
CREATE TABLE yield_token_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pledge_id UUID NOT NULL REFERENCES future_pledges(id) ON DELETE CASCADE,
  token_type TEXT NOT NULL CHECK (token_type IN ('PT', 'YT')),
  from_id UUID REFERENCES profiles(id),
  to_id UUID NOT NULL REFERENCES profiles(id),
  price DECIMAL,
  transferred_at TIMESTAMPTZ DEFAULT NOW(),
  tx_hash TEXT
);

-- ============================================
-- COLLATERAL MODEL (Method 3: RWA Lending)
-- ============================================

-- Green Vault - Stablecoin lending pool
CREATE TABLE green_vault (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total_deposits DECIMAL DEFAULT 0,
  total_borrowed DECIMAL DEFAULT 0,
  utilization_rate DECIMAL DEFAULT 0,
  base_rate DECIMAL DEFAULT 0.03, -- 3% base
  slope_rate DECIMAL DEFAULT 0.12, -- +12% at 100% utilization
  last_update TIMESTAMPTZ DEFAULT NOW()
);

-- Stablecoin deposits for lending yield
CREATE TABLE vault_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  depositor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount DECIMAL NOT NULL CHECK (amount > 0),
  shares DECIMAL NOT NULL,
  deposited_at TIMESTAMPTZ DEFAULT NOW(),
  withdrawn_at TIMESTAMPTZ
);

-- Collateral deposits (plastic credits)
CREATE TABLE collateral_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  depositor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  credit_id UUID NOT NULL REFERENCES plastic_credits(id) ON DELETE CASCADE,
  credit_count INTEGER NOT NULL CHECK (credit_count > 0),
  collateral_value DECIMAL NOT NULL,
  price_at_deposit DECIMAL NOT NULL,
  deposited_at TIMESTAMPTZ DEFAULT NOW(),
  released_at TIMESTAMPTZ,
  UNIQUE(credit_id)
);

-- Loans against collateral
CREATE TABLE loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  borrower_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  collateral_ids UUID[] NOT NULL,
  principal DECIMAL NOT NULL CHECK (principal > 0),
  interest_rate DECIMAL NOT NULL,
  ltv_ratio DECIMAL NOT NULL DEFAULT 0.70, -- 70% LTV
  health_factor DECIMAL DEFAULT 1.0,
  borrowed_at TIMESTAMPTZ DEFAULT NOW(),
  repaid_at TIMESTAMPTZ,
  liquidated_at TIMESTAMPTZ,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'repaid', 'liquidated'))
);

-- Loan repayments
CREATE TABLE loan_repayments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id UUID NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  amount DECIMAL NOT NULL,
  principal_paid DECIMAL NOT NULL,
  interest_paid DECIMAL NOT NULL,
  repaid_at TIMESTAMPTZ DEFAULT NOW(),
  tx_hash TEXT
);

-- ============================================
-- AMM MARKET MAKING (Method 4)
-- ============================================

-- Liquidity pools (Credit/USDC pairs)
CREATE TABLE liquidity_pools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_name TEXT NOT NULL,
  plastic_type plastic_type NOT NULL,
  credit_reserve DECIMAL DEFAULT 0,
  stable_reserve DECIMAL DEFAULT 0,
  total_lp_tokens DECIMAL DEFAULT 0,
  fee_rate DECIMAL DEFAULT 0.003, -- 0.3% fee
  accumulated_fees_credit DECIMAL DEFAULT 0,
  accumulated_fees_stable DECIMAL DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(plastic_type)
);

-- LP positions
CREATE TABLE liquidity_positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pool_id UUID NOT NULL REFERENCES liquidity_pools(id) ON DELETE CASCADE,
  lp_tokens DECIMAL NOT NULL,
  credit_deposited DECIMAL NOT NULL,
  stable_deposited DECIMAL NOT NULL,
  fees_earned_credit DECIMAL DEFAULT 0,
  fees_earned_stable DECIMAL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  removed_at TIMESTAMPTZ,
  UNIQUE(provider_id, pool_id)
);

-- Swap transactions
CREATE TABLE amm_swaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trader_id UUID REFERENCES profiles(id),
  pool_id UUID NOT NULL REFERENCES liquidity_pools(id) ON DELETE CASCADE,
  token_in TEXT NOT NULL CHECK (token_in IN ('credit', 'stable')),
  amount_in DECIMAL NOT NULL,
  token_out TEXT NOT NULL CHECK (token_out IN ('credit', 'stable')),
  amount_out DECIMAL NOT NULL,
  fee_amount DECIMAL NOT NULL,
  price_impact DECIMAL,
  swapped_at TIMESTAMPTZ DEFAULT NOW(),
  tx_hash TEXT
);

-- ============================================
-- COMMODITY ARBITRAGE (Method 5: Trade Finance)
-- ============================================

-- Trade finance capital pool
CREATE TABLE trade_finance_pool (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total_capital DECIMAL DEFAULT 0,
  deployed_capital DECIMAL DEFAULT 0,
  available_capital DECIMAL DEFAULT 0,
  total_profit DECIMAL DEFAULT 0,
  target_apy DECIMAL DEFAULT 0.08, -- 8% target
  last_update TIMESTAMPTZ DEFAULT NOW()
);

-- Investor deposits into trade finance
CREATE TABLE trade_finance_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  investor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount DECIMAL NOT NULL CHECK (amount > 0),
  shares DECIMAL NOT NULL,
  deposited_at TIMESTAMPTZ DEFAULT NOW(),
  withdrawn_at TIMESTAMPTZ
);

-- Pellet purchase orders funded by pool
CREATE TABLE pellet_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pellet_kg DECIMAL NOT NULL CHECK (pellet_kg > 0),
  plastic_type plastic_type NOT NULL,
  purchase_cost DECIMAL NOT NULL,
  purchase_price_per_kg DECIMAL NOT NULL,
  buyer_id UUID REFERENCES profiles(id), -- Manufacturer
  sale_revenue DECIMAL,
  sale_price_per_kg DECIMAL,
  margin DECIMAL,
  status TEXT DEFAULT 'funded' CHECK (status IN ('funded', 'in_transit', 'delivered', 'sold', 'defaulted')),
  funded_at TIMESTAMPTZ DEFAULT NOW(),
  delivered_at TIMESTAMPTZ,
  sold_at TIMESTAMPTZ
);

-- Profit distributions
CREATE TABLE profit_distributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES pellet_orders(id) ON DELETE CASCADE,
  total_profit DECIMAL NOT NULL,
  distributed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE distribution_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  distribution_id UUID NOT NULL REFERENCES profit_distributions(id) ON DELETE CASCADE,
  investor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  share_amount DECIMAL NOT NULL,
  payout_amount DECIMAL NOT NULL
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX idx_plant_stakes_staker ON plant_stakes(staker_id);
CREATE INDEX idx_plant_stakes_pool ON plant_stakes(pool_id);
CREATE INDEX idx_future_pledges_plant ON future_pledges(plant_id);
CREATE INDEX idx_future_pledges_status ON future_pledges(status);
CREATE INDEX idx_collateral_deposits_depositor ON collateral_deposits(depositor_id);
CREATE INDEX idx_loans_borrower ON loans(borrower_id);
CREATE INDEX idx_loans_status ON loans(status);
CREATE INDEX idx_liquidity_positions_provider ON liquidity_positions(provider_id);
CREATE INDEX idx_amm_swaps_pool ON amm_swaps(pool_id);
CREATE INDEX idx_pellet_orders_plant ON pellet_orders(plant_id);
CREATE INDEX idx_pellet_orders_status ON pellet_orders(status);

-- ============================================
-- RLS POLICIES
-- ============================================

ALTER TABLE plant_stake_pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE plant_stakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE stake_reward_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE future_pledges ENABLE ROW LEVEL SECURITY;
ALTER TABLE yield_token_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE green_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE vault_deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE collateral_deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan_repayments ENABLE ROW LEVEL SECURITY;
ALTER TABLE liquidity_pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE liquidity_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE amm_swaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE trade_finance_pool ENABLE ROW LEVEL SECURITY;
ALTER TABLE trade_finance_deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE pellet_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE profit_distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE distribution_payouts ENABLE ROW LEVEL SECURITY;

-- Anyone can view pools/vault (public info)
CREATE POLICY "Anyone can view stake pools" ON plant_stake_pools FOR SELECT USING (true);
CREATE POLICY "Anyone can view liquidity pools" ON liquidity_pools FOR SELECT USING (true);
CREATE POLICY "Anyone can view green vault" ON green_vault FOR SELECT USING (true);
CREATE POLICY "Anyone can view trade finance pool" ON trade_finance_pool FOR SELECT USING (true);

-- Users can view their own positions
CREATE POLICY "Users view own stakes" ON plant_stakes FOR SELECT
  USING (staker_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Users view own vault deposits" ON vault_deposits FOR SELECT
  USING (depositor_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Users view own collateral" ON collateral_deposits FOR SELECT
  USING (depositor_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Users view own loans" ON loans FOR SELECT
  USING (borrower_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Users view own LP positions" ON liquidity_positions FOR SELECT
  USING (provider_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Users view own TF deposits" ON trade_finance_deposits FOR SELECT
  USING (investor_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- Plants can view their pledges and orders
CREATE POLICY "Plants view own pledges" ON future_pledges FOR SELECT
  USING (plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Plants view own pellet orders" ON pellet_orders FOR SELECT
  USING (plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- Admins can view and manage everything
CREATE POLICY "Admins manage stake pools" ON plant_stake_pools FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins manage all stakes" ON plant_stakes FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins manage pledges" ON future_pledges FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins manage loans" ON loans FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins manage LP pools" ON liquidity_pools FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins manage pellet orders" ON pellet_orders FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));

-- Insert initial singleton rows
INSERT INTO green_vault (id) VALUES (gen_random_uuid());
INSERT INTO trade_finance_pool (id) VALUES (gen_random_uuid());

-- Create default liquidity pools for each plastic type
INSERT INTO liquidity_pools (pool_name, plastic_type) VALUES
  ('PET/USDC Pool', 'PET'),
  ('HDPE/USDC Pool', 'HDPE'),
  ('LDPE/USDC Pool', 'LDPE'),
  ('PP/USDC Pool', 'PP'),
  ('PS/USDC Pool', 'PS'),
  ('Mixed/USDC Pool', 'Mixed');
