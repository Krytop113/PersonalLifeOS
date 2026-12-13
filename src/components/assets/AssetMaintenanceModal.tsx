import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Plus, Trash2, Wrench } from 'lucide-react-native';
import { assetMaintenanceService } from '../../services/asset-maintenance.service';
import { AssetCategory, AssetItem, MaintenanceItem, MaintenanceLog } from '../../types/models';
import { getTodayDateString } from '../../utils/date.utils';
import { formatRupiah } from '../../utils/format.utils';
import { DarkModal } from '../common/DarkModal';
import { COLORS } from '../common/theme';

interface AssetMaintenanceModalProps {
  visible: boolean;
  onClose: () => void;
  onDataChanged?: () => void;
}

const CATEGORY_OPTIONS: { key: AssetCategory; label: string }[] = [
  { key: 'motor', label: 'Motor' },
  { key: 'mobil', label: 'Mobil' },
  { key: 'elektronik', label: 'Elektronik' },
  { key: 'rumah', label: 'Rumah' },
  { key: 'lainnya', label: 'Lainnya' },
];

export function AssetMaintenanceModal({
  visible,
  onClose,
  onDataChanged,
}: AssetMaintenanceModalProps) {
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [items, setItems] = useState<MaintenanceItem[]>([]);
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

  // Add Asset Form
  const [showAddAsset, setShowAddAsset] = useState(false);
  const [assetName, setAssetName] = useState('');
  const [assetCategory, setAssetCategory] = useState<AssetCategory>('motor');

  // Add Maintenance Item Form
  const [showAddItem, setShowAddItem] = useState(false);
  const [itemTitle, setItemTitle] = useState('');
  const [itemIntervalDays, setItemIntervalDays] = useState('');

  // Record Log Form
  const [logTargetItem, setLogTargetItem] = useState<MaintenanceItem | null>(null);
  const [logDate, setLogDate] = useState(getTodayDateString());
  const [logNotes, setLogNotes] = useState('');

  const loadAll = useCallback(async () => {
    const [a, m, l] = await Promise.all([
      assetMaintenanceService.getAssets(),
      assetMaintenanceService.getMaintenanceItems(),
      assetMaintenanceService.getMaintenanceLogs(),
    ]);
    setAssets(a);
    setItems(m);
    setLogs(l);
    if (!selectedAssetId && a.length > 0) {
      setSelectedAssetId(a[0].id);
    }
  }, [selectedAssetId]);

  useEffect(() => {
    if (visible) {
      loadAll();
    }
  }, [visible, loadAll]);

  const handleCreateAsset = async () => {
    if (!assetName.trim()) {
      Alert.alert('Validasi', 'Nama aset tidak boleh kosong.');
      return;
    }
    const created = await assetMaintenanceService.createAsset({
      name: assetName.trim(),
      category: assetCategory,
    });
    setAssetName('');
    setShowAddAsset(false);
    setSelectedAssetId(created.id);
    await loadAll();
    onDataChanged?.();
  };

  const handleDeleteAsset = (asset: AssetItem) => {
    Alert.alert(
      'Hapus Aset',
      `Hapus aset "${asset.name}" beserta seluruh jadwal dan riwayat perawatannya?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            await assetMaintenanceService.removeAsset(asset.id);
            if (selectedAssetId === asset.id) {
              setSelectedAssetId(null);
            }
            await loadAll();
            onDataChanged?.();
          },
        },
      ]
    );
  };

  const handleCreateItem = async () => {
    if (!selectedAssetId) {
      Alert.alert('Validasi', 'Pilih aset terlebih dahulu.');
      return;
    }
    if (!itemTitle.trim()) {
      Alert.alert('Validasi', 'Judul perawatan tidak boleh kosong.');
      return;
    }
    const days = itemIntervalDays.replace(/[^0-9]/g, '');

    await assetMaintenanceService.createMaintenanceItem({
      assetId: selectedAssetId,
      title: itemTitle.trim(),
      intervalDays: days ? parseInt(days, 10) : undefined,
      lastServiceDate: getTodayDateString(),
    });
    setItemTitle('');
    setItemIntervalDays('');
    setShowAddItem(false);
    await loadAll();
    onDataChanged?.();
  };

  const handleRecordLog = async () => {
    if (!logTargetItem) return;

    await assetMaintenanceService.recordMaintenanceLog({
      maintenanceItemId: logTargetItem.id,
      assetId: logTargetItem.assetId,
      serviceDate: logDate.trim() || getTodayDateString(),
      cost: 0,
      notes: logNotes.trim() || undefined,
      logToExpense: false,
    });

    setLogTargetItem(null);
    setLogNotes('');
    await loadAll();
    onDataChanged?.();
  };

  const activeAsset = assets.find((a) => a.id === selectedAssetId) ?? null;
  const assetItems = items.filter((i) => i.assetId === selectedAssetId);
  const assetLogs = logs.filter((l) => l.assetId === selectedAssetId);

  return (
    <DarkModal visible={visible} title="Perawatan Aset" onClose={onClose}>
      <View style={styles.topRow}>
        <Text style={styles.sectionTitle}>Daftar Aset ({assets.length})</Text>
        <TouchableOpacity
          onPress={() => setShowAddAsset((prev) => !prev)}
          style={styles.smallActionBtn}
        >
          <Plus size={14} color={COLORS.accentPrimary} />
          <Text style={styles.smallActionText}>Tambah Aset</Text>
        </TouchableOpacity>
      </View>

      {showAddAsset && (
        <View style={styles.formBox}>
          <Text style={styles.inputLabel}>Nama Aset</Text>
          <TextInput
            value={assetName}
            onChangeText={setAssetName}
            placeholder="Contoh: Honda Vario 160"
            placeholderTextColor={COLORS.textSecondary}
            style={styles.input}
          />

          <Text style={styles.inputLabel}>Kategori</Text>
          <View style={styles.chipRow}>
            {CATEGORY_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.key}
                onPress={() => setAssetCategory(opt.key)}
                style={[styles.chip, assetCategory === opt.key && styles.chipActive]}
              >
                <Text style={[styles.chipText, assetCategory === opt.key && styles.chipTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity onPress={handleCreateAsset} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Simpan Aset</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.chipRow}>
        {assets.map((asset) => {
          const selected = asset.id === selectedAssetId;
          return (
            <TouchableOpacity
              key={asset.id}
              onPress={() => setSelectedAssetId(asset.id)}
              style={[styles.chip, selected && styles.chipActive]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                {asset.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {activeAsset && (
        <View style={styles.assetDetailBox}>
          <View style={styles.topRow}>
            <View>
              <Text style={styles.assetTitle}>{activeAsset.name}</Text>
              <Text style={styles.assetMeta}>Kategori: {activeAsset.category}</Text>
            </View>
            <TouchableOpacity onPress={() => handleDeleteAsset(activeAsset)}>
              <Trash2 size={16} color={COLORS.expenseRed} />
            </TouchableOpacity>
          </View>

          <View style={[styles.topRow, { marginTop: 12 }]}>
            <Text style={styles.sectionTitle}>Jadwal Perawatan</Text>
            <TouchableOpacity
              onPress={() => setShowAddItem((prev) => !prev)}
              style={styles.smallActionBtn}
            >
              <Plus size={14} color={COLORS.accentPrimary} />
              <Text style={styles.smallActionText}>Tambah Jadwal</Text>
            </TouchableOpacity>
          </View>

          {showAddItem && (
            <View style={styles.formBox}>
              <Text style={styles.inputLabel}>Judul Perawatan</Text>
              <TextInput
                value={itemTitle}
                onChangeText={setItemTitle}
                placeholder="Contoh: Servis Rutin / Bersihkan Filter"
                placeholderTextColor={COLORS.textSecondary}
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Interval Hari (Opsional)</Text>
              <TextInput
                value={itemIntervalDays}
                onChangeText={setItemIntervalDays}
                keyboardType="numeric"
                placeholder="Contoh: 60"
                placeholderTextColor={COLORS.textSecondary}
                style={styles.input}
              />

              <TouchableOpacity onPress={handleCreateItem} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Simpan Jadwal</Text>
              </TouchableOpacity>
            </View>
          )}

          {assetItems.length === 0 ? (
            <Text style={styles.emptyText}>Belum ada jadwal perawatan untuk aset ini.</Text>
          ) : (
            assetItems.map((item) => {
              const urgencyColor =
                item.urgency === 'terlambat'
                  ? COLORS.expenseRed
                  : item.urgency === 'segera'
                    ? COLORS.warningAmber
                    : COLORS.incomeGreen;
              const urgencyLabel =
                item.urgency === 'terlambat'
                  ? 'Terlewat'
                  : item.urgency === 'segera'
                    ? 'Segera'
                    : 'Aman';

              return (
                <View key={item.id} style={styles.itemCard}>
                  <View style={styles.topRow}>
                    <Text style={styles.itemTitle}>{item.title}</Text>
                    <View style={[styles.badge, { backgroundColor: `${urgencyColor}22` }]}>
                      <Text style={[styles.badgeText, { color: urgencyColor }]}>
                        {urgencyLabel}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.itemMeta}>
                    {item.nextDueDate ? `Jatuh tempo: ${item.nextDueDate}` : 'Tanpa target tanggal'}
                  </Text>

                  <TouchableOpacity
                    onPress={() => {
                      setLogTargetItem(item);
                      setLogDate(getTodayDateString());
                      setLogNotes('');
                    }}
                    style={styles.logBtn}
                  >
                    <Wrench size={13} color={COLORS.textPrimary} />
                    <Text style={styles.logBtnText}>Catat Perawatan</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}

          {logTargetItem && (
            <View style={styles.formBox}>
              <Text style={styles.sectionTitle}>Catat Perawatan: {logTargetItem.title}</Text>
              <Text style={styles.inputLabel}>Tanggal (YYYY-MM-DD)</Text>
              <TextInput
                value={logDate}
                onChangeText={setLogDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.textSecondary}
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Keterangan (Opsional)</Text>
              <TextInput
                value={logNotes}
                onChangeText={setLogNotes}
                placeholder="Catatan atau detail perawatan..."
                placeholderTextColor={COLORS.textSecondary}
                multiline
                style={[styles.input, { minHeight: 64, textAlignVertical: 'top' }]}
              />

              <View style={styles.twoColRow}>
                <TouchableOpacity
                  onPress={() => setLogTargetItem(null)}
                  style={styles.cancelBtn}
                >
                  <Text style={styles.cancelBtnText}>Batal</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleRecordLog} style={[styles.primaryBtn, { flex: 1 }]}>
                  <Text style={styles.primaryBtnText}>Simpan</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <Text style={[styles.sectionTitle, { marginTop: 14 }]}>
            Riwayat Perawatan ({assetLogs.length})
          </Text>
          {assetLogs.length === 0 ? (
            <Text style={styles.emptyText}>Belum ada riwayat perawatan.</Text>
          ) : (
            assetLogs.slice(0, 10).map((log) => (
              <View key={log.id} style={styles.logRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.logDate}>{log.serviceDate}</Text>
                  {!!log.notes && <Text style={styles.logNotes}>{log.notes}</Text>}
                </View>
              </View>
            ))
          )}
        </View>
      )}
    </DarkModal>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  smallActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: `${COLORS.accentPrimary}18`,
  },
  smallActionText: {
    color: COLORS.accentPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  formBox: {
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  inputLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 4,
  },
  input: {
    backgroundColor: COLORS.bgSurface,
    color: COLORS.textPrimary,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.bgPrimary,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  chipActive: {
    borderColor: COLORS.accentPrimary,
    backgroundColor: `${COLORS.accentPrimary}22`,
  },
  chipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: COLORS.accentPrimary,
  },
  primaryBtn: {
    backgroundColor: COLORS.accentPrimary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  primaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  cancelBtn: {
    backgroundColor: COLORS.bgElevated,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    justifyContent: 'center',
    marginTop: 12,
  },
  cancelBtnText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  assetDetailBox: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  assetTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  assetMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 8,
  },
  itemCard: {
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  itemTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  itemMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  logBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.accentPrimary,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 10,
  },
  logBtnText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  togglePill: {
    backgroundColor: COLORS.bgElevated,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  togglePillText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 8,
  },
  logRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  logDate: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  logNotes: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  logCost: {
    color: COLORS.expenseRed,
    fontSize: 12,
    fontWeight: '700',
  },
});
