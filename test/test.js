const fs=require('fs'),assert=require('assert');const {convert}=require('../index');
const r=convert(fs.readFileSync(__dirname+'/sample.csv','utf8'));
assert.strictEqual(r.problems.length,0,r.problems.join());console.log(r.csv);
assert(r.csv.includes('Shopify Clearing,125.05'));assert(r.csv.includes('Shopify Fees,4.95'));
assert(r.csv.includes('Shopify Refunds,20.00'));assert(r.csv.includes('Shopify Sales,,150.00'));console.log('ok');
