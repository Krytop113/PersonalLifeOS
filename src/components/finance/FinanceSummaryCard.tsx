import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MonthlyFinanceStats } from '../../types/models';
import { formatRupiah } from '../../utils/format.utils';
import { COLORS } from '../common/theme';

interface FinanceSummaryCardProps {
  stats: MonthlyFinanceStats;
}

export function FinanceSummaryCard({ stats }: FinanceSummaryCardProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.mainCard}>
        <View style={styles.row}>
          <View style={styles.col}>
            <Text style={styles.label}>Pemasukan</Text>
            <Text style={[styles.value, { color: COLORS.incomeGreen }]}>
              {formatRupiah(stats.monthIncome)}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.col}>
            <Text style={styles.label}>Pengeluaran</Text>
            <Text style={[styles.value, { color: COLORS.expenseRed }]}>
              {formatRupiah(stats.monthExpense)}
            </Text>
          </View>
        </View>

        <View style={styles.netRow}>
          <Text style={styles.netLabel}>Selisih Bulan Ini</Text>
          <Text
            style={[
              styles.netValue,
              { color: stats.monthNet >= 0 ? COLORS.incomeGreen : COLORS.expenseRed },
            ]}
          >
            {formatRupiah(stats.monthNet)}
          </Text>
        </View>
      </View>

      <View style={styles.cumCard}>
        <Text style={styles.cumLabel}>Total Akumulasi Saldo</Text>
        <Text
          style={[
            styles.cumValue,
            { color: stats.cumulativeBalance >= 0 ? COLORS.textPrimary : COLORS.expenseRed },
          ]}
        >
          {formatRupiah(stats.cumulativeBalance)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 10, marginBottom: 16 },
  mainCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  col: { flex: 1 },
  divider: {
    width: 1,
    height: 36,
    backgroundColor: COLORS.borderSubtle,
    marginHorizontal: 12,
  },
  label: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 4 },
  value: { fontSize: 16, fontWeight: '700' },
  netRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  netLabel: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  netValue: { fontSize: 15, fontWeight: '700' },
  cumCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.bgElevated,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  cumLabel: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  cumValue: { fontSize: 16, fontWeight: '700' },
});
