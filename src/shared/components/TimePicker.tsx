import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../core/theme';
import { useTranslation } from '../../core/i18n';

interface Props {
  label: string;
  value: string; // e.g. "10:30 AM"
  onChangeText: (time: string) => void;
  placeholder?: string;
}

const HOURS = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'];
const PERIODS = ['AM', 'PM'];

export const TimePicker: React.FC<Props> = ({ label, value, onChangeText, placeholder }) => {
  const theme = useAppTheme();
  const { t } = useTranslation();

  // Parse value e.g. "10:30 AM"
  const parts = value ? value.split(':') : [];
  const hourPart = parts[0] || '';
  const rest = parts[1] ? parts[1].split(' ') : [];
  const minutePart = rest[0] || '';
  const periodPart = rest[1] || '';

  const [hour, setHour] = useState(hourPart);
  const [minute, setMinute] = useState(minutePart);
  const [period, setPeriod] = useState(periodPart || 'AM');
  const [showPicker, setShowPicker] = useState<'hour' | 'minute' | 'period' | null>(null);

  const updateParent = (h: string, m: string, p: string) => {
    if (h && m) {
      onChangeText(`${h}:${m} ${p}`);
    } else {
      onChangeText('');
    }
  };

  const handleHourSelect = (h: string) => {
    setHour(h);
    setShowPicker(null);
    updateParent(h, minute, period);
  };

  const handleMinuteSelect = (m: string) => {
    setMinute(m);
    setShowPicker(null);
    updateParent(hour, m, period);
  };

  const handlePeriodSelect = (p: string) => {
    setPeriod(p);
    setShowPicker(null);
    updateParent(hour, minute, p);
  };

  const displayValue = value || placeholder || t('HH:MM AM/PM');
  const hasValue = !!value;

  const PickerModal = ({ visible, options, onSelect, selected, title }: { visible: boolean; options: string[]; onSelect: (v: string) => void; selected: string; title: string }) => (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setShowPicker(null)}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowPicker(null)}>
        <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
          <View style={[styles.sheetHeader, { borderBottomColor: theme.colors.border }]}>
            <Text style={[styles.sheetTitle, { color: theme.colors.text }]}>{title}</Text>
            <TouchableOpacity onPress={() => setShowPicker(null)}>
              <Ionicons name="close" size={22} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ maxHeight: 280 }}>
            {options.map((opt) => (
              <TouchableOpacity
                key={opt}
                style={[styles.option, { borderBottomColor: theme.colors.border }]}
                onPress={() => onSelect(opt)}
              >
                <Text style={[styles.optionText, { color: theme.colors.text }]}>{opt}</Text>
                {opt === selected && <Ionicons name="checkmark" size={18} color={theme.colors.primary} />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <View style={{ marginBottom: theme.spacing.md }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.colors.textSecondary, marginBottom: 6, marginLeft: 4 }}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {/* Hour */}
        <TouchableOpacity
          style={[styles.picker, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, flex: 1 }]}
          onPress={() => setShowPicker('hour')}
        >
          <Text style={{ color: hour ? theme.colors.text : theme.colors.textSecondary, fontSize: 15, fontWeight: hour ? '600' : '400' }}>
            {hour || 'HH'}
          </Text>
          <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        {/* Minute */}
        <TouchableOpacity
          style={[styles.picker, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, flex: 1 }]}
          onPress={() => setShowPicker('minute')}
        >
          <Text style={{ color: minute ? theme.colors.text : theme.colors.textSecondary, fontSize: 15, fontWeight: minute ? '600' : '400' }}>
            {minute || 'MM'}
          </Text>
          <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        {/* AM/PM */}
        <TouchableOpacity
          style={[styles.picker, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, flex: 1 }]}
          onPress={() => setShowPicker('period')}
        >
          <Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: '600' }}>
            {period}
          </Text>
          <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <PickerModal visible={showPicker === 'hour'} options={HOURS} onSelect={handleHourSelect} selected={hour} title={t('Select Hour')} />
      <PickerModal visible={showPicker === 'minute'} options={MINUTES} onSelect={handleMinuteSelect} selected={minute} title={t('Select Minute')} />
      <PickerModal visible={showPicker === 'period'} options={PERIODS} onSelect={handlePeriodSelect} selected={period} title={t('AM / PM')} />
    </View>
  );
};

const styles = StyleSheet.create({
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 50,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionText: {
    fontSize: 16,
  },
});

export default TimePicker;
