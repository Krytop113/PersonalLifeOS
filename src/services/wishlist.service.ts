import { getDb } from '../db/client';
import {
  WishlistGroup,
  WishlistGroupSummary,
  WishlistItem,
  WishlistType,
} from '../types/models';
import { getTodayDateString } from '../utils/date.utils';
import { generateId } from '../utils/id.utils';

interface WishlistRow {
  id: string;
  title: string;
  category_type: WishlistType;
  price: number | null;
  link: string | null;
  description: string | null;
  is_achieved: number;
  group_id: string | null;
  actual_price: number | null;
  purchased_at: string | null;
  created_at: string;
}

interface WishlistGroupRow {
  id: string;
  name: string;
  description: string | null;
  target_date: string | null;
  created_at: string;
}

function mapRowToWishlist(row: WishlistRow): WishlistItem {
  return {
    id: row.id,
    title: row.title,
    categoryType: row.category_type,
    price: row.price ?? undefined,
    link: row.link ?? undefined,
    description: row.description ?? undefined,
    isAchieved: row.is_achieved === 1,
    groupId: row.group_id ?? undefined,
    actualPrice: row.actual_price ?? undefined,
    purchasedAt: row.purchased_at ?? undefined,
    createdAt: row.created_at,
  };
}

function mapRowToGroup(row: WishlistGroupRow): WishlistGroup {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    targetDate: row.target_date ?? undefined,
    createdAt: row.created_at,
  };
}

export const wishlistService = {
  async getAll(type?: WishlistType): Promise<WishlistItem[]> {
    const db = await getDb();
    const rows = type
      ? await db.getAllAsync<WishlistRow>(
          'SELECT * FROM wishlists WHERE category_type = ? ORDER BY is_achieved ASC, created_at DESC',
          [type]
        )
      : await db.getAllAsync<WishlistRow>(
          'SELECT * FROM wishlists ORDER BY is_achieved ASC, created_at DESC'
        );

    return rows.map(mapRowToWishlist);
  },

  async getGroups(): Promise<WishlistGroup[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<WishlistGroupRow>(
      'SELECT * FROM wishlist_groups ORDER BY created_at DESC'
    );
    return rows.map(mapRowToGroup);
  },

  async createGroup(data: {
    name: string;
    description?: string;
    targetDate?: string;
  }): Promise<WishlistGroup> {
    const db = await getDb();
    const id = generateId('wgrp');
    const createdAt = new Date().toISOString();

    await db.runAsync(
      'INSERT INTO wishlist_groups (id, name, description, target_date, created_at) VALUES (?, ?, ?, ?, ?)',
      [
        id,
        data.name.trim(),
        data.description?.trim() || null,
        data.targetDate?.trim() || null,
        createdAt,
      ]
    );

    return {
      id,
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
      targetDate: data.targetDate?.trim() || undefined,
      createdAt,
    };
  },

  async updateGroup(
    id: string,
    data: {
      name: string;
      description?: string;
      targetDate?: string;
    }
  ): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'UPDATE wishlist_groups SET name = ?, description = ?, target_date = ? WHERE id = ?',
      [
        data.name.trim(),
        data.description?.trim() || null,
        data.targetDate?.trim() || null,
        id,
      ]
    );
  },

  async removeGroup(id: string): Promise<void> {
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE wishlists SET group_id = NULL WHERE group_id = ?', [id]);
      await db.runAsync('DELETE FROM wishlist_groups WHERE id = ?', [id]);
    });
  },

  async getGrouped(type?: WishlistType): Promise<WishlistGroupSummary[]> {
    const [groups, items] = await Promise.all([this.getGroups(), this.getAll(type)]);

    const buildSummary = (
      group: WishlistGroup | null,
      groupItems: WishlistItem[]
    ): WishlistGroupSummary => {
      const totalItems = groupItems.length;
      const achievedItems = groupItems.filter((i) => i.isAchieved).length;
      const totalEstimatedPrice = groupItems.reduce((sum, i) => sum + (i.price ?? 0), 0);
      const totalActualPrice = groupItems
        .filter((i) => i.isAchieved)
        .reduce((sum, i) => sum + (i.actualPrice ?? i.price ?? 0), 0);
      const progressPercentage =
        totalItems > 0 ? Math.round((achievedItems / totalItems) * 100) : 0;

      return {
        group,
        totalItems,
        achievedItems,
        totalEstimatedPrice,
        totalActualPrice,
        progressPercentage,
      };
    };

    const summaries: WishlistGroupSummary[] = groups.map((group) => {
      const groupItems = items.filter((i) => i.groupId === group.id);
      return buildSummary(group, groupItems);
    });

    const ungroupedItems = items.filter((i) => !i.groupId);
    if (ungroupedItems.length > 0 || summaries.length === 0) {
      summaries.push(buildSummary(null, ungroupedItems));
    }

    return summaries;
  },

  async create(data: {
    title: string;
    categoryType: WishlistType;
    price?: number;
    link?: string;
    description?: string;
    groupId?: string;
  }): Promise<WishlistItem> {
    const db = await getDb();
    const id = generateId('wish');
    const createdAt = new Date().toISOString();
    const isBarang = data.categoryType === 'barang';

    await db.runAsync(
      'INSERT INTO wishlists (id, title, category_type, price, link, description, is_achieved, group_id, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)',
      [
        id,
        data.title.trim(),
        data.categoryType,
        isBarang && data.price !== undefined ? Math.round(data.price) : null,
        isBarang ? data.link?.trim() || null : null,
        data.description?.trim() || null,
        data.groupId || null,
        createdAt,
      ]
    );

    return {
      id,
      title: data.title.trim(),
      categoryType: data.categoryType,
      price: isBarang && data.price !== undefined ? Math.round(data.price) : undefined,
      link: isBarang ? data.link?.trim() || undefined : undefined,
      description: data.description?.trim() || undefined,
      isAchieved: false,
      groupId: data.groupId || undefined,
      createdAt,
    };
  },

  async update(
    id: string,
    data: {
      title: string;
      categoryType: WishlistType;
      price?: number;
      link?: string;
      description?: string;
      groupId?: string;
    }
  ): Promise<void> {
    const db = await getDb();
    const isBarang = data.categoryType === 'barang';

    await db.runAsync(
      'UPDATE wishlists SET title = ?, category_type = ?, price = ?, link = ?, description = ?, group_id = ? WHERE id = ?',
      [
        data.title.trim(),
        data.categoryType,
        isBarang && data.price !== undefined ? Math.round(data.price) : null,
        isBarang ? data.link?.trim() || null : null,
        data.description?.trim() || null,
        data.groupId || null,
        id,
      ]
    );
  },

  async toggleAchieved(
    id: string,
    options: { logToExpense: boolean; actualPrice?: number } = { logToExpense: false }
  ): Promise<void> {
    const db = await getDb();
    const row = await db.getFirstAsync<WishlistRow>('SELECT * FROM wishlists WHERE id = ?', [id]);
    if (!row) return;

    const nextAchieved = row.is_achieved === 1 ? 0 : 1;

    await db.withTransactionAsync(async () => {
      if (nextAchieved === 1) {
        const finalPrice =
          options.actualPrice !== undefined
            ? Math.round(options.actualPrice)
            : Math.round(row.price ?? 0);
        const purchasedAt = new Date().toISOString();

        await db.runAsync(
          'UPDATE wishlists SET is_achieved = 1, actual_price = ?, purchased_at = ? WHERE id = ?',
          [row.category_type === 'barang' ? finalPrice : null, purchasedAt, id]
        );

        if (options.logToExpense && row.category_type === 'barang') {
          const today = getTodayDateString();
          const monthKey = today.slice(0, 7);
          const createdAt = new Date().toISOString();
          const txId = generateId('tx');
          const note = `Beli Wishlist: ${row.title} | Link: ${row.link || '-'} | ${row.description || '-'}`;

          await db.runAsync(
            'INSERT INTO transactions (id, type, amount, category, note, transaction_date, month_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [txId, 'expense', finalPrice, 'Belanja', note, today, monthKey, createdAt]
          );
        }
      } else {
        await db.runAsync(
          'UPDATE wishlists SET is_achieved = 0, actual_price = NULL, purchased_at = NULL WHERE id = ?',
          [id]
        );
      }
    });
  },

  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM wishlists WHERE id = ?', [id]);
  },
};
