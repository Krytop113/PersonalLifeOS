import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { settingsService } from '../../services/settings.service';
import { COLORS } from './theme';

interface PinLockScreenProps {
  expectedPin: string;
  onUnlock: () => void;
  onPinReset: () => void;
}

export function PinLockScreen({ expectedPin, onUnlock, onPinReset }: PinLockScreenProps) {
  const [inputPin, setInputPin] = useState('');
  const [error, setError] = useState('');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [securityQuestion, setSecurityQuestion] = useState('');
  const [answerInput, setAnswerInput] = useState('');

  const handleSubmit = () => {
    if (inputPin === expectedPin) {
      setError('');
      onUnlock();
    } else {
      setError('PIN salah. Silakan coba lagi.');
      setInputPin('');
    }
  };

  const openRecovery = async () => {
    const q = await settingsService.getSecurityQuestion();
    if (!q) {
      Alert.alert('Info', 'Pertanyaan keamanan belum diatur.');
      return;
    }
    setSecurityQuestion(q);
    setAnswerInput('');
    setError('');
    setRecoveryMode(true);
  };

  const handleVerifyAnswer = async () => {
    const ok = await settingsService.verifySecurityAnswerAndResetPin(answerInput);
    if (ok) {
      Alert.alert('Berhasil', 'PIN berhasil dinonaktifkan. Aplikasi dibuka.');
      onPinReset();
    } else {
      setError('Jawaban keamanan tidak cocok.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconBox}>
        <Lock size={32} color={COLORS.accentPrimary} />
      </View>

      {!recoveryMode ? (
        <>
          <Text style={styles.title}>PersonalLifeOS Terkunci</Text>
          <Text style={styles.subtitle}>Masukkan PIN 4–6 digit untuk melanjutkan</Text>

          <TextInput
            value={inputPin}
            onChangeText={(text) => {
              setError('');
              setInputPin(text.replace(/[^0-9]/g, ''));
            }}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={6}
            placeholder="••••"
            placeholderTextColor={COLORS.textSecondary}
            style={styles.input}
            onSubmitEditing={handleSubmit}
          />

          {!!error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity onPress={handleSubmit} style={styles.btn}>
            <Text style={styles.btnText}>Buka Kunci</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={openRecovery} style={styles.forgotBtn}>
            <Text style={styles.forgotText}>Lupa PIN?</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.title}>Pemulihan PIN</Text>
          <Text style={styles.subtitle}>{securityQuestion}</Text>

          <TextInput
            value={answerInput}
            onChangeText={(t) => {
              setError('');
              setAnswerInput(t);
            }}
            placeholder="Masukkan jawaban keamanan..."
            placeholderTextColor={COLORS.textSecondary}
            style={styles.answerInput}
            onSubmitEditing={handleVerifyAnswer}
          />

          {!!error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity onPress={handleVerifyAnswer} style={styles.btn}>
            <Text style={styles.btnText}>Verifikasi & Nonaktifkan PIN</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setRecoveryMode(false)} style={styles.forgotBtn}>
            <Text style={styles.forgotText}>Kembali ke Input PIN</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  title: { color: COLORS.textPrimary, fontSize: 20, fontWeight: '700', marginBottom: 6 },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginBottom: 24,
    textAlign: 'center',
  },
  input: {
    width: '70%',
    backgroundColor: COLORS.bgSurface,
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 12,
  },
  answerInput: {
    width: '85%',
    backgroundColor: COLORS.bgSurface,
    color: COLORS.textPrimary,
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 12,
  },
  errorText: { color: COLORS.expenseRed, fontSize: 13, marginBottom: 12 },
  btn: {
    width: '75%',
    backgroundColor: COLORS.accentPrimary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  btnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  forgotBtn: { marginTop: 16, padding: 8 },
  forgotText: { color: COLORS.accentPrimary, fontSize: 13, fontWeight: '600' },
});
