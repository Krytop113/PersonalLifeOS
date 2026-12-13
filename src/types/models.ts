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
  groupId?: string;
  actualPrice?: number;
  purchasedAt?: string;
  createdAt: string;
}

export interface WishlistGroup {
  id: string;
  name: string;
  description?: string;
  targetDate?: string;
  createdAt: string;
}

export interface WishlistGroupSummary {
  group: WishlistGroup | null;
  totalItems: number;
  achievedItems: number;
  totalEstimatedPrice: number;
  totalActualPrice: number;
  progressPercentage: number;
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

export type AssetCategory = 'motor' | 'mobil' | 'rumah' | 'elektronik' | 'lainnya';
export type MaintenanceUrgency = 'aman' | 'segera' | 'terlambat';

export interface AssetItem {
  id: string;
  name: string;
  category: AssetCategory;
  currentOdometer?: number;
  unitLabel?: string;
  notes?: string;
  createdAt: string;
}

export interface MaintenanceItem {
  id: string;
  assetId: string;
  title: string;
  intervalDays?: number;
  intervalOdometer?: number;
  lastServiceDate?: string;
  lastServiceOdometer?: number;
  nextDueDate?: string;
  nextDueOdometer?: number;
  estimatedCost?: number;
  notes?: string;
  createdAt: string;
  urgency?: MaintenanceUrgency;
}

export interface MaintenanceLog {
  id: string;
  maintenanceItemId: string;
  assetId: string;
  serviceDate: string;
  odometerAtService?: number;
  cost: number;
  notes?: string;
  createdAt: string;
}

export interface MaintenanceDashboardSummary {
  totalAssets: number;
  overdueCount: number;
  dueSoonCount: number;
  totalSpentAllTime: number;
  totalSpentThisMonth: number;
}

export interface DashboardUrgentMaintenanceItem {
  item: MaintenanceItem;
  assetName: string;
  urgency: MaintenanceUrgency;
}

export interface DashboardOverview {
  todayDate: string;
  currentMonthKey: string;
  finance: MonthlyFinanceStats;
  todos: {
    overdueCount: number;
    todayCount: number;
    urgentTasks: TodoItem[];
  };
  todaySchedules: ScheduleBlock[];
  maintenance: {
    totalAssets: number;
    overdueCount: number;
    dueSoonCount: number;
    safeCount: number;
    urgentItems: DashboardUrgentMaintenanceItem[];
  };
  wishlist: {
    activeCount: number;
    groups: WishlistGroupSummary[];
  };
}
