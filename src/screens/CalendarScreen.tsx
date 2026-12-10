import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react-native';
import { WeeklyGrid } from '../components/calendar/WeeklyGrid';
import { DarkModal } from '../components/common/DarkModal';
import { FabButton } from '../components/common/FabButton';
import { COLORS, SCHEDULE_COLOR_TAGS } from '../components/common/theme';
import { scheduleService } from '../services/schedule.service';
import { ScheduleBlock } from '../types/models';
import { formatDateToYYYYMMDD, getTodayDateString, getWeekStartMonday } from '../utils/date.utils';
import { INDONESIAN_DAYS_SHORT } from '../utils/format.utils';

function shiftWeek(weekStart: string, deltaDays: number): string {
  const [y, m, d] = weekStart.split('-').map((v) => parseInt(v, 10));
  return formatDateToYYYYMMDD(new Date(y, m - 1, d + deltaDays));
}

export default function CalendarScreen() {
  const [weekStart, setWeekStart] = useState(getWeekStartMonday());
  const [schedules, setSchedules] = useState<ScheduleBlock[]>([]);

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<ScheduleBlock | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isRecurring, setIsRecurring] = useState(true);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [specificDate, setSpecificDate] = useState(getTodayDateString());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:00');
  const [colorTag, setColorTag] = useState<string>(SCHEDULE_COLOR_TAGS[0]);
  const [reminderEnabled, setReminderEnabled] = useState(true);

  const loadData = useCallback(async () => {
    const data = await scheduleService.getSchedulesForWeek(weekStart);
    setSchedules(data);
  }, [weekStart]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setIsRecurring(true);
    setDayOfWeek(1);
    setSpecificDate(getTodayDateString());
    setStartTime('08:00');
    setEndTime('09:00');
    setColorTag(SCHEDULE_COLOR_TAGS[0]);
    setReminderEnabled(true);
    setModalVisible(true);
  };

  const openEdit = (item: ScheduleBlock) => {
    setEditing(item);
    setTitle(item.title);
    setDescription(item.description ?? '');
    setIsRecurring(item.isRecurring);
    setDayOfWeek(item.dayOfWeek);
    setSpecificDate(item.specificDate ?? getTodayDateString());
    setStartTime(item.startTime);
    setEndTime(item.endTime);
    setColorTag(item.colorTag);
    setReminderEnabled(item.reminderEnabled);
    setModalVisible(true);
  };

  const saveSchedule = async () => {
    if (!title.trim()) {
      Alert.alert('Validasi', 'Judul jadwal tidak boleh kosong.');
      return;
    }
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      Alert.alert('Validasi', 'Format jam harus HH:mm (contoh: 08:30 atau 00:15).');
      return;
    }

    const payload = {
      title,
      description,
      isRecurring,
      dayOfWeek,
      specificDate: isRecurring ? undefined : specificDate,
      startTime,
      endTime,
      colorTag,
      reminderEnabled,
    };

    if (editing) {
      await scheduleService.updateSchedule(editing.id, payload);
    } else {
      await scheduleService.createSchedule(payload);
    }

    setModalVisible(false);
    await loadData();
  };

  const handleDelete = () => {
    if (!editing) return;
    Alert.alert('Hapus Jadwal', `Yakin ingin menghapus "${editing.title}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await scheduleService.removeSchedule(editing.id);
          setModalVisible(false);
          await loadData();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Week Switcher */}
      <View style={styles.weekBar}>
        <TouchableOpacity
          onPress={() => setWeekStart((prev) => shiftWeek(prev, -7))}
          style={styles.navBtn}
        >
          <ChevronLeft size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.weekLabel}>Minggu: {weekStart}</Text>
        <TouchableOpacity
          onPress={() => setWeekStart((prev) => shiftWeek(prev, 7))}
          style={styles.navBtn}
        >
          <ChevronRight size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <WeeklyGrid weekStart={weekStart} schedules={schedules} onSelectSchedule={openEdit} />

      <FabButton onPress={openCreate} />

      <DarkModal
        visible={modalVisible}
        title={editing ? 'Detail & Edit Jadwal' : 'Tambah Jadwal Baru'}
        onClose={() => setModalVisible(false)}
      >
        <Text style={styles.inputLabel}>Judul Jadwal</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Contoh: Rapat Mingguan"
          placeholderTextColor={COLORS.textSecondary}
          style={styles.input}
        />

        <Text style={styles.inputLabel}>Deskripsi (Opsional)</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Catatan atau lokasi..."
          placeholderTextColor={COLORS.textSecondary}
          style={styles.input}
        />

        <Text style={styles.inputLabel}>Mode Jadwal</Text>
        <View style={styles.chipRow}>
          <TouchableOpacity
            onPress={() => setIsRecurring(true)}
            style={[
              styles.choiceChip,
              isRecurring && {
                borderColor: COLORS.accentPrimary,
                backgroundColor: `${COLORS.accentPrimary}22`,
              },
            ]}
          >
            <Text style={[styles.choiceChipText, isRecurring && { color: COLORS.accentPrimary }]}>
              Rutin Mingguan
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setIsRecurring(false)}
            style={[
              styles.choiceChip,
              !isRecurring && {
                borderColor: COLORS.accentPrimary,
                backgroundColor: `${COLORS.accentPrimary}22`,
              },
            ]}
          >
            <Text style={[styles.choiceChipText, !isRecurring && { color: COLORS.accentPrimary }]}>
              Tanggal Tertentu
            </Text>
          </TouchableOpacity>
        </View>

        {isRecurring ? (
          <>
            <Text style={styles.inputLabel}>Pilih Hari</Text>
            <View style={styles.dayRow}>
              {INDONESIAN_DAYS_SHORT.map((d, idx) => {
                const dayNum = idx + 1;
                const active = dayOfWeek === dayNum;
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => setDayOfWeek(dayNum)}
                    style={[
                      styles.dayChip,
                      active && {
                        borderColor: COLORS.accentPrimary,
                        backgroundColor: `${COLORS.accentPrimary}22`,
                      },
                    ]}
                  >
                    <Text style={[styles.dayChipText, active && { color: COLORS.accentPrimary }]}>
                      {d}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : (
          <>
            <Text style={styles.inputLabel}>Tanggal Tertentu</Text>
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              style={styles.datePickerBtn}
            >
              <Calendar size={16} color={COLORS.accentPrimary} />
              <Text style={styles.datePickerText}>{specificDate}</Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={new Date(`${specificDate}T00:00:00`)}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(_, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) {
                    setSpecificDate(formatDateToYYYYMMDD(selectedDate));
                  }
                }}
              />
            )}
          </>
        )}

        <View style={styles.chipRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.inputLabel}>Jam Mulai (HH:mm)</Text>
            <TextInput
              value={startTime}
              onChangeText={setStartTime}
              placeholder="08:00"
              placeholderTextColor={COLORS.textSecondary}
              style={styles.input}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.inputLabel}>Jam Selesai (HH:mm)</Text>
            <TextInput
              value={endTime}
              onChangeText={setEndTime}
              placeholder="09:00"
              placeholderTextColor={COLORS.textSecondary}
              style={styles.input}
            />
          </View>
        </View>

        <Text style={styles.inputLabel}>Warna Tag</Text>
        <View style={styles.colorRow}>
          {SCHEDULE_COLOR_TAGS.map((c) => (
            <TouchableOpacity
              key={c}
              onPress={() => setColorTag(c)}
              style={[
                styles.colorDot,
                { backgroundColor: c },
                colorTag === c && styles.colorDotActive,
              ]}
            />
          ))}
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Pengingat 30 menit sebelum</Text>
          <Switch
            value={reminderEnabled}
            onValueChange={setReminderEnabled}
            trackColor={{ false: COLORS.bgElevated, true: COLORS.accentPrimary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.actionRow}>
          {editing && (
            <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
              <Trash2 size={18} color={COLORS.expenseRed} />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={saveSchedule} style={[styles.saveBtn, { flex: 1 }]}>
            <Text style={styles.saveBtnText}>Simpan Jadwal</Text>
          </TouchableOpacity>
        </View>
      </DarkModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  weekBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  navBtn: {
    padding: 6,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 8,
  },
  weekLabel: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '700' },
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
  dayRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dayChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
  },
  dayChipText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '700' },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  datePickerText: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '600' },
  colorRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  colorDot: { width: 28, height: 28, borderRadius: 14 },
  colorDotActive: { borderWidth: 3, borderColor: '#FFFFFF' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingVertical: 6,
  },
  switchLabel: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 16, marginBottom: 8, alignItems: 'center' },
  deleteBtn: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: `${COLORS.expenseRed}22`,
    borderWidth: 1,
    borderColor: COLORS.expenseRed,
  },
  saveBtn: {
    backgroundColor: COLORS.accentPrimary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
