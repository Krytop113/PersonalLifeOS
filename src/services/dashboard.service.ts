import { DashboardOverview, PriorityLevel } from '../types/models';
import { getTodayDateString } from '../utils/date.utils';
import { assetMaintenanceService } from './asset-maintenance.service';
import { financeService } from './finance.service';
import { scheduleService } from './schedule.service';
import { todoService } from './todo.service';
import { wishlistService } from './wishlist.service';

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function getTodayIsoDayOfWeek(): number {
  const jsDay = new Date().getDay(); // 0 (Minggu) .. 6 (Sabtu)
  return jsDay === 0 ? 7 : jsDay; // 1 (Senin) .. 7 (Minggu)
}

function getMondayOfWeek(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const dashboardService = {
  async getOverview(): Promise<DashboardOverview> {
    const todayDate = getTodayDateString();
    const currentMonthKey = todayDate.slice(0, 7);
    const todayDow = getTodayIsoDayOfWeek();
    const weekStart = getMondayOfWeek(todayDate);

    const [finance, groupedTodos, allSchedules, maintSummary, wishGroups, allWishes] =
      await Promise.all([
        financeService.getMonthlyStats(currentMonthKey),
        todoService.getGroupedTodos(),
        scheduleService.getSchedulesForWeek(weekStart),
        assetMaintenanceService.getDashboardSummary(3),
        wishlistService.getGrouped(),
        wishlistService.getAll(),
      ]);

    const sortedTodayTodos = [...groupedTodos.hariIni].sort(
      (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    );
    const urgentTasks = [...groupedTodos.terlewat, ...sortedTodayTodos].slice(0, 3);

    const todaySchedules = allSchedules
      .filter((s) => (s.isRecurring ? s.dayOfWeek === todayDow : s.specificDate === todayDate))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const activeWishCount = allWishes.filter((w) => !w.isAchieved).length;

    return {
      todayDate,
      currentMonthKey,
      finance,
      todos: {
        overdueCount: groupedTodos.terlewat.length,
        todayCount: groupedTodos.hariIni.length,
        urgentTasks,
      },
      todaySchedules,
      maintenance: {
        totalAssets: maintSummary.totalAssets,
        overdueCount: maintSummary.overdueCount,
        dueSoonCount: maintSummary.dueSoonCount,
        safeCount: maintSummary.safeCount,
        urgentItems: maintSummary.urgentItems,
      },
      wishlist: {
        activeCount: activeWishCount,
        groups: wishGroups,
      },
    };
  },
};
