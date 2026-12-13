# shopify-payout-to-qbo

Converts the Shopify **payout transactions** CSV (Finances > Payouts > Export) into journal entries in the QuickBooks Online import layout. [Open the browser converter](https://viftode4.github.io/shopify-payout-to-qbo/) to preview and download the journal locally. The browser holds the download if it finds an unbalanced entry. The CLI reports those entries on standard error and exits with status 1. Only use its output after a successful exit.

    npx shopify-payout-to-qbo payout_transactions.csv > journal.csv

Account names default to `Shopify Clearing`, `Shopify Sales`, `Shopify Fees`, `Shopify Refunds`, `Shopify Adjustments`; rename them to your chart of accounts (or pass them as options to `convert()`).

If QuickBooks already has sales or refunds from this payout, trace them to the posted entry and the related deposit before importing. A second journal can double-count a sale or refund even when the bank amount agrees. [Compare one payout in your browser](https://iftodo.ai/tools/shopify-payout-vs-quickbooks).

Not tested against a live QuickBooks company yet: `npm test` checks that debits equal credits on a sample. If your import is rejected, open an issue with the error text (remove customer data).

MIT. Made by SLIME.

### Which month gets the journal?

Every row must have a payout ID and a calendar date in Payout Date (YYYY-MM-DD, optionally followed by a time). One payout must have one date. A failed check withholds the entire CSV. The journal uses that payout date. The converter flags transaction dates outside that month or unreadable dates for review. It uses the date as written, without time zone conversion. Check the reporting period with the person responsible for the close. This tool cannot determine revenue recognition or confirm bank settlement.
