# Finance

Expense tracking and personal finance management.

See the [roadmap](./ROADMAP.md) for what is done and what is left.

| Project | Status |
|---|---|
| [`mobile/`](./mobile) | First version, without sync |
| `desktop/` | Not started |

## What it does

- **Accounts**, each with a type, one currency and an opening balance. Credit cards and debts show what is owed; they are paid with expenses. A credit card can have a limit, to see the credit available, and a closing day. Amounts in different currencies are never added up and there are no exchange rates.
- **Balance adjustments**: enter what an account really has, or what is really owed, and the difference is recorded, for what was forgotten.
- **Transactions**: expenses, income and transfers between accounts with money. An expense can pay a credit card or a debt. A transfer between currencies stores both amounts.
- **Categories** for expenses and income.
- **Recurring transactions**, every week, month or year. They can be edited and stopped without changing the transactions already created.
- **Budgets**: a limit for the expenses assigned to it, with a category and currency, for any days, such as each half of the month, that can repeat every month, with an alert when a new expense exceeds it.
- **Pay periods**: the money available for some days, such as each half-month pay, and what is left after the expenses planned with budgets.
- **Payment dates**: what to pay on a day, such as the rent, or on any of several days, such as a credit card, once or every month, with reminders on the phone.
- **Expense reminder**: a notification every 15 minutes, during the hours that the user chooses, to add what was spent.
- **Summary**: income, expenses, and expenses by category, of each half of the month, a month or any dates.
- **Backup**: save all the data in a file and restore it, also from the first page of a new phone.

## Data model

Both projects must follow this model so that they can sync later.

| Table | Content |
|---|---|
| `accounts` | Name, type (`cash`, `checking`, `savings`, `investment`, `credit_card`, `debt` or `other`), currency, opening balance and, optionally in credit cards, limit and closing day |
| `categories` | Name and type (`expense` or `income`) |
| `transactions` | Type, account, amount, date and note, plus a category and, optionally in expenses, a budget and the debt it pays with the amount taken off it, or a destination |
| `budgets` | Optional label, category, currency, limit, first and last day, and whether it repeats every month |
| `pay_periods` | Currency, amount, first and last day, and whether it repeats every month |
| `payments` | Name, first and last day to pay, whether it repeats every month, and days before the last one to remind |
| `paid_payments` | Payment, month already paid and, if it was recorded, its transaction |
| `recurring_transactions` | Transaction to repeat, frequency, first date and occurrences already created |
| `schema_migrations` | Versions of the schema already applied |

Rules:

- **Money** is stored as an integer number of minor units (cents) and calculated with `decimal.js` on mobile and `BigDecimal` on desktop, never with floating point. The decimals of each currency follow ISO 4217 and are listed in the app: the ones of the platform differ between devices.
- **Dates** are calendar days (`YYYY-MM-DD`) without time zone.
- **Ids** are UUIDs created by the app, so records can be created offline ([ADR 0003](../../docs/adr/0003-sync-model.md)).
- **Default categories** have fixed ids, so they are the same on every device.
- **A transfer is one record**, so it can never be half synced.
- **Debts** have a negative balance. Only the screens show it as a positive amount owed.
- **Transfers** are only between accounts with the user's money, never from or to a credit card or a debt.
- **A debt is paid with an expense** from an account with money. If the debt is in another currency, both amounts are stored. The payment counts in the budget chosen for it, like any expense. In the summary, the payment of a loan is an expense, but the one of a credit card is not, because the purchases made with the card already are.
- **Older transfers to debts** are kept and still reduce the debt, and older recurring ones still create transfers. When one is edited, it must become an expense.
- **Available credit** is the limit minus what is owed. A closing day that a month does not have is its last day.
- **Balances** are calculated from the transactions, never stored.
- **A balance adjustment** is an expense or an income of the day it is made, for the difference with the real balance, so it counts in the summary. It has no budget. Its two categories, one of each type, have fixed ids and are created with the first adjustment that needs them: `5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0009` for expenses and `5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c000a` for income.
- **Occurrences** of a recurring transaction are created when the app starts or returns to the foreground, including the missed ones. Their ids are derived from the rule and the occurrence number, so two devices do not duplicate them. A monthly rule that starts on the 31st uses the last day of shorter months.
- **Editing a recurring transaction** changes only the next occurrences. If its frequency or next date changes, it is replaced by one with a new id, so that its occurrences do not get the ids of the ones already created.
- **A repeated budget** covers the same days of each month. Ending on the last day of a month means until the end of every month.
- **A budget label** is only a name, to tell apart budgets of the same category.
- **The budget of an expense is never guessed.** Only the user chooses it, and the app must not choose, suggest or deduce it from the category or from other expenses. An expense counts only in its budget, while its date is in the days of the budget and the currency is the same. Without a budget, it does not count in any.
- **Choosing a budget** also sets the category of the expense. Only the budgets that cover its date in its currency are offered. If a budget is deleted, its expenses are kept without one.
- **The occurrences** of a recurring expense have its budget only on the days that the budget covers.
- **What is left in a pay period** is its money minus the budgets in the same currency with all their days inside it. Budgets that only share some days are shown but not counted.
- **Days to pay** keep their number every month, or use the last day of shorter months. Unlike a budget, ending on April 30 does not become May 31: a reminder one day early is safe, and one day late is not.
- **A paid payment** is identified by the month of its last day, so it stays paid if its days change. Marking it as paid records its transaction in the same step, starting with the values of the last time except the budget; it can also be marked without one, for payments that are already recorded. Undoing it deletes that transaction, but deleting the transaction keeps the payment as paid. Only the last missed time of each payment is shown as overdue.
- **Reminders** are scheduled on the device around 9:00 for the next 12 months, and again when the app opens or a payment changes. They show the name of the payment, never an amount, because they can appear on the lock screen.
- **The expense reminder** is a setting of each device, off at first, so it is not in the data model nor in the backups.
- Accounts and categories in use cannot be deleted, and the currency of an account in use cannot change.

## Backup file

A JSON file in UTF-8 that both projects must read and write in the same way:

```json
{
  "format": "linuxandroidenv.finance.backup",
  "schemaVersion": 10,
  "createdAt": "2026-12-29T15:00:00.000Z",
  "tables": { "accounts": [{ "id": "…", "name": "Wallet", "opening_balance": 10000 }] }
}
```

- `tables` has every table of the data model except `schema_migrations`, with all its columns. Money is in minor units, as in the database.
- Restoring **replaces** all the data, in one transaction: if anything is wrong, nothing changes.
- A backup of an older schema version is accepted, and the columns it lacks get their default value. One of a newer version is rejected.
- The file is **not encrypted**, and the app says so. Encrypting it would need a password, and losing the password would lose the backup.
