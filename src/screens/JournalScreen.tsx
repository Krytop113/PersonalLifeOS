import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { DarkModal } from '../components/common/DarkModal';
import { EmptyState } from '../components/common/EmptyState';
import { FabButton } from '../components/common/FabButton';
import { SegmentedSwitch } from '../components/common/SegmentedSwitch';
import { COLORS } from '../components/common/theme';
import { PRIORITY_META, TodoSection } from '../components/journal/TodoSection';
import { WishlistCard } from '../components/journal/WishlistCard';
import { GroupedTodos, todoService } from '../services/todo.service';
import { wishlistService } from '../services/wishlist.service';
import { PriorityLevel, TodoItem, WishlistItem, WishlistType } from '../types/models';
import { formatDateTimeLocal } from '../utils/date.utils';
import { formatRupiah } from '../utils/format.utils';

type ActiveTab = 'todo' | 'wishlist';
type WishlistFilter = 'all' | WishlistType;

export default function JournalScreen() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('todo');
  const [groupedTodos, setGroupedTodos] = useState<GroupedTodos>({
    terlewat: [],
    hariIni: [],
    mendatang: [],
    tanpaDeadline: [],
    selesai: [],
  });
  const [selesaiExpanded, setSelesaiExpanded] = useState(false);

  // To-Do Modal
  const [todoModalVisible, setTodoModalVisible] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);
  const [todoTitle, setTodoTitle] = useState('');
  const [todoDesc, setTodoDesc] = useState('');
  const [todoPriority, setTodoPriority] = useState<PriorityLevel>('medium');
  const [todoHasDeadline, setTodoHasDeadline] = useState(false);
  const [todoDeadlineDate, setTodoDeadlineDate] = useState(new Date());
  const [pickerMode, setPickerMode] = useState<'date' | 'time' | null>(null);

  // Wishlist
  const [wishlistFilter, setWishlistFilter] = useState<WishlistFilter>('all');
  const [wishlists, setWishlists] = useState<WishlistItem[]>([]);
  const [wishSelesaiExpanded, setWishSelesaiExpanded] = useState(false);

  // Wishlist Modal
  const [wishModalVisible, setWishModalVisible] = useState(false);
  const [editingWish, setEditingWish] = useState<WishlistItem | null>(null);
  const [wishType, setWishType] = useState<WishlistType>('barang');
  const [wishTitle, setWishTitle] = useState('');
  const [wishPrice, setWishPrice] = useState('');
  const [wishLink, setWishLink] = useState('');
  const [wishDesc, setWishDesc] = useState('');

  const loadData = useCallback(async () => {
    const [todos, wishes] = await Promise.all([
      todoService.getGroupedTodos(),
      wishlistService.getAll(wishlistFilter === 'all' ? undefined : wishlistFilter),
    ]);
    setGroupedTodos(todos);
    setWishlists(wishes);
  }, [wishlistFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateTodo = () => {
    setEditingTodo(null);
    setTodoTitle('');
    setTodoDesc('');
    setTodoPriority('medium');
    setTodoHasDeadline(false);
    setTodoDeadlineDate(new Date());
    setTodoModalVisible(true);
  };

  const openEditTodo = (item: TodoItem) => {
    setEditingTodo(item);
    setTodoTitle(item.title);
    setTodoDesc(item.description ?? '');
    setTodoPriority(item.priority);
    if (item.deadline) {
      setTodoHasDeadline(true);
      const parsed = new Date(item.deadline);
      setTodoDeadlineDate(isNaN(parsed.getTime()) ? new Date() : parsed);
    } else {
      setTodoHasDeadline(false);
      setTodoDeadlineDate(new Date());
    }
    setTodoModalVisible(true);
  };

  const saveTodo = async () => {
    if (!todoTitle.trim()) {
      Alert.alert('Validasi', 'Judul tugas tidak boleh kosong.');
      return;
    }
    const deadline = todoHasDeadline ? formatDateTimeLocal(todoDeadlineDate) : undefined;
    if (editingTodo) {
      await todoService.update(editingTodo.id, {
        title: todoTitle,
        description: todoDesc,
        priority: todoPriority,
        deadline,
      });
    } else {
      await todoService.create({
        title: todoTitle,
        description: todoDesc,
        priority: todoPriority,
        deadline,
      });
    }
    setTodoModalVisible(false);
    await loadData();
  };

  const handleToggleTodo = async (id: string) => {
    await todoService.toggleComplete(id);
    await loadData();
  };

  const handleDeleteTodo = (item: TodoItem) => {
    Alert.alert('Hapus Tugas', `Yakin ingin menghapus "${item.title}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await todoService.remove(item.id);
          await loadData();
        },
      },
    ]);
  };

  const openCreateWish = () => {
    setEditingWish(null);
    setWishType(wishlistFilter === 'skill' ? 'skill' : 'barang');
    setWishTitle('');
    setWishPrice('');
    setWishLink('');
    setWishDesc('');
    setWishModalVisible(true);
  };

  const openEditWish = (item: WishlistItem) => {
    setEditingWish(item);
    setWishType(item.categoryType);
    setWishTitle(item.title);
    setWishPrice(item.price !== undefined ? String(item.price) : '');
    setWishLink(item.link ?? '');
    setWishDesc(item.description ?? '');
    setWishModalVisible(true);
  };

  const saveWish = async () => {
    if (!wishTitle.trim()) {
      Alert.alert('Validasi', 'Judul wishlist tidak boleh kosong.');
      return;
    }
    const numericPrice = wishPrice.replace(/[^0-9]/g, '');
    const parsedPrice = numericPrice ? parseInt(numericPrice, 10) : undefined;

    if (wishType === 'barang' && (parsedPrice === undefined || parsedPrice <= 0)) {
      Alert.alert('Validasi', 'Masukkan harga barang yang valid dalam Rupiah.');
      return;
    }

    if (editingWish) {
      await wishlistService.update(editingWish.id, {
        title: wishTitle,
        categoryType: wishType,
        price: parsedPrice,
        link: wishLink,
        description: wishDesc,
      });
    } else {
      await wishlistService.create({
        title: wishTitle,
        categoryType: wishType,
        price: parsedPrice,
        link: wishLink,
        description: wishDesc,
      });
    }
    setWishModalVisible(false);
    await loadData();
  };

  const handleToggleWish = async (item: WishlistItem) => {
    if (!item.isAchieved && item.categoryType === 'barang') {
      const priceText = formatRupiah(item.price ?? 0);
      Alert.alert(
        'Catat ke Pengeluaran?',
        `Catat pembelian '${item.title}' sebesar ${priceText} ke Pengeluaran bulan ini?`,
        [
          {
            text: 'Tidak',
            style: 'cancel',
            onPress: async () => {
              await wishlistService.toggleAchieved(item.id, false);
              await loadData();
            },
          },
          {
            text: 'Ya, Catat',
            onPress: async () => {
              await wishlistService.toggleAchieved(item.id, true);
              await loadData();
            },
          },
        ]
      );
      return;
    }
    await wishlistService.toggleAchieved(item.id, false);
    await loadData();
  };

  const handleDeleteWish = (item: WishlistItem) => {
    Alert.alert('Hapus Wishlist', `Yakin ingin menghapus "${item.title}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await wishlistService.remove(item.id);
          await loadData();
        },
      },
    ]);
  };

  const allTodosEmpty =
    groupedTodos.terlewat.length === 0 &&
    groupedTodos.hariIni.length === 0 &&
    groupedTodos.mendatang.length === 0 &&
    groupedTodos.tanpaDeadline.length === 0 &&
    groupedTodos.selesai.length === 0;

  return (
    <View style={styles.container}>
      <SegmentedSwitch
        options={[
          { key: 'todo', label: 'To-Do List' },
          { key: 'wishlist', label: 'Wishlist' },
        ]}
        value={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'todo' ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {allTodosEmpty ? (
            <EmptyState
              title="Belum ada tugas"
              subtitle="Tekan tombol + di kanan bawah untuk menambahkan tugas baru."
            />
          ) : (
            <>
              <TodoSection
                title="Terlewat"
                items={groupedTodos.terlewat}
                accentColor={COLORS.expenseRed}
                onToggleComplete={handleToggleTodo}
                onEdit={openEditTodo}
                onDelete={handleDeleteTodo}
              />
              <TodoSection
                title="Hari Ini"
                items={groupedTodos.hariIni}
                accentColor={COLORS.accentPrimary}
                onToggleComplete={handleToggleTodo}
                onEdit={openEditTodo}
                onDelete={handleDeleteTodo}
              />
              <TodoSection
                title="Mendatang"
                items={groupedTodos.mendatang}
                onToggleComplete={handleToggleTodo}
                onEdit={openEditTodo}
                onDelete={handleDeleteTodo}
              />
              <TodoSection
                title="Tanpa Deadline"
                items={groupedTodos.tanpaDeadline}
                onToggleComplete={handleToggleTodo}
                onEdit={openEditTodo}
                onDelete={handleDeleteTodo}
              />
              <TodoSection
                title="Selesai"
                items={groupedTodos.selesai}
                accentColor={COLORS.incomeGreen}
                collapsible
                expanded={selesaiExpanded}
                onToggleExpand={() => setSelesaiExpanded((prev) => !prev)}
                onToggleComplete={handleToggleTodo}
                onEdit={openEditTodo}
                onDelete={handleDeleteTodo}
              />
            </>
          )}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          <View style={styles.subTabRow}>
            {(
              [
                { key: 'all', label: 'Semua' },
                { key: 'barang', label: 'Barang' },
                { key: 'skill', label: 'Skill' },
              ] as { key: WishlistFilter; label: string }[]
            ).map((tab) => (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setWishlistFilter(tab.key)}
                style={[styles.subTabChip, wishlistFilter === tab.key && styles.subTabChipActive]}
              >
                <Text
                  style={[styles.subTabText, wishlistFilter === tab.key && styles.subTabTextActive]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent}>
            {wishlists.length === 0 ? (
              <EmptyState
                title="Wishlist masih kosong"
                subtitle="Catat barang impian atau skill yang ingin kamu pelajari."
              />
            ) : (
              <>
                {wishlists
                  .filter((w) => !w.isAchieved)
                  .map((item) => (
                    <WishlistCard
                      key={item.id}
                      item={item}
                      onToggleAchieved={handleToggleWish}
                      onEdit={openEditWish}
                      onDelete={handleDeleteWish}
                    />
                  ))}

                {wishlists.some((w) => w.isAchieved) && (
                  <View style={styles.wishSelesaiSection}>
                    <TouchableOpacity
                      onPress={() => setWishSelesaiExpanded((prev) => !prev)}
                      style={styles.wishSelesaiHeader}
                    >
                      <View style={styles.wishSelesaiTitleRow}>
                        {wishSelesaiExpanded ? (
                          <ChevronDown size={16} color={COLORS.textSecondary} />
                        ) : (
                          <ChevronRight size={16} color={COLORS.textSecondary} />
                        )}
                        <Text style={styles.wishSelesaiTitle}>Selesai</Text>
                      </View>
                      <Text style={styles.wishSelesaiCount}>
                        {wishlists.filter((w) => w.isAchieved).length}
                      </Text>
                    </TouchableOpacity>

                    {wishSelesaiExpanded &&
                      wishlists
                        .filter((w) => w.isAchieved)
                        .map((item) => (
                          <WishlistCard
                            key={item.id}
                            item={item}
                            onToggleAchieved={handleToggleWish}
                            onEdit={openEditWish}
                            onDelete={handleDeleteWish}
                          />
                        ))}
                  </View>
                )}
              </>
            )}
          </ScrollView>
        </View>
      )}

      <FabButton onPress={activeTab === 'todo' ? openCreateTodo : openCreateWish} />

      <DarkModal
        visible={todoModalVisible}
        title={editingTodo ? 'Edit Tugas' : 'Tambah Tugas Baru'}
        onClose={() => setTodoModalVisible(false)}
      >
        <Text style={styles.inputLabel}>Judul Tugas</Text>
        <TextInput
          value={todoTitle}
          onChangeText={setTodoTitle}
          placeholder="Contoh: Bayar tagihan listrik"
          placeholderTextColor={COLORS.textSecondary}
          style={styles.input}
        />

        <Text style={styles.inputLabel}>Deskripsi (Opsional)</Text>
        <TextInput
          value={todoDesc}
          onChangeText={setTodoDesc}
          placeholder="Catatan tambahan..."
          placeholderTextColor={COLORS.textSecondary}
          multiline
          style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
        />

        <Text style={styles.inputLabel}>Prioritas</Text>
        <View style={styles.chipRow}>
          {(['high', 'medium', 'low'] as PriorityLevel[]).map((level) => {
            const meta = PRIORITY_META[level];
            const selected = todoPriority === level;
            return (
              <TouchableOpacity
                key={level}
                onPress={() => setTodoPriority(level)}
                style={[
                  styles.choiceChip,
                  selected && { borderColor: meta.color, backgroundColor: `${meta.color}22` },
                ]}
              >
                <Text style={[styles.choiceChipText, selected && { color: meta.color }]}>
                  {meta.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.deadlineToggleRow}>
          <Text style={styles.inputLabel}>Gunakan Deadline?</Text>
          <Pressable
            onPress={() => setTodoHasDeadline((prev) => !prev)}
            style={[styles.togglePill, todoHasDeadline && { backgroundColor: COLORS.accentPrimary }]}
          >
            <Text style={styles.togglePillText}>
              {todoHasDeadline ? 'Aktif' : 'Tanpa Deadline'}
            </Text>
          </Pressable>
        </View>

        {todoHasDeadline && (
          <View style={styles.chipRow}>
            <TouchableOpacity onPress={() => setPickerMode('date')} style={styles.dateBtn}>
              <Text style={styles.dateBtnText}>
                Tanggal: {formatDateTimeLocal(todoDeadlineDate).slice(0, 10)}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setPickerMode('time')} style={styles.dateBtn}>
              <Text style={styles.dateBtnText}>
                Jam: {formatDateTimeLocal(todoDeadlineDate).slice(11, 16)}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {pickerMode && (
          <DateTimePicker
            value={todoDeadlineDate}
            mode={pickerMode}
            is24Hour
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(_, selectedDate) => {
              setPickerMode(null);
              if (selectedDate) setTodoDeadlineDate(selectedDate);
            }}
          />
        )}

        <TouchableOpacity onPress={saveTodo} style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>Simpan Tugas</Text>
        </TouchableOpacity>
      </DarkModal>

      <DarkModal
        visible={wishModalVisible}
        title={editingWish ? 'Edit Wishlist' : 'Tambah Wishlist'}
        onClose={() => setWishModalVisible(false)}
      >
        <Text style={styles.inputLabel}>Tipe Wishlist</Text>
        <View style={styles.chipRow}>
          {(['barang', 'skill'] as WishlistType[]).map((type) => (
            <TouchableOpacity
              key={type}
              onPress={() => setWishType(type)}
              style={[
                styles.choiceChip,
                wishType === type && {
                  borderColor: COLORS.accentPrimary,
                  backgroundColor: `${COLORS.accentPrimary}22`,
                },
              ]}
            >
              <Text
                style={[
                  styles.choiceChipText,
                  wishType === type && { color: COLORS.accentPrimary },
                ]}
              >
                {type === 'barang' ? 'Barang' : 'Skill'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.inputLabel}>
          {wishType === 'barang' ? 'Judul Barang' : 'Judul Skill'}
        </Text>
        <TextInput
          value={wishTitle}
          onChangeText={setWishTitle}
          placeholder={
            wishType === 'barang'
              ? 'Contoh: Keyboard Mekanikal'
              : 'Contoh: Belajar TypeScript Lanjutan'
          }
          placeholderTextColor={COLORS.textSecondary}
          style={styles.input}
        />

        {wishType === 'barang' && (
          <>
            <Text style={styles.inputLabel}>Harga Pasti (Rp)</Text>
            <TextInput
              value={wishPrice}
              onChangeText={setWishPrice}
              keyboardType="numeric"
              placeholder="Contoh: 450000"
              placeholderTextColor={COLORS.textSecondary}
              style={styles.input}
            />

            <Text style={styles.inputLabel}>Link Barang / Toko (Opsional)</Text>
            <TextInput
              value={wishLink}
              onChangeText={setWishLink}
              placeholder="https://..."
              placeholderTextColor={COLORS.textSecondary}
              autoCapitalize="none"
              style={styles.input}
            />
          </>
        )}

        <Text style={styles.inputLabel}>Deskripsi (Opsional)</Text>
        <TextInput
          value={wishDesc}
          onChangeText={setWishDesc}
          placeholder="Catatan atau alasan..."
          placeholderTextColor={COLORS.textSecondary}
          multiline
          style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
        />

        <TouchableOpacity onPress={saveWish} style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>Simpan Wishlist</Text>
        </TouchableOpacity>
      </DarkModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  subTabRow: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  subTabChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  subTabChipActive: { backgroundColor: COLORS.bgElevated, borderColor: COLORS.accentPrimary },
  subTabText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  subTabTextActive: { color: COLORS.textPrimary },
  scrollContent: { padding: 16, paddingBottom: 96 },
  wishSelesaiSection: { marginTop: 12 },
  wishSelesaiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  wishSelesaiTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  wishSelesaiTitle: { color: COLORS.incomeGreen, fontSize: 15, fontWeight: '700' },
  wishSelesaiCount: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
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
  deadlineToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  togglePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.bgElevated,
  },
  togglePillText: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '600' },
  dateBtn: {
    flex: 1,
    backgroundColor: COLORS.bgElevated,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
  },
  dateBtnText: { color: COLORS.textPrimary, fontSize: 13 },
  saveBtn: {
    backgroundColor: COLORS.accentPrimary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
