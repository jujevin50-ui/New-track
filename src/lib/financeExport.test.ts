import { describe, expect, it } from 'vitest';
import { DEFAULT_DATA } from './fileStorage';
import { financeJson, financeTransactionsCsv } from './financeExport';

const data = {
  ...DEFAULT_DATA,
  trades: [{ id: 't' }] as never[],
  financeAccounts: [{ id: 'a', name: 'Banque; Perso', currency: 'EUR' }],
  financeTransactions: [
    { id: '2', date: '2026-02-01', description: 'Salaire', amount: 2500.5, type: 'income', accountId: 'a', category: 'Salaire' },
    { id: '1', date: '2026-01-15', description: 'Loyer "janvier"', amount: 800, type: 'expense', accountId: 'a', category: 'Logement', notes: 'ligne1\nligne2' },
  ],
};

describe('finance export', () => {
  it('exports only finance tables in the JSON backup', () => {
    const parsed = JSON.parse(financeJson(data, new Date('2026-03-01T00:00:00Z')));
    expect(parsed).toMatchObject({ format: 'finance-export', version: 1, exportedAt: '2026-03-01T00:00:00.000Z' });
    expect(parsed.financeTransactions).toHaveLength(2);
    expect(parsed.financeStatements).toEqual([]);
    expect(parsed.trades).toBeUndefined();
  });
  it('writes a sorted, Excel-friendly transactions CSV', () => {
    const lines = financeTransactionsCsv(data).replace('\uFEFF', '').split('\r\n');
    expect(lines[0]).toBe('Date;Type;Description;Catégorie;Montant;Compte;Devise;Notes');
    expect(lines[1]).toBe('2026-01-15;Dépense;"Loyer ""janvier""";Logement;-800;"Banque; Perso";EUR;"ligne1\nligne2"');
    expect(financeTransactionsCsv(data)).toContain('2026-02-01;Revenu;Salaire;Salaire;2500,5;"Banque; Perso";EUR;');
  });
  it('handles missing data', () => {
    expect(financeTransactionsCsv(null).replace('\uFEFF', '')).toBe('Date;Type;Description;Catégorie;Montant;Compte;Devise;Notes');
  });
});
