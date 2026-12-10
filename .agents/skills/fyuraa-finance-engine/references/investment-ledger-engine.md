# Investment Ledger Engine (4 Portfolio Sub-Ledgers)

Complete technical specification for multi-asset investment bookkeeping in **Fyuraa Finance**, covering **`🏦 Fiat Holding Ledger`**, **`💸Fixed Income & Yield Ledger`**, **`💼 Equity & Commodity Ledger`**, **`🪙 Crypto Asset Ledger`**, and Investment **`⚙️ Master Data`**.

## End-to-End Double-Entry Securities Architecture

Treat **`🏦 Fiat Holding Ledger`** as your personal securities clearing bank sitting between `🗄️ All Records` (via `🔐 Asset Vault`) and the 3 investment asset sub-ledgers:

### 1. External Bank Bridge (`All Records` <-> `Fiat Holding Ledger`)

- **Deposit to Investment Platform**:
  - `🗄️ All Records`: `🔁 Transfer Out` (`🏦 BCA`, `-Amount`) + `🔁 Transfer In` (`🔐 Asset Vault`, `+Amount`).
  - `🏦 Fiat Holding Ledger`: `💳 Deposit` (`+Amount`) on receiving custodian (`📈 Ajaib RDN`, `🌍 Ajaib Aset Global`, or `📱 Pintu Fiat Wallet`).
- **Withdraw from Investment Platform to Bank**:
  - `🏦 Fiat Holding Ledger`: `🏧 Withdraw` (`-Amount`).
  - `🗄️ All Records`: Return principal (`🔁 Transfer Out` `🔐 Asset Vault` -> `🔁 Transfer In` `🏦 BCA`) and record any profit above principal as `🟢 Income` on `🏦 BCA` (`📉 Investment Realized` / `💱 Capital Gain/Loss`).

### 2. Internal Securities Account Routing (`Fiat Holding Ledger`)

When transferring idle cash between sub-accounts on the same platform (e.g., `📈 Ajaib RDN` <-> `🌍 Ajaib Aset Global`):

- **Row 1 (Source)**: `📤 Route Out` on origin venue (`💎 Net Settlement = -Amount`).
- **Row 2 (Destination)**: `📥 Route In` on target venue (`💎 Net Settlement = +Amount`).
- **Row 3 (If Fee Applies)**: `🗑️ Friction / Fee` (`💎 Net Settlement = -Fee`, e.g., `-Rp 2.000`).

### 3. Asset Purchase & Liquidation (`Fiat Holding Ledger` <-> 3 Asset Sub-Ledgers)

- **Buying / Subscribing an Asset (2-Ledger Entry)**:
  - **Step 1 (`🏦 Fiat Holding Ledger`)**: Record `💸 Deploy Cash` with negative `💎 Net Settlement` (`-Total Cost`).
  - **Step 2 (Target Asset Ledger)**: Record `🛒 Subscribe` (RDPU) or `🛒 Buy` (Equity/Crypto) with positive units/volume (`+Units`).
- **Selling / Redeeming an Asset (2-Ledger Entry)**:
  - **Step 1 (Target Asset Ledger)**: Record `🎯 Redeem` (RDPU) or `🎯 Sell` (Equity/Crypto) with negative units/volume (`-Units`).
  - **Step 2 (`🏦 Fiat Holding Ledger`)**: Record `💵 Back to Cash` with positive `💎 Net Settlement` (`+Net Proceeds`).
- **Dividends & Coupons (2-Ledger Entry)**:
  - Record `💸 Receive Dividend` or `💸 Receive Coupon` in the asset ledger and `💸 Receive Dividend` (`+Amount`) in `🏦 Fiat Holding Ledger`.

## Sub-Ledger Schemas & Calculation Rules

### 1. `🏦 Fiat Holding Ledger` (8 Columns)

`🔑 ID` | `⏰ Timestamp` | `🏢 Custodian / Venue` | `🛤️ Cash Flow Action` | `💵 Fiat Currency` | `💰 Gross Amount` | `💎 Net Settlement` | `📝 Notes`

- `💰 Gross Amount`: Always positive (`3.000.000`).
- `💎 Net Settlement`: Positive (`Rp 3.000.000`) for `💳 Deposit`, `📥 Route In`, `💵 Back to Cash`, `💸 Receive Dividend`, and positive `⚖️ Adjustment`; negative (`-Rp 3.000.000`) for `🏧 Withdraw`, `📤 Route Out`, `💸 Deploy Cash`, and `🗑️ Friction / Fee`.
- **Rounding Adjustments**: Record 1-10 rupiah rounding gaps using `⚖️ Adjustment` so idle RDN/fiat balances match platform apps to the exact rupiah.

### 2. `💸Fixed Income & Yield Ledger` (11 Columns)

`🔑 ID` | `⏰ Timestamp` | `🏦 Platform` | `🪴 Placement Action` | `🧩 Product Name` | `🎯Strategy` | `💰 Net Capital Placed` | `📦 Net Units` | `🧮 NAV / Unit Price` | `⏳ Settlement Days` | `📝 Notes`

- **Subscribe (`🛒 Subscribe`)**: `💰 Net Capital Placed` and `📦 Net Units` are positive.
- **Redeem (`🎯 Redeem`)**: `💰 Net Capital Placed` and `📦 Net Units` carry a minus sign (`-`).
- **NAV Calculation**: Compute `🧮 NAV / Unit Price = Total Proceeds / Redeemed Units` rounded to 6 decimal places using Indonesian decimal comma (e.g., `2001,160069`).

### 3. `💼 Equity & Commodity Ledger` (12 Columns)

`🔑 ID` | `⏰ Timestamp` | `🏛️ Broker / Custodian` | `📈 Action` | `💼 Instrument Ticker` | `♟️ Allocation Strategy` | `💰 Gross Value` | `💸 Broker Fee & Tax` | `💰 Net Settlement` | `📦 Net Volume` | `🧮 Match Price` | `📝 Notes`

- **Lot to Share Conversion**: Convert IDX lots into individual shares (`1 lot = 100 shares`) in `📦 Net Volume` (`+` for `🛒 Buy`, `-` for `🎯 Sell`).
- **Settlement Math**:
  - `🛒 Buy`: `Net Settlement = -(Gross Value + Broker Fee & Tax)`.
  - `🎯 Sell`: `Net Settlement = +(Gross Value - Broker Fee & Tax)`.

### 4. `🪙 Crypto Asset Ledger` (14 Columns)

`🔑 ID` | `⏰ Timestamp` | `🌐 Network / Wallet` | `⚡ On-Chain Action` | `🪙 Asset Ticker` | `🧠 Capital Strategy` | `💰 Fiat Cost Basis` | `💸 Exchange Fee` | `⛽ Native Gas Fee` | `🔁 Swap Origin` | `📦 Net Units` | `🧮 Entry Price` | `⛓️ TxHash` | `📝 Notes`

- **Fee & Tax Aggregation**: Sum exchange transaction fee (`Biaya Transaksi`) and crypto tax (`Total Pajak`, e.g., PPN + PPh) into `💸 Exchange Fee` using Indonesian comma decimals (e.g., `3848,25`).
- **Order Receipt Rounding Alignment**: Match the exact total shown on the exchange receipt (`Total`) across both `Fiat Holding Ledger` (`💸 Deploy Cash` / `💵 Back to Cash`) and `Crypto Asset Ledger` (`💰 Fiat Cost Basis`) so fiat balances reconcile cleanly without 1-rupiah drift.
- **Order ID / TxHash Mapping**: Record the exchange order ID (`Nomor Order` / UUID) or blockchain transaction hash in `⛓️ TxHash`.
- **Unit Sign**: `📦 Net Units` is positive (`0,00224`) on `🛒 Buy` / `📥 Receive` / `🪂 Airdrop Claim` and negative (`-0,00224`) on `🎯 Sell` / `📤 Send`.
- **Swap Origin**: Use `-` for direct fiat spot buys/sells; specify the source token ticker only when executing `🔄 Swap`.

## Investment Master Data Reference

### Fiat Holding Master Data

- **Holding Platforms (`🏢 Custodian / Venue`)**: `📈 Ajaib RDN`, `🌍 Ajaib Aset Global`, `📱 Pintu Fiat Wallet`
- **Routing Actions (`🛤️ Cash Flow Action`)**: `💳 Deposit`, `🏧 Withdraw`, `📤 Route Out`, `📥 Route In`, `💸 Deploy Cash`, `💵 Back to Cash`, `💸 Receive Dividend`, `🗑️ Friction / Fee`, `⚖️ Adjustment`
- **Holding Instruments (`💵 Fiat Currency`)**: `💵 IDR Cash Holding`, `💵 USD Fiat Holding`

### Fixed Income & Yield Master Data

- **Yield Platforms (`🏦 Platform`)**: `📈 Ajaib Reksadana`
- **Yield Actions (`🪴 Placement Action`)**: `🛒 Subscribe`, `🎯 Redeem`, `🔄 Switch In`, `🔄 Switch Out`, `💸 Receive Coupon`, `⚖️ Adjustment`
- **Yield Instruments (`🧩 Product Name`)**: `💸 RDPU_SUCOR`, `💸 RDPU_PANIN`
- **Yield Strategies (`🎯Strategy`)**: `🛡️ Emergency Reserves`, `🎯 Goal Accumulation`, `📈 Capital Preservation`, `📉 Inflation Hedging`, `⚖️ Strategic Rebalancing`, `🚀 Take Profit / Rebalance`

### Equity & Commodity Master Data

- **Brokers & Custodians (`🏛️ Broker / Custodian`)**: `📈 Ajaib Sekuritas`
- **Equity Actions (`📈 Action`)**: `🛒 Buy`, `🎯 Sell`, `💸 Receive Dividend`, `✂️ Stock Split`, `🪂 Rights Issue`, `⚖️ Adjustment`
- **Equity Tickers (`💼 Instrument Ticker`)**: `💼 BBCA`, `💼 BMRI`, `💼 BBRI`
- **Equity Strategies (`♟️ Allocation Strategy`)**: `🔄 Dollar Cost Averaging`, `📉 Mean Reversion`, `🚀 Profit Realization`, `😱 Stop Loss Execution`, `⚖️ Strategic Rebalancing`, `📈 Swing Trading`, `🏢 Value Investing`, `🛡️ Safe Haven / Hedging`, `💸 Dividend Yielding`

### Crypto Asset Master Data

- **Crypto Networks / Wallets (`🌐 Network / Wallet`)**: `📱 Pintu Exchange`, `📈 Ajaib Crypto`, `🦊 Metamask ERC20`, `🦊 Metamask BEP20`, `🦁 Brave Wallet`
- **Crypto Actions (`⚡ On-Chain Action`)**: `🛒 Buy`, `🎯 Sell`, `🔄 Swap`, `📤 Send`, `📥 Receive`, `🪂 Airdrop Claim`, `🔐 Stake`, `🔓 Unstake`, `💸 Claim Yield`, `⚖️ Adjustment`
- **Crypto Tickers (`🪙 Asset Ticker`)**: `🟠 BTC`, `🔷 ETH`, `🟡 BNB`, `💲 USDT`, `🪙 PAXG`, `👻 PENGU`, `🧠 TAO`, `🌌 NEAR`, `🟩 KASPA`, `🟣 SOL`, `⚡ RENDER`, `🌊 ONDO`, `💧 SUI`, `💧 HYPE`, `🔗 LINK`
- **Crypto Strategies (`🧠 Capital Strategy`)**: `🔄 Dollar Cost Averaging`, `📉 Mean Reversion`, `🎲 High-Beta Speculation`, `🏃 Momentum Chasing`, `😱 Risk-Off Liquidation`, `⚖️ Strategic Rebalancing`, `💰 Capital Preservation`, `🚀 Profit Realization`, `📚 Market Exploration`, `🎁 Philanthropy`
