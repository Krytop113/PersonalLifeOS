import { getDb } from '../db/client';
import {
  AssetCategory,
  AssetItem,
  MaintenanceDashboardSummary,
  MaintenanceItem,
  MaintenanceLog,
  MaintenanceUrgency,
} from '../types/models';
import { getTodayDateString } from '../utils/date.utils';
import { generateId } from '../utils/id.utils';

interface AssetRow {
  id: string;
  name: string;
  category: AssetCategory;
  current_odometer: number | null;
  unit_label: string | null;
  notes: string | null;
  created_at: string;
}

interface MaintenanceItemRow {
  id: string;
  asset_id: string;
  title: string;
  interval_days: number | null;
  interval_odometer: number | null;
  last_service_date: string | null;
  last_service_odometer: number | null;
  next_due_date: string | null;
  next_due_odometer: number | null;
  estimated_cost: number | null;
  notes: string | null;
  created_at: string;
}

interface MaintenanceLogRow {
  id: string;
  maintenance_item_id: string;
  asset_id: string;
  service_date: string;
  odometer_at_service: number | null;
  cost: number;
  notes: string | null;
  created_at: string;
}

export interface UrgentMaintenanceItem {
  item: MaintenanceItem;
  assetName: string;
  urgency: MaintenanceUrgency;
}

export interface ExtendedMaintenanceDashboardSummary extends MaintenanceDashboardSummary {
  safeCount: number;
  urgentItems: UrgentMaintenanceItem[];
}

function addDaysToDate(dateStr: string, days: number): string {
  const base = new Date(`${dateStr}T00:00:00`);
  if (isNaN(base.getTime())) return dateStr;
  base.setDate(base.getDate() + days);
  const yyyy = base.getFullYear();
  const mm = String(base.getMonth() + 1).padStart(2, '0');
  const dd = String(base.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function computeUrgency(
  item: MaintenanceItem,
  currentOdometer?: number,
  todayStr: string = getTodayDateString()
): MaintenanceUrgency {
  if (item.nextDueDate && item.nextDueDate < todayStr) {
    return 'terlambat';
  }
  if (
    currentOdometer !== undefined &&
    item.nextDueOdometer !== undefined &&
    currentOdometer >= item.nextDueOdometer
  ) {
    return 'terlambat';
  }
  if (item.nextDueDate) {
    const soonLimit = addDaysToDate(todayStr, 14);
    if (item.nextDueDate <= soonLimit) {
      return 'segera';
    }
  }
  return 'aman';
}

function mapAssetRow(row: AssetRow): AssetItem {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    currentOdometer: row.current_odometer ?? undefined,
    unitLabel: row.unit_label ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

function mapItemRow(row: MaintenanceItemRow): MaintenanceItem {
  return {
    id: row.id,
    assetId: row.asset_id,
    title: row.title,
    intervalDays: row.interval_days ?? undefined,
    intervalOdometer: row.interval_odometer ?? undefined,
    lastServiceDate: row.last_service_date ?? undefined,
    lastServiceOdometer: row.last_service_odometer ?? undefined,
    nextDueDate: row.next_due_date ?? undefined,
    nextDueOdometer: row.next_due_odometer ?? undefined,
    estimatedCost: row.estimated_cost ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

function mapLogRow(row: MaintenanceLogRow): MaintenanceLog {
  return {
    id: row.id,
    maintenanceItemId: row.maintenance_item_id,
    assetId: row.asset_id,
    serviceDate: row.service_date,
    odometerAtService: row.odometer_at_service ?? undefined,
    cost: row.cost,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

export const assetMaintenanceService = {
  async getAssets(): Promise<AssetItem[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<AssetRow>('SELECT * FROM assets ORDER BY created_at DESC');
    return rows.map(mapAssetRow);
  },

  async createAsset(data: {
    name: string;
    category: AssetCategory;
    currentOdometer?: number;
    unitLabel?: string;
    notes?: string;
  }): Promise<AssetItem> {
    const db = await getDb();
    const id = generateId('ast');
    const createdAt = new Date().toISOString();

    await db.runAsync(
      'INSERT INTO assets (id, name, category, current_odometer, unit_label, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        data.name.trim(),
        data.category,
        data.currentOdometer ?? null,
        data.unitLabel?.trim() || 'km',
        data.notes?.trim() || null,
        createdAt,
      ]
    );

    return {
      id,
      name: data.name.trim(),
      category: data.category,
      currentOdometer: data.currentOdometer,
      unitLabel: data.unitLabel?.trim() || 'km',
      notes: data.notes?.trim() || undefined,
      createdAt,
    };
  },

  async updateAsset(
    id: string,
    data: {
      name: string;
      category: AssetCategory;
      currentOdometer?: number;
      unitLabel?: string;
      notes?: string;
    }
  ): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'UPDATE assets SET name = ?, category = ?, current_odometer = ?, unit_label = ?, notes = ? WHERE id = ?',
      [
        data.name.trim(),
        data.category,
        data.currentOdometer ?? null,
        data.unitLabel?.trim() || 'km',
        data.notes?.trim() || null,
        id,
      ]
    );
  },

  async removeAsset(id: string): Promise<void> {
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM maintenance_logs WHERE asset_id = ?', [id]);
      await db.runAsync('DELETE FROM maintenance_items WHERE asset_id = ?', [id]);
      await db.runAsync('DELETE FROM assets WHERE id = ?', [id]);
    });
  },

  async getMaintenanceItems(assetId?: string): Promise<MaintenanceItem[]> {
    const db = await getDb();
    const [itemRows, assetRows] = await Promise.all([
      assetId
        ? db.getAllAsync<MaintenanceItemRow>(
            'SELECT * FROM maintenance_items WHERE asset_id = ? ORDER BY created_at DESC',
            [assetId]
          )
        : db.getAllAsync<MaintenanceItemRow>(
            'SELECT * FROM maintenance_items ORDER BY created_at DESC'
          ),
      db.getAllAsync<AssetRow>('SELECT * FROM assets'),
    ]);

    const assetMap = new Map(assetRows.map((a) => [a.id, a]));
    const today = getTodayDateString();

    return itemRows.map((row) => {
      const item = mapItemRow(row);
      const asset = assetMap.get(row.asset_id);
      item.urgency = computeUrgency(item, asset?.current_odometer ?? undefined, today);
      return item;
    });
  },

  async createMaintenanceItem(data: {
    assetId: string;
    title: string;
    intervalDays?: number;
    intervalOdometer?: number;
    lastServiceDate?: string;
    lastServiceOdometer?: number;
    estimatedCost?: number;
    notes?: string;
  }): Promise<MaintenanceItem> {
    const db = await getDb();
    const id = generateId('mnt');
    const createdAt = new Date().toISOString();

    const baseDate = data.lastServiceDate || getTodayDateString();
    const nextDueDate =
      data.intervalDays !== undefined && data.intervalDays > 0
        ? addDaysToDate(baseDate, data.intervalDays)
        : undefined;

    const nextDueOdometer =
      data.intervalOdometer !== undefined &&
      data.intervalOdometer > 0 &&
      data.lastServiceOdometer !== undefined
        ? data.lastServiceOdometer + data.intervalOdometer
        : undefined;

    await db.runAsync(
      `INSERT INTO maintenance_items (
        id, asset_id, title, interval_days, interval_odometer,
        last_service_date, last_service_odometer, next_due_date, next_due_odometer,
        estimated_cost, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.assetId,
        data.title.trim(),
        data.intervalDays ?? null,
        data.intervalOdometer ?? null,
        data.lastServiceDate ?? null,
        data.lastServiceOdometer ?? null,
        nextDueDate ?? null,
        nextDueOdometer ?? null,
        data.estimatedCost ?? null,
        data.notes?.trim() || null,
        createdAt,
      ]
    );

    return {
      id,
      assetId: data.assetId,
      title: data.title.trim(),
      intervalDays: data.intervalDays,
      intervalOdometer: data.intervalOdometer,
      lastServiceDate: data.lastServiceDate,
      lastServiceOdometer: data.lastServiceOdometer,
      nextDueDate,
      nextDueOdometer,
      estimatedCost: data.estimatedCost,
      notes: data.notes?.trim() || undefined,
      createdAt,
    };
  },

  async removeMaintenanceItem(id: string): Promise<void> {
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM maintenance_logs WHERE maintenance_item_id = ?', [id]);
      await db.runAsync('DELETE FROM maintenance_items WHERE id = ?', [id]);
    });
  },

  async getMaintenanceLogs(assetId?: string): Promise<MaintenanceLog[]> {
    const db = await getDb();
    const rows = assetId
      ? await db.getAllAsync<MaintenanceLogRow>(
          'SELECT * FROM maintenance_logs WHERE asset_id = ? ORDER BY service_date DESC, created_at DESC',
          [assetId]
        )
      : await db.getAllAsync<MaintenanceLogRow>(
          'SELECT * FROM maintenance_logs ORDER BY service_date DESC, created_at DESC'
        );
    return rows.map(mapLogRow);
  },

  async recordMaintenanceLog(data: {
    maintenanceItemId: string;
    assetId: string;
    serviceDate: string;
    odometerAtService?: number;
    cost: number;
    notes?: string;
    logToExpense?: boolean;
  }): Promise<MaintenanceLog> {
    const db = await getDb();
    const id = generateId('mlog');
    const createdAt = new Date().toISOString();
    const cleanCost = Math.max(0, Math.round(data.cost));

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        'INSERT INTO maintenance_logs (id, maintenance_item_id, asset_id, service_date, odometer_at_service, cost, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          id,
          data.maintenanceItemId,
          data.assetId,
          data.serviceDate,
          data.odometerAtService ?? null,
          cleanCost,
          data.notes?.trim() || null,
          createdAt,
        ]
      );

      const itemRow = await db.getFirstAsync<MaintenanceItemRow>(
        'SELECT * FROM maintenance_items WHERE id = ?',
        [data.maintenanceItemId]
      );

      if (itemRow) {
        const nextDueDate =
          itemRow.interval_days !== null && itemRow.interval_days > 0
            ? addDaysToDate(data.serviceDate, itemRow.interval_days)
            : itemRow.next_due_date;

        const nextDueOdometer =
          itemRow.interval_odometer !== null &&
          itemRow.interval_odometer > 0 &&
          data.odometerAtService !== undefined
            ? data.odometerAtService + itemRow.interval_odometer
            : itemRow.next_due_odometer;

        await db.runAsync(
          'UPDATE maintenance_items SET last_service_date = ?, last_service_odometer = ?, next_due_date = ?, next_due_odometer = ? WHERE id = ?',
          [
            data.serviceDate,
            data.odometerAtService ?? itemRow.last_service_odometer,
            nextDueDate ?? null,
            nextDueOdometer ?? null,
            data.maintenanceItemId,
          ]
        );
      }

      if (data.odometerAtService !== undefined) {
        const assetRow = await db.getFirstAsync<AssetRow>('SELECT * FROM assets WHERE id = ?', [
          data.assetId,
        ]);
        if (
          assetRow &&
          (assetRow.current_odometer === null || data.odometerAtService > assetRow.current_odometer)
        ) {
          await db.runAsync('UPDATE assets SET current_odometer = ? WHERE id = ?', [
            data.odometerAtService,
            data.assetId,
          ]);
        }
      }

      if (data.logToExpense && cleanCost > 0) {
        const txId = generateId('tx');
        const monthKey = data.serviceDate.slice(0, 7);
        const note = `Perawatan Aset: ${itemRow?.title ?? 'Servis'}${data.notes?.trim() ? ` - ${data.notes.trim()}` : ''}`;
        await db.runAsync(
          'INSERT INTO transactions (id, type, amount, category, note, transaction_date, month_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [txId, 'expense', cleanCost, 'Tagihan', note, data.serviceDate, monthKey, createdAt]
        );
      }
    });

    return {
      id,
      maintenanceItemId: data.maintenanceItemId,
      assetId: data.assetId,
      serviceDate: data.serviceDate,
      odometerAtService: data.odometerAtService,
      cost: cleanCost,
      notes: data.notes?.trim() || undefined,
      createdAt,
    };
  },

  async getDashboardSummary(limit = 3): Promise<ExtendedMaintenanceDashboardSummary> {
    const db = await getDb();
    const [assets, items, logs] = await Promise.all([
      this.getAssets(),
      this.getMaintenanceItems(),
      this.getMaintenanceLogs(),
    ]);

    const assetMap = new Map(assets.map((a) => [a.id, a.name]));
    const today = getTodayDateString();
    const currentMonthKey = today.slice(0, 7);

    let overdueCount = 0;
    let dueSoonCount = 0;
    let safeCount = 0;
    const urgentList: UrgentMaintenanceItem[] = [];

    for (const item of items) {
      const urgency = item.urgency ?? 'aman';
      if (urgency === 'terlambat') {
        overdueCount++;
        urgentList.push({
          item,
          assetName: assetMap.get(item.assetId) ?? 'Aset',
          urgency,
        });
      } else if (urgency === 'segera') {
        dueSoonCount++;
        urgentList.push({
          item,
          assetName: assetMap.get(item.assetId) ?? 'Aset',
          urgency,
        });
      } else {
        safeCount++;
      }
    }

    urgentList.sort((a, b) => {
      if (a.urgency !== b.urgency) {
        return a.urgency === 'terlambat' ? -1 : 1;
      }
      return (a.item.nextDueDate ?? '9999-12-31').localeCompare(
        b.item.nextDueDate ?? '9999-12-31'
      );
    });

    const totalSpentAllTime = logs.reduce((sum, l) => sum + l.cost, 0);
    const totalSpentThisMonth = logs
      .filter((l) => l.serviceDate.startsWith(currentMonthKey))
      .reduce((sum, l) => sum + l.cost, 0);

    return {
      totalAssets: assets.length,
      overdueCount,
      dueSoonCount,
      safeCount,
      totalSpentAllTime,
      totalSpentThisMonth,
      urgentItems: urgentList.slice(0, limit),
    };
  },
};
