#!/usr/bin/env node
const fs = require('fs'); const { convert } = require('./index');
const f = process.argv[2];
if (!f) { console.error('usage: shopify-payout-to-qbo payout_transactions.csv > journal.csv'); process.exit(2); }
const r = convert(fs.readFileSync(f, 'utf8'));
process.stdout.write(r.csv);
console.error(`${r.payouts} payouts converted`); r.problems.forEach(p => console.error('UNBALANCED ' + p));
process.exit(r.problems.length ? 1 : 0);
