import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Download, Upload } from 'lucide-react-native';
import { settingsService } from '../../services/settings.service';
import { DarkModal } from './DarkModal';
import { COLORS } from './theme';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onDataRestored: () => void;
  onRequirePinVerification: (newPin: string) => void;
}

export function SettingsModal({
  visible,
  onClose,
  onDataRestored,
  onRequirePinVerification,
}: SettingsModalProps) {
  const [hasPin, setHasPin] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [securityQuestion, setSecurityQuestion] = useState('');
  const [securityAnswer, setSecurityAnswer] = useState('');

  useEffect(() => {
    if (visible) {
      Promise.all([settingsService.getPin(), settingsService.getSecurityQuestion()]).then(
        ([pin, q]) => {
          setHasPin(Boolean(pin));
          setPinInput('');
          setSecurityQuestion(q ?? '');
          setSecurityAnswer('');
        }
      );
    }
  }, [visible]);

  const handleTogglePin = async (enabled: boolean) => {
    if (!enabled) {
      await settingsService.disablePin();
      setHasPin(false);
      setPinInput('');
      setSecurityQuestion('');
      setSecurityAnswer('');
      Alert.alert('Berhasil', 'Kunci PIN dinonaktifkan.');
    } else {
      setHasPin(true);
    }
  };

  const handleSavePin = async () => {
    if (pinInput.length < 4 || pinInput.length > 6) {
      Alert.alert('Validasi', 'PIN harus terdiri dari 4 hingga 6 angka.');
      return;
    }
    if (!securityQuestion.trim() || !securityAnswer.trim()) {
      Alert.alert('Validasi', 'Pertanyaan dan jawaban keamanan wajib diisi.');
      return;
    }
    await settingsService.setPinWithSecurity(pinInput, securityQuestion, securityAnswer);
    const savedPin = pinInput;
    setPinInput('');
    setSecurityAnswer('');
    onClose();
    onRequirePinVerification(savedPin);
  };

  const handleExport = async () => {
    try {
      await settingsService.exportBackupJson();
    } catch {
      Alert.alert('Gagal', 'Terjadi kesalahan saat mengekspor data.');
    }
  };

  const handleImport = () => {
    Alert.alert(
      'Konfirmasi Pemulihan',
      'Data saat ini akan digantikan oleh data dari file backup. Lanjutkan?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Lanjutkan',
          style: 'destructive',
          onPress: async () => {
            const res = await settingsService.importBackupJson();
            if (res.success) {
              Alert.alert('Berhasil', res.message);
              onDataRestored();
              onClose();
            } else if (res.message !== 'Pemilihan file dibatalkan.') {
              Alert.alert('Gagal', res.message);
            }
          },
        },
      ]
    );
  };

  return (
    <DarkModal visible={visible} title="Pengaturan & Cadangan" onClose={onClose}>
      <View style={styles.section}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Kunci PIN Aplikasi</Text>
            <Text style={styles.sectionDesc}>Minta PIN saat membuka aplikasi</Text>
          </View>
          <Switch
            value={hasPin}
            onValueChange={handleTogglePin}
            trackColor={{ false: COLORS.bgElevated, true: COLORS.accentPrimary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {hasPin && (
          <View style={styles.pinForm}>
            <TextInput
              value={pinInput}
              onChangeText={(t) => setPinInput(t.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={6}
              placeholder="PIN baru (4–6 angka)"
              placeholderTextColor={COLORS.textSecondary}
              style={styles.input}
            />
            <TextInput
              value={securityQuestion}
              onChangeText={setSecurityQuestion}
              placeholder="Pertanyaan Keamanan (cth: Nama hewan peliharaan?)"
              placeholderTextColor={COLORS.textSecondary}
              style={styles.input}
            />
            <TextInput
              value={securityAnswer}
              onChangeText={setSecurityAnswer}
              placeholder="Jawaban Keamanan"
              placeholderTextColor={COLORS.textSecondary}
              style={styles.input}
            />
            <TouchableOpacity onPress={handleSavePin} style={styles.savePinBtn}>
              <Text style={styles.savePinText}>Simpan PIN & Verifikasi</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Cadangan Data Offline (JSON)</Text>
        <Text style={styles.sectionDesc}>
          Ekspor atau pulihkan seluruh data catatan, keuangan, dan jadwal.
        </Text>

        <TouchableOpacity onPress={handleExport} style={styles.actionBtn}>
          <Upload size={18} color={COLORS.accentPrimary} />
          <Text style={styles.actionBtnText}>Ekspor Backup (.json)</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleImport} style={styles.actionBtn}>
          <Download size={18} color={COLORS.incomeGreen} />
          <Text style={styles.actionBtnText}>Pulihkan Data (.json)</Text>
        </TouchableOpacity>
      </View>
    </DarkModal>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '700' },
  sectionDesc: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  pinForm: { gap: 8, marginTop: 12 },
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
  savePinBtn: {
    backgroundColor: COLORS.accentPrimary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  savePinText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.bgElevated,
    padding: 14,
    borderRadius: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  actionBtnText: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '600' },
});
