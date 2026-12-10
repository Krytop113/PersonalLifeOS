export type PriorityLevel = 'high' | 'medium' | 'low';
export type WishlistType = 'barang' | 'skill';
export type TransactionType = 'income' | 'expense';

export interface TodoItem {
  id: string;
  title: string;
  description?: string;
  priority: PriorityLevel;
  deadline?: string; // ISO-8601 "YYYY-MM-DDTHH:mm"
  isCompleted: boolean;
  createdAt: string;
}

export interface WishlistItem {
  id: string;
  title: string;
  categoryType: WishlistType;
  price?: number; // Only for 'barang'
  link?: string; // Only for 'barang'
  description?: string;
  isAchieved: boolean;
  createdAt: string;
}

export interface FinanceCategory {
  id: string;
  name: string;
  type: TransactionType;
  isDefault: boolean;
}

export interface FinanceTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note?: string;
  transactionDate: string; // "YYYY-MM-DD"
  monthKey: string; // "YYYY-MM"
  createdAt: string;
}

export interface MonthlyFinanceStats {
  monthKey: string;
  monthIncome: number;
  monthExpense: number;
  monthNet: number;
  cumulativeBalance: number; // All-time accumulated balance up to monthKey
  topExpenseCategory?: { category: string; total: number; percentage: number };
  topIncomeCategory?: { category: string; total: number; percentage: number };
  expenseByCategory: { category: string; total: number; percentage: number }[];
  incomeByCategory: { category: string; total: number; percentage: number }[];
}

export interface HistoricalMonthSummary {
  monthKey: string;
  income: number;
  expense: number;
  net: number;
  topExpenseCategory: string;
}

export interface AllMonthsRecap {
  totalAllTimeIncome: number;
  totalAllTimeExpense: number;
  netAccumulatedBalance: number;
  savingsRatePercentage: number;
  averageMonthlyIncome: number;
  averageMonthlyExpense: number;
  monthlySeries: HistoricalMonthSummary[];
  allTimeExpenseByCategory: { category: string; total: number; percentage: number }[];
  highestExpenseMonth?: HistoricalMonthSummary;
  highestSavingsMonth?: HistoricalMonthSummary;
  insights: string[];
}

export interface ScheduleBlock {
  id: string;
  title: string;
  description?: string;
  isRecurring: boolean;
  dayOfWeek: number; // 1 (Senin) to 7 (Minggu)
  specificDate?: string; // "YYYY-MM-DD" when isRecurring is false
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
  colorTag: string;
  reminderEnabled: boolean;
  notificationId?: string;
  createdAt: string;
  isConflictingSecondary?: boolean; // Computed in service/layout: true if overlaps an earlier-created schedule
}
