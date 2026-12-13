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
import { ChevronDown, ChevronRight, FolderOpen, Tags } from 'lucide-react-native';
import { AssetMaintenanceModal } from '../components/assets/AssetMaintenanceModal';
import { MaintenanceDashboardCard } from '../components/assets/MaintenanceDashboardCard';
import { DarkModal } from '../components/common/DarkModal';
import { EmptyState } from '../components/common/EmptyState';
import { FabButton } from '../components/common/FabButton';
import { SegmentedSwitch } from '../components/common/SegmentedSwitch';
import { COLORS } from '../components/common/theme';
import { PRIORITY_META, TodoSection } from '../components/journal/TodoSection';
import { WishlistCard } from '../components/journal/WishlistCard';
import { WishlistGroupModal } from '../components/journal/WishlistGroupModal';
import {
  assetMaintenanceService,
  ExtendedMaintenanceDashboardSummary,
} from '../services/asset-maintenance.service';
import { GroupedTodos, todoService } from '../services/todo.service';
import { wishlistService } from '../services/wishlist.service';
import {
  PriorityLevel,
  TodoItem,
  WishlistGroup,
  WishlistGroupSummary,
  WishlistItem,
  WishlistType,
} from '../types/models';
import { formatDateTimeLocal } from '../utils/date.utils';
import { formatRupiah } from '../utils/format.utils';

type ActiveTab = 'todo' | 'wishlist';
type WishlistFilter = 'all' | WishlistType;
type WishlistViewMode = 'flat' | 'grouped';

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
  const [wishlistViewMode, setWishlistViewMode] = useState<WishlistViewMode>('flat');
  const [wishlists, setWishlists] = useState<WishlistItem[]>([]);
  const [wishGroups, setWishGroups] = useState<WishlistGroup[]>([]);
  const [groupedWishlists, setGroupedWishlists] = useState<WishlistGroupSummary[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [wishSelesaiExpanded, setWishSelesaiExpanded] = useState(false);
  const [groupModalVisible, setGroupModalVisible] = useState(false);

  // Wishlist Purchase Confirmation Modal
  const [purchaseTarget, setPurchaseTarget] = useState<WishlistItem | null>(null);
  const [purchaseActualPrice, setPurchaseActualPrice] = useState('');
  const [purchaseLogExpense, setPurchaseLogExpense] = useState(true);

  // Wishlist Modal
  const [wishModalVisible, setWishModalVisible] = useState(false);
  const [editingWish, setEditingWish] = useState<WishlistItem | null>(null);
  const [wishType, setWishType] = useState<WishlistType>('barang');
  const [wishTitle, setWishTitle] = useState('');
  const [wishPrice, setWishPrice] = useState('');
  const [wishLink, setWishLink] = useState('');
  const [wishDesc, setWishDesc] = useState('');
  const [wishGroupId, setWishGroupId] = useState<string | undefined>(undefined);

  // Maintenance Dashboard
  const [maintenanceSummary, setMaintenanceSummary] =
    useState<ExtendedMaintenanceDashboardSummary | null>(null);
  const [maintenanceModalVisible, setMaintenanceModalVisible] = useState(false);

  const loadData = useCallback(async () => {
    const typeFilter = wishlistFilter === 'all' ? undefined : wishlistFilter;
    const [todos, wishes, groups, grouped, maintSummary] = await Promise.all([
      todoService.getGroupedTodos(),
      wishlistService.getAll(typeFilter),
      wishlistService.getGroups(),
      wishlistService.getGrouped(typeFilter),
      assetMaintenanceService.getDashboardSummary(3),
    ]);
    setGroupedTodos(todos);
    setWishlists(wishes);
    setWishGroups(groups);
    setGroupedWishlists(grouped);
    setMaintenanceSummary(maintSummary);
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
    setWishGroupId(undefined);
    setWishModalVisible(true);
  };

  const openEditWish = (item: WishlistItem) => {
    setEditingWish(item);
    setWishType(item.categoryType);
    setWishTitle(item.title);
    setWishPrice(item.price !== undefined ? String(item.price) : '');
    setWishLink(item.link ?? '');
    setWishDesc(item.description ?? '');
    setWishGroupId(item.groupId);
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
        groupId: wishGroupId,
      });
    } else {
      await wishlistService.create({
        title: wishTitle,
        categoryType: wishType,
        price: parsedPrice,
        link: wishLink,
        description: wishDesc,
        groupId: wishGroupId,
      });
    }
    setWishModalVisible(false);
    await loadData();
  };

  const handleToggleWish = async (item: WishlistItem) => {
    if (!item.isAchieved && item.categoryType === 'barang') {
      setPurchaseTarget(item);
      setPurchaseActualPrice(item.price !== undefined ? String(item.price) : '0');
      setPurchaseLogExpense(true);
      return;
    }
    await wishlistService.toggleAchieved(item.id, { logToExpense: false });
    await loadData();
  };

  const confirmPurchaseWish = async () => {
    if (!purchaseTarget) return;
    const numeric = purchaseActualPrice.replace(/[^0-9]/g, '');
    const actualPrice = numeric ? parseInt(numeric, 10) : 0;

    if (actualPrice <= 0) {
      Alert.alert('Validasi', 'Masukkan harga pembelian aktual yang valid dalam Rupiah.');
      return;
    }

    await wishlistService.toggleAchieved(purchaseTarget.id, {
      logToExpense: purchaseLogExpense,
      actualPrice,
    });
    setPurchaseTarget(null);
    await loadData();
  };

  const toggleGroupExpand = (key: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [key]: !(prev[key] ?? true),
    }));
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
          {maintenanceSummary && (
            <MaintenanceDashboardCard
              summary={maintenanceSummary}
              onPress={() => setMaintenanceModalVisible(true)}
            />
          )}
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

            <TouchableOpacity
              onPress={() => setGroupModalVisible(true)}
              style={[styles.subTabChip, styles.manageLabelBtn]}
            >
              <Tags size={13} color={COLORS.accentPrimary} />
              <Text style={[styles.subTabText, { color: COLORS.accentPrimary }]}>Kelola Label</Text>
            </TouchableOpacity>
            <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>

          <View style={styles.viewModeRow}>
            {(
              [
                { key: 'flat', label: 'Daftar Biasa' },
                { key: 'grouped', label: 'Kelompok Label' },
              ] as { key: WishlistViewMode; label: string }[]
            ).map((mode) => (
              <TouchableOpacity
                key={mode.key}
                onPress={() => setWishlistViewMode(mode.key)}
                style={[
                  styles.viewModeBtn,
                  wishlistViewMode === mode.key && styles.viewModeBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.viewModeText,
                    wishlistViewMode === mode.key && styles.viewModeTextActive,
                  ]}
                >
                  {mode.label}
                </Text>
              </TouchableOpacity>
            ))}
            <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>

          <ScrollView contentContainerStyle={styles.scrollContent}>
            {wishlists.length === 0 && wishlistViewMode === 'flat' ? (
              <EmptyState
                title="Wishlist masih kosong"
                subtitle="Catat barang impian atau skill yang ingin kamu pelajari."
              />
            ) : wishlistViewMode === 'flat' ? (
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
                        <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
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
                    <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>
                )}
              </>
            ) : groupedWishlists.length === 0 ? (
              <EmptyState
                title="Wishlist masih kosong"
                subtitle="Buat label atau tambahkan item wishlist terlebih dahulu."
              />
            ) : (
              groupedWishlists.map((summary) => {
                const groupKey = summary.group?.id ?? '__ungrouped__';
                const groupName = summary.group?.name ?? 'Tanpa Label';
                const isExpanded = expandedGroups[groupKey] ?? true;
                const groupItems = wishlists.filter((w) =>
                  summary.group ? w.groupId === summary.group.id : !w.groupId
                );
                const activeGroupItems = groupItems.filter((w) => !w.isAchieved);
                const achievedGroupItems = groupItems.filter((w) => w.isAchieved);

                return (
                  <View key={groupKey} style={styles.groupCard}>
                    <TouchableOpacity
                      onPress={() => toggleGroupExpand(groupKey)}
                      style={styles.groupCardHeader}
                    >
                      <View style={styles.groupTitleRow}>
                        <FolderOpen size={18} color={COLORS.accentPrimary} />
                        <Text style={styles.groupCardTitle}>{groupName}</Text>
                        <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>
                      <View style={styles.groupHeaderRight}>
                        <Text style={styles.groupCountBadge}>
                          {summary.achievedItems}/{summary.totalItems}
                        </Text>
                        {isExpanded ? (
                          <ChevronDown size={16} color={COLORS.textSecondary} />
                        ) : (
                          <ChevronRight size={16} color={COLORS.textSecondary} />
                        )}
                        <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>
                    </TouchableOpacity>

                    <View style={styles.groupStatsRow}>
                      <Text style={styles.groupStatText}>
                        Estimasi: {formatRupiah(summary.totalEstimatedPrice)}
                      </Text>
                      <Text style={styles.groupStatText}>
                        Realisasi: {formatRupiah(summary.totalActualPrice)}
                      </Text>
                      <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>

                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${summary.progressPercentage}%` },
                        ]}
                      />
                      <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>

                    {isExpanded && (
                      <View style={styles.groupItemsWrap}>
                        {groupItems.length === 0 ? (
                          <Text style={styles.groupEmptyText}>Belum ada item di label ini.</Text>
                        ) : (
                          <>
                            {activeGroupItems.map((item) => (
                              <WishlistCard
                                key={item.id}
                                item={item}
                                onToggleAchieved={handleToggleWish}
                                onEdit={openEditWish}
                                onDelete={handleDeleteWish}
                              />
                            ))}

                            {achievedGroupItems.length > 0 && (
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
                                    <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>
                                  <Text style={styles.wishSelesaiCount}>
                                    {achievedGroupItems.length}
                                  </Text>
                                </TouchableOpacity>

                                {wishSelesaiExpanded &&
                                  achievedGroupItems.map((item) => (
                                    <WishlistCard
                                      key={item.id}
                                      item={item}
                                      onToggleAchieved={handleToggleWish}
                                      onEdit={openEditWish}
                                      onDelete={handleDeleteWish}
                                    />
                                  ))}
                                <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>
                            )}
                          </>
                        )}
                        <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>
                    )}
                    <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>
                );
              })
            )}
          </ScrollView>
          <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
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
          <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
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
          <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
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
            <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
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
          <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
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

        <Text style={styles.inputLabel}>Label Grup (Opsional)</Text>
        <View style={styles.groupPickerRow}>
          <TouchableOpacity
            onPress={() => setWishGroupId(undefined)}
            style={[
              styles.groupPickerChip,
              !wishGroupId && styles.groupPickerChipActive,
            ]}
          >
            <Text
              style={[
                styles.groupPickerText,
                !wishGroupId && styles.groupPickerTextActive,
              ]}
            >
              Tanpa Label
            </Text>
          </TouchableOpacity>

          {wishGroups.map((grp) => {
            const selected = wishGroupId === grp.id;
            return (
              <TouchableOpacity
                key={grp.id}
                onPress={() => setWishGroupId(grp.id)}
                style={[styles.groupPickerChip, selected && styles.groupPickerChipActive]}
              >
                <Text style={[styles.groupPickerText, selected && styles.groupPickerTextActive]}>
                  {grp.name}
                </Text>
              </TouchableOpacity>
            );
          })}
          <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>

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

      <WishlistGroupModal
        visible={groupModalVisible}
        groups={wishGroups}
        onClose={() => setGroupModalVisible(false)}
        onCreateGroup={async (data) => {
          await wishlistService.createGroup(data);
          await loadData();
        }}
        onUpdateGroup={async (id, data) => {
          await wishlistService.updateGroup(id, data);
          await loadData();
        }}
        onDeleteGroup={async (id) => {
          await wishlistService.removeGroup(id);
          await loadData();
        }}
      />

      <DarkModal
        visible={purchaseTarget !== null}
        title="Konfirmasi Pembelian Wishlist"
        onClose={() => setPurchaseTarget(null)}
      >
        {purchaseTarget && (
          <>
            <Text style={styles.purchaseTitle}>{purchaseTarget.title}</Text>
            <Text style={styles.inputLabel}>Harga Aktual Pembelian (Rp)</Text>
            <TextInput
              value={purchaseActualPrice}
              onChangeText={setPurchaseActualPrice}
              keyboardType="numeric"
              placeholder="Contoh: 450000"
              placeholderTextColor={COLORS.textSecondary}
              style={styles.input}
            />

            <View style={styles.deadlineToggleRow}>
              <Text style={styles.inputLabel}>Catat ke Pengeluaran bulan ini</Text>
              <Pressable
                onPress={() => setPurchaseLogExpense((prev) => !prev)}
                style={[
                  styles.togglePill,
                  purchaseLogExpense && { backgroundColor: COLORS.accentPrimary },
                ]}
              >
                <Text style={styles.togglePillText}>
                  {purchaseLogExpense ? 'Ya, Catat' : 'Tidak'}
                </Text>
              </Pressable>
              <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
    </View>

            <TouchableOpacity onPress={confirmPurchaseWish} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>Tandai Terbeli</Text>
            </TouchableOpacity>
          </>
        )}
      </DarkModal>
      <AssetMaintenanceModal
        visible={maintenanceModalVisible}
        onClose={() => setMaintenanceModalVisible(false)}
        onDataChanged={loadData}
      />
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
  manageLabelBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderColor: `${COLORS.accentPrimary}55`,
  },
  viewModeRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 6,
    gap: 8,
  },
  viewModeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
  },
  viewModeBtnActive: {
    backgroundColor: `${COLORS.accentPrimary}22`,
    borderColor: COLORS.accentPrimary,
  },
  viewModeText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  viewModeTextActive: {
    color: COLORS.accentPrimary,
  },
  groupCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  groupCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  groupTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  groupCardTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  groupHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupCountBadge: {
    color: COLORS.accentPrimary,
    fontSize: 12,
    fontWeight: '700',
    backgroundColor: `${COLORS.accentPrimary}22`,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  groupStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  groupStatText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.bgPrimary,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.incomeGreen,
    borderRadius: 3,
  },
  groupItemsWrap: {
    marginTop: 12,
  },
  groupEmptyText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontStyle: 'italic',
  },
  groupPickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  groupPickerChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.bgPrimary,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  groupPickerChipActive: {
    borderColor: COLORS.accentPrimary,
    backgroundColor: `${COLORS.accentPrimary}22`,
  },
  groupPickerText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  groupPickerTextActive: {
    color: COLORS.accentPrimary,
  },
  purchaseTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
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
