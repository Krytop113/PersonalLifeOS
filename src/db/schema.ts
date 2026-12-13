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

    const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const currentVersion = versionRow?.user_version ?? 0;

    if (currentVersion < 2) {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS wishlist_groups (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT NULL,
          target_date TEXT NULL,
          created_at TEXT NOT NULL
        );

        ALTER TABLE wishlists ADD COLUMN group_id TEXT NULL REFERENCES wishlist_groups(id) ON DELETE SET NULL;
        ALTER TABLE wishlists ADD COLUMN actual_price REAL NULL;
        ALTER TABLE wishlists ADD COLUMN purchased_at TEXT NULL;

        CREATE TABLE IF NOT EXISTS assets (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          category TEXT NOT NULL CHECK (category IN ('motor', 'mobil', 'rumah', 'elektronik', 'lainnya')),
          current_odometer REAL NULL,
          unit_label TEXT NULL,
          notes TEXT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS maintenance_items (
          id TEXT PRIMARY KEY,
          asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          interval_days INTEGER NULL,
          interval_odometer REAL NULL,
          last_service_date TEXT NULL,
          last_service_odometer REAL NULL,
          next_due_date TEXT NULL,
          next_due_odometer REAL NULL,
          estimated_cost REAL NULL,
          notes TEXT NULL,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_maintenance_items_asset_id ON maintenance_items (asset_id);

        CREATE TABLE IF NOT EXISTS maintenance_logs (
          id TEXT PRIMARY KEY,
          maintenance_item_id TEXT NOT NULL REFERENCES maintenance_items(id) ON DELETE CASCADE,
          asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
          service_date TEXT NOT NULL,
          odometer_at_service REAL NULL,
          cost REAL NOT NULL DEFAULT 0,
          notes TEXT NULL,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_maintenance_logs_item_id ON maintenance_logs (maintenance_item_id);
        CREATE INDEX IF NOT EXISTS idx_maintenance_logs_asset_id ON maintenance_logs (asset_id);

        PRAGMA user_version = 2;
      `);
    }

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
