# shopify-payout-to-qbo

Turns the Shopify **payout transactions** CSV (Finances > Payouts > Export) into one balanced journal entry per payout, in the column layout QuickBooks Online's journal entry import expects. Bank gets the net, fees go to an expense account, refunds and sales are split out, and any payout that does not balance is reported instead of silently imported.

    npx shopify-payout-to-qbo payout_transactions.csv > journal.csv

Account names default to `Shopify Clearing`, `Shopify Sales`, `Shopify Fees`, `Shopify Refunds`, `Shopify Adjustments`; rename them to your chart of accounts (or pass them as options to `convert()`).

Why it exists: syncs between Shopify and QuickBooks commonly drop or double-count orders around refunds and fees, and the payout total no longer matches the bank. A per-payout journal is the plain way to make the books match. Background and a worked missing-order example: https://iftodo.ai/fix/shopify-not-syncing-with-quickbooks

Not tested against a live QuickBooks company yet: `npm test` checks that debits equal credits on a sample. If your import is rejected, open an issue with the error text (remove customer data).

MIT. Made by SLIME.
