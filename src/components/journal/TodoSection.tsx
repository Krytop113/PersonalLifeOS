import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, ChevronDown, ChevronRight, Circle, Trash2 } from 'lucide-react-native';
import { PriorityLevel, TodoItem } from '../../types/models';
import { COLORS } from '../common/theme';

export const PRIORITY_META: Record<PriorityLevel, { label: string; color: string }> = {
  high: { label: 'Tinggi', color: COLORS.expenseRed },
  medium: { label: 'Sedang', color: COLORS.warningAmber },
  low: { label: 'Rendah', color: COLORS.incomeGreen },
};

interface TodoSectionProps {
  title: string;
  items: TodoItem[];
  accentColor?: string;
  collapsible?: boolean;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onToggleComplete: (id: string) => void;
  onEdit: (item: TodoItem) => void;
  onDelete: (item: TodoItem) => void;
}

export function TodoSection({
  title,
  items,
  accentColor,
  collapsible,
  expanded = true,
  onToggleExpand,
  onToggleComplete,
  onEdit,
  onDelete,
}: TodoSectionProps) {
  if (items.length === 0) return null;
  const isCollapsed = collapsible && !expanded;

  return (
    <View style={styles.sectionContainer}>
      <TouchableOpacity
        activeOpacity={collapsible ? 0.7 : 1}
        onPress={() => collapsible && onToggleExpand?.()}
        style={styles.sectionHeader}
      >
        <View style={styles.sectionTitleRow}>
          {collapsible &&
            (expanded ? (
              <ChevronDown size={16} color={COLORS.textSecondary} />
            ) : (
              <ChevronRight size={16} color={COLORS.textSecondary} />
            ))}
          <Text style={[styles.sectionTitle, accentColor ? { color: accentColor } : null]}>
            {title}
          </Text>
        </View>
        <Text style={styles.sectionCount}>{items.length}</Text>
      </TouchableOpacity>

      {!isCollapsed &&
        items.map((item) => {
          const pMeta = PRIORITY_META[item.priority];
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => onEdit(item)}
              style={[
                styles.card,
                accentColor ? { borderLeftWidth: 3, borderLeftColor: accentColor } : null,
              ]}
            >
              <TouchableOpacity
                onPress={() => onToggleComplete(item.id)}
                style={styles.checkBtn}
              >
                {item.isCompleted ? (
                  <CheckCircle2 size={22} color={COLORS.incomeGreen} />
                ) : (
                  <Circle size={22} color={COLORS.textSecondary} />
                )}
              </TouchableOpacity>

              <View style={styles.cardBody}>
                <Text style={[styles.cardTitle, item.isCompleted && styles.cardTitleCompleted]}>
                  {item.title}
                </Text>
                {!!item.description && (
                  <Text style={styles.cardDesc} numberOfLines={2}>
                    {item.description}
                  </Text>
                )}
                <View style={styles.metaRow}>
                  <View style={[styles.badge, { backgroundColor: `${pMeta.color}22` }]}>
                    <Text style={[styles.badgeText, { color: pMeta.color }]}>{pMeta.label}</Text>
                  </View>
                  {!!item.deadline && (
                    <Text style={styles.deadlineText}>{item.deadline.replace('T', ' ')}</Text>
                  )}
                </View>
              </View>

              <TouchableOpacity onPress={() => onDelete(item)} style={styles.deleteBtn}>
                <Trash2 size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionContainer: { marginBottom: 18 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '700' },
  sectionCount: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.bgSurface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  checkBtn: { marginRight: 12, marginTop: 2 },
  cardBody: { flex: 1 },
  cardTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '600' },
  cardTitleCompleted: { textDecorationLine: 'line-through', color: COLORS.textSecondary },
  cardDesc: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  deadlineText: { color: COLORS.textSecondary, fontSize: 12 },
  deleteBtn: { padding: 4, marginLeft: 8 },
});
