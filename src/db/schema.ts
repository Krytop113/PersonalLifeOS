import { getDb } from './client';
import { TransactionType } from '../types/models';

const DEFAULT_EXPENSE_CATEGORIES = [
  'Makan & Minum',
  'Transportasi',
  'Belanja',
  'Hiburan',
  'Kesehatan',
  'Kecantikan',
  'Tagihan',
  'Tabungan',
] as const;

const DEFAULT_INCOME_CATEGORIES = [
  'Gaji',
  'Uang Saku',
  'Bonus',
  'Freelance',
  'Pemindahan Dana',
] as const;

function buildDefaultCategoryId(type: TransactionType, index: number): string {
  return `cat_default_${type}_${index + 1}`;
}

export async function initializeDatabase(): Promise<void> {
  const db = await getDb();

  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS todos (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NULL,
        priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
        deadline TEXT NULL,
        is_completed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS wishlists (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category_type TEXT NOT NULL CHECK (category_type IN ('barang', 'skill')),
        price REAL NULL,
        link TEXT NULL,
        description TEXT NULL,
        is_achieved INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS finance_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        is_default INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        amount REAL NOT NULL,
        category TEXT NOT NULL,
        note TEXT NULL,
        transaction_date TEXT NOT NULL,
        month_key TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_transactions_month_key ON transactions (month_key);

      CREATE TABLE IF NOT EXISTS schedules (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NULL,
        is_recurring INTEGER NOT NULL DEFAULT 1,
        day_of_week INTEGER NOT NULL,
        specific_date TEXT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        color_tag TEXT NOT NULL DEFAULT '#3B82F6',
        reminder_enabled INTEGER NOT NULL DEFAULT 1,
        notification_id TEXT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NULL
      );
    `);

    const countRow = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM finance_categories'
    );

    if (!countRow || countRow.count === 0) {
      for (let i = 0; i < DEFAULT_EXPENSE_CATEGORIES.length; i++) {
        await db.runAsync(
          'INSERT OR IGNORE INTO finance_categories (id, name, type, is_default) VALUES (?, ?, ?, 1)',
          [buildDefaultCategoryId('expense', i), DEFAULT_EXPENSE_CATEGORIES[i], 'expense']
        );
      }

      for (let i = 0; i < DEFAULT_INCOME_CATEGORIES.length; i++) {
        await db.runAsync(
          'INSERT OR IGNORE INTO finance_categories (id, name, type, is_default) VALUES (?, ?, ?, 1)',
          [buildDefaultCategoryId('income', i), DEFAULT_INCOME_CATEGORIES[i], 'income']
        );
      }
    }
  });
}
