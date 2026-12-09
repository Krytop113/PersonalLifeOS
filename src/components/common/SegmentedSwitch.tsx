import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from './theme';

interface SegmentOption<T extends string> {
  key: T;
  label: string;
}

interface SegmentedSwitchProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedSwitch<T extends string>({
  options,
  value,
  onChange,
}: SegmentedSwitchProps<T>) {
  return (
    <View style={styles.container}>
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <TouchableOpacity
            key={opt.key}
            onPress={() => onChange(opt.key)}
            style={[styles.btn, active && styles.btnActive]}
          >
            <Text style={[styles.text, active && styles.textActive]}>{opt.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    backgroundColor: COLORS.bgSurface,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  btn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 9,
  },
  btnActive: {
    backgroundColor: COLORS.accentPrimary,
  },
  text: {
    color: COLORS.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
  textActive: {
    color: '#FFFFFF',
  },
});
