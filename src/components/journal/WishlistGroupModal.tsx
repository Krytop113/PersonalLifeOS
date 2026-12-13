import React, { useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Pencil, Plus, Trash2 } from 'lucide-react-native';
import { WishlistGroup } from '../../types/models';
import { DarkModal } from '../common/DarkModal';
import { COLORS } from '../common/theme';

interface WishlistGroupModalProps {
  visible: boolean;
  groups: WishlistGroup[];
  onClose: () => void;
  onCreateGroup: (data: { name: string; description?: string; targetDate?: string }) => Promise<void>;
  onUpdateGroup: (
    id: string,
    data: { name: string; description?: string; targetDate?: string }
  ) => Promise<void>;
  onDeleteGroup: (id: string) => Promise<void>;
}

export function WishlistGroupModal({
  visible,
  groups,
  onClose,
  onCreateGroup,
  onUpdateGroup,
  onDeleteGroup,
}: WishlistGroupModalProps) {
  const [editingGroup, setEditingGroup] = useState<WishlistGroup | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');

  const resetForm = () => {
    setEditingGroup(null);
    setName('');
    setDescription('');
    setTargetDate('');
  };

  const handleStartEdit = (group: WishlistGroup) => {
    setEditingGroup(group);
    setName(group.name);
    setDescription(group.description ?? '');
    setTargetDate(group.targetDate ?? '');
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validasi', 'Nama label tidak boleh kosong.');
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      targetDate: targetDate.trim() || undefined,
    };

    if (editingGroup) {
      await onUpdateGroup(editingGroup.id, payload);
    } else {
      await onCreateGroup(payload);
    }
    resetForm();
  };

  const handleDelete = (group: WishlistGroup) => {
    Alert.alert(
      'Hapus Label',
      `Hapus label "${group.name}"? Item di dalamnya tidak akan terhapus dan akan dipindahkan ke "Tanpa Label".`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            await onDeleteGroup(group.id);
            if (editingGroup?.id === group.id) {
              resetForm();
            }
          },
        },
      ]
    );
  };

  return (
    <DarkModal
      visible={visible}
      title="Kelola Label Wishlist"
      onClose={() => {
        resetForm();
        onClose();
      }}
    >
      <Text style={styles.sectionTitle}>
        {editingGroup ? 'Edit Label' : 'Tambah Label Baru'}
      </Text>

      <Text style={styles.inputLabel}>Nama Label</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Contoh: Setup Meja Kerja"
        placeholderTextColor={COLORS.textSecondary}
        style={styles.input}
      />

      <Text style={styles.inputLabel}>Deskripsi (Opsional)</Text>
      <TextInput
        value={description}
        onChangeText={setDescription}
        placeholder="Catatan singkat tentang label ini..."
        placeholderTextColor={COLORS.textSecondary}
        style={styles.input}
      />

      <Text style={styles.inputLabel}>Target Tanggal (Opsional, YYYY-MM-DD)</Text>
      <TextInput
        value={targetDate}
        onChangeText={setTargetDate}
        placeholder="Contoh: 2026-12-31"
        placeholderTextColor={COLORS.textSecondary}
        style={styles.input}
      />

      <View style={styles.formActionRow}>
        {editingGroup && (
          <TouchableOpacity onPress={resetForm} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>Batal Edit</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={handleSave} style={[styles.saveBtn, { flex: 1 }]}>
          <Plus size={16} color={COLORS.textPrimary} />
          <Text style={styles.saveBtnText}>
            {editingGroup ? 'Simpan Perubahan' : 'Tambah Label'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionTitle, { marginTop: 18 }]}>Daftar Label ({groups.length})</Text>

      {groups.length === 0 ? (
        <Text style={styles.emptyText}>Belum ada label. Tambahkan label baru di atas.</Text>
      ) : (
        groups.map((group) => (
          <View key={group.id} style={styles.groupRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.groupName}>{group.name}</Text>
              {!!group.description && (
                <Text style={styles.groupDesc} numberOfLines={1}>
                  {group.description}
                </Text>
              )}
              {!!group.targetDate && (
                <Text style={styles.groupTarget}>Target: {group.targetDate}</Text>
              )}
            </View>
            <TouchableOpacity onPress={() => handleStartEdit(group)} style={styles.iconBtn}>
              <Pencil size={16} color={COLORS.accentPrimary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(group)} style={styles.iconBtn}>
              <Trash2 size={16} color={COLORS.expenseRed} />
            </TouchableOpacity>
          </View>
        ))
      )}
    </DarkModal>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  inputLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    backgroundColor: COLORS.bgPrimary,
    color: COLORS.textPrimary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  formActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.accentPrimary,
    paddingVertical: 12,
    borderRadius: 10,
  },
  saveBtnText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  cancelBtn: {
    backgroundColor: COLORS.bgElevated,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontStyle: 'italic',
    paddingVertical: 8,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 8,
  },
  groupName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  groupDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  groupTarget: {
    color: COLORS.accentPrimary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  iconBtn: {
    padding: 6,
  },
});
