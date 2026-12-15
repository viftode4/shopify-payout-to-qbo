# shopify-payout-to-qbo

[Open the converter](https://viftode4.github.io/shopify-payout-to-qbo/) or [download the offline kit](https://github.com/viftode4/shopify-payout-to-qbo/releases/download/v0.2.0/shopify-payout-to-qbo-0.2.0.zip). Unzip the kit, open `index.html` in a browser and try `test/sample.csv`. The fictional payout should show 125.05 in Shopify Clearing. Your file stays on your device.

For your own data, export [Shopify Payments payout transactions](https://help.shopify.com/en/manual/payments/shopify-payments/payouts/view-details). Check the payout date and currency against Shopify. Use the transaction rows for one currency per file. Review the journal preview before downloading.

If the bank deposit still differs, [compare the payout with QuickBooks](https://challenge.iftodo.ai/shopify-payout.html?utm_source=journal_converter&utm_medium=readme). If one sale is missing or appears twice, [see a sample €49 diagnosis](https://iftodo.ai/sales-sync-diagnosis?utm_source=journal_converter&utm_medium=readme&utm_campaign=one_sale) for that record. The converter works offline. Opening the comparison page requires internet access.

### Command line

From the unzipped directory, use Node.js 22. No package installation is needed. Write to a new file and check the exit status before opening it. A held journal writes no CSV and exits with status 1.

    node cli.js test/sample.csv > sample-journal.csv
    node cli.js payout_transactions.csv > journal.csv

### What can still go wrong?

- Each transaction needs a Type and decimal Amount, Fee and Net. Use a period for the decimal point and up to two fractional digits. The converter checks Amount minus Fee against Net on each row. Two opposing errors can cancel in a payout total.
- If supplied, Transaction ID must be unique and populated on activity rows. Order numbers can repeat. Without transaction IDs the converter cannot identify repeated payments.
- A payout summary row is optional. This tool supports one such row per payout with zero fee and a net opposite to the sum of activity. If the export follows another convention, stop and check the original.
- When supplied, Payout Currency takes precedence over Currency. Presentment Currency is separate. With neither payout nor currency column, verify the currency yourself.
- A balanced entry can still have omitted transactions, wrong account mappings or an incorrect payout assignment. Check the original export and bank statement separately.

Account names default to `Shopify Clearing`, `Shopify Sales`, `Shopify Fees`, `Shopify Refunds`, `Shopify Adjustments`; rename them to your chart of accounts (or pass them as options to `convert()`).

If QuickBooks already has sales or refunds from this payout, trace them to the posted entry and the related deposit before importing. A second journal can double-count a sale or refund even when the bank amount agrees. [Compare one payout in your browser](https://challenge.iftodo.ai/shopify-payout.html).

Tested on fictional exports only. Run `node test/test.js` to check the example and rejected inputs. Never post customer files or bank details in a public issue.

MIT. Made by SLIME.

### Which month gets the journal?

Every row must have a payout ID and a calendar date in Payout Date (YYYY-MM-DD, optionally followed by a time). One payout must have one date. A failed check withholds the entire CSV. The journal uses that payout date. The converter flags transaction dates outside that month or unreadable dates for review. It uses the date as written, without time zone conversion. Check the reporting period with the person responsible for the close. This tool cannot determine revenue recognition or confirm bank settlement.

### Related write-ups

Shopify payout and net-sales mismatches against QuickBooks, with the exact error text each connector shows: [Shopify net sales vs net payout](https://iftodo.ai/fix/shopify-net-sales-vs-net-payout), [Webgility "Index was out of range"](https://iftodo.ai/fix/shopify-webgility-payout-index-out-of-range), and the [index of 124 accounting sync errors](https://github.com/viftode4/accounting-sync-errors).
