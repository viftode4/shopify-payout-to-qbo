const fs=require('fs'),assert=require('assert');const {convert}=require('../index');
const r=convert(fs.readFileSync(__dirname+'/sample.csv','utf8'));
assert.strictEqual(r.problems.length,0,r.problems.join());console.log(r.csv);
assert(r.csv.includes('Shopify Clearing,125.05'));assert(r.csv.includes('Shopify Fees,4.95'));
assert(r.csv.includes('Shopify Refunds,20.00'));assert(r.csv.includes('Shopify Sales,,150.00'));console.log('ok');
const header='Transaction Date,Payout Date,Payout ID,Amount,Fee,Net,Type\n';
const older='2026-09-30 22:30:00 -0400,2026-10-02,X,10,1,9,charge';
const newer='2026-10-01,2026-10-02,X,20,1,19,charge';
for(const row of [older.replace('10-02','10-03'),older.replace('2026-10-02',''),
    older.replace('10-02','02-30'),older.replace(',X,',',,')]){
  for(const rows of [[row,newer],[newer,row]]){
    const held=convert(header+rows.join('\n'));
    assert(held.problems.length && !held.csv);
  }
}
const both=convert(header+older+'\n'+newer);
assert.deepStrictEqual(both,convert(header+newer+'\n'+older));
assert(both.csv.includes('SHOP-X,2026-10-02,'));
assert.equal(both.reviews.length,1);
assert.equal(convert(header+newer).reviews.length,0);
assert(!convert(header.replace('Payout Date','Other')+older).csv);
assert(!convert(header.replace('Transaction Date','Payout Date')+older).csv);
assert(convert(header+older.replace('2026-09-30','unknown')).reviews.length);
assert(!convert(header.replace('Transaction Date','Payout ID')+older).csv);
const sample=fs.readFileSync(__dirname+'/sample.csv','utf8');
const held = (text, reason) => {
  const result=convert(text);
  assert.strictEqual(result.csv,'');
  assert.match(result.problems.join(' '),reason);
};
held(sample.replace('96.80','96.81').replace('48.25','48.24'), /Record 2.*Record 3/);
for (const value of ['100.00abc','', '100.000', '"100,00"']) held(sample.replace('100.00',value),/numeric/);
held(sample.replace('EUR','USD'),/currency/);
held(sample.replaceAll('125.05','121.05'),/does not offset/);
held(sample.replace('Checkout','Net'),/Repeated column/);
held(sample.replace('charge','charge,x'),/number of columns/);
held(sample.replace('charge,',' ,'),/transaction type/);
held(sample.replace('Checkout','Transaction ID'),/Transaction ID/);
const ids=sample.replace('Order,','Transaction ID,').replace('refund,#1001','refund,#1003');
assert(convert(ids).csv);
held(ids.replace('#1002','#1001'),/Record 3.*Transaction ID/);
assert.throws(()=>convert(''),/No payout/);
assert.throws(()=>convert(sample+'"broken'),/Unclosed/);
assert(convert(header+newer.replace('20,1,19','"1,020.00",1,1019')).csv);
const vm=require('node:vm');
const inline=fs.readFileSync(__dirname+'/../index.html','utf8').split('<script>')[1].split('const $ =')[0];
assert.equal(vm.runInNewContext(inline+';convert').toString(),convert.toString());
