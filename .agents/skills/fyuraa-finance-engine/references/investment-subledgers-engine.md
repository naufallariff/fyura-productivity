# Investment Sub-Ledgers Engine Reference

Complete bookkeeping specification for the 4 investment sub-ledgers in **Fyuraa Finance**: **`🏦 Fiat Holding Ledger`**, **`💸Fixed Income & Yield Ledger`**, **`💼 Equity & Commodity Ledger`**, and **`🪙 Crypto Asset Ledger`**.

---

## 1. End-to-End Double-Entry Securities Architecture

Treat **`🏦 Fiat Holding Ledger`** as your personal securities clearing bank sitting between `🗄️ All Records` (via `🔐 Asset Vault`) and the 3 investment asset sub-ledgers:

### Pipeline 1: External Bank Bridge (`All Records` <-> `Fiat Holding Ledger`)
- **Deposit from Bank to Investment Venue**:
  1. In `🗄️ All Records`: `🔁 Transfer Out` (`🏦 BCA`, `-Amount`) and `🔁 Transfer In` (`🔐 Asset Vault`, `+Amount`) with Category `🔁 Internal Transaction` and Label `📈 Capital (Investment)`.
  2. In `🏦 Fiat Holding Ledger`: `💳 Deposit` (`+Amount`) on the target venue (`📈 Ajaib RDN`, `🌍 Ajaib Aset Global`, or `📱 Pintu Fiat Wallet`).
- **Withdraw from Investment Venue to Bank**:
  1. In `🏦 Fiat Holding Ledger`: `🏧 Withdraw` (`-Amount`).
  2. In `🗄️ All Records`: Return principal via `🔁 Transfer Out` (`🔐 Asset Vault`, `-Principal`) -> `🔁 Transfer In` (`🏦 BCA`, `+Principal`), and log any profit above principal as single-entry `🟢 Income` on `🏦 BCA` (`📉 Investment Realized` / `💱 Capital Gain/Loss`).

### Pipeline 2: Internal Securities Account Routing (`Fiat Holding Ledger`)
When moving idle cash between two venues on the same platform (e.g., `📈 Ajaib RDN` <-> `🌍 Ajaib Aset Global`):
- **Row 1 (Source)**: `📤 Route Out` on origin venue (`💎 Net Settlement = -Amount`).
- **Row 2 (Destination)**: `📥 Route In` on target venue (`💎 Net Settlement = +Amount`).
- **Row 3 (If Fee Applies)**: `🗑️ Friction / Fee` (`💎 Net Settlement = -Fee`, e.g., `-Rp 2.000` transfer/admin fee).

### Pipeline 3: Asset Purchase, Liquidation & Yield (`Fiat Holding Ledger` <-> 3 Asset Sub-Ledgers)
- **Buying / Subscribing an Asset (2-Ledger Paired Entry)**:
  - **Step 1 (`🏦 Fiat Holding Ledger`)**: Record `💸 Deploy Cash` with negative `💎 Net Settlement` (`-Total Cost`).
  - **Step 2 (Target Asset Ledger)**: Record `🛒 Subscribe` (RDPU) or `🛒 Buy` (Equity/Crypto) with positive units/volume (`+Units`).
- **Selling / Redeeming an Asset (2-Ledger Paired Entry)**:
  - **Step 1 (Target Asset Ledger)**: Record `🎯 Redeem` (RDPU) or `🎯 Sell` (Equity/Crypto) with negative units/volume (`-Units`).
  - **Step 2 (`🏦 Fiat Holding Ledger`)**: Record `💵 Back to Cash` with positive `💎 Net Settlement` (`+Net Proceeds`).
- **Dividends & Coupons (2-Ledger Paired Entry)**:
  - Record `💸 Receive Dividend` or `💸 Receive Coupon` in the asset ledger and `💸 Receive Dividend` (`+Net Amount`) in `🏦 Fiat Holding Ledger`.

---

## 2. Sub-Ledger Schemas & Mathematical Formulas

### Ledger A: `🏦 Fiat Holding Ledger` (8 Columns)
`🔑 ID` | `⏰ Timestamp` | `🏢 Custodian / Venue` | `🛤️ Cash Flow Action` | `💵 Fiat Currency` | `💰 Gross Amount` | `💎 Net Settlement` | `📝 Notes`

- **`💰 Gross Amount`**: Always positive (`Rp 3.000.000` or `3.000.000`).
- **`💎 Net Settlement`**:
  - **Positive (`+`)**: `💳 Deposit`, `📥 Route In`, `💵 Back to Cash`, `💸 Receive Dividend`.
  - **Negative (`-`)**: `🏧 Withdraw`, `📤 Route Out`, `💸 Deploy Cash`, `🗑️ Friction / Fee`.

### Ledger B: `💸Fixed Income & Yield Ledger` (11 Columns)
`🔑 ID` | `⏰ Timestamp` | `🏦 Platform` | `🪴 Placement Action` | `🧩 Product Name` | `🎯Strategy` | `💰 Net Capital Placed` | `📦 Net Units` | `🧮 NAV / Unit Price` | `⏳ Settlement Days` | `📝 Notes`

- **Subscribe (`🛒 Subscribe`)**: `💰 Net Capital Placed` and `📦 Net Units` are positive (`+`).
- **Redeem (`🎯 Redeem`)**: `💰 Net Capital Placed` and `📦 Net Units` carry a minus sign (`-`).
- **NAV / Unit Price Formula**:
  $$\text{NAV / Unit Price} = \frac{\text{Total Redemption or Subscription Amount}}{\text{Units}}$$
  Format with Indonesian decimal comma up to 6 decimal places (e.g., `2001,160069`).
- **Settlement Days (`⏳ Settlement Days`)**: Standard RDPU settlement is `T+1` or `T+2` (enter integer or `T+1` matching sheet convention).

### Ledger C: `💼 Equity & Commodity Ledger` (12 Columns)
`🔑 ID` | `⏰ Timestamp` | `🏛️ Broker / Exchange` | `📈 Action` | `💼 Instrument` | `♟️ Allocation Strategy` | `💰 Gross Value` | `💸 Broker Fee` | `💰 Net Settlement` | `📦 Net Volume` | `🧮 Match Price` | `📝 Notes`

- **Lot to Share Conversion (`📦 Net Volume`)**: Always record individual shares (`1 lot = 100 shares`), positive (`+`) for `🛒 Buy`, negative (`-`) for `🎯 Sell`.
- **Gross Value**: $\text{Match Price} \times |\text{Net Volume}|$.
- **Net Settlement Math**:
  - For `🛒 Buy`: $\text{Net Settlement} = -(\text{Gross Value} + \text{Broker Fee})$.
  - For `🎯 Sell`: $\text{Net Settlement} = +(\text{Gross Value} - \text{Broker Fee})$.

### Ledger D: `🪙 Crypto Asset Ledger` (14 Columns)
`🔑 ID` | `⏰ Timestamp` | `🌐 Network / Wallet` | `⚡ On-Chain Action` | `🪙 Asset Ticker` | `🧠 Capital Strategy` | `💰 Fiat Cost Basis` | `💸 Exchange Fee` | `⛽ Native Gas Fee` | `🔁 Swap Origin` | `📦 Net Units` | `🧮 Entry Price` | `⛓️ TxHash` | `📝 Notes`

- **Fee & Tax Aggregation (`💸 Exchange Fee`)**: Sum exchange transaction fee (`Biaya Transaksi`) + crypto tax (`Total Pajak PPN/PPh`) into `💸 Exchange Fee` using Indonesian decimal comma (e.g., `3848,25`).
- **Fiat Cost Basis (`💰 Fiat Cost Basis`)**: Total fiat spent (including fee & tax) for `🛒 Buy`, or net fiat proceeds received for `🎯 Sell`.
- **Unit Sign (`📦 Net Units`)**: Positive (`+`) for `🛒 Buy`, `📥 Receive`, `🪂 Airdrop Claim`, `💸 Claim Yield`; negative (`-`) for `🎯 Sell`, `📤 Send`.
- **Swap Origin (`🔁 Swap Origin`)**: Use `-` for direct fiat spot buys/sells; specify the sold/origin token ticker only during `🔄 Swap`.
- **Order ID / TxHash (`⛓️ TxHash`)**: Record the exchange's unique order ID (`Nomor Order` / UUID) or on-chain transaction hash.

---

## 3. Investment Master Data Reference (Exact Emoji Strings)

### Fiat Holding Master Data
- **Holding Platforms (`🏢 Custodian / Venue`)**:
  - `📈 Ajaib RDN`
  - `🌍 Ajaib Aset Global`
  - `📱 Pintu Fiat Wallet`
- **Routing Actions (`🛤️ Cash Flow Action`)**:
  - `💳 Deposit`
  - `🏧 Withdraw`
  - `📤 Route Out`
  - `📥 Route In`
  - `💸 Deploy Cash`
  - `💵 Back to Cash`
  - `💸 Receive Dividend`
  - `🗑️ Friction / Fee`
  - `⚖️ Adjustment`
- **Holding Instruments (`💵 Fiat Currency`)**:
  - `💵 IDR Cash Holding`
  - `💵 USD Fiat Holding`

### Fixed Income & Yield Master Data
- **Yield Platforms (`🏦 Platform`)**:
  - `📈 Ajaib Reksadana`
- **Yield Actions (`🪴 Placement Action`)**:
  - `🛒 Subscribe`
  - `🎯 Redeem`
  - `🔄 Switch In`
  - `🔄 Switch Out`
  - `💸 Receive Coupon`
  - `⚖️ Adjustment`
- **Yield Instruments (`🧩 Product Name`)**:
  - `💸 RDPU_SUCOR`
  - `💸 RDPU_PANIN`
- **Yield Strategies (`🎯Strategy`)**:
  - `🛡️ Emergency Reserves`
  - `🎯 Goal Accumulation`
  - `📈 Capital Preservation`
  - `📉 Inflation Hedging`
  - `⚖️ Strategic Rebalancing`
  - `🚀 Take Profit / Rebalance`

### Equity & Commodity Master Data
- **Brokers & Custodians (`🏛️ Broker / Exchange`)**:
  - `📈 Ajaib Sekuritas`
- **Equity Actions (`📈 Action`)**:
  - `🛒 Buy`
  - `🎯 Sell`
  - `💸 Receive Dividend`
  - `✂️ Stock Split`
  - `🪂 Rights Issue`
  - `⚖️ Adjustment`
- **Equity Tickers (`💼 Instrument`)**:
  - `💼 BBCA`
  - `💼 BMRI`
  - `💼 BBRI`
- **Equity Strategies (`♟️ Allocation Strategy`)**:
  - `🔄 Dollar Cost Averaging`
  - `📉 Mean Reversion`
  - `🚀 Profit Realization`
  - `😱 Stop Loss Execution`
  - `⚖️ Strategic Rebalancing`
  - `📈 Swing Trading`
  - `🏢 Value Investing`
  - `🛡️ Safe Haven / Hedging`
  - `💸 Dividend Yielding`

### Crypto Asset Master Data
- **Crypto Networks / Wallets (`🌐 Network / Wallet`)**:
  - `📱 Pintu Exchange`
  - `📈 Ajaib Crypto`
  - `🦊 Metamask ERC20`
  - `🦊 Metamask BEP20`
  - `🦁 Brave Wallet`
- **Crypto Actions (`⚡ On-Chain Action`)**:
  - `🛒 Buy`
  - `🎯 Sell`
  - `🔄 Swap`
  - `📤 Send`
  - `📥 Receive`
  - `🪂 Airdrop Claim`
  - `🔐 Stake`
  - `🔓 Unstake`
  - `💸 Claim Yield`
  - `⚖️ Adjustment`
- **Crypto Tickers (`🪙 Asset Ticker`)**:
  - `🟠 BTC`
  - `🔷 ETH`
  - `🟡 BNB`
  - `💲 USDT`
  - `🪙 PAXG`
  - `👻 PENGU`
  - `🧠 TAO`
  - `🌌 NEAR`
  - `🟩 KASPA`
  - `🟣 SOL`
  - `⚡ RENDER`
  - `🌊 ONDO`
  - `💧 SUI`
  - `💧 HYPE`
  - `🔗 LINK`
- **Crypto Strategies (`🧠 Capital Strategy`)**:
  - `🔄 Dollar Cost Averaging`
  - `📉 Mean Reversion`
  - `🎲 High-Beta Speculation`
  - `🏃 Momentum Chasing`
  - `😱 Risk-Off Liquidation`
  - `⚖️ Strategic Rebalancing`
  - `💰 Capital Preservation`
  - `🚀 Profit Realization`
  - `📚 Market Exploration`
  - `🎁 Philanthropy`

---

## 4. Sub-Ledger Gotchas & Edge Cases

- **Never Orphan an Asset Trade**: Every `🛒 Subscribe`, `🛒 Buy`, `🎯 Redeem`, or `🎯 Sell` (except on-chain swaps/airdrops) MUST be paired with its corresponding `💸 Deploy Cash` or `💵 Back to Cash` row in `🏦 Fiat Holding Ledger` using a **separate random `0x` hex ID**.
- **Exchange 1-Rupiah Receipt Rounding**: Exchange order screens sometimes show a 1-rupiah rounding gap between fiat debited and order total (`Rp 3.305.651` vs `Rp 3.305.650`). Always match the official receipt `Total` across both `🏦 Fiat Holding Ledger` and `🪙 Crypto Asset Ledger` so cash balances reconcile to zero drift.
- **Chronological Multi-Block Output**: When outputting entries spanning multiple ledgers (e.g., `All Records` + `Fiat Holding` + `Crypto`), present each ledger in its own clearly labeled `tsv` code block, sorted chronologically within each block.
