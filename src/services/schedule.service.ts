import { getDb } from '../db/client';
import { ScheduleBlock } from '../types/models';
import { formatDateToYYYYMMDD, getIsoDayOfWeek, parseTimeHHmm } from '../utils/date.utils';
import { generateId } from '../utils/id.utils';
import { notificationService } from './notification.service';

interface ScheduleRow {
  id: string;
  title: string;
  description: string | null;
  is_recurring: number;
  day_of_week: number;
  specific_date: string | null;
  start_time: string;
  end_time: string;
  color_tag: string;
  reminder_enabled: number;
  notification_id: string | null;
  created_at: string;
}

function mapRow(row: ScheduleRow): ScheduleBlock {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    isRecurring: row.is_recurring === 1,
    dayOfWeek: row.day_of_week,
    specificDate: row.specific_date ?? undefined,
    startTime: row.start_time,
    endTime: row.end_time,
    colorTag: row.color_tag,
    reminderEnabled: row.reminder_enabled === 1,
    notificationId: row.notification_id ?? undefined,
    createdAt: row.created_at,
  };
}

function toMinutes(hhmm: string): number {
  const { hour, minute } = parseTimeHHmm(hhmm);
  return hour * 60 + minute;
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map((v) => parseInt(v, 10));
  const date = new Date(y, m - 1, d + days);
  return formatDateToYYYYMMDD(date);
}

/**
 * Marks schedules that overlap an earlier-created schedule on the same day as secondary ("Bentrok").
 */
function markOverlapPriorities(schedules: ScheduleBlock[]): ScheduleBlock[] {
  const byDay = new Map<number, ScheduleBlock[]>();
  for (const s of schedules) {
    const list = byDay.get(s.dayOfWeek) ?? [];
    list.push(s);
    byDay.set(s.dayOfWeek, list);
  }

  const result: ScheduleBlock[] = [];
  for (const [, dayList] of byDay.entries()) {
    const sorted = [...dayList].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    for (let i = 0; i < sorted.length; i++) {
      const current = sorted[i];
      const curStart = toMinutes(current.startTime);
      const curEnd = toMinutes(current.endTime);

      let hasEarlierOverlap = false;
      for (let j = 0; j < i; j++) {
        const earlier = sorted[j];
        const earStart = toMinutes(earlier.startTime);
        const earEnd = toMinutes(earlier.endTime);
        if (curStart < earEnd && earStart < curEnd) {
          hasEarlierOverlap = true;
          break;
        }
      }

      result.push({
        ...current,
        isConflictingSecondary: hasEarlierOverlap,
      });
    }
  }

  return result;
}

export const scheduleService = {
  async getSchedulesForWeek(weekStartDate: string): Promise<ScheduleBlock[]> {
    const db = await getDb();
    const weekEndDate = addDays(weekStartDate, 6);

    const rows = await db.getAllAsync<ScheduleRow>(
      `SELECT * FROM schedules
       WHERE is_recurring = 1
          OR (is_recurring = 0 AND specific_date >= ? AND specific_date <= ?)
       ORDER BY created_at ASC`,
      [weekStartDate, weekEndDate]
    );

    const mapped = rows.map(mapRow);
    return markOverlapPriorities(mapped);
  },

  async createSchedule(data: {
    title: string;
    description?: string;
    isRecurring: boolean;
    dayOfWeek: number;
    specificDate?: string;
    startTime: string;
    endTime: string;
    colorTag: string;
    reminderEnabled: boolean;
  }): Promise<ScheduleBlock> {
    const db = await getDb();
    const id = generateId('sch');
    const createdAt = new Date().toISOString();

    let resolvedDay = data.dayOfWeek;
    if (!data.isRecurring && data.specificDate) {
      const [y, m, d] = data.specificDate.split('-').map((v) => parseInt(v, 10));
      resolvedDay = getIsoDayOfWeek(new Date(y, m - 1, d));
    }

    const block: ScheduleBlock = {
      id,
      title: data.title.trim(),
      description: data.description?.trim() || undefined,
      isRecurring: data.isRecurring,
      dayOfWeek: resolvedDay,
      specificDate: data.isRecurring ? undefined : data.specificDate,
      startTime: data.startTime,
      endTime: data.endTime,
      colorTag: data.colorTag,
      reminderEnabled: data.reminderEnabled,
      createdAt,
    };

    const notificationId = await notificationService.scheduleH30(block);
    block.notificationId = notificationId ?? undefined;

    await db.runAsync(
      `INSERT INTO schedules
       (id, title, description, is_recurring, day_of_week, specific_date, start_time, end_time, color_tag, reminder_enabled, notification_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        block.id,
        block.title,
        block.description ?? null,
        block.isRecurring ? 1 : 0,
        block.dayOfWeek,
        block.specificDate ?? null,
        block.startTime,
        block.endTime,
        block.colorTag,
        block.reminderEnabled ? 1 : 0,
        block.notificationId ?? null,
        block.createdAt,
      ]
    );

    return block;
  },

  async updateSchedule(
    id: string,
    data: {
      title: string;
      description?: string;
      isRecurring: boolean;
      dayOfWeek: number;
      specificDate?: string;
      startTime: string;
      endTime: string;
      colorTag: string;
      reminderEnabled: boolean;
    }
  ): Promise<void> {
    const db = await getDb();
    const existing = await db.getFirstAsync<ScheduleRow>('SELECT * FROM schedules WHERE id = ?', [
      id,
    ]);
    if (!existing) return;

    let resolvedDay = data.dayOfWeek;
    if (!data.isRecurring && data.specificDate) {
      const [y, m, d] = data.specificDate.split('-').map((v) => parseInt(v, 10));
      resolvedDay = getIsoDayOfWeek(new Date(y, m - 1, d));
    }

    const updatedBlock: ScheduleBlock = {
      id,
      title: data.title.trim(),
      description: data.description?.trim() || undefined,
      isRecurring: data.isRecurring,
      dayOfWeek: resolvedDay,
      specificDate: data.isRecurring ? undefined : data.specificDate,
      startTime: data.startTime,
      endTime: data.endTime,
      colorTag: data.colorTag,
      reminderEnabled: data.reminderEnabled,
      notificationId: existing.notification_id ?? undefined,
      createdAt: existing.created_at,
    };

    const newNotificationId = await notificationService.scheduleH30(updatedBlock);

    await db.runAsync(
      `UPDATE schedules
       SET title = ?, description = ?, is_recurring = ?, day_of_week = ?, specific_date = ?,
           start_time = ?, end_time = ?, color_tag = ?, reminder_enabled = ?, notification_id = ?
       WHERE id = ?`,
      [
        updatedBlock.title,
        updatedBlock.description ?? null,
        updatedBlock.isRecurring ? 1 : 0,
        updatedBlock.dayOfWeek,
        updatedBlock.specificDate ?? null,
        updatedBlock.startTime,
        updatedBlock.endTime,
        updatedBlock.colorTag,
        updatedBlock.reminderEnabled ? 1 : 0,
        newNotificationId ?? null,
        id,
      ]
    );
  },

  async toggleReminder(id: string, enabled: boolean): Promise<void> {
    const db = await getDb();
    const existing = await db.getFirstAsync<ScheduleRow>('SELECT * FROM schedules WHERE id = ?', [
      id,
    ]);
    if (!existing) return;

    const block = mapRow(existing);
    block.reminderEnabled = enabled;

    const newNotificationId = await notificationService.scheduleH30(block);

    await db.runAsync(
      'UPDATE schedules SET reminder_enabled = ?, notification_id = ? WHERE id = ?',
      [enabled ? 1 : 0, newNotificationId ?? null, id]
    );
  },

  async removeSchedule(id: string): Promise<void> {
    const db = await getDb();
    const existing = await db.getFirstAsync<ScheduleRow>('SELECT * FROM schedules WHERE id = ?', [
      id,
    ]);
    if (existing?.notification_id) {
      await notificationService.cancel(existing.notification_id);
    }
    await db.runAsync('DELETE FROM schedules WHERE id = ?', [id]);
  },
};
