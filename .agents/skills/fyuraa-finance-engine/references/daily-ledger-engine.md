# Daily Ledger Engine (`🗄️ All Records` & `⚡ Quick Entry`)

Detailed bookkeeping protocol for **`🗄️ All Records`** and **`⚡ Quick Entry`** in **Fyuraa Personal Finance**, implementing the **PRP Core Engine V5.5** algorithm and **`💡 Cheat Sheet`** double-entry accounting rules.

## 13-Column Schema (`🗄️ All Records`)

Every output row must strictly follow this exact 13-column order separated by tabs (`TSV`):

`🔑 ID` | `⏰ Timestamp` | `📅 Date` | `🌙 Month` | `📆 Year` | `✨ Type` | `💳 Wallet` | `🏷️ Category` | `🧠 Label` | `💰 Amount` | `🧮 Flow` | `👤 Counterparty` | `📝 Notes`

### Column Formatting & Validation Rules

1. **`🔑 ID`**: Starts with `0x` followed by **12 random lowercase hexadecimal characters** (`0-9`, `a-f`), e.g., `0x83f72af61446`. Generate a distinct ID per row; never reuse IDs across paired double-entry rows or use sequential/date-based patterns.
2. **`⏰ Timestamp` & `📅 Date`**: `DD/MM/YYYY HH:mm` for `⏰ Timestamp` and `DD/MM/YYYY` for `📅 Date`. Always sort rows chronologically.
3. **`🌙 Month` & `📆 Year`**: Full Indonesian month name (`Januari`, `Februari`, `Maret`, `April`, `Mei`, `Juni`, `Juli`, `Agustus`, `September`, `Oktober`, `November`, `Desember`) and 4-digit year (`2026`).
4. **`✨ Type`, `💳 Wallet`, `🏷️ Category`, `🧠 Label`**: Must match exact emoji-prefixed strings in `references/master-data-dictionary.md`.
5. **`💰 Amount` vs. `🧮 Flow`**:
   - `💰 Amount` is always positive (`Rp 50.000`).
   - `🧮 Flow` carries `-` (`-Rp 50.000`) when funds/assets decrease and positive (`Rp 50.000`) when funds/assets increase.
6. **`👤 Counterparty`**: Standardize vendor/person names consistently (e.g., `Indomaret`, `Bank BCA`, `ATM BCA`, `ShopeePay`, `Ajaib`, `Mama`, `Tukang Bubur`, `SPBU`, `Air Biru`, `IndiHome`).
7. **`📝 Notes`**: Concise, clear description of the transaction context.

## PRP Core Engine V5.5 Logic (`recordTransaction()`)

The `⚡ Quick Entry` sheet (`F10` Value Date, `F12` Flow Type, `F14` Main Wallet, `F16` Category, `F19` Amount, `I10` Counterparty, `I12` Notes, `I14` Economic Label, `I16` Dynamic Wallet) processes entries using these rules:

1. **Input Sanitization (`parseNumberSafe`)**: Strips Indonesian thousand dots (`.`) and normalizes decimal commas (`,`) into positive absolute numbers (`Math.abs`).
2. **Single-Entry Routing (`🟢 Income` & `🔴 Spending`)**:
   - Appends **1 row** to `🗄️ All Records`.
   - If `✨ Type` contains `Spending` or `Pay`, `🧮 Flow = -amount`; otherwise `🧮 Flow = +amount`.
3. **Double-Entry Routing (`Transfer`, `Lend`, `Collect Debt`, `Borrow`, `Pay Debt`)**:
   - Appends **2 rows** with identical `💰 Amount`, matching `⏰ Timestamp`, and **distinct random `🔑 ID`s**:
     - **Row 1 (Source / Outflow)**: `🧮 Flow = -amount` on `sourceWallet`.
     - **Row 2 (Destination / Inflow)**: `🧮 Flow = +amount` on `destWallet`.
   - **Routing Matrix**:
     - `🔁 Transfer Out`: `sourceWallet = Main Wallet`, `destWallet = Dynamic Wallet`, Category = `🔁 Internal Transaction`, Label = `🏁 Balancing & Neutral`.
     - `🔁 Transfer In`: `sourceWallet = Dynamic Wallet`, `destWallet = Main Wallet`, Category = `🔁 Internal Transaction`, Label = `🏁 Balancing & Neutral`.
     - `🤝 Lend`: `sourceWallet = Main Wallet` (`-`), `destWallet = Dynamic Wallet` (default `🤝 Receivable Acc`) (`+`), Category = `🤝 Lend & Receive`, Label = `⏳ Receivable / Debt`.
     - `🔙 Collect Debt`: `sourceWallet = Dynamic Wallet` (default `🤝 Receivable Acc`) (`-`), `destWallet = Main Wallet` (`+`), Category = `🤝 Lend & Receive`, Label = `⏳ Receivable / Debt`.
     - `💳 Borrow`: `sourceWallet = Dynamic Wallet` (default `🚨 Payable Acc`) (`-`), `destWallet = Main Wallet` (`+`), Category = `🤝 Lend & Receive`, Label = `⏳ Receivable / Debt`.
     - `💸 Pay Debt`: `sourceWallet = Main Wallet` (`-`), `destWallet = Dynamic Wallet` (default `🚨 Payable Acc`) (`+`), Category = `💳 Debt Payment`, Label = `🏁 Balancing & Neutral`.

## Cheat Sheet Double-Entry Scenarios (`💡 Cheat Sheet`)

### Scenario A: Talangin Teman (Receivables / Piutang)

- **Stage 1 (Pay upfront for friend)**:
  - Row 1: `🤝 Lend` | Paying Wallet (e.g., `💸 Gopay`) | `🤝 Lend & Receive` | `⏳ Receivable / Debt` | `-Amount` (Cash decreases).
  - Row 2: `🤝 Lend` | `🤝 Receivable Acc` | `🤝 Lend & Receive` | `⏳ Receivable / Debt` | `+Amount` (Receivable asset increases).
- **Stage 2 (Friend repays)**:
  - Row 1: `🔙 Collect Debt` | Receiving Wallet (e.g., `🏦 BCA`) | `🤝 Lend & Receive` | `⏳ Receivable / Debt` | `+Amount` (Cash increases).
  - Row 2: `🔙 Collect Debt` | `🤝 Receivable Acc` | `🤝 Lend & Receive` | `⏳ Receivable / Debt` | `-Amount` (Receivable balance returns to 0).

### Scenario B: Pinjam Uang Kas (Cash Loan / Hutang)

- **Stage 1 (Receive borrowed cash)**:
  - Row 1: `💳 Borrow` | Receiving Wallet (e.g., `💵 Cash on Hand`) | `🤝 Lend & Receive` | `⏳ Receivable / Debt` | `+Amount` (Liquid cash increases).
  - Row 2: `💳 Borrow` | `🚨 Payable Acc` | `🤝 Lend & Receive` | `⏳ Receivable / Debt` | `-Amount` (Liability recorded as negative balance).
- **Stage 2 (Repay loan)**:
  - Row 1: `💸 Pay Debt` | Paying Wallet (e.g., `🛍️ ShopePay`) | `💳 Debt Payment` | `🏁 Balancing & Neutral` | `-Amount` (Cash decreases).
  - Row 2: `💸 Pay Debt` | `🚨 Payable Acc` | `💳 Debt Payment` | `🏁 Balancing & Neutral` | `+Amount` (Liability neutralized back to 0).

### Scenario C: Transaksi Paylater / Credit Card

- **Stage 1 (Purchase using Paylater)**:
  - Single-entry `🔴 Spending` on `🚨 Payable Acc` with `-Amount` (Liability increases; physical wallets unaffected).
- **Stage 2 (Pay monthly Paylater bill)**:
  - Row 1: `💸 Pay Debt` | `🏦 BCA` | `💳 Debt Payment` | `🏁 Balancing & Neutral` | `-Amount` (Bank balance decreases).
  - Row 2: `💸 Pay Debt` | `🚨 Payable Acc` | `💳 Debt Payment` | `🏁 Balancing & Neutral` | `+Amount` (Paylater debt neutralized back to 0).

### Scenario D: Setelmen Silang (Triangular Net-Off)

When cancelling out an existing receivable against an existing debt without physical cash movement:

- Row 1: `🔙 Collect Debt` | `🤝 Receivable Acc` | `🤝 Lend & Receive` | `⏳ Receivable / Debt` | `-Amount` (Clears receivable asset).
- Row 2: `💸 Pay Debt` | `🚨 Payable Acc` | `💳 Debt Payment` | `🏁 Balancing & Neutral` | `+Amount` (Clears payable liability).

## Mandatory Input Splitting Rules

1. **Transaction Fees & Bank Admin Costs**: Never bundle transfer fees, e-wallet top-up fees, or bank monthly admin charges into the main transaction amount. Split fees into a separate row: `🔴 Spending` | `💸 Fees & Admin` | `🗑️ Waste (Sunk Cost)`. (Note: Bank interest is `🟢 Income` | `💸 Passive Income` | `🌱 Passive / Side Inc`).
2. **Multi-Category Receipts**: Split mixed receipts (e.g., groceries/water vs. snacks vs. medicine) into separate rows matching each item's exact `🏷️ Category` and `🧠 Label`.
3. **Investment Deposit & Withdrawal Bridging (`🏦 BCA` <-> `🔐 Asset Vault`)**:
   - **Deposit to Investment Platform**: Double-entry `🔁 Transfer Out` (`🏦 BCA`, `-Amount`) and `🔁 Transfer In` (`🔐 Asset Vault`, `+Amount`) with `🔁 Internal Transaction` and `🏁 Balancing & Neutral` (or `📈 Capital (Investment)` when tagging capital deployment).
   - **Withdrawal from Investment Platform (Principal vs. Capital Gain)**:
     - `🔐 Asset Vault` can only release up to the actual principal capital stored inside it (never allow `🔐 Asset Vault` to go negative).
     - Split any redemption above principal into:
       - **Principal Return**: Double-entry `🔁 Transfer Out` (`🔐 Asset Vault`, `-Principal`) and `🔁 Transfer In` (`🏦 BCA`, `+Principal`) with `🔁 Internal Transaction` and `🏁 Balancing & Neutral`.
       - **Realized Profit**: Single-entry `🟢 Income` on `🏦 BCA` (`+Gain`) with `📉 Investment Realized` and `💱 Capital Gain/Loss`.

## Worked TSV Example (Investment Redemption Split)

```tsv
0x9a1c4e7b2d8f	29/10/2026 11:00	29/10/2026	Oktober	2026	🔁 Transfer Out	🔐 Asset Vault	🔁 Internal Transaction	🏁 Balancing & Neutral	Rp 11.500.000	-Rp 11.500.000	BCA	Withdraw pokok RDPU dari Ajaib ke BCA
0x4f8b2d6e1a9c	29/10/2026 11:00	29/10/2026	Oktober	2026	🔁 Transfer In	🏦 BCA	🔁 Internal Transaction	🏁 Balancing & Neutral	Rp 11.500.000	Rp 11.500.000	Ajaib	Withdraw pokok RDPU dari Ajaib
0x7c3e9a1d5b2f	29/10/2026 11:00	29/10/2026	Oktober	2026	🟢 Income	🏦 BCA	📉 Investment Realized	💱 Capital Gain/Loss	Rp 387.567	Rp 387.567	Ajaib	Realisasi keuntungan (Capital Gain) RDPU Ajaib
```

## Gotchas

- **Consistent Flow Type on Double-Entry Debt/Receivable Rows**: Both rows of a `🤝 Lend` pair use `🤝 Lend` as `✨ Type` (differentiated by `-amount` on the cash wallet and `+amount` on `🤝 Receivable Acc`). The same applies to `🔙 Collect Debt`, `💳 Borrow`, and `💸 Pay Debt`.
- **Legacy Category Replacement**: Older records used `🏦 Financial Fee & Interest`; always use `💸 Fees & Admin` (for admin expenses) and `💸 Passive Income` (for bank interest) per current `⚙️ Master Data`.
