import React from 'react';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, Circle, ExternalLink, Trash2 } from 'lucide-react-native';
import { WishlistItem } from '../../types/models';
import { formatRupiah } from '../../utils/format.utils';
import { COLORS } from '../common/theme';

interface WishlistCardProps {
  item: WishlistItem;
  onToggleAchieved: (item: WishlistItem) => void;
  onEdit: (item: WishlistItem) => void;
  onDelete: (item: WishlistItem) => void;
}

export function WishlistCard({
  item,
  onToggleAchieved,
  onEdit,
  onDelete,
}: WishlistCardProps) {
  const isBarang = item.categoryType === 'barang';
  const tagColor = isBarang ? COLORS.accentPrimary : COLORS.warningAmber;

  const handleOpenLink = async () => {
    if (!item.link) return;
    const raw = item.link.trim();
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const supported = await Linking.canOpenURL(normalized);
      if (!supported) {
        Alert.alert('Link Tidak Valid', 'Tautan tidak dapat dibuka sebagai URL yang valid.');
        return;
      }
      await Linking.openURL(normalized);
    } catch {
      Alert.alert('Link Tidak Valid', 'Tautan tidak dapat dibuka sebagai URL yang valid.');
    }
  };

  return (
    <TouchableOpacity onPress={() => onEdit(item)} style={styles.card}>
      <TouchableOpacity onPress={() => onToggleAchieved(item)} style={styles.checkBtn}>
        {item.isAchieved ? (
          <CheckCircle2 size={22} color={COLORS.incomeGreen} />
        ) : (
          <Circle size={22} color={COLORS.textSecondary} />
        )}
      </TouchableOpacity>

      <View style={styles.cardBody}>
        <View style={styles.metaRow}>
          <View style={[styles.badge, { backgroundColor: `${tagColor}22` }]}>
            <Text style={[styles.badgeText, { color: tagColor }]}>
              {isBarang ? 'Barang' : 'Skill'}
            </Text>
          </View>
          {isBarang && item.price !== undefined && (
            <Text style={styles.priceText}>{formatRupiah(item.price)}</Text>
          )}
        </View>

        <Text style={[styles.cardTitle, item.isAchieved && styles.cardTitleCompleted]}>
          {item.title}
        </Text>

        {!!item.description && (
          <Text style={styles.cardDesc} numberOfLines={2}>
            {item.description}
          </Text>
        )}

        {isBarang && !!item.link && (
          <TouchableOpacity onPress={handleOpenLink} style={styles.linkBtn}>
            <ExternalLink size={12} color={COLORS.accentPrimary} />
            <Text style={styles.linkText} numberOfLines={1}>
              Buka Link: {item.link}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity onPress={() => onDelete(item)} style={styles.deleteBtn}>
        <Trash2 size={18} color={COLORS.textSecondary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.bgSurface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  checkBtn: { marginRight: 12, marginTop: 2 },
  cardBody: { flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  priceText: { color: COLORS.incomeGreen, fontSize: 13, fontWeight: '700' },
  cardTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '600' },
  cardTitleCompleted: { textDecorationLine: 'line-through', color: COLORS.textSecondary },
  cardDesc: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4 },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: `${COLORS.accentPrimary}18`,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  linkText: { color: COLORS.accentPrimary, fontSize: 12, fontWeight: '600', maxWidth: 220 },
  deleteBtn: { padding: 4, marginLeft: 8 },
});
