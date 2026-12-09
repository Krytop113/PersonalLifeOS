import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { getDb } from '../db/client';

const PIN_SETTING_KEY = 'pin_code';

interface BackupPayload {
  version: number;
  exportedAt: string;
  tables: {
    todos: Record<string, unknown>[];
    wishlists: Record<string, unknown>[];
    finance_categories: Record<string, unknown>[];
    transactions: Record<string, unknown>[];
    schedules: Record<string, unknown>[];
    app_settings: Record<string, unknown>[];
  };
}

export const settingsService = {
  async getPin(): Promise<string | null> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ value: string | null }>(
      'SELECT value FROM app_settings WHERE key = ?',
      [PIN_SETTING_KEY]
    );
    return row?.value ?? null;
  },

  async setPin(pin: string | null): Promise<void> {
    const db = await getDb();
    if (pin === null) {
      await db.runAsync('DELETE FROM app_settings WHERE key = ?', [PIN_SETTING_KEY]);
      return;
    }
    await db.runAsync(
      'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
      [PIN_SETTING_KEY, pin]
    );
  },

  async exportBackupJson(): Promise<void> {
    const db = await getDb();

    const [todos, wishlists, finance_categories, transactions, schedules, app_settings] =
      await Promise.all([
        db.getAllAsync<Record<string, unknown>>('SELECT * FROM todos'),
        db.getAllAsync<Record<string, unknown>>('SELECT * FROM wishlists'),
        db.getAllAsync<Record<string, unknown>>('SELECT * FROM finance_categories'),
        db.getAllAsync<Record<string, unknown>>('SELECT * FROM transactions'),
        db.getAllAsync<Record<string, unknown>>('SELECT * FROM schedules'),
        db.getAllAsync<Record<string, unknown>>('SELECT * FROM app_settings'),
      ]);

    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      tables: {
        todos,
        wishlists,
        finance_categories,
        transactions,
        schedules,
        app_settings,
      },
    };

    const fileName = `PersonalLifeOS_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(payload, null, 2), {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle: 'Ekspor Cadangan Data PersonalLifeOS',
      });
    }
  },

  async importBackupJson(): Promise<boolean> {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return false;
    }

    const fileUri = result.assets[0].uri;
    const rawContent = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const parsed = JSON.parse(rawContent) as Partial<BackupPayload>;
    if (!parsed.tables) {
      throw new Error('Format file cadangan tidak valid.');
    }

    const { todos, wishlists, finance_categories, transactions, schedules, app_settings } =
      parsed.tables;

    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        DELETE FROM todos;
        DELETE FROM wishlists;
        DELETE FROM finance_categories;
        DELETE FROM transactions;
        DELETE FROM schedules;
        DELETE FROM app_settings;
      `);

      for (const row of todos ?? []) {
        await db.runAsync(
          'INSERT INTO todos (id, title, description, priority, deadline, is_completed, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            row.id as string,
            row.title as string,
            (row.description as string | null) ?? null,
            (row.priority as string) ?? 'medium',
            (row.deadline as string | null) ?? null,
            (row.is_completed as number) ?? 0,
            row.created_at as string,
          ]
        );
      }

      for (const row of wishlists ?? []) {
        await db.runAsync(
          'INSERT INTO wishlists (id, title, category_type, price, link, description, is_achieved, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            row.id as string,
            row.title as string,
            row.category_type as string,
            (row.price as number | null) ?? null,
            (row.link as string | null) ?? null,
            (row.description as string | null) ?? null,
            (row.is_achieved as number) ?? 0,
            row.created_at as string,
          ]
        );
      }

      for (const row of finance_categories ?? []) {
        await db.runAsync(
          'INSERT INTO finance_categories (id, name, type, is_default) VALUES (?, ?, ?, ?)',
          [
            row.id as string,
            row.name as string,
            row.type as string,
            (row.is_default as number) ?? 0,
          ]
        );
      }

      for (const row of transactions ?? []) {
        await db.runAsync(
          'INSERT INTO transactions (id, type, amount, category, note, transaction_date, month_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            row.id as string,
            row.type as string,
            row.amount as number,
            row.category as string,
            (row.note as string | null) ?? null,
            row.transaction_date as string,
            row.month_key as string,
            row.created_at as string,
          ]
        );
      }

      for (const row of schedules ?? []) {
        await db.runAsync(
          'INSERT INTO schedules (id, title, description, is_recurring, day_of_week, specific_date, start_time, end_time, color_tag, reminder_enabled, notification_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            row.id as string,
            row.title as string,
            (row.description as string | null) ?? null,
            (row.is_recurring as number) ?? 1,
            row.day_of_week as number,
            (row.specific_date as string | null) ?? null,
            row.start_time as string,
            row.end_time as string,
            (row.color_tag as string) ?? '#3B82F6',
            (row.reminder_enabled as number) ?? 1,
            (row.notification_id as string | null) ?? null,
            row.created_at as string,
          ]
        );
      }

      for (const row of app_settings ?? []) {
        await db.runAsync('INSERT INTO app_settings (key, value) VALUES (?, ?)', [
          row.key as string,
          (row.value as string | null) ?? null,
        ]);
      }
    });

    return true;
  },
};
