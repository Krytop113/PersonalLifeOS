import { getDb } from '../db/client';
import {
  AllMonthsRecap,
  FinanceCategory,
  FinanceTransaction,
  HistoricalMonthSummary,
  MonthlyFinanceStats,
  TransactionType,
} from '../types/models';
import { formatMonthYear, formatRupiah } from '../utils/format.utils';
import { generateId } from '../utils/id.utils';

interface CategoryRow {
  id: string;
  name: string;
  type: TransactionType;
  is_default: number;
}

interface TransactionRow {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string | null;
  transaction_date: string;
  month_key: string;
  created_at: string;
}

function mapCategory(row: CategoryRow): FinanceCategory {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    isDefault: row.is_default === 1,
  };
}

function mapTransaction(row: TransactionRow): FinanceTransaction {
  return {
    id: row.id,
    type: row.type,
    amount: row.amount,
    category: row.category,
    note: row.note ?? undefined,
    transactionDate: row.transaction_date,
    monthKey: row.month_key,
    createdAt: row.created_at,
  };
}

function buildCategoryBreakdown(
  items: FinanceTransaction[],
  total: number
): { category: string; total: number; percentage: number }[] {
  const map = new Map<string, number>();
  for (const tx of items) {
    map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
  }
  return Array.from(map.entries())
    .map(([category, catTotal]) => ({
      category,
      total: catTotal,
      percentage: total > 0 ? Math.round((catTotal / total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export const financeService = {
  async getCategories(type?: TransactionType): Promise<FinanceCategory[]> {
    const db = await getDb();
    const rows = type
      ? await db.getAllAsync<CategoryRow>(
          'SELECT * FROM finance_categories WHERE type = ? ORDER BY is_default DESC, name ASC',
          [type]
        )
      : await db.getAllAsync<CategoryRow>(
          'SELECT * FROM finance_categories ORDER BY type ASC, is_default DESC, name ASC'
        );
    return rows.map(mapCategory);
  },

  async addCategory(name: string, type: TransactionType): Promise<FinanceCategory> {
    const db = await getDb();
    const id = generateId('cat');
    const trimmed = name.trim();
    await db.runAsync(
      'INSERT INTO finance_categories (id, name, type, is_default) VALUES (?, ?, ?, 0)',
      [id, trimmed, type]
    );
    return { id, name: trimmed, type, isDefault: false };
  },

  async deleteCategory(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM finance_categories WHERE id = ?', [id]);
  },

  async getTransactionsByMonth(monthKey: string): Promise<FinanceTransaction[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<TransactionRow>(
      'SELECT * FROM transactions WHERE month_key = ? ORDER BY transaction_date DESC, created_at DESC',
      [monthKey]
    );
    return rows.map(mapTransaction);
  },

  async getMonthlyStats(monthKey: string): Promise<MonthlyFinanceStats> {
    const db = await getDb();
    const monthTransactions = await this.getTransactionsByMonth(monthKey);

    const incomes = monthTransactions.filter((t) => t.type === 'income');
    const expenses = monthTransactions.filter((t) => t.type === 'expense');

    const monthIncome = incomes.reduce((sum, t) => sum + t.amount, 0);
    const monthExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
    const monthNet = monthIncome - monthExpense;

    const cumRow = await db.getFirstAsync<{ total_income: number | null; total_expense: number | null }>(
      `SELECT
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expense
       FROM transactions
       WHERE month_key <= ?`,
      [monthKey]
    );

    const cumulativeBalance = (cumRow?.total_income ?? 0) - (cumRow?.total_expense ?? 0);

    const expenseByCategory = buildCategoryBreakdown(expenses, monthExpense);
    const incomeByCategory = buildCategoryBreakdown(incomes, monthIncome);

    return {
      monthKey,
      monthIncome,
      monthExpense,
      monthNet,
      cumulativeBalance,
      topExpenseCategory: expenseByCategory[0],
      topIncomeCategory: incomeByCategory[0],
      expenseByCategory,
      incomeByCategory,
    };
  },

  async getHistoricalMonths(): Promise<HistoricalMonthSummary[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<{
      month_key: string;
      income: number;
      expense: number;
    }>(
      `SELECT
        month_key,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
       FROM transactions
       GROUP BY month_key
       ORDER BY month_key DESC`
    );

    const summaries: HistoricalMonthSummary[] = [];
    for (const row of rows) {
      const topExp = await db.getFirstAsync<{ category: string }>(
        `SELECT category
         FROM transactions
         WHERE month_key = ? AND type = 'expense'
         GROUP BY category
         ORDER BY SUM(amount) DESC
         LIMIT 1`,
        [row.month_key]
      );

      summaries.push({
        monthKey: row.month_key,
        income: row.income ?? 0,
        expense: row.expense ?? 0,
        net: (row.income ?? 0) - (row.expense ?? 0),
        topExpenseCategory: topExp?.category ?? '-',
      });
    }

    return summaries;
  },

  async getAllMonthsRecap(): Promise<AllMonthsRecap> {
    const db = await getDb();
    const descHistory = await this.getHistoricalMonths();
    const monthlySeries = [...descHistory].reverse();

    const totalAllTimeIncome = monthlySeries.reduce((s, m) => s + m.income, 0);
    const totalAllTimeExpense = monthlySeries.reduce((s, m) => s + m.expense, 0);
    const netAccumulatedBalance = totalAllTimeIncome - totalAllTimeExpense;
    const savingsRatePercentage =
      totalAllTimeIncome > 0
        ? Math.round(((totalAllTimeIncome - totalAllTimeExpense) / totalAllTimeIncome) * 100)
        : 0;

    const monthCount = monthlySeries.length;
    const averageMonthlyIncome = monthCount > 0 ? Math.round(totalAllTimeIncome / monthCount) : 0;
    const averageMonthlyExpense = monthCount > 0 ? Math.round(totalAllTimeExpense / monthCount) : 0;

    const expCatRows = await db.getAllAsync<{ category: string; total: number }>(
      `SELECT category, SUM(amount) as total
       FROM transactions
       WHERE type = 'expense'
       GROUP BY category
       ORDER BY total DESC`
    );

    const allTimeExpenseByCategory = expCatRows.map((row) => ({
      category: row.category,
      total: row.total ?? 0,
      percentage:
        totalAllTimeExpense > 0 ? Math.round(((row.total ?? 0) / totalAllTimeExpense) * 100) : 0,
    }));

    let highestExpenseMonth: HistoricalMonthSummary | undefined;
    let highestSavingsMonth: HistoricalMonthSummary | undefined;

    for (const m of monthlySeries) {
      if (!highestExpenseMonth || m.expense > highestExpenseMonth.expense) {
        highestExpenseMonth = m;
      }
      if (!highestSavingsMonth || m.net > highestSavingsMonth.net) {
        highestSavingsMonth = m;
      }
    }

    const insights: string[] = [];
    if (monthCount === 0) {
      insights.push('Belum ada data transaksi yang tercatat untuk dianalisis.');
    } else {
      insights.push(
        `Rata-rata pemasukan bulanan Anda adalah ${formatRupiah(averageMonthlyIncome)} dan pengeluaran ${formatRupiah(averageMonthlyExpense)}.`
      );
      if (highestExpenseMonth && highestExpenseMonth.expense > 0) {
        insights.push(
          `Bulan paling boros: ${formatMonthYear(highestExpenseMonth.monthKey)} (${formatRupiah(highestExpenseMonth.expense)}), dipicu kategori "${highestExpenseMonth.topExpenseCategory}".`
        );
      }
      if (highestSavingsMonth) {
        insights.push(
          `Bulan paling hemat: ${formatMonthYear(highestSavingsMonth.monthKey)} dengan selisih bersih ${formatRupiah(highestSavingsMonth.net)}.`
        );
      }
      if (savingsRatePercentage >= 20) {
        insights.push(
          `Rasio tabungan Anda sangat sehat (${savingsRatePercentage}% dari total pemasukan tersimpan).`
        );
      } else if (savingsRatePercentage > 0) {
        insights.push(
          `Rasio tabungan Anda ${savingsRatePercentage}%. Pertimbangkan menekan kategori pengeluaran terbesar untuk meningkatkan tabungan.`
        );
      } else if (totalAllTimeExpense > totalAllTimeIncome) {
        insights.push(
          'Peringatan: Total pengeluaran sepanjang waktu melebihi total pemasukan. Evaluasi pengeluaran rutin Anda.'
        );
      }
    }

    return {
      totalAllTimeIncome,
      totalAllTimeExpense,
      netAccumulatedBalance,
      savingsRatePercentage,
      averageMonthlyIncome,
      averageMonthlyExpense,
      monthlySeries,
      allTimeExpenseByCategory,
      highestExpenseMonth,
      highestSavingsMonth,
      insights,
    };
  },

  async createTransaction(data: {
    type: TransactionType;
    amount: number;
    category: string;
    note?: string;
    transactionDate: string;
  }): Promise<FinanceTransaction> {
    const db = await getDb();
    const id = generateId('tx');
    const createdAt = new Date().toISOString();
    const monthKey = data.transactionDate.slice(0, 7);
    const roundedAmount = Math.round(data.amount);

    await db.runAsync(
      'INSERT INTO transactions (id, type, amount, category, note, transaction_date, month_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        data.type,
        roundedAmount,
        data.category,
        data.note?.trim() || null,
        data.transactionDate,
        monthKey,
        createdAt,
      ]
    );

    return {
      id,
      type: data.type,
      amount: roundedAmount,
      category: data.category,
      note: data.note?.trim() || undefined,
      transactionDate: data.transactionDate,
      monthKey,
      createdAt,
    };
  },

  async removeTransaction(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
  },
};
