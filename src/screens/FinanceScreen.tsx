import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BarChart3, ChevronLeft, ChevronRight, FolderCog, Trash2 } from 'lucide-react-native';
import { AllMonthsRecapModal } from '../components/finance/AllMonthsRecapModal';
import { DarkModal } from '../components/common/DarkModal';
import { EmptyState } from '../components/common/EmptyState';
import { FabButton } from '../components/common/FabButton';
import { COLORS } from '../components/common/theme';
import { FinanceImpactCard } from '../components/finance/FinanceImpactCard';
import { FinanceSummaryCard } from '../components/finance/FinanceSummaryCard';
import { TransactionItem } from '../components/finance/TransactionItem';
import { financeService } from '../services/finance.service';
import {
  AllMonthsRecap,
  FinanceCategory,
  FinanceTransaction,
  HistoricalMonthSummary,
  MonthlyFinanceStats,
  TransactionType,
} from '../types/models';
import { getCurrentMonthKey, getTodayDateString } from '../utils/date.utils';
import { formatMonthYear } from '../utils/format.utils';

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map((v) => parseInt(v, 10));
  const date = new Date(y, m - 1 + delta, 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export default function FinanceScreen() {
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [stats, setStats] = useState<MonthlyFinanceStats>({
    monthKey,
    monthIncome: 0,
    monthExpense: 0,
    monthNet: 0,
    cumulativeBalance: 0,
    expenseByCategory: [],
    incomeByCategory: [],
  });
  const [history, setHistory] = useState<HistoricalMonthSummary[]>([]);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [categories, setCategories] = useState<FinanceCategory[]>([]);

  // Transaction Modal
  const [txModalVisible, setTxModalVisible] = useState(false);
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('');
  const [txNote, setTxNote] = useState('');

  // Category Manager Modal
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<TransactionType>('expense');

  // All-Months Recap Modal
  const [recapModalVisible, setRecapModalVisible] = useState(false);
  const [recapData, setRecapData] = useState<AllMonthsRecap | null>(null);

  const openRecap = async () => {
    const data = await financeService.getAllMonthsRecap();
    setRecapData(data);
    setRecapModalVisible(true);
  };

  const loadData = useCallback(async () => {
    const [monthlyStats, txs, hist, cats] = await Promise.all([
      financeService.getMonthlyStats(monthKey),
      financeService.getTransactionsByMonth(monthKey),
      financeService.getHistoricalMonths(),
      financeService.getCategories(),
    ]);
    setStats(monthlyStats);
    setTransactions(txs);
    setHistory(hist);
    setCategories(cats);
  }, [monthKey]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openTxModal = () => {
    const defaultCats = categories.filter((c) => c.type === 'expense');
    setTxType('expense');
    setTxAmount('');
    setTxCategory(defaultCats[0]?.name ?? '');
    setTxNote('');
    setTxModalVisible(true);
  };

  const handleTxTypeChange = (type: TransactionType) => {
    setTxType(type);
    const matching = categories.filter((c) => c.type === type);
    setTxCategory(matching[0]?.name ?? '');
  };

  const saveTransaction = async () => {
    const numeric = txAmount.replace(/[^0-9]/g, '');
    const amount = numeric ? parseInt(numeric, 10) : 0;
    if (amount <= 0) {
      Alert.alert('Validasi', 'Masukkan nominal Rupiah yang valid.');
      return;
    }
    if (!txCategory) {
      Alert.alert('Validasi', 'Pilih kategori terlebih dahulu.');
      return;
    }

    const today = getTodayDateString();
    const txDate = today.startsWith(monthKey) ? today : `${monthKey}-01`;

    await financeService.createTransaction({
      type: txType,
      amount,
      category: txCategory,
      note: txNote,
      transactionDate: txDate,
    });

    setTxModalVisible(false);
    await loadData();
  };

  const handleDeleteTx = (item: FinanceTransaction) => {
    Alert.alert('Hapus Transaksi', `Yakin ingin menghapus transaksi "${item.category}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await financeService.removeTransaction(item.id);
          await loadData();
        },
      },
    ]);
  };

  const handleAddCategory = async () => {
    if (!newCatName.trim()) {
      Alert.alert('Validasi', 'Nama kategori tidak boleh kosong.');
      return;
    }
    await financeService.addCategory(newCatName, newCatType);
    setNewCatName('');
    await loadData();
  };

  const handleDeleteCategory = (cat: FinanceCategory) => {
    Alert.alert('Hapus Kategori', `Yakin ingin menghapus kategori "${cat.name}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await financeService.deleteCategory(cat.id);
          await loadData();
        },
      },
    ]);
  };

  const filteredCats = categories.filter((c) => c.type === txType);

  return (
    <View style={styles.container}>
      {/* Month Switcher & Manage Categories */}
      <View style={styles.topBar}>
        <View style={styles.monthSwitcher}>
          <TouchableOpacity
            onPress={() => setMonthKey((prev) => shiftMonthKey(prev, -1))}
            style={styles.navBtn}
          >
            <ChevronLeft size={20} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.monthLabel}>{formatMonthYear(monthKey)}</Text>
          <TouchableOpacity
            onPress={() => setMonthKey((prev) => shiftMonthKey(prev, 1))}
            style={styles.navBtn}
          >
            <ChevronRight size={20} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => setCatModalVisible(true)} style={styles.catManageBtn}>
          <FolderCog size={16} color={COLORS.accentPrimary} />
          <Text style={styles.catManageText}>Kelola Kategori</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity onPress={openRecap} style={styles.recapBtn}>
          <BarChart3 size={18} color={COLORS.accentPrimary} />
          <Text style={styles.recapBtnText}>Rekap Keseluruhan</Text>
        </TouchableOpacity>
        <FinanceSummaryCard stats={stats} />
        <FinanceImpactCard stats={stats} history={history} />

        <Text style={styles.sectionTitle}>Daftar Transaksi</Text>
        {transactions.length === 0 ? (
          <EmptyState
            title="Belum ada transaksi"
            subtitle="Catat pemasukan atau pengeluaran bulan ini dengan tombol +."
          />
        ) : (
          transactions.map((tx) => (
            <TransactionItem key={tx.id} item={tx} onDelete={handleDeleteTx} />
          ))
        )}
      </ScrollView>

      <FabButton onPress={openTxModal} />

      <AllMonthsRecapModal
        visible={recapModalVisible}
        recap={recapData}
        onClose={() => setRecapModalVisible(false)}
      />

      {/* Add Transaction Modal */}
      <DarkModal
        visible={txModalVisible}
        title="Catat Transaksi"
        onClose={() => setTxModalVisible(false)}
      >
        <Text style={styles.inputLabel}>Tipe Transaksi</Text>
        <View style={styles.chipRow}>
          {(
            [
              { key: 'expense', label: 'Pengeluaran', color: COLORS.expenseRed },
              { key: 'income', label: 'Pemasukan', color: COLORS.incomeGreen },
            ] as { key: TransactionType; label: string; color: string }[]
          ).map((t) => {
            const active = txType === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => handleTxTypeChange(t.key)}
                style={[
                  styles.choiceChip,
                  active && { borderColor: t.color, backgroundColor: `${t.color}22` },
                ]}
              >
                <Text style={[styles.choiceChipText, active && { color: t.color }]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.inputLabel}>Nominal (Rp)</Text>
        <TextInput
          value={txAmount}
          onChangeText={setTxAmount}
          keyboardType="numeric"
          placeholder="Contoh: 50000"
          placeholderTextColor={COLORS.textSecondary}
          style={styles.input}
        />

        <Text style={styles.inputLabel}>Kategori</Text>
        <View style={styles.catWrap}>
          {filteredCats.map((cat) => {
            const active = txCategory === cat.name;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setTxCategory(cat.name)}
                style={[
                  styles.catChip,
                  active && {
                    borderColor: COLORS.accentPrimary,
                    backgroundColor: `${COLORS.accentPrimary}22`,
                  },
                ]}
              >
                <Text
                  style={[styles.catChipText, active && { color: COLORS.accentPrimary }]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.inputLabel}>Catatan (Opsional)</Text>
        <TextInput
          value={txNote}
          onChangeText={setTxNote}
          placeholder="Keterangan singkat..."
          placeholderTextColor={COLORS.textSecondary}
          style={styles.input}
        />

        <TouchableOpacity onPress={saveTransaction} style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>Simpan Transaksi</Text>
        </TouchableOpacity>
      </DarkModal>

      {/* Manage Categories Modal */}
      <DarkModal
        visible={catModalVisible}
        title="Kelola Kategori"
        onClose={() => setCatModalVisible(false)}
      >
        <Text style={styles.inputLabel}>Tambah Kategori Baru</Text>
        <View style={styles.chipRow}>
          {(['expense', 'income'] as TransactionType[]).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setNewCatType(t)}
              style={[
                styles.choiceChip,
                newCatType === t && {
                  borderColor: COLORS.accentPrimary,
                  backgroundColor: `${COLORS.accentPrimary}22`,
                },
              ]}
            >
              <Text
                style={[
                  styles.choiceChipText,
                  newCatType === t && { color: COLORS.accentPrimary },
                ]}
              >
                {t === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.addCatRow}>
          <TextInput
            value={newCatName}
            onChangeText={setNewCatName}
            placeholder="Nama kategori baru..."
            placeholderTextColor={COLORS.textSecondary}
            style={[styles.input, { flex: 1 }]}
          />
          <TouchableOpacity onPress={handleAddCategory} style={styles.addCatBtn}>
            <Text style={styles.addCatBtnText}>Tambah</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.inputLabel, { marginTop: 16 }]}>Daftar Kategori</Text>
        {categories.map((cat) => (
          <View key={cat.id} style={styles.catListRow}>
            <View>
              <Text style={styles.catListName}>{cat.name}</Text>
              <Text style={styles.catListType}>
                {cat.type === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => handleDeleteCategory(cat)}>
              <Trash2 size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
        ))}
      </DarkModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  monthSwitcher: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navBtn: {
    padding: 6,
    backgroundColor: COLORS.bgSurface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  monthLabel: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '700', minWidth: 115, textAlign: 'center' },
  catManageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.bgSurface,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  catManageText: { color: COLORS.accentPrimary, fontSize: 12, fontWeight: '600' },
  recapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.bgSurface,
    paddingVertical: 11,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.accentPrimary,
  },
  recapBtnText: { color: COLORS.accentPrimary, fontSize: 13, fontWeight: '700' },
  scrollContent: { padding: 16, paddingBottom: 96 },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '700', marginBottom: 8 },
  inputLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: COLORS.bgElevated,
    color: COLORS.textPrimary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  chipRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  choiceChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
  },
  choiceChipText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  catWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.bgElevated,
  },
  catChipText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  saveBtn: {
    backgroundColor: COLORS.accentPrimary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  addCatRow: { flexDirection: 'row', gap: 8, marginTop: 10, alignItems: 'center' },
  addCatBtn: {
    backgroundColor: COLORS.accentPrimary,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
  },
  addCatBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  catListRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  catListName: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '600' },
  catListType: { color: COLORS.textSecondary, fontSize: 11 },
});
