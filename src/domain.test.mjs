import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRupees, validDate, isDuplicate, monthSummary, exportCsv, searchReceipts } from './domain.ts';

test('money parsing rejects invalid and rounds exact paise', () => {
  assert.equal(parseRupees('1,234.56'), 123456);
  assert.equal(parseRupees('0'), null);
  assert.equal(parseRupees('4.999'), null);
});

test('date validation rejects impossible and future dates', () => {
  assert.equal(validDate('2024-02-29'), true);
  assert.equal(validDate('2025-02-29'), false);
  assert.equal(validDate('2999-01-01'), false);
});

test('duplicate detection and summary use stable receipt data', () => {
  const receipts = [{ id: '1', merchant: 'Market', purchasedOn: '2026-12-01', amountPaise: 20000, category: 'Groceries', createdAt: '', sample: false }];
  assert.equal(isDuplicate(receipts, ' market ', '2026-12-01', 20000), true);
  assert.deepEqual(monthSummary(receipts, '2026-12').count, 1);
  assert.match(exportCsv(receipts), /200\.00/);
});

test('receipt search matches merchant, category, and date without changing archive order', () => {
  const groceries = { merchant: 'Demo Market', category: 'Groceries', purchasedOn: '2026-12-15' };
  const travel = { merchant: 'Metro', category: 'Travel', purchasedOn: '2026-12-02' };
  const receipts = [groceries, travel];
  assert.deepEqual(searchReceipts(receipts, '  MARKET '), [groceries]);
  assert.deepEqual(searchReceipts(receipts, 'trav'), [travel]);
  assert.deepEqual(searchReceipts(receipts, '2026-12'), receipts);
  assert.deepEqual(searchReceipts(receipts, '2026-12-02'), [travel]);
  assert.deepEqual(searchReceipts(receipts, '  '), receipts);
  assert.deepEqual(searchReceipts(receipts, 'missing'), []);
});
