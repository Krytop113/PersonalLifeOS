import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { FinanceTransaction } from '../../types/models';
import { formatRupiah } from '../../utils/format.utils';
import { COLORS } from '../common/theme';

interface TransactionItemProps {
  item: FinanceTransaction;
  onDelete: (item: FinanceTransaction) => void;
}

export function TransactionItem({ item, onDelete }: TransactionItemProps) {
  const isIncome = item.type === 'income';
  const amountColor = isIncome ? COLORS.incomeGreen : COLORS.expenseRed;

  return (
    <View style={styles.card}>
      <View style={styles.body}>
        <Text style={styles.category}>{item.category}</Text>
        {!!item.note && (
          <Text style={styles.note} numberOfLines={2}>
            {item.note}
          </Text>
        )}
        <Text style={styles.date}>{item.transactionDate}</Text>
      </View>

      <Text style={[styles.amount, { color: amountColor }]}>
        {isIncome ? '+' : '-'}
        {formatRupiah(item.amount)}
      </Text>

      <TouchableOpacity onPress={() => onDelete(item)} style={styles.deleteBtn}>
        <Trash2 size={17} color={COLORS.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgSurface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  body: { flex: 1, marginRight: 10 },
  category: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '700' },
  note: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  date: { color: COLORS.textSecondary, fontSize: 11, marginTop: 4 },
  amount: { fontSize: 14, fontWeight: '700' },
  deleteBtn: { padding: 4, marginLeft: 8 },
});
