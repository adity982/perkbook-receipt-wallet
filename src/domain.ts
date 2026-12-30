export type Category = 'Groceries' | 'Food' | 'Travel' | 'Shopping' | 'Other';

export type Receipt = {
  id: string;
  merchant: string;
  amountPaise: number;
  purchasedOn: string;
  category: Category;
  photoUri?: string;
  createdAt: string;
  sample?: boolean;
};

export const categories: Category[] = ['Groceries', 'Food', 'Travel', 'Shopping', 'Other'];

export function parseRupees(input: string): number | null {
  const cleaned = input.replace(/,/g, '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = Math.round(Number(cleaned) * 100);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function formatRupees(paise: number): string {
  return `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function localToday(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && value <= localToday();
}

export function isDuplicate(receipts: Receipt[], merchant: string, purchasedOn: string, amountPaise: number): boolean {
  const key = merchant.trim().toLocaleLowerCase();
  return receipts.some((receipt) => receipt.merchant.trim().toLocaleLowerCase() === key && receipt.purchasedOn === purchasedOn && receipt.amountPaise === amountPaise);
}

export function searchReceipts(receipts: Receipt[], query: string): Receipt[] {
  const term = query.trim().toLowerCase();
  if (!term) return receipts;

  return receipts.filter((receipt) =>
    [receipt.merchant, receipt.category, receipt.purchasedOn].some((field) =>
      field.toLowerCase().includes(term),
    ),
  );
}

export function reportMonths(receipts: Receipt[], currentMonth: string): string[] {
  return [...new Set([currentMonth, ...receipts.map((receipt) => receipt.purchasedOn.slice(0, 7))])]
    .sort((a, b) => b.localeCompare(a));
}

export function formatReportMonth(month: string): string {
  return new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function monthSummary(receipts: Receipt[], month: string) {
  const current = receipts.filter((r) => r.purchasedOn.startsWith(month));
  const spendPaise = current.reduce((sum, r) => sum + r.amountPaise, 0);
  const byCategory = categories.map((category) => ({
    category,
    amountPaise: current.filter((r) => r.category === category).reduce((sum, r) => sum + r.amountPaise, 0),
  })).filter((item) => item.amountPaise > 0).sort((a, b) => b.amountPaise - a.amountPaise);
  return { count: current.length, spendPaise, byCategory };
}

export function exportCsv(receipts: Receipt[]): string {
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
  return [
    'Date,Merchant,Category,Amount (INR),Sample',
    ...receipts.map((r) => [r.purchasedOn, quote(r.merchant), r.category, (r.amountPaise / 100).toFixed(2), r.sample ? 'Yes' : 'No'].join(',')),
  ].join('\r\n');
}
