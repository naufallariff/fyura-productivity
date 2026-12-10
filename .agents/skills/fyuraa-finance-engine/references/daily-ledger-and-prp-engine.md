# Daily Ledger & PRP Core Engine V5.5 Reference

Complete operational specification for **`🗄️ All Records`**, **`⚡ Quick Entry`**, **`⚖️ Reconciliation & Audit`**, and **`💡 Cheat Sheet`** in the **Fyuraa Finance** system.

---

## 1. 13-Column Schema (`🗄️ All Records`)

Every row generated for `🗄️ All Records` MUST strictly follow this exact 13-column order separated by tabs (`TSV`):

| Col # | Header | Format / Rule | Example |
| :---: | :--- | :--- | :--- |
| 1 | `🔑 ID` | `0x` + 12 random lowercase hex chars (`0-9`, `a-f`). Unique per row. | `0x83f72af61446` |
| 2 | `⏰ Timestamp` | `DD/MM/YYYY HH:mm` (24-hour format). Sorted chronologically. | `22/11/2026 19:30` |
| 3 | `📅 Date` | `DD/MM/YYYY` matching Timestamp date. | `22/11/2026` |
| 4 | `🌙 Month` | Full Indonesian month name (`Januari` .. `Desember`). | `November` |
| 5 | `📆 Year` | 4-digit year. | `2026` |
| 6 | `✨ Type` | Exact emoji-prefixed Flow Type from Core Master Data. | `🔴 Spending` |
| 7 | `💳 Wallet` | Exact emoji-prefixed Account from Core Master Data. | `💸 Gopay` |
| 8 | `🏷️ Category` | Exact emoji-prefixed Category from Core Master Data. | `🍔 Food & Beverage` |
| 9 | `🧠 Label` | Exact emoji-prefixed Economic Tag from Core Master Data. | `✨ Elastic (Lifestyle)` |
| 10 | `💰 Amount` | Always positive Rupiah (`Rp 50.000`). Never negative. | `Rp 33.800` |
| 11 | `🧮 Flow` | Signed Rupiah (`-Rp 50.000` for outflows, `Rp 50.000` for inflows). | `-Rp 33.800` |
| 12 | `👤 Counterparty` | Standardized merchant, bank, platform, or person name. | `Indomaret` |
| 13 | `📝 Notes` | Concise, clear transaction description (lowercase/sentence). | `beli jajanan di indomaret` |

### Indonesian Month Reference (`🌙 Month`)
`Januari`, `Februari`, `Maret`, `April`, `Mei`, `Juni`, `Juli`, `Agustus`, `September`, `Oktober`, `November`, `Desember`

---

## 2. PRP Core Engine V5.5 (`⚡ Quick Entry` Execution Logic)

The `⚡ Quick Entry` form uses two input columns:
- **Left Column**: `F10` Value Date, `F12` Flow Type, `F14` Main Wallet / Account, `F16` Category Cost, `F19` Amount (Rp).
- **Right Column**: `I10` Vendor / Counterparty, `I12` Description / Note, `I14` Label Economic, `I16` Dynamic Destination / Source Wallet (appears for double-entry types).

### Step-by-Step Engine Rules (`recordTransaction()`)
1. **Input Sanitization (`parseNumberSafe`)**: Strips Indonesian thousand separators (`.`) and normalizes decimal commas (`,`) into positive float values (`Math.abs`).
2. **Single-Entry Routing (`🟢 Income` & `🔴 Spending`)**:
   - Appends **1 row** to `🗄️ All Records`.
   - If `✨ Type` contains `Spending` or `Pay`, `🧮 Flow = -amount`; otherwise `🧮 Flow = +amount`.
3. **Double-Entry Routing (`Transfer`, `Lend`, `Collect Debt`, `Borrow`, `Pay Debt`)**:
   - Appends **2 paired rows** with identical `💰 Amount`, identical `⏰ Timestamp`, and **two distinct random `🔑 ID`s**:
     - **Row 1 (Source / Outflow)**: `🧮 Flow = -amount` on `sourceWallet`.
     - **Row 2 (Destination / Inflow)**: `🧮 Flow = +amount` on `destWallet`.

### Double-Entry Routing Matrix

| User Action | Row 1 (`-Amount` Outflow) | Row 2 (`+Amount` Inflow) | Default Category (`🏷️`) | Default Label (`🧠`) |
| :--- | :--- | :--- | :--- | :--- |
| **Transfer Out** (`Main -> Dest`) | `🔁 Transfer Out` on `Main Wallet` (`-`) | `🔁 Transfer In` on `Dest Wallet` (`+`) | `🔁 Internal Transaction` | `🏁 Balancing & Neutral` |
| **Transfer In** (`Source -> Main`) | `🔁 Transfer Out` on `Source Wallet` (`-`) | `🔁 Transfer In` on `Main Wallet` (`+`) | `🔁 Internal Transaction` | `🏁 Balancing & Neutral` |
| **Lend** (Talangin Teman) | `🤝 Lend` on `Paying Wallet` (`-`) | `🤝 Lend` on `🤝 Receivable Acc` (`+`) | `🤝 Lend & Receive` | `⏳ Receivable / Debt` |
| **Collect Debt** (Terima Piutang) | `🔙 Collect Debt` on `🤝 Receivable Acc` (`-`) | `🔙 Collect Debt` on `Receiving Wallet` (`+`) | `🤝 Lend & Receive` | `⏳ Receivable / Debt` |
| **Borrow** (Pinjam Kas) | `💳 Borrow` on `🚨 Payable Acc` (`-`) | `💳 Borrow` on `Receiving Wallet` (`+`) | `🤝 Lend & Receive` | `⏳ Receivable / Debt` |
| **Pay Debt** (Bayar Hutang/Paylater) | `💸 Pay Debt` on `Paying Wallet` (`-`) | `💸 Pay Debt` on `🚨 Payable Acc` (`+`) | `💳 Debt Payment` | `🏁 Balancing & Neutral` |

---

## 3. Cheat Sheet Double-Entry Scenarios

### Scenario A: Talangin Teman (Receivables / Piutang)
- **Stage 1 — Pay upfront for friend**:
  - Row 1: `🤝 Lend` | Paying Wallet (e.g., `💸 Gopay`) | `-Amount` (Liquid cash decreases).
  - Row 2: `🤝 Lend` | `🤝 Receivable Acc` | `+Amount` (Receivable claim asset increases).
- **Stage 2 — Friend repays**:
  - Row 1: `🔙 Collect Debt` | Receiving Wallet (e.g., `🏦 BCA`) | `+Amount` (Liquid cash increases).
  - Row 2: `🔙 Collect Debt` | `🤝 Receivable Acc` | `-Amount` (Receivable balance returns to 0).

### Scenario B: Pinjam Uang Kas (Cash Loan / Hutang)
- **Stage 1 — Receive borrowed cash**:
  - Row 1: `💳 Borrow` | Receiving Wallet (e.g., `💵 Cash on Hand`) | `+Amount` (Liquid cash increases).
  - Row 2: `💳 Borrow` | `🚨 Payable Acc` | `-Amount` (Liability balance recorded as negative).
- **Stage 2 — Repay loan**:
  - Row 1: `💸 Pay Debt` | Paying Wallet (e.g., `🛍️ ShopePay`) | `-Amount` (Liquid cash decreases).
  - Row 2: `💸 Pay Debt` | `🚨 Payable Acc` | `+Amount` (Liability balance neutralized back to 0).

### Scenario C: Transaksi Paylater / Credit Card
- **Stage 1 — Purchase using Paylater**:
  - Single-entry `🔴 Spending` on `🚨 Payable Acc` with `-Amount` (Liability increases; physical wallets untouched).
- **Stage 2 — Pay monthly Paylater bill**:
  - Row 1: `💸 Pay Debt` | `🏦 BCA` | `-Amount` (Bank balance decreases).
  - Row 2: `💸 Pay Debt` | `🚨 Payable Acc` | `+Amount` (Paylater debt neutralized back to 0).

### Scenario D: Setelmen Silang (Triangular Net-Off)
When cancelling out an existing receivable against an existing debt without physical cash movement:
- Row 1: `🔙 Collect Debt` | `🤝 Receivable Acc` | `-Amount` (Clears receivable asset).
- Row 2: `💸 Pay Debt` | `🚨 Payable Acc` | `+Amount` (Clears payable liability).

---

## 4. Mandatory Input-Splitting & Audit Rules

1. **Transaction Fees & Bank Admin Costs**:
   - Never bundle transfer fees, top-up fees, or monthly bank admin fees into the primary transaction amount.
   - Split fees into a dedicated row: `🔴 Spending` | `💸 Fees & Admin` | `🗑️ Waste (Sunk Cost)`.
   - Record bank interest or cashback income as: `🟢 Income` | `💸 Passive Income` | `🌱 Passive / Side Inc`.
2. **Multi-Category Receipts**:
   - Split mixed shopping receipts (e.g., staple groceries vs. snacks/toiletries) into separate rows matching each item's exact `🏷️ Category` and `🧠 Label`.
3. **Investment Deposit & Withdrawal Bridge (`🏦 BCA` <-> `🔐 Asset Vault`)**:
   - **Deposit to Broker/Exchange**: Double-entry `🔁 Transfer Out` (`🏦 BCA`, `-Amount`) and `🔁 Transfer In` (`🔐 Asset Vault`, `+Amount`) with Category `🔁 Internal Transaction` and Label `📈 Capital (Investment)`.
   - **Withdraw from Broker/Exchange**:
     - `🔐 Asset Vault` tracks net principal only and **must never go negative**.
     - **Principal Return**: Double-entry `🔁 Transfer Out` (`🔐 Asset Vault`, `-Principal`) and `🔁 Transfer In` (`🏦 BCA`, `+Principal`) with `🔁 Internal Transaction` and `🏁 Balancing & Neutral`.
     - **Realized Profit (above principal)**: Single-entry `🟢 Income` on `🏦 BCA` (`+Gain`) with `📉 Investment Realized` and `💱 Capital Gain/Loss`.
4. **Reconciliation Scratchpad Conversion (`⚖️ Reconciliation & Audit`)**:
   - When converting unrecorded scratchpad items to close wallet discrepancies (`System Balance` vs `Actual App/Cash Balance`), verify that the sum of generated `🧮 Flow` rows per wallet equals the exact discrepancy gap (`Actual - System`).

---

## 5. Core Master Data Reference (Exact Emoji Strings)

### Accounts (`💳 Wallet`) & Liquidity Tiers
- **💧 Liquid Operational Assets (Included in Net Operational Cash)**:
  - `💵 Cash on Hand`
  - `🏦 BCA`
  - `💸 Gopay`
  - `🛍️ ShopePay`
  - `💰 DANA`
- **🎫 Closed-Loop Transit Asset (Excluded from Net Operational Cash)**:
  - `🎫 E-money`
- **🤝 / ⏳ Debt & Receivable Clearing Accounts**:
  - `🤝 Receivable Acc`
  - `🚨 Payable Acc`
- **🔐 Investment Capital Bridge**:
  - `🔐 Asset Vault`

### Flow Types (`✨ Type`)
- `🟢 Income`
- `🔴 Spending`
- `🔁 Transfer In`
- `🔁 Transfer Out`
- `🤝 Lend`
- `🔙 Collect Debt`
- `💳 Borrow`
- `💸 Pay Debt`

### Categories (`🏷️ Category`)
- **Expenses**: `🍔 Food & Beverage`, `⛽ Transport & Travel`, `🎡 Entertainment & Fun`, `💄 Personal & Care`, `💊 Health & Medical`, `🛍️ Shopping & Fashion`, `💻 Hardware`, `📡 Digital Subs & Data`, `🏠 Living Cost & Utils`, `🎓 Education & Self-Dev`, `❤️ Social & Giving`, `🔧 Service & Maintenance`, `📋 Administration`, `💸 Fees & Admin`
- **Income**: `💰 Salary / Wages`, `💵 Business Revenue`, `🎁 Gift / Bonus`, `💸 Passive Income`, `📉 Investment Realized`
- **Capital, Goals & Clearing**: `📈 Investment`, `🎯 Saving to Goals`, `🤝 Lend & Receive`, `💳 Debt Payment`, `🔁 Internal Transaction`, `⚖️ Adjustment / Refund`, `❓ Uncategorized`

### Economic Labels (`🧠 Label`)
- `🔒 Inelastic (Survival)` — Essential non-negotiable living costs (rent/utilities, staple meals, fuel, health, family support).
- `✨ Elastic (Lifestyle)` — Discretionary spending (snacks, cafes, food delivery treats, entertainment, fashion).
- `🗑️ Waste (Sunk Cost)` — Pure friction losses (admin fees, transfer fees, late penalties, unused items).
- `🔨 Active Income` — Direct labor/service compensation.
- `🌱 Passive / Side Inc` — Bank interest, dividends, cashback, side yields.
- `📈 Capital (Investment)` — Principal capital moved to `🔐 Asset Vault`.
- `💱 Capital Gain/Loss` — Realized net profit or loss upon investment liquidation.
- `⏳ Receivable / Debt` — Temporary lending/borrowing movements.
- `🎯 Goal Allocation` — Earmarked savings toward `🎯 Financial Goals`.
- `🏁 Balancing & Neutral` — Internal wallet transfers and debt repayments.
