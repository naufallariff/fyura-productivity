---
name: fyuraa-finance-engine
description: Comprehensive 12-sheet double-entry personal finance architecture, daily cash flow bookkeeping (PRP Core Engine V5.5), reconciliation audit, and multi-asset investment sub-ledger engine (Fiat Holding, Fixed Income RDPU, IDX Equities, and Crypto). Use whenever recording daily spending, income, transfers, debts/receivables, Paylater, bank-to-investment bridges, RDPU subscriptions/redemptions, stock trades, crypto orders, or auditing wallet balances and generating TSV rows for Fyuraa Finance.
---

# Fyuraa Finance Engine

Unified enterprise-grade personal accounting and multi-ledger bookkeeping engine for **Fyuraa Finance**, powered by **PRP Core Engine V5.5**. This engine integrates macro 12-sheet system architecture, operational double-entry bookkeeping (`All Records` & `Quick Entry`), wallet reconciliation (`Reconciliation & Audit`), and 4 investment portfolio sub-ledgers into one cohesive pipeline.

## When to Use

- Recording single-entry or double-entry daily transactions (`Income`, `Spending`, `Transfer`, `Lend`, `Collect Debt`, `Borrow`, `Pay Debt`, `Paylater`, and triangular `Net-Off` settlements) as TSV rows for `All Records`.
- Bridging investment capital between `BCA` and `Asset Vault`, separating principal returns from realized capital gains.
- Logging investment cash routing (`Fiat Holding Ledger`) and asset trades across `Fixed Income & Yield Ledger` (RDPU), `Equity & Commodity Ledger` (IDX stocks), and `Crypto Asset Ledger`.
- Auditing `Dashboard` KPIs, `Budget Plan` variances, `Balanced` double-entry integrity, and `Reconciliation & Audit` discrepancies.

## Reference Modules (Progressive Disclosure)

Before generating TSV entries or applying specialized ledger formulas, load the relevant reference file(s) from this skill:

- `references/daily-ledger-and-prp-engine.md`: Full 13-column `All Records` schema, `PRP Core Engine V5.5` algorithm, `Cheat Sheet` double-entry scenarios, mandatory input-splitting rules, reconciliation scratchpad rules, and Core `Master Data`.
- `references/investment-ledger-engine.md`: Full schemas and math rules for `Fiat Holding Ledger` (8 cols), `Fixed Income & Yield Ledger` (11 cols), `Equity & Commodity Ledger` (12 cols), `Crypto Asset Ledger` (14 cols), and Investment `Master Data`.

## System Architecture: 12 Visible Sheets (4 Functional Layers)

The workbook separates **Daily Operational Liquidity** from **Long-Term Investment Capital (`Asset Vault`)** so capital deployments never distort daily burn rate or cash runway metrics (backed by hidden engine tabs `_logic`, `CloneStandarized`, `Dummy`, and `Pivot Table 1`).

### Layer 1: Executive & Planning Views (3 Sheets)
1. **`💎 Dashboard`**: Executive KPI command center over a configurable timeframe (`Start Date` to `End Date`):
   - **Net Operational Cash**: Liquid balance across active cash, bank, and open e-wallets (`Total Cash Holding Without E-money`). Excludes closed-loop `🎫 E-money` and `🔐 Asset Vault`.
   - **Cash Runway (Days) & Buffer (Months)**: `Net Operational Cash / Daily Burn Rate`.
   - **Burn Rate %**: `Total Operational Outflow / Total Operational Inflow`.
   - **4-Quadrant Allocation**: Tracks percentage and daily average across `🔒 Inelastic (Survival)`, `✨ Elastic (Lifestyle)`, `📈 Capital (Investment)`, and `🎯 Goal Allocation`.
2. **`🔮 Budget Plan`**: Monthly wallet and category budget caps compared against actual `All Records` outflows, tracking rollover funds, unallocated drift, `Financial Goals` progress, and `FI Target (4% Rule)` projections.
3. **`⚖️ Reconciliation & Audit`**: Compares system-calculated balances (`SUMIFS` from `All Records`) against real-world bank/e-wallet balances, paired with an `Unrecorded Transaction Tracker & Scratchpad` to isolate missing fees or cash leaks.

### Layer 2: Core Operational Bookkeeping (3 Sheets)
4. **`⚡ Quick Entry`**: Apps Script form interface (`F10:F19` left column and `I10:I16` right column) executing `recordTransaction()` and clearing input cells after appending to `All Records`.
5. **`🗄️ All Records`**: Single source of truth (13 columns) for all operational cash flows, receivables, liabilities, and external investment capital bridges.
6. **`Balanced`**: Double-entry integrity monitor verifying that internal transfers (`Transfer In` + `Transfer Out`), receivables (`Lend` + `Collect Debt`), and payables (`Borrow` + `Pay Debt`) net out cleanly without orphan entries.

### Layer 3: System Reference & SOP (2 Sheets)
7. **`⚙️ Master Data`**: Centralized dropdown validation repository across all 5 ledgers (`Core Finance`, `Fiat Holding`, `Fixed Income`, `Equities`, `Digital Assets`).
8. **`💡 Cheat Sheet`**: Standard Operating Procedure (SOP) defining account liquidity tiers, flow signs, and 4 double-entry social/debt settlement patterns.

### Layer 4: Investment Portfolio Sub-Ledgers (4 Sheets)
9. **`🏦 Fiat Holding Ledger`**: Personal securities clearing bank (8 columns) tracking idle fiat across `📈 Ajaib RDN`, `🌍 Ajaib Aset Global`, and `📱 Pintu Fiat Wallet`.
10. **`💸Fixed Income & Yield Ledger`**: Money market mutual funds (`💸 RDPU_SUCOR`, `💸 RDPU_PANIN`) and fixed-income placements (11 columns).
11. **`💼 Equity & Commodity Ledger`**: IDX public equities (`💼 BBCA`, `💼 BMRI`, `💼 BBRI`) tracked in individual shares (`1 lot = 100 shares`) with broker fees and taxes (12 columns).
12. **`🪙 Crypto Asset Ledger`**: Spot crypto buys, sells, swaps, staking, and transfers with combined fee+tax tracking and order/TxHash IDs (14 columns).

## End-to-End Capital & Data Pipeline

1. **Daily Operations**: Real-world transactions enter `All Records` via `Quick Entry` or chronological TSV paste -> automatically updating `Balanced`, `Reconciliation & Audit`, `Budget Plan`, and `Dashboard`.
2. **External Investment Bridge (`All Records` <-> `Fiat Holding Ledger`)**:
   - **Deposit to Broker/Exchange**: Record double-entry `🔁 Transfer Out` (`🏦 BCA`, `-Amount`) and `🔁 Transfer In` (`🔐 Asset Vault`, `+Amount`) in `All Records` (Category: `🔁 Internal Transaction`, Label: `📈 Capital (Investment)` or `🏁 Balancing & Neutral`), paired with `💳 Deposit` (`+Amount`) in `Fiat Holding Ledger`.
   - **Withdraw to Bank**: Record `🏧 Withdraw` (`-Amount`) in `Fiat Holding Ledger`. In `All Records`, return principal via `🔁 Transfer Out` (`🔐 Asset Vault`, `-Principal`) -> `🔁 Transfer In` (`🏦 BCA`, `+Principal`), and log any profit above principal as single-entry `🟢 Income` on `🏦 BCA` (`📉 Investment Realized` / `💱 Capital Gain/Loss`).
3. **Internal Securities Routing (`Fiat Holding Ledger`)**:
   - Moving idle cash between venues on the same platform (e.g., `📈 Ajaib RDN` <-> `🌍 Ajaib Aset Global`) uses `📤 Route Out` (`-Amount`), `📥 Route In` (`+Amount`), and `🗑️ Friction / Fee` (`-Fee`, if applicable).
4. **Asset Deployment (`Fiat Holding Ledger` <-> 3 Asset Sub-Ledgers)**:
   - **Buy / Subscribe**: Record `💸 Deploy Cash` (`-Total Cost`) in `Fiat Holding Ledger` paired with `🛒 Subscribe` (RDPU) or `🛒 Buy` (Equity/Crypto) with positive units in the asset sub-ledger.
   - **Sell / Redeem**: Record `🎯 Redeem` (RDPU) or `🎯 Sell` (Equity/Crypto) with negative units paired with `💵 Back to Cash` (`+Net Proceeds`) in `Fiat Holding Ledger`.

## Global Accounting & Formatting Standards

- **Unique Non-Patterned Hex IDs**: Every single row across all ledgers MUST have a unique ID starting with `0x` followed by **12 random hexadecimal characters** (`0-9`, `a-f`), e.g., `0x83f72af61446`. Never use sequential numbers, date-derived strings, or duplicate IDs across paired double-entry rows.
- **Exact Emoji Master Data**: Every dropdown field (`✨ Type`, `💳 Wallet`, `🏷️ Category`, `🧠 Label`, platforms, actions, tickers, strategies) MUST retain its exact leading emoji and spelling from `Master Data` so `SUMIFS` and `QUERY` formulas match with zero errors.
- **Strict Sign Convention**: Gross amount columns (`💰 Amount`, `💰 Gross Amount`, `💰 Gross Value`) are always positive; net flow/settlement columns (`🧮 Flow`, `💎 Net Settlement`, `💰 Net Capital Placed`) carry a minus sign (`-`) for outflows and positive for inflows.
- **Chronological TSV Output**: Always output ledger entries as clean, paste-ready Tab-Separated Values (`tsv`) sorted chronologically by timestamp (`DD/MM/YYYY HH:mm`).

## Critical Guardrails & Gotchas

- **Never Log Individual Asset Trades in `All Records`**: Buying/selling crypto coins, IDX shares, or RDPU units belongs exclusively in `Fiat Holding Ledger` and the 3 asset sub-ledgers. `All Records` only tracks external bank deposits/withdrawals via `🔐 Asset Vault`.
- **Protect `Asset Vault` Principal Floor**: `🔐 Asset Vault` tracks net invested principal and must never go negative. Always split investment redemptions into Principal Return (`Transfer`) and Realized Profit (`Income`).
- **Standardize Bank Interest & Admin Categories**: Always use `💸 Fees & Admin` (`🗑️ Waste (Sunk Cost)`) for bank/transfer admin fees and `💸 Passive Income` (`🌱 Passive / Side Inc`) for bank interest - never legacy labels like `Financial Fee & Interest`.
- **Match Exchange Receipt Totals to the Exact Rupiah**: When an exchange order receipt shows a 1-rupiah rounding difference between fiat debited and order total, match the official receipt `Total` across both `Fiat Holding Ledger` and the asset ledger so balances reconcile cleanly.
