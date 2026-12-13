import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Circle,
  Settings,
  ShoppingBag,
  Wallet,
  Wrench,
} from 'lucide-react-native';
import { COLORS } from '../components/common/theme';
import { dashboardService } from '../services/dashboard.service';
import { todoService } from '../services/todo.service';
import { DashboardOverview } from '../types/models';
import { formatRupiah } from '../utils/format.utils';

interface DashboardScreenProps {
  onOpenSettings?: () => void;
  onOpenMaintenance?: () => void;
}

const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatIndonesianDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return dateStr;
  return `${HARI_ID[d.getDay()]}, ${d.getDate()} ${BULAN_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export default function DashboardScreen({
  onOpenSettings,
  onOpenMaintenance,
}: DashboardScreenProps) {
  const navigation = useNavigation<any>();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    const data = await dashboardService.getOverview();
    setOverview(data);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadOverview();
    }, [loadOverview])
  );

  const handleToggleTodo = async (id: string) => {
    await todoService.toggleComplete(id);
    await loadOverview();
  };

  if (loading || !overview) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.accentPrimary} />
      </View>
    );
  }

  const { finance, todos, todaySchedules, maintenance, wishlist } = overview;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 1. Header Bar */}
      <View style={styles.headerBar}>
        <View>
          <Text style={styles.appTitle}>PersonalLifeOS</Text>
          <Text style={styles.dateSubtitle}>{formatIndonesianDate(overview.todayDate)}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={onOpenMaintenance} style={styles.headerIconBtn}>
            <Wrench size={19} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onOpenSettings} style={styles.headerIconBtn}>
            <Settings size={19} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Kartu Ringkasan Keuangan (Bulan Ini) */}
      <TouchableOpacity
        onPress={() => navigation.navigate('Keuangan')}
        style={styles.card}
        activeOpacity={0.85}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <Wallet size={17} color={COLORS.accentPrimary} />
            <Text style={styles.cardTitle}>Ringkasan Keuangan (Bulan Ini)</Text>
          </View>
          <ChevronRight size={16} color={COLORS.textSecondary} />
        </View>

        <Text style={styles.netLabel}>Selisih Bulan Ini</Text>
        <Text
          style={[
            styles.netAmount,
            { color: finance.monthNet >= 0 ? COLORS.incomeGreen : COLORS.expenseRed },
          ]}
        >
          {finance.monthNet >= 0 ? '+' : ''}
          {formatRupiah(finance.monthNet)}
        </Text>

        <View style={styles.financeSplitRow}>
          <View style={styles.financeBox}>
            <Text style={styles.financeBoxLabel}>Pemasukan</Text>
            <Text style={[styles.financeBoxValue, { color: COLORS.incomeGreen }]}>
              {formatRupiah(finance.monthIncome)}
            </Text>
          </View>
          <View style={styles.financeBox}>
            <Text style={styles.financeBoxLabel}>Pengeluaran</Text>
            <Text style={[styles.financeBoxValue, { color: COLORS.expenseRed }]}>
              {formatRupiah(finance.monthExpense)}
            </Text>
          </View>
        </View>

        <View style={styles.saldoPill}>
          <Text style={styles.saldoPillText}>
            Total Akumulasi Saldo: {formatRupiah(finance.cumulativeBalance)}
          </Text>
        </View>
      </TouchableOpacity>

      {/* 3. Kartu Fokus To-Do Hari Ini */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Fokus To-Do Hari Ini</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Catatan')}>
            <Text style={styles.linkText}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.counterRow}>
          <View style={[styles.counterBadge, { backgroundColor: `${COLORS.expenseRed}22` }]}>
            <Text style={[styles.counterBadgeText, { color: COLORS.expenseRed }]}>
              Terlewat: {todos.overdueCount}
            </Text>
          </View>
          <View style={[styles.counterBadge, { backgroundColor: `${COLORS.accentPrimary}22` }]}>
            <Text style={[styles.counterBadgeText, { color: COLORS.accentPrimary }]}>
              Hari Ini: {todos.todayCount}
            </Text>
          </View>
        </View>

        {todos.urgentTasks.length === 0 ? (
          <Text style={styles.emptyText}>Tidak ada tugas mendesak hari ini.</Text>
        ) : (
          todos.urgentTasks.map((task) => (
            <TouchableOpacity
              key={task.id}
              onPress={() => handleToggleTodo(task.id)}
              style={styles.todoRow}
            >
              {task.isCompleted ? (
                <CheckCircle2 size={19} color={COLORS.incomeGreen} />
              ) : (
                <Circle size={19} color={COLORS.textSecondary} />
              )}
              <Text style={styles.todoTitle} numberOfLines={1}>
                {task.title}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* 4. Kartu Jadwal Hari Ini */}
      <TouchableOpacity
        onPress={() => navigation.navigate('Jadwal')}
        style={styles.card}
        activeOpacity={0.85}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <CalendarClock size={17} color={COLORS.accentPrimary} />
            <Text style={styles.cardTitle}>Jadwal Hari Ini</Text>
          </View>
          <ChevronRight size={16} color={COLORS.textSecondary} />
        </View>

        {todaySchedules.length === 0 ? (
          <Text style={styles.emptyText}>Tidak ada jadwal terjadwal untuk hari ini.</Text>
        ) : (
          todaySchedules.map((block) => (
            <View key={block.id} style={styles.scheduleRow}>
              <View style={[styles.colorBar, { backgroundColor: block.colorTag }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.scheduleTitle} numberOfLines={1}>
                  {block.title}
                </Text>
                <Text style={styles.scheduleTime}>
                  {block.startTime} - {block.endTime}
                </Text>
              </View>
              <View style={styles.scheduleBadges}>
                {block.reminderEnabled && (
                  <View style={styles.h30Badge}>
                    <Bell size={11} color={COLORS.accentPrimary} />
                    <Text style={styles.h30Text}>H-30</Text>
                  </View>
                )}
                {block.isConflictingSecondary && (
                  <View style={styles.conflictBadge}>
                    <AlertTriangle size={11} color={COLORS.warningAmber} />
                    <Text style={styles.conflictText}>Bentrok</Text>
                  </View>
                )}
              </View>
            </View>
          ))
        )}
      </TouchableOpacity>

      {/* 5a. Kartu Ringkasan Perawatan Aset */}
      <TouchableOpacity
        onPress={onOpenMaintenance}
        style={styles.card}
        activeOpacity={0.85}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <Wrench size={17} color={COLORS.accentPrimary} />
            <Text style={styles.cardTitle}>Ringkasan Perawatan Aset</Text>
          </View>
          <ChevronRight size={16} color={COLORS.textSecondary} />
        </View>

        {maintenance.totalAssets === 0 ? (
          <Text style={styles.emptyText}>Belum ada aset tercatat. Ketuk untuk menambahkan.</Text>
        ) : maintenance.urgentItems.length === 0 ? (
          <Text style={[styles.emptyText, { color: COLORS.incomeGreen }]}>
            Semua jadwal perawatan aman ({maintenance.safeCount} item).
          </Text>
        ) : (
          <View style={{ gap: 6 }}>
            {maintenance.urgentItems.map(({ item, assetName, urgency }) => {
              const isOverdue = urgency === 'terlambat';
              const badgeColor = isOverdue ? COLORS.expenseRed : COLORS.warningAmber;
              return (
                <View key={item.id} style={styles.maintRow}>
                  <View style={[styles.counterBadge, { backgroundColor: `${badgeColor}22` }]}>
                    <Text style={[styles.counterBadgeText, { color: badgeColor }]}>
                      {isOverdue ? 'Terlewat' : 'Segera'}
                    </Text>
                  </View>
                  <Text style={styles.maintText} numberOfLines={1}>
                    {assetName} — {item.title}
                  </Text>
                  {!!item.nextDueDate && (
                    <Text style={styles.maintDate}>{item.nextDueDate}</Text>
                  )}
                </View>
              );
            })}
            {maintenance.safeCount > 0 && (
              <Text style={styles.safeCounterText}>
                +{maintenance.safeCount} perawatan lainnya aman
              </Text>
            )}
          </View>
        )}
      </TouchableOpacity>

      {/* 5b. Kartu Ringkasan Wishlist & Grup */}
      <TouchableOpacity
        onPress={() => navigation.navigate('Catatan')}
        style={styles.card}
        activeOpacity={0.85}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <ShoppingBag size={17} color={COLORS.accentPrimary} />
            <Text style={styles.cardTitle}>Progres Wishlist & Grup</Text>
          </View>
          <ChevronRight size={16} color={COLORS.textSecondary} />
        </View>

        <Text style={styles.wishSummaryMeta}>
          Total item aktif belum terbeli: {wishlist.activeCount}
        </Text>

        {wishlist.groups.slice(0, 3).map((summary) => {
          const groupName = summary.group?.name ?? 'Tanpa Label';
          const remaining = Math.max(0, summary.totalEstimatedPrice - summary.totalActualPrice);
          return (
            <View key={summary.group?.id ?? '__ungrouped__'} style={styles.wishGroupRow}>
              <Text style={styles.wishGroupText} numberOfLines={1}>
                {groupName} • {summary.achievedItems}/{summary.totalItems} terbeli • Sisa{' '}
                {formatRupiah(remaining)}
              </Text>
            </View>
          );
        })}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingTop: 4,
  },
  appTitle: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  dateSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  headerIconBtn: {
    backgroundColor: COLORS.bgSurface,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  linkText: {
    color: COLORS.accentPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  netLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  netAmount: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  financeSplitRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  financeBox: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  financeBoxLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  financeBoxValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 3,
  },
  saldoPill: {
    marginTop: 10,
    backgroundColor: `${COLORS.accentPrimary}18`,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  saldoPillText: {
    color: COLORS.accentPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  counterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  counterBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  counterBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontStyle: 'italic',
  },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  todoTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  colorBar: {
    width: 4,
    height: 30,
    borderRadius: 2,
  },
  scheduleTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  scheduleTime: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  scheduleBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  h30Badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: `${COLORS.accentPrimary}22`,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  h30Text: {
    color: COLORS.accentPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  conflictBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: `${COLORS.warningAmber}22`,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  conflictText: {
    color: COLORS.warningAmber,
    fontSize: 10,
    fontWeight: '700',
  },
  maintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  maintText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  maintDate: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  safeCounterText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  wishSummaryMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginBottom: 6,
  },
  wishGroupRow: {
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  wishGroupText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '500',
  },
});
