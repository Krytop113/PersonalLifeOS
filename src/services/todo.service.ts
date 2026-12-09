import { getDb } from '../db/client';
import { PriorityLevel, TodoItem } from '../types/models';
import { formatDateTimeLocal, getTodayDateString } from '../utils/date.utils';
import { generateId } from '../utils/id.utils';

export interface GroupedTodos {
  terlewat: TodoItem[];
  hariIni: TodoItem[];
  mendatang: TodoItem[];
  tanpaDeadline: TodoItem[];
  selesai: TodoItem[];
}

interface TodoRow {
  id: string;
  title: string;
  description: string | null;
  priority: PriorityLevel;
  deadline: string | null;
  is_completed: number;
  created_at: string;
}

function mapRowToTodo(row: TodoRow): TodoItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    priority: row.priority,
    deadline: row.deadline ?? undefined,
    isCompleted: row.is_completed === 1,
    createdAt: row.created_at,
  };
}

export const todoService = {
  async getGroupedTodos(): Promise<GroupedTodos> {
    const db = await getDb();
    const rows = await db.getAllAsync<TodoRow>(
      'SELECT * FROM todos ORDER BY is_completed ASC, deadline ASC, created_at DESC'
    );

    const nowStr = formatDateTimeLocal(new Date());
    const todayStr = getTodayDateString();

    const grouped: GroupedTodos = {
      terlewat: [],
      hariIni: [],
      mendatang: [],
      tanpaDeadline: [],
      selesai: [],
    };

    for (const row of rows) {
      const item = mapRowToTodo(row);
      if (item.isCompleted) {
        grouped.selesai.push(item);
        continue;
      }

      if (!item.deadline) {
        grouped.tanpaDeadline.push(item);
        continue;
      }

      const deadlineDate = item.deadline.slice(0, 10);
      if (item.deadline < nowStr) {
        grouped.terlewat.push(item);
      } else if (deadlineDate === todayStr) {
        grouped.hariIni.push(item);
      } else {
        grouped.mendatang.push(item);
      }
    }

    return grouped;
  },

  async create(data: {
    title: string;
    description?: string;
    priority: PriorityLevel;
    deadline?: string;
  }): Promise<TodoItem> {
    const db = await getDb();
    const id = generateId('todo');
    const createdAt = new Date().toISOString();

    await db.runAsync(
      'INSERT INTO todos (id, title, description, priority, deadline, is_completed, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)',
      [
        id,
        data.title.trim(),
        data.description?.trim() || null,
        data.priority,
        data.deadline || null,
        createdAt,
      ]
    );

    return {
      id,
      title: data.title.trim(),
      description: data.description?.trim() || undefined,
      priority: data.priority,
      deadline: data.deadline || undefined,
      isCompleted: false,
      createdAt,
    };
  },

  async update(
    id: string,
    data: {
      title: string;
      description?: string;
      priority: PriorityLevel;
      deadline?: string;
    }
  ): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'UPDATE todos SET title = ?, description = ?, priority = ?, deadline = ? WHERE id = ?',
      [
        data.title.trim(),
        data.description?.trim() || null,
        data.priority,
        data.deadline || null,
        id,
      ]
    );
  },

  async toggleComplete(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'UPDATE todos SET is_completed = CASE WHEN is_completed = 1 THEN 0 ELSE 1 END WHERE id = ?',
      [id]
    );
  },

  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM todos WHERE id = ?', [id]);
  },
};
