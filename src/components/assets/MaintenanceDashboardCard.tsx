import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight, Wrench } from 'lucide-react-native';
import { ExtendedMaintenanceDashboardSummary } from '../../services/asset-maintenance.service';
import { COLORS } from '../common/theme';

interface MaintenanceDashboardCardProps {
  summary: ExtendedMaintenanceDashboardSummary;
  onPress: () => void;
}

export function MaintenanceDashboardCard({ summary, onPress }: MaintenanceDashboardCardProps) {
  if (summary.totalAssets === 0) {
    return null;
  }

  return (
    <TouchableOpacity onPress={onPress} style={styles.card} activeOpacity={0.85}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Wrench size={16} color={COLORS.accentPrimary} />
          <Text style={styles.title}>Ringkasan Perawatan Aset</Text>
        </View>
        <ChevronRight size={16} color={COLORS.textSecondary} />
      </View>

      {summary.urgentItems.length === 0 ? (
        <Text style={styles.allSafeText}>
          Semua jadwal perawatan aman ({summary.safeCount} item).
        </Text>
      ) : (
        <View style={styles.listWrap}>
          {summary.urgentItems.map(({ item, assetName, urgency }) => {
            const isOverdue = urgency === 'terlambat';
            const badgeColor = isOverdue ? COLORS.expenseRed : COLORS.warningAmber;
            const badgeLabel = isOverdue ? 'Terlewat' : 'Segera';
            return (
              <View key={item.id} style={styles.itemRow}>
                <View style={[styles.badge, { backgroundColor: `${badgeColor}22` }]}>
                  <Text style={[styles.badgeText, { color: badgeColor }]}>{badgeLabel}</Text>
                </View>
                <Text style={styles.itemText} numberOfLines={1}>
                  {assetName} — {item.title}
                </Text>
                {!!item.nextDueDate && (
                  <Text style={styles.dueText}>{item.nextDueDate}</Text>
                )}
              </View>
            );
          })}

          {summary.safeCount > 0 && (
            <Text style={styles.safeCounterText}>
              +{summary.safeCount} perawatan lainnya aman
            </Text>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  allSafeText: {
    color: COLORS.incomeGreen,
    fontSize: 12,
    fontWeight: '600',
  },
  listWrap: {
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  itemText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  dueText: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  safeCounterText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
});
