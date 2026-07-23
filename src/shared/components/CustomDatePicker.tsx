import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Modal, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../core/theme';
import { useTranslation } from '../../core/i18n';

interface Props {
  label: string;
  value: string; // expected format: YYYY-MM-DD or empty
  onChangeText: (date: string) => void;
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS = Array.from({length: 31}, (_, i) => (i + 1).toString().padStart(2, '0'));
const YEARS = Array.from({length: 10}, (_, i) => (2026 + i).toString());

export const CustomDatePicker: React.FC<Props> = ({ label, value, onChangeText }) => {
  const theme = useAppTheme();
  const { t } = useTranslation();
  
  // Parse incoming value
  const parts = value ? value.split('-') : [];
  const initialYear = parts[0] || '';
  const initialMonth = parts[1] ? MONTHS[parseInt(parts[1], 10) - 1] : '';
  const initialDay = parts[2] ? parts[2].padStart(2, '0') : '';

  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [day, setDay] = useState(initialDay);

  const [showPicker, setShowPicker] = useState<'day' | 'month' | 'year' | null>(null);

  const updateParent = useCallback((y: string, m: string, d: string) => {
    if (y && m && d && y.length === 4) {
      const mIndex = MONTHS.indexOf(m) + 1;
      const mStr = mIndex.toString().padStart(2, '0');
      onChangeText(`${y}-${mStr}-${d}`);
    } else {
      onChangeText('');
    }
  }, [onChangeText]);

  const handleDaySelect = (d: string) => {
    setDay(d);
    setShowPicker(null);
    updateParent(year, month, d);
  };

  const handleMonthSelect = (m: string) => {
    setMonth(m);
    setShowPicker(null);
    updateParent(year, m, day);
  };

  const handleYearSelect = (y: string) => {
    setYear(y);
    setShowPicker(null);
    updateParent(y, month, day);
  };

  const PickerModal = ({ visible, options, onSelect, title }: { visible: boolean; options: string[]; onSelect: (v: string) => void; title: string }) => (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setShowPicker(null)}>
      <TouchableOpacity style={pickerStyles.overlay} activeOpacity={1} onPress={() => setShowPicker(null)}>
        <View style={[pickerStyles.sheet, { backgroundColor: theme.colors.surface }]}>
          <View style={[pickerStyles.sheetHeader, { borderBottomColor: theme.colors.border }]}>
            <Text style={[pickerStyles.sheetTitle, { color: theme.colors.text }]}>{title}</Text>
            <TouchableOpacity onPress={() => setShowPicker(null)}>
              <Ionicons name="close" size={22} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ maxHeight: 280 }}>
            {options.map((opt) => (
              <TouchableOpacity
                key={opt}
                style={[pickerStyles.option, { borderBottomColor: theme.colors.border }]}
                onPress={() => onSelect(opt)}
              >
                <Text style={[pickerStyles.optionText, { color: theme.colors.text }]}>{opt}</Text>
                {((opt === day && title.includes('Day')) || (opt === month && title.includes('Month')) || (opt === year && title.includes('Year'))) && (
                  <Ionicons name="checkmark" size={18} color={theme.colors.primary} />
                )}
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
        {/* Day Picker */}
        <TouchableOpacity 
          style={[pickerStyles.picker, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, flex: 1 }]}
          onPress={() => setShowPicker('day')}
        >
          <Text style={{ color: day ? theme.colors.text : theme.colors.textSecondary, fontSize: 15, fontWeight: day ? '600' : '400' }}>
            {day || 'DD'}
          </Text>
          <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        {/* Month Picker */}
        <TouchableOpacity 
          style={[pickerStyles.picker, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, flex: 1.5 }]}
          onPress={() => setShowPicker('month')}
        >
          <Text style={{ color: month ? theme.colors.text : theme.colors.textSecondary, fontSize: 15, fontWeight: month ? '600' : '400' }}>
            {month || 'MMM'}
          </Text>
          <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        {/* Year Picker */}
        <TouchableOpacity 
          style={[pickerStyles.picker, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, flex: 1.5 }]}
          onPress={() => setShowPicker('year')}
        >
          <Text style={{ color: year ? theme.colors.text : theme.colors.textSecondary, fontSize: 15, fontWeight: year ? '600' : '400' }}>
            {year || 'YYYY'}
          </Text>
          <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <PickerModal visible={showPicker === 'day'} options={DAYS} onSelect={handleDaySelect} title={t('Select Day')} />
      <PickerModal visible={showPicker === 'month'} options={MONTHS} onSelect={handleMonthSelect} title={t('Select Month')} />
      <PickerModal visible={showPicker === 'year'} options={YEARS} onSelect={handleYearSelect} title={t('Select Year')} />
    </View>
  );
};

const pickerStyles = StyleSheet.create({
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

export default CustomDatePicker;
