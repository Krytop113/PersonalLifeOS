import React, { useEffect, useRef } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bell, BellOff } from 'lucide-react-native';
import { ScheduleBlock } from '../../types/models';
import { formatDateToYYYYMMDD, getTodayDateString, parseTimeHHmm } from '../../utils/date.utils';
import { INDONESIAN_DAYS_SHORT } from '../../utils/format.utils';
import { COLORS } from '../common/theme';

const HOUR_HEIGHT = 56;
const HEADER_HEIGHT = 48;
const TOTAL_HEIGHT = 24 * HOUR_HEIGHT;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

interface WeeklyGridProps {
  weekStart: string;
  schedules: ScheduleBlock[];
  onSelectSchedule: (item: ScheduleBlock) => void;
}

function getWeekDates(weekStart: string): { label: string; isToday: boolean }[] {
  const [y, m, d] = weekStart.split('-').map((v) => parseInt(v, 10));
  const todayStr = getTodayDateString();
  return Array.from({ length: 7 }, (_, idx) => {
    const date = new Date(y, m - 1, d + idx);
    const full = formatDateToYYYYMMDD(date);
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    return { label: `${dd}/${mm}`, isToday: full === todayStr };
  });
}

export function WeeklyGrid({ weekStart, schedules, onSelectSchedule }: WeeklyGridProps) {
  const verticalRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const gutterRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const y = 7 * HOUR_HEIGHT;
      verticalRef.current?.scrollTo({ y, animated: false });
      gutterRef.current?.scrollTo({ y, animated: false });
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  const handleVerticalScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    gutterRef.current?.scrollTo({ y, animated: false });
  };

  const weekDates = getWeekDates(weekStart);

  return (
    <View style={styles.container}>
      {/* Fixed Left Time Gutter */}
      <View style={styles.leftColumn}>
        <View style={styles.timeGutterHeader} />
        <ScrollView
          ref={gutterRef}
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.timeGutter}>
            {HOURS.map((h) => (
              <View key={h} style={styles.hourLabelBox}>
                <Text style={styles.hourLabelText}>{String(h).padStart(2, '0')}:00</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Horizontal ScrollView: Sticky Header + Vertically Scrollable Day Columns */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
        <View>
          {/* Sticky Day Header Row */}
          <View style={styles.daysHeaderInner}>
            {INDONESIAN_DAYS_SHORT.map((day, idx) => {
              const dateInfo = weekDates[idx];
              return (
                <View
                  key={day}
                  style={[
                    styles.dayHeaderCell,
                    dateInfo?.isToday && styles.dayHeaderCellToday,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayHeaderText,
                      dateInfo?.isToday && { color: COLORS.accentPrimary },
                    ]}
                  >
                    {day}
                  </Text>
                  <Text
                    style={[
                      styles.daySubText,
                      dateInfo?.isToday && { color: COLORS.accentPrimary },
                    ]}
                  >
                    {dateInfo?.label}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Vertically Scrollable 7 Day Columns */}
          <ScrollView
            ref={verticalRef}
            onScroll={handleVerticalScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator
          >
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
  container: { flex: 1, flexDirection: 'row' },
  leftColumn: { width: 48, backgroundColor: COLORS.bgPrimary },
  timeGutterHeader: {
    height: HEADER_HEIGHT,
    backgroundColor: COLORS.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  timeGutter: { width: 48, height: TOTAL_HEIGHT, backgroundColor: COLORS.bgPrimary },
  hourLabelBox: { height: HOUR_HEIGHT, alignItems: 'center', paddingTop: 2 },
  hourLabelText: { color: COLORS.textSecondary, fontSize: 10, fontWeight: '600' },
  daysHeaderInner: {
    flexDirection: 'row',
    height: HEADER_HEIGHT,
    backgroundColor: COLORS.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  dayHeaderCell: {
    width: COLUMN_WIDTH,
    height: HEADER_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: COLORS.borderSubtle,
  },
  dayHeaderCellToday: {
    backgroundColor: `${COLORS.accentPrimary}18`,
  },
  dayHeaderText: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '700' },
  daySubText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600', marginTop: 1 },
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
