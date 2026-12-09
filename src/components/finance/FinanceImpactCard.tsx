import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { HistoricalMonthSummary, MonthlyFinanceStats } from '../../types/models';
import { formatMonthYear, formatRupiah } from '../../utils/format.utils';
import { COLORS } from '../common/theme';

interface FinanceImpactCardProps {
  stats: MonthlyFinanceStats;
  history: HistoricalMonthSummary[];
}

export function FinanceImpactCard({ stats, history }: FinanceImpactCardProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Dampak Terbesar Bulan Ini</Text>
      <View style={styles.impactRow}>
        <View style={styles.impactBox}>
          <Text style={styles.impactLabel}>Pengeluaran Terbesar</Text>
          {stats.topExpenseCategory ? (
            <>
              <Text style={styles.impactCat} numberOfLines={1}>
                {stats.topExpenseCategory.category}
              </Text>
              <Text style={[styles.impactAmount, { color: COLORS.expenseRed }]}>
                {formatRupiah(stats.topExpenseCategory.total)} ({stats.topExpenseCategory.percentage}
                %)
              </Text>
            </>
          ) : (
            <Text style={styles.emptyDash}>-</Text>
          )}
        </View>

        <View style={styles.impactBox}>
          <Text style={styles.impactLabel}>Pemasukan Terbesar</Text>
          {stats.topIncomeCategory ? (
            <>
              <Text style={styles.impactCat} numberOfLines={1}>
                {stats.topIncomeCategory.category}
              </Text>
              <Text style={[styles.impactAmount, { color: COLORS.incomeGreen }]}>
                {formatRupiah(stats.topIncomeCategory.total)} ({stats.topIncomeCategory.percentage}
                %)
              </Text>
            </>
          ) : (
            <Text style={styles.emptyDash}>-</Text>
          )}
        </View>
      </View>

      {history.length > 0 && (
        <View style={styles.historyBlock}>
          <Text style={styles.sectionTitle}>Riwayat Bulanan</Text>
          {history.slice(0, 6).map((item) => (
            <View key={item.monthKey} style={styles.historyRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.historyMonth}>{formatMonthYear(item.monthKey)}</Text>
                <Text style={styles.historySub}>
                  Terbesar: {item.topExpenseCategory}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text
                  style={[
                    styles.historyNet,
                    { color: item.net >= 0 ? COLORS.incomeGreen : COLORS.expenseRed },
                  ]}
                >
                  {formatRupiah(item.net)}
                </Text>
                <Text style={styles.historySub}>
                  +{formatRupiah(item.income)} / -{formatRupiah(item.expense)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  impactRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  impactBox: {
    flex: 1,
    backgroundColor: COLORS.bgSurface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  impactLabel: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600', marginBottom: 4 },
  impactCat: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '700' },
  impactAmount: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  emptyDash: { color: COLORS.textSecondary, fontSize: 14, marginTop: 4 },
  historyBlock: { marginTop: 4 },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.bgSurface,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  historyMonth: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '700' },
  historyNet: { fontSize: 13, fontWeight: '700' },
  historySub: { color: COLORS.textSecondary, fontSize: 11, marginTop: 2 },
});
