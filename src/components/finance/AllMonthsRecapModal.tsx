import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AllMonthsRecap } from '../../types/models';
import { formatMonthYear, formatRupiah } from '../../utils/format.utils';
import { DarkModal } from '../common/DarkModal';
import { COLORS } from '../common/theme';

interface AllMonthsRecapModalProps {
  visible: boolean;
  recap: AllMonthsRecap | null;
  onClose: () => void;
}

export function AllMonthsRecapModal({ visible, recap, onClose }: AllMonthsRecapModalProps) {
  if (!recap) return null;

  const maxMonthlyValue = Math.max(
    1,
    ...recap.monthlySeries.map((m) => Math.max(m.income, m.expense))
  );
  const maxCatValue = Math.max(1, ...(recap.allTimeExpenseByCategory.map((c) => c.total)));

  return (
    <DarkModal visible={visible} title="Rekap Keseluruhan" onClose={onClose}>
      {/* Summary Cards */}
      <View style={styles.summaryGrid}>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Total Pemasukan</Text>
          <Text style={[styles.summaryVal, { color: COLORS.incomeGreen }]}>
            {formatRupiah(recap.totalAllTimeIncome)}
          </Text>
        </View>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Total Pengeluaran</Text>
          <Text style={[styles.summaryVal, { color: COLORS.expenseRed }]}>
            {formatRupiah(recap.totalAllTimeExpense)}
          </Text>
        </View>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Saldo Akumulasi</Text>
          <Text style={[styles.summaryVal, { color: COLORS.textPrimary }]}>
            {formatRupiah(recap.netAccumulatedBalance)}
          </Text>
        </View>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Rasio Tabungan</Text>
          <Text style={[styles.summaryVal, { color: COLORS.accentPrimary }]}>
            {recap.savingsRatePercentage}%
          </Text>
        </View>
      </View>

      {/* Monthly Bar Chart */}
      {recap.monthlySeries.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Grafik Bulanan (Pemasukan vs Pengeluaran)</Text>
          {recap.monthlySeries.map((m) => {
            const incPct = Math.max(4, Math.round((m.income / maxMonthlyValue) * 100));
            const expPct = Math.max(4, Math.round((m.expense / maxMonthlyValue) * 100));
            return (
              <View key={m.monthKey} style={styles.barGroup}>
                <Text style={styles.barLabel}>{formatMonthYear(m.monthKey)}</Text>
                <View style={styles.barRow}>
                  <View style={[styles.barFill, { width: `${incPct}%`, backgroundColor: COLORS.incomeGreen }]} />
                  <Text style={styles.barValue}>{formatRupiah(m.income)}</Text>
                </View>
                <View style={styles.barRow}>
                  <View style={[styles.barFill, { width: `${expPct}%`, backgroundColor: COLORS.expenseRed }]} />
                  <Text style={styles.barValue}>{formatRupiah(m.expense)}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Top Expense Categories */}
      {recap.allTimeExpenseByCategory.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Kategori Pengeluaran Terbesar</Text>
          {recap.allTimeExpenseByCategory.slice(0, 6).map((c) => {
            const pct = Math.max(4, Math.round((c.total / maxCatValue) * 100));
            return (
              <View key={c.category} style={styles.barGroup}>
                <View style={styles.catHeader}>
                  <Text style={styles.barLabel}>{c.category}</Text>
                  <Text style={styles.barValue}>
                    {formatRupiah(c.total)} ({c.percentage}%)
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: COLORS.warningAmber }]} />
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Automated Insights */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Penjelasan & Analisis Otomatis</Text>
        {recap.insights.map((text, idx) => (
          <View key={idx} style={styles.insightCard}>
            <Text style={styles.insightText}>• {text}</Text>
          </View>
        ))}
      </View>
    </DarkModal>
  );
}

const styles = StyleSheet.create({
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  summaryBox: {
    width: '48.5%',
    backgroundColor: COLORS.bgElevated,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  summaryLabel: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600', marginBottom: 4 },
  summaryVal: { fontSize: 14, fontWeight: '700' },
  section: { marginBottom: 16 },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '700', marginBottom: 8 },
  barGroup: { marginBottom: 10 },
  catHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barLabel: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '600', marginBottom: 3 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
  barTrack: {
    height: 8,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: { height: 8, borderRadius: 4 },
  barValue: { color: COLORS.textSecondary, fontSize: 11 },
  insightCard: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.accentPrimary,
  },
  insightText: { color: COLORS.textPrimary, fontSize: 12, lineHeight: 18 },
});
