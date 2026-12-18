import type { AppData } from './fileStorage';

export const FINANCE_TABLES = ['financeAccounts', 'financeTransactions', 'financeSubscriptions', 'financeTransfers', 'financeStatements', 'financeAssets'] as const;
type Row = Record<string, unknown>;
const rows = (data: Partial<AppData> | null | undefined, key: typeof FINANCE_TABLES[number]) => (Array.isArray(data?.[key]) ? data![key] : []) as Row[];

export function financeCounts(data: Partial<AppData> | null | undefined) {
  return { accounts: rows(data, 'financeAccounts').length, transactions: rows(data, 'financeTransactions').length };
}

/** Full finance backup: every finance table, as stored. */
export function financeJson(data: Partial<AppData> | null | undefined, now = new Date()) {
  const payload: Row = { format: 'finance-export', version: 1, exportedAt: now.toISOString() };
  for (const key of FINANCE_TABLES) payload[key] = rows(data, key);
  return JSON.stringify(payload, null, 2);
}

const cell = (value: unknown) => {
  const text = value == null ? '' : typeof value === 'number' ? String(value).replace('.', ',') : String(value);
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
const csv = (header: string[], lines: unknown[][]) => '\uFEFF' + [header, ...lines].map(line => line.map(cell).join(';')).join('\r\n');

/** Transactions as a spreadsheet-friendly CSV (French Excel: `;` separator, decimal comma, BOM). */
export function financeTransactionsCsv(data: Partial<AppData> | null | undefined) {
  const accounts = new Map(rows(data, 'financeAccounts').map(account => [account.id, account]));
  const lines = [...rows(data, 'financeTransactions')]
    .sort((a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')))
    .map(tx => {
      const account = accounts.get(tx.accountId);
      const amount = Math.abs(Number(tx.amount) || 0);
      return [String(tx.date ?? '').slice(0, 10), tx.type === 'income' ? 'Revenu' : 'Dépense', tx.description, tx.category, tx.type === 'income' ? amount : -amount, account?.name ?? '', account?.currency ?? 'EUR', tx.notes];
    });
  return csv(['Date', 'Type', 'Description', 'Catégorie', 'Montant', 'Compte', 'Devise', 'Notes'], lines);
}

export function downloadFile(content: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

const stamp = (now: Date) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
export const exportFinanceJson = (data: Partial<AppData> | null | undefined, now = new Date()) => downloadFile(financeJson(data, now), `finance-${stamp(now)}.json`, 'application/json');
export const exportFinanceTransactionsCsv = (data: Partial<AppData> | null | undefined, now = new Date()) => downloadFile(financeTransactionsCsv(data), `finance-transactions-${stamp(now)}.csv`, 'text/csv;charset=utf-8');
