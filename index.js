'use strict';
// Shopify payout transactions CSV -> QuickBooks Online journal entry import CSV. No dependencies.
function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const cents = (s) => Math.round(parseFloat(String(s || '0').replace(/[^0-9.\-]/g, '') || '0') * 100);
const fmt = (n) => (n / 100).toFixed(2);
const csvq = (s) => /[",\n]/.test(s) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s);

function convert(csvText, opts = {}) {
  const a = Object.assign({ bank: 'Shopify Clearing', sales: 'Shopify Sales', fees: 'Shopify Fees', refunds: 'Shopify Refunds', other: 'Shopify Adjustments' }, opts);
  const [head, ...rows] = parseCsv(csvText);
  const ix = {}; head.forEach((h, i) => ix[h.trim().toLowerCase()] = i);
  for (const need of ['type', 'amount', 'fee', 'net', 'payout id']) if (!(need in ix)) throw new Error('Missing column: ' + need + ' (is this the payout transactions export?)');
  const g = (r, k) => (r[ix[k]] || '').trim();
  const payouts = new Map();
  for (const r of rows) {
    const pid = g(r, 'payout id') || 'unpaid';
    const p = payouts.get(pid) || { date: g(r, 'payout date') || g(r, 'transaction date'), sales: 0, refunds: 0, other: 0, fee: 0, net: 0 };
    const amt = cents(g(r, 'amount')), fee = cents(g(r, 'fee')), net = cents(g(r, 'net'));
    const t = g(r, 'type').toLowerCase();
    if (t === 'payout') { p.net += 0; payouts.set(pid, p); continue; } // the payout line itself mirrors the net
    if (t === 'charge') p.sales += amt; else if (t === 'refund') p.refunds += amt; else p.other += amt;
    p.fee += fee; p.net += net; payouts.set(pid, p);
  }
  const out = ['*JournalNo,*JournalDate,*AccountName,Debits,Credits,Description,Name'];
  const problems = [];
  for (const [pid, p] of payouts) {
    const d = (p.date || '').slice(0, 10), no = 'SHOP-' + pid, desc = 'Shopify payout ' + pid;
    const debit = (acct, c) => c > 0 && out.push([no, d, acct, fmt(c), '', desc, ''].map(csvq).join(','));
    const credit = (acct, c) => c > 0 && out.push([no, d, acct, '', fmt(c), desc, ''].map(csvq).join(','));
    // debit side: bank gets net, fees expense; credit side: sales, refunds and adjustments reversed by sign
    debit(a.bank, p.net); debit(a.fees, p.fee); debit(a.refunds, -p.refunds); 
    credit(a.sales, p.sales);
    p.other >= 0 ? credit(a.other, p.other) : debit(a.other, -p.other);
    const dr = Math.max(p.net, 0) + Math.max(p.fee, 0) + Math.max(-p.refunds, 0) + Math.max(-p.other, 0);
    const cr = Math.max(p.sales, 0) + Math.max(p.other, 0);
    if (dr !== cr) problems.push(`${no}: debits ${fmt(dr)} != credits ${fmt(cr)} (check rows for this payout)`);
  }
  return { csv: out.join('\n') + '\n', payouts: payouts.size, problems };
}
module.exports = { convert, parseCsv };
