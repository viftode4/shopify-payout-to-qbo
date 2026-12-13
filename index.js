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
  if (q) throw new Error('Unclosed quote in CSV. Export the original file again.');
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
}
function cents(s) {
  if (!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(s)) return null;
  const [whole, fraction = ''] = s.replace(/,/g, '').split('.');
  const amount = Number(whole + fraction.padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : null;
}
const fmt = (n) => (n / 100).toFixed(2);
const csvq = (s) => /[",\n]/.test(s) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s);

function convert(csvText, opts = {}) {
  const a = Object.assign({ bank: 'Shopify Clearing', sales: 'Shopify Sales', fees: 'Shopify Fees', refunds: 'Shopify Refunds', other: 'Shopify Adjustments' }, opts);
  const [head, ...rows] = parseCsv(csvText);
  if (!head || !rows.length) throw new Error('No payout records found.');
  const ix = Object.create(null); head.forEach((h, i) => ix[h.trim().toLowerCase()] = i);
  for (const need of ['type', 'amount', 'fee', 'net', 'payout id']) if (!(need in ix)) throw new Error('Missing column: ' + need + ' (is this the payout transactions export?)');
  const g = (r, k) => (r[ix[k]] || '').trim();
  const payouts = new Map();
  const problems = [], reviews = [];
  const currencyField = 'payout currency' in ix ? 'payout currency' : 'currency' in ix ? 'currency' : '';
  const transactions = new Set();
  let currency;
  for (const key of ['type', 'amount', 'fee', 'net', 'transaction id', 'currency', 'payout currency']) {
    if (head.filter(h => h.trim().toLowerCase() === key).length > 1)
      problems.push('Repeated column: ' + key);
  }
  function calendarDay(value) {
    const day = value.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}(?:$|[T ]\d{2}:\d{2})/.test(value)) return '';
    const ms = Date.parse(day + 'T00:00:00Z');
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === day ? day : '';
  }
  if (head.filter(h => h.trim().toLowerCase() === 'payout date').length !== 1)
    problems.push('Use one Payout Date column from the payout transactions export.');
  if (head.filter(h => h.trim().toLowerCase() === 'payout id').length !== 1)
    problems.push('Use one Payout ID column from the payout transactions export.');
  for (const [index, r] of rows.entries()) {
    const record = 'Record ' + (index + 2);
    if (r.length !== head.length) {
      problems.push(record + ' has the wrong number of columns.');
      continue;
    }
    const pid = g(r, 'payout id');
    const date = calendarDay(g(r, 'payout date'));
    if (!pid || !date) {
      problems.push('Record ' + (index + 2) + (pid ? ' needs a valid Payout Date (YYYY-MM-DD).' : ' needs a Payout ID.'));
      continue;
    }
    const p = payouts.get(pid) || { date, outside: 0, unknown: 0, sales: 0, refunds: 0, other: 0, fee: 0, net: 0 };
    if (date !== p.date) problems.push('Conflicting payout dates for ' + pid);
    const amt = cents(g(r, 'amount')), fee = cents(g(r, 'fee')), net = cents(g(r, 'net'));
    const t = g(r, 'type').toLowerCase();
    if (!t) problems.push(record + ' needs a transaction type.');
    if (currencyField) {
      const current = g(r, currencyField).toUpperCase();
      if (!/^[A-Z]{3}$/.test(current) || (currency && currency !== current))
        problems.push(record + ' needs the same three-letter payout currency as the rest of the file. Export one currency at a time.');
      currency = currency || current;
    }
    if ([amt, fee, net].includes(null)) {
      problems.push(record + ' needs numeric Amount, Fee and Net values with up to two decimal places. Use a period for decimals.');
      continue;
    }
    if (amt - fee !== net) problems.push(record + ' has a Net different from Amount minus Fee.');
    if (t === 'payout') {
      if (p.mirror !== undefined || fee !== 0) problems.push(record + ' needs a single payout summary with zero fee.');
      p.mirror = net;
      payouts.set(pid, p);
      continue;
    }
    if ('transaction id' in ix) {
      const id = g(r, 'transaction id');
      if (!id || transactions.has(id)) problems.push(record + ' has a missing or repeated Transaction ID.');
      transactions.add(id);
    }
    p.activity = true;
    const activity = calendarDay(g(r, 'transaction date'));
    if (!activity) p.unknown++;
    else if (activity.slice(0, 7) !== date.slice(0, 7)) p.outside++;
    if (t === 'charge') p.sales += amt; else if (t === 'refund') p.refunds += amt; else p.other += amt;
    p.fee += fee; p.net += net; payouts.set(pid, p);
    if (![p.sales, p.refunds, p.other, p.fee, p.net].every(Number.isSafeInteger))
      problems.push(record + ' exceeds the supported total.');
  }
  const out = ['*JournalNo,*JournalDate,*AccountName,Debits,Credits,Description,Name'];

  for (const [pid, p] of payouts) {
    const d = (p.date || '').slice(0, 10), no = 'SHOP-' + pid, desc = 'Shopify payout ' + pid;
    if (!p.activity) problems.push(no + ' needs individual transactions.');
    if (p.mirror !== undefined && p.mirror !== -p.net)
      problems.push(no + ' payout summary does not offset the transaction net. Check for missing or repeated rows.');
    if (p.outside || p.unknown) reviews.push(no + ' uses ' + d +
      '. Rows outside the payout month = ' + p.outside + '. Unreadable transaction dates = ' +
      p.unknown + '. Check the activity period before importing.');
    const debit = (acct, c) => c > 0 && out.push([no, d, acct, fmt(c), '', desc, ''].map(csvq).join(','));
    const credit = (acct, c) => c > 0 && out.push([no, d, acct, '', fmt(c), desc, ''].map(csvq).join(','));
    // debit side: bank gets net, fees expense; credit side: sales, refunds and adjustments reversed by sign
    debit(a.bank, p.net); debit(a.fees, p.fee); debit(a.refunds, -p.refunds); 
    credit(a.sales, p.sales);
    p.other >= 0 ? credit(a.other, p.other) : debit(a.other, -p.other);
    const dr = Math.max(p.net, 0) + Math.max(p.fee, 0) + Math.max(-p.refunds, 0) + Math.max(-p.other, 0);
    const cr = Math.max(p.sales, 0) + Math.max(p.other, 0);
    if (!Number.isSafeInteger(dr) || !Number.isSafeInteger(cr) || !dr || !cr)
      problems.push(no + ' needs nonzero totals within the supported range.');
    if (dr !== cr) problems.push(`${no}: debits ${fmt(dr)} != credits ${fmt(cr)} (check rows for this payout)`);
  }
  return { reviews, csv: problems.length ? '' : out.join('\n') + '\n', payouts: payouts.size, problems: [...new Set(problems)] };
}
module.exports = { convert, parseCsv };
