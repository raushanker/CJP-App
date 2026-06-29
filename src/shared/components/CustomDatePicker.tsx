import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../core/theme';
import { SearchableSelectModal } from './SearchableSelectModal';
import { useTranslation } from '../../core/i18n';

interface Props {
  label: string;
  value: string; // expected format: YYYY-MM-DD or empty
  onChangeText: (date: string) => void;
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS = Array.from({length: 31}, (_, i) => (i + 1).toString().padStart(2, '0'));

export const CustomDatePicker: React.FC<Props> = ({ label, value, onChangeText }) => {
  const theme = useAppTheme();
  const { t } = useTranslation();
  
  // Parse incoming value
  const parts = value.split('-');
  const initialYear = parts[0] || '2026';
  const initialMonth = parts[1] ? MONTHS[parseInt(parts[1], 10) - 1] : '';
  const initialDay = parts[2] || '';

  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [day, setDay] = useState(initialDay);

  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [showDayPicker, setShowDayPicker] = useState(false);

  const updateParent = (y: string, m: string, d: string) => {
    if (y && m && d && y.length === 4) {
      if (parseInt(y, 10) < 2026) {
        onChangeText(''); // Invalid
        return;
      }
      const mIndex = MONTHS.indexOf(m) + 1;
      const mStr = mIndex.toString().padStart(2, '0');
      onChangeText(`${y}-${mStr}-${d}`);
    } else {
      onChangeText(''); // Incomplete
    }
  };

  const handleYearChange = (text: string) => {
    // Only numbers
    const cleanText = text.replace(/[^0-9]/g, '');
    setYear(cleanText);
    updateParent(cleanText, month, day);
  };

  const handleMonthSelect = (m: string) => {
    setMonth(m);
    updateParent(year, m, day);
  };

  const handleDaySelect = (d: string) => {
    setDay(d);
    updateParent(year, month, d);
  };

  const isInvalidYear = year.length === 4 && parseInt(year, 10) < 2026;

  return (
    <View style={{ marginBottom: theme.spacing.md }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.colors.textSecondary, marginBottom: 6, marginLeft: 4 }}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {/* Day Picker */}
        <TouchableOpacity 
          style={[styles.picker, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, flex: 1 }]}
          onPress={() => setShowDayPicker(true)}
        >
          <Text style={{ color: day ? theme.colors.text : theme.colors.textSecondary }}>{day || 'DD'}</Text>
          <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        {/* Month Picker */}
        <TouchableOpacity 
          style={[styles.picker, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, flex: 1.5 }]}
          onPress={() => setShowMonthPicker(true)}
        >
          <Text style={{ color: month ? theme.colors.text : theme.colors.textSecondary }}>{month || 'MMM'}</Text>
          <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        {/* Year Input */}
        <View style={[styles.picker, { borderColor: isInvalidYear ? theme.colors.error : theme.colors.border, backgroundColor: theme.colors.surface, flex: 1.2 }]}>
          <TextInput
            style={{ flex: 1, color: isInvalidYear ? theme.colors.error : theme.colors.text, fontSize: 14 }}
            placeholder="YYYY"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="numeric"
            maxLength={4}
            value={year}
            onChangeText={handleYearChange}
          />
        </View>
      </View>
      {isInvalidYear && (
        <Text style={{ color: theme.colors.error, fontSize: 11, marginLeft: 4, marginTop: 4 }}>
          {t("Year must be 2026 or later")}
        </Text>
      )}

      <SearchableSelectModal
        visible={showDayPicker}
        onClose={() => setShowDayPicker(false)}
        options={DAYS}
        value={day}
        onSelect={handleDaySelect}
        title={t("Select Day")}
      />
      <SearchableSelectModal
        visible={showMonthPicker}
        onClose={() => setShowMonthPicker(false)}
        options={MONTHS}
        value={month}
        onSelect={handleMonthSelect}
        title={t("Select Month")}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
  }
});
