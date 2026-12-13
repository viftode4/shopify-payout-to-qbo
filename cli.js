#!/usr/bin/env node
const fs = require('fs'); const { convert } = require('./index');
const f = process.argv[2];
if (!f) { console.error('usage: shopify-payout-to-qbo payout_transactions.csv > journal.csv'); process.exit(2); }
let r;
try {
  r = convert(fs.readFileSync(f, 'utf8'));
} catch (error) {
  console.error('HELD ' + error.message);
  process.exitCode = 1;
  return;
}
process.stdout.write(r.csv);
if (!r.problems.length) console.error(r.payouts + ' payouts converted');
r.problems.forEach(p => console.error('HELD ' + p));
r.reviews.forEach(p => console.error('REVIEW ' + p));
process.exitCode = r.problems.length ? 1 : 0;
