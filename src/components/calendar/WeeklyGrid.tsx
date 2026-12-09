import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Bell, BellOff } from 'lucide-react-native';
import { ScheduleBlock } from '../../types/models';
import { parseTimeHHmm } from '../../utils/date.utils';
import { INDONESIAN_DAYS_SHORT } from '../../utils/format.utils';
import { COLORS } from '../common/theme';

const HOUR_HEIGHT = 56;
const TOTAL_HEIGHT = 24 * HOUR_HEIGHT;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

interface WeeklyGridProps {
  schedules: ScheduleBlock[];
  onSelectSchedule: (item: ScheduleBlock) => void;
}

export function WeeklyGrid({ schedules, onSelectSchedule }: WeeklyGridProps) {
  const verticalRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      verticalRef.current?.scrollTo({ y: 7 * HOUR_HEIGHT, animated: false });
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      {/* Day Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.timeGutterHeader} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} scrollEnabled={false}>
          <View style={styles.daysHeaderInner}>
            {INDONESIAN_DAYS_SHORT.map((day, idx) => (
              <View key={day} style={styles.dayHeaderCell}>
                <Text style={styles.dayHeaderText}>{day}</Text>
                <Text style={styles.daySubText}>{idx + 1}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Scrollable 24-Hour Grid */}
      <ScrollView ref={verticalRef} showsVerticalScrollIndicator>
        <View style={styles.gridBody}>
          {/* Time Gutter */}
          <View style={styles.timeGutter}>
            {HOURS.map((h) => (
              <View key={h} style={styles.hourLabelBox}>
                <Text style={styles.hourLabelText}>{String(h).padStart(2, '0')}:00</Text>
              </View>
            ))}
          </View>

          {/* Horizontal Day Columns */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.columnsContainer}>
              {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
                const daySchedules = schedules.filter((s) => s.dayOfWeek === dayNum);
                return (
                  <View key={dayNum} style={styles.dayColumn}>
                    {HOURS.map((h) => (
                      <View key={h} style={styles.hourCell} />
                    ))}

                    {daySchedules.map((item) => {
                      const start = parseTimeHHmm(item.startTime);
                      const end = parseTimeHHmm(item.endTime);
                      const startMins = start.hour * 60 + start.minute;
                      let endMins = end.hour * 60 + end.minute;
                      if (endMins <= startMins) endMins = startMins + 30;
                      const durationMins = endMins - startMins;

                      const topOffset = start.hour * HOUR_HEIGHT + (start.minute / 60) * HOUR_HEIGHT;
                      const blockHeight = Math.max(26, (durationMins / 60) * HOUR_HEIGHT);
                      const isSecondary = Boolean(item.isConflictingSecondary);

                      return (
                        <TouchableOpacity
                          key={item.id}
                          activeOpacity={0.85}
                          onPress={() => onSelectSchedule(item)}
                          style={[
                            styles.block,
                            {
                              top: topOffset,
                              height: blockHeight,
                              backgroundColor: `${item.colorTag}28`,
                              borderLeftColor: item.colorTag,
                            },
                            isSecondary ? styles.blockSecondary : styles.blockPrimary,
                          ]}
                        >
                          <View style={styles.blockHeader}>
                            <Text style={styles.blockTitle} numberOfLines={1}>
                              {item.title}
                            </Text>
                            {item.reminderEnabled ? (
                              <Bell size={10} color={COLORS.textPrimary} />
                            ) : (
                              <BellOff size={10} color={COLORS.textSecondary} />
                            )}
                          </View>
                          <Text style={styles.blockTime} numberOfLines={1}>
                            {item.startTime}–{item.endTime}
                          </Text>
                          {isSecondary && (
                            <View style={styles.conflictBadge}>
                              <Text style={styles.conflictText}>Bentrok</Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

const COLUMN_WIDTH = 96;

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    backgroundColor: COLORS.bgSurface,
  },
  timeGutterHeader: { width: 48 },
  daysHeaderInner: { flexDirection: 'row' },
  dayHeaderCell: {
    width: COLUMN_WIDTH,
    paddingVertical: 8,
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: COLORS.borderSubtle,
  },
  dayHeaderText: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '700' },
  daySubText: { color: COLORS.textSecondary, fontSize: 10 },
  gridBody: { flexDirection: 'row', height: TOTAL_HEIGHT },
  timeGutter: { width: 48, backgroundColor: COLORS.bgPrimary },
  hourLabelBox: { height: HOUR_HEIGHT, alignItems: 'center', paddingTop: 2 },
  hourLabelText: { color: COLORS.textSecondary, fontSize: 10, fontWeight: '600' },
  columnsContainer: { flexDirection: 'row', height: TOTAL_HEIGHT },
  dayColumn: {
    width: COLUMN_WIDTH,
    height: TOTAL_HEIGHT,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.borderSubtle,
    position: 'relative',
  },
  hourCell: {
    height: HOUR_HEIGHT,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  block: {
    position: 'absolute',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  blockPrimary: {
    width: '88%',
    left: '2%',
    opacity: 1,
    zIndex: 10,
    borderLeftWidth: 3,
  },
  blockSecondary: {
    width: '82%',
    left: '16%',
    opacity: 0.52,
    zIndex: 5,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.warningAmber,
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 2,
  },
  blockTitle: { color: COLORS.textPrimary, fontSize: 11, fontWeight: '700', flex: 1 },
  blockTime: { color: COLORS.textSecondary, fontSize: 9 },
  conflictBadge: {
    alignSelf: 'flex-start',
    backgroundColor: `${COLORS.warningAmber}33`,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    marginTop: 2,
  },
  conflictText: { color: COLORS.warningAmber, fontSize: 8, fontWeight: '700' },
});
