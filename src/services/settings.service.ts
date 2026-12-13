import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { getDb } from '../db/client';
import { ScheduleBlock } from '../types/models';
import { notificationService } from './notification.service';

const PIN_SETTING_KEY = 'pin_code';
const SECURITY_QUESTION_KEY = 'security_question';
const SECURITY_ANSWER_KEY = 'security_answer';

interface BackupDataTables {
  todos: Record<string, unknown>[];
  wishlists: Record<string, unknown>[];
  wishlist_groups?: Record<string, unknown>[];
  finance_categories: Record<string, unknown>[];
  transactions: Record<string, unknown>[];
  schedules: Record<string, unknown>[];
  app_settings: Record<string, unknown>[];
  assets?: Record<string, unknown>[];
  maintenance_items?: Record<string, unknown>[];
  maintenance_logs?: Record<string, unknown>[];
}

interface BackupPayload {
  app: string;
  version?: number;
  schema_version?: number;
  exportedAt: string;
  data: BackupDataTables;
}

export interface ImportBackupResult {
  success: boolean;
  message: string;
}

function isValidBackupPayload(parsed: unknown): parsed is BackupPayload {
  if (!parsed || typeof parsed !== 'object') return false;
  const obj = parsed as Partial<BackupPayload>;
  if (obj.app !== 'PersonalLifeOS') return false;
  if (!obj.data || typeof obj.data !== 'object') return false;

  const d = obj.data as Partial<BackupDataTables>;
  return (
    Array.isArray(d.todos) &&
    Array.isArray(d.wishlists) &&
    Array.isArray(d.finance_categories) &&
    Array.isArray(d.transactions) &&
    Array.isArray(d.schedules) &&
    Array.isArray(d.app_settings)
  );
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

  async setPinWithSecurity(pin: string, question: string, answer: string): Promise<void> {
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)', [
        PIN_SETTING_KEY,
        pin,
      ]);
      await db.runAsync('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)', [
        SECURITY_QUESTION_KEY,
        question.trim(),
      ]);
      await db.runAsync('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)', [
        SECURITY_ANSWER_KEY,
        answer.trim().toLowerCase(),
      ]);
    });
  },

  async disablePin(): Promise<void> {
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM app_settings WHERE key = ?', [PIN_SETTING_KEY]);
      await db.runAsync('DELETE FROM app_settings WHERE key = ?', [SECURITY_QUESTION_KEY]);
      await db.runAsync('DELETE FROM app_settings WHERE key = ?', [SECURITY_ANSWER_KEY]);
    });
  },

  async getSecurityQuestion(): Promise<string | null> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ value: string | null }>(
      'SELECT value FROM app_settings WHERE key = ?',
      [SECURITY_QUESTION_KEY]
    );
    return row?.value ?? null;
  },

  async verifySecurityAnswerAndResetPin(answer: string): Promise<boolean> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ value: string | null }>(
      'SELECT value FROM app_settings WHERE key = ?',
      [SECURITY_ANSWER_KEY]
    );
    const saved = row?.value?.trim().toLowerCase();
    if (!saved || saved !== answer.trim().toLowerCase()) {
      return false;
    }
    await this.disablePin();
    return true;
  },

  async exportBackupJson(): Promise<void> {
    const db = await getDb();

    const [
      todos,
      wishlists,
      wishlist_groups,
      finance_categories,
      transactions,
      schedules,
      app_settings,
      assets,
      maintenance_items,
      maintenance_logs,
    ] = await Promise.all([
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM todos'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM wishlists'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM wishlist_groups'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM finance_categories'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM transactions'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM schedules'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM app_settings'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM assets'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM maintenance_items'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM maintenance_logs'),
    ]);

    const payload: BackupPayload = {
      app: 'PersonalLifeOS',
      version: 2,
      schema_version: 2,
      exportedAt: new Date().toISOString(),
      data: {
        todos,
        wishlists,
        wishlist_groups,
        finance_categories,
        transactions,
        schedules,
        app_settings,
        assets,
        maintenance_items,
        maintenance_logs,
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
        dialogTitle: 'Ekspor Backup PersonalLifeOS',
      });
    }
  },

  async importBackupJson(): Promise<ImportBackupResult> {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/json', '*/*'],
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { success: false, message: 'Pemilihan file dibatalkan.' };
    }

    let parsed: unknown;
    try {
      const fileUri = result.assets[0].uri;
      const rawContent = await FileSystem.readAsStringAsync(fileUri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      parsed = JSON.parse(rawContent);
    } catch {
      return {
        success: false,
        message: 'File tidak dapat dibaca atau bukan format JSON yang valid.',
      };
    }

    if (!isValidBackupPayload(parsed)) {
      return {
        success: false,
        message: 'Format file backup tidak valid atau bukan milik PersonalLifeOS.',
      };
    }

    const {
      todos,
      wishlists,
      wishlist_groups = [],
      finance_categories,
      transactions,
      schedules,
      app_settings,
      assets = [],
      maintenance_items = [],
      maintenance_logs = [],
    } = parsed.data;

    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        DELETE FROM maintenance_logs;
        DELETE FROM maintenance_items;
        DELETE FROM assets;
        DELETE FROM wishlists;
        DELETE FROM wishlist_groups;
        DELETE FROM todos;
        DELETE FROM finance_categories;
        DELETE FROM transactions;
        DELETE FROM schedules;
        DELETE FROM app_settings;
      `);

      for (const row of todos) {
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

      for (const row of wishlist_groups) {
        await db.runAsync(
          'INSERT INTO wishlist_groups (id, name, description, target_date, created_at) VALUES (?, ?, ?, ?, ?)',
          [
            row.id as string,
            row.name as string,
            (row.description as string | null) ?? null,
            (row.target_date as string | null) ?? null,
            row.created_at as string,
          ]
        );
      }

      for (const row of wishlists) {
        await db.runAsync(
          'INSERT INTO wishlists (id, title, category_type, price, link, description, is_achieved, group_id, actual_price, purchased_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            row.id as string,
            row.title as string,
            row.category_type as string,
            (row.price as number | null) ?? null,
            (row.link as string | null) ?? null,
            (row.description as string | null) ?? null,
            (row.is_achieved as number) ?? 0,
            (row.group_id as string | null) ?? null,
            (row.actual_price as number | null) ?? null,
            (row.purchased_at as string | null) ?? null,
            row.created_at as string,
          ]
        );
      }

      for (const row of finance_categories) {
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

      for (const row of transactions) {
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

      for (const row of schedules) {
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
            null,
            row.created_at as string,
          ]
        );
      }

      for (const row of app_settings) {
        await db.runAsync('INSERT INTO app_settings (key, value) VALUES (?, ?)', [
          row.key as string,
          (row.value as string | null) ?? null,
        ]);
      }

      for (const row of assets) {
        await db.runAsync(
          'INSERT INTO assets (id, name, category, current_odometer, unit_label, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            row.id as string,
            row.name as string,
            row.category as string,
            (row.current_odometer as number | null) ?? null,
            (row.unit_label as string | null) ?? null,
            (row.notes as string | null) ?? null,
            row.created_at as string,
          ]
        );
      }

      for (const row of maintenance_items) {
        await db.runAsync(
          'INSERT INTO maintenance_items (id, asset_id, title, interval_days, interval_odometer, last_service_date, last_service_odometer, next_due_date, next_due_odometer, estimated_cost, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            row.id as string,
            row.asset_id as string,
            row.title as string,
            (row.interval_days as number | null) ?? null,
            (row.interval_odometer as number | null) ?? null,
            (row.last_service_date as string | null) ?? null,
            (row.last_service_odometer as number | null) ?? null,
            (row.next_due_date as string | null) ?? null,
            (row.next_due_odometer as number | null) ?? null,
            (row.estimated_cost as number | null) ?? null,
            (row.notes as string | null) ?? null,
            row.created_at as string,
          ]
        );
      }

      for (const row of maintenance_logs) {
        await db.runAsync(
          'INSERT INTO maintenance_logs (id, maintenance_item_id, asset_id, service_date, odometer_at_service, cost, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            row.id as string,
            row.maintenance_item_id as string,
            row.asset_id as string,
            row.service_date as string,
            (row.odometer_at_service as number | null) ?? null,
            (row.cost as number) ?? 0,
            (row.notes as string | null) ?? null,
            row.created_at as string,
          ]
        );
      }
    });

    // Re-sync H-30 alarms for all restored schedules with reminder_enabled = 1
    await notificationService.cancelAll();
    for (const row of schedules) {
      if ((row.reminder_enabled as number) === 1) {
        const block: ScheduleBlock = {
          id: row.id as string,
          title: row.title as string,
          description: (row.description as string | null) ?? undefined,
          isRecurring: (row.is_recurring as number) === 1,
          dayOfWeek: row.day_of_week as number,
          specificDate: (row.specific_date as string | null) ?? undefined,
          startTime: row.start_time as string,
          endTime: row.end_time as string,
          colorTag: (row.color_tag as string) ?? '#3B82F6',
          reminderEnabled: true,
          createdAt: row.created_at as string,
        };
        const newNotifId = await notificationService.scheduleH30(block);
        if (newNotifId) {
          await db.runAsync('UPDATE schedules SET notification_id = ? WHERE id = ?', [
            newNotifId,
            block.id,
          ]);
        }
      }
    }

    return {
      success: true,
      message: 'Data cadangan berhasil dipulihkan dan alarm jadwal telah disinkronkan ulang.',
    };
  },
};
