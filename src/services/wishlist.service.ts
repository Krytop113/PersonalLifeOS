import { getDb } from '../db/client';
import { WishlistItem, WishlistType } from '../types/models';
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

  async create(data: {
    title: string;
    categoryType: WishlistType;
    price?: number;
    link?: string;
    description?: string;
  }): Promise<WishlistItem> {
    const db = await getDb();
    const id = generateId('wish');
    const createdAt = new Date().toISOString();
    const isBarang = data.categoryType === 'barang';

    await db.runAsync(
      'INSERT INTO wishlists (id, title, category_type, price, link, description, is_achieved, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)',
      [
        id,
        data.title.trim(),
        data.categoryType,
        isBarang && data.price !== undefined ? Math.round(data.price) : null,
        isBarang ? data.link?.trim() || null : null,
        data.description?.trim() || null,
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
    }
  ): Promise<void> {
    const db = await getDb();
    const isBarang = data.categoryType === 'barang';

    await db.runAsync(
      'UPDATE wishlists SET title = ?, category_type = ?, price = ?, link = ?, description = ? WHERE id = ?',
      [
        data.title.trim(),
        data.categoryType,
        isBarang && data.price !== undefined ? Math.round(data.price) : null,
        isBarang ? data.link?.trim() || null : null,
        data.description?.trim() || null,
        id,
      ]
    );
  },

  async toggleAchieved(id: string, logToExpense: boolean): Promise<void> {
    const db = await getDb();
    const row = await db.getFirstAsync<WishlistRow>('SELECT * FROM wishlists WHERE id = ?', [id]);
    if (!row) return;

    const nextAchieved = row.is_achieved === 1 ? 0 : 1;

    await db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE wishlists SET is_achieved = ? WHERE id = ?', [nextAchieved, id]);

      if (nextAchieved === 1 && logToExpense && row.category_type === 'barang') {
        const today = getTodayDateString();
        const monthKey = today.slice(0, 7);
        const createdAt = new Date().toISOString();
        const txId = generateId('tx');
        const note = `Beli Wishlist: ${row.title} | Link: ${row.link || '-'} | ${row.description || '-'}`;

        await db.runAsync(
          'INSERT INTO transactions (id, type, amount, category, note, transaction_date, month_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [txId, 'expense', Math.round(row.price ?? 0), 'Belanja', note, today, monthKey, createdAt]
        );
      }
    });
  },

  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM wishlists WHERE id = ?', [id]);
  },
};
