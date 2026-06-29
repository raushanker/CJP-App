import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  TextInput, FlatList, Dimensions,
  Platform, KeyboardAvoidingView, Keyboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../core/theme';

const { width } = Dimensions.get('window');

interface DOBPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (date: string) => void;
  initialDate?: string; // YYYY/MM/DD
}

const DAYS = Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0'));
const MONTHS = [
  { value: '01', label: 'Jan' }, { value: '02', label: 'Feb' }, { value: '03', label: 'Mar' },
  { value: '04', label: 'Apr' }, { value: '05', label: 'May' }, { value: '06', label: 'Jun' },
  { value: '07', label: 'Jul' }, { value: '08', label: 'Aug' }, { value: '09', label: 'Sep' },
  { value: '10', label: 'Oct' }, { value: '11', label: 'Nov' }, { value: '12', label: 'Dec' }
];

const CURRENT_YEAR = new Date().getFullYear();
const MAX_ALLOWED_YEAR = CURRENT_YEAR - 18;
// Years 1900 to MAX_ALLOWED_YEAR (descending order)
const YEARS = Array.from({ length: MAX_ALLOWED_YEAR - 1900 + 1 }, (_, i) => (MAX_ALLOWED_YEAR - i).toString());

export const DOBPickerModal: React.FC<DOBPickerModalProps> = ({
  visible, onClose, onSelect, initialDate
}) => {
  const theme = useAppTheme();
  const styles = useStyles();

  const [step, setStep] = useState<'DAY' | 'MONTH' | 'YEAR'>('DAY');
  const [selectedDay, setSelectedDay] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');

  const [yearSearch, setYearSearch] = useState('');
  const yearInputRef = useRef<TextInput>(null);
  const flatListRef = useRef<FlatList>(null);

  // Parse initial date
  useEffect(() => {
    if (visible) {
      if (initialDate && initialDate.length === 10 && initialDate.includes('/')) {
        const [y, m, d] = initialDate.split('/');
        setSelectedYear(y);
        setSelectedMonth(m);
        setSelectedDay(d);
        setStep('DAY');
      } else {
        setSelectedYear('');
        setSelectedMonth('');
        setSelectedDay('');
        setStep('DAY');
      }
      setYearSearch('');
    }
  }, [visible, initialDate]);

  const handleNext = (nextStep: 'MONTH' | 'YEAR' | 'FINISH') => {
    if (nextStep === 'FINISH') {
      if (selectedYear && selectedMonth && selectedDay) {
        onSelect(`${selectedYear}/${selectedMonth}/${selectedDay}`);
        onClose();
      }
    } else {
      setStep(nextStep);
      if (nextStep === 'YEAR') {
        setTimeout(() => {
          yearInputRef.current?.focus();
        }, 300);
      }
    }
  };

  const filteredYears = YEARS.filter(y => y.includes(yearSearch));

  const renderDays = () => (
    <View style={styles.grid}>
      {DAYS.map(day => (
        <TouchableOpacity
          key={day}
          style={[styles.gridItem, selectedDay === day && styles.gridItemActive]}
          onPress={() => {
            setSelectedDay(day);
            handleNext('MONTH');
          }}
        >
          <Text style={[styles.gridItemText, selectedDay === day && styles.gridItemTextActive]}>{day}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderMonths = () => (
    <View style={styles.grid}>
      {MONTHS.map(month => (
        <TouchableOpacity
          key={month.value}
          style={[styles.gridItemMonth, selectedMonth === month.value && styles.gridItemActive]}
          onPress={() => {
            setSelectedMonth(month.value);
            handleNext('YEAR');
          }}
        >
          <Text style={[styles.gridItemText, selectedMonth === month.value && styles.gridItemTextActive]}>
            {month.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderYears = () => (
    <View style={styles.yearContainer}>
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={theme.colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          ref={yearInputRef}
          style={styles.searchInput}
          placeholder="Type Year (e.g. 1995)"
          placeholderTextColor={theme.colors.textSecondary}
          keyboardType="numeric"
          maxLength={4}
          value={yearSearch}
          onChangeText={setYearSearch}
        />
        {yearSearch.length > 0 && (
          <TouchableOpacity onPress={() => setYearSearch('')} style={styles.clearBtn}>
            <Ionicons name="close-circle" size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
      <FlatList
        ref={flatListRef}
        data={filteredYears}
        keyExtractor={item => item}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={50}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.yearItem, selectedYear === item && styles.yearItemActive]}
            onPress={() => {
              setSelectedYear(item);
              setTimeout(() => {
                Keyboard.dismiss();
                if (selectedDay && selectedMonth) {
                  onSelect(`${item}/${selectedMonth}/${selectedDay}`);
                  onClose();
                }
              }, 100);
            }}
          >
            <Text style={[styles.yearItemText, selectedYear === item && styles.yearItemTextActive]}>{item}</Text>
            {selectedYear === item && <Ionicons name="checkmark" size={20} color="#fff" />}
          </TouchableOpacity>
        )}
        ListEmptyComponent={() => (
          <Text style={styles.emptyText}>No years found</Text>
        )}
      />
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView 
        style={styles.overlay} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Date of Birth</Text>
              <Text style={styles.subtitle}>
                {step === 'DAY' ? 'Select Day' : step === 'MONTH' ? 'Select Month' : 'Select Year'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.progressContainer}>
            <View style={[styles.progressBar, step === 'DAY' && styles.progressActive, (step === 'MONTH' || step === 'YEAR') && styles.progressCompleted]} />
            <View style={[styles.progressBar, step === 'MONTH' && styles.progressActive, step === 'YEAR' && styles.progressCompleted]} />
            <View style={[styles.progressBar, step === 'YEAR' && styles.progressActive]} />
          </View>

          <View style={styles.selectionPreview}>
            <TouchableOpacity 
              style={[styles.previewBox, step === 'DAY' && styles.previewBoxActive]} 
              onPress={() => setStep('DAY')}
            >
              <Text style={[styles.previewLabel, step === 'DAY' && styles.previewLabelActive]}>Day</Text>
              <Text style={[styles.previewValue, !selectedDay && styles.previewValueEmpty]}>{selectedDay || 'DD'}</Text>
            </TouchableOpacity>
            <Text style={styles.previewDivider}>/</Text>
            <TouchableOpacity 
              style={[styles.previewBox, step === 'MONTH' && styles.previewBoxActive]} 
              onPress={() => setStep('MONTH')}
            >
              <Text style={[styles.previewLabel, step === 'MONTH' && styles.previewLabelActive]}>Month</Text>
              <Text style={[styles.previewValue, !selectedMonth && styles.previewValueEmpty]}>{selectedMonth || 'MM'}</Text>
            </TouchableOpacity>
            <Text style={styles.previewDivider}>/</Text>
            <TouchableOpacity 
              style={[styles.previewBox, step === 'YEAR' && styles.previewBoxActive]} 
              onPress={() => setStep('YEAR')}
            >
              <Text style={[styles.previewLabel, step === 'YEAR' && styles.previewLabelActive]}>Year</Text>
              <Text style={[styles.previewValue, !selectedYear && styles.previewValueEmpty]}>{selectedYear || 'YYYY'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            {step === 'DAY' && renderDays()}
            {step === 'MONTH' && renderMonths()}
            {step === 'YEAR' && renderYears()}
          </View>
          
          {(step === 'MONTH' && !selectedDay) || (step === 'YEAR' && (!selectedDay || !selectedMonth)) ? (
             <View style={styles.warningBox}>
               <Ionicons name="warning" color={theme.colors.warning} size={16} />
               <Text style={styles.warningText}>Please select previous fields first</Text>
             </View>
          ) : null}

        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: theme.spacing.xl,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    height: '80%', 
    ...theme.shadows.cardLarge,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  closeBtn: {
    backgroundColor: theme.colors.background,
    padding: 8,
    borderRadius: 20,
  },
  progressContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: theme.spacing.lg,
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
  },
  progressActive: {
    backgroundColor: theme.colors.primary,
  },
  progressCompleted: {
    backgroundColor: theme.colors.success,
  },
  selectionPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xl,
    paddingHorizontal: theme.spacing.md,
  },
  previewBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  previewBoxActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary + '10',
  },
  previewLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  previewLabelActive: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  previewValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  previewValueEmpty: {
    color: theme.colors.textSecondary,
    fontWeight: 'normal',
  },
  previewDivider: {
    fontSize: 24,
    color: theme.colors.border,
    marginHorizontal: 10,
  },
  body: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  gridItem: {
    width: (width - 48 - 60) / 7, 
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  gridItemMonth: {
    width: (width - 48 - 30) / 4,
    aspectRatio: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  gridItemActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  gridItemText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text,
  },
  gridItemTextActive: {
    color: '#fff',
  },
  yearContainer: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 54,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.colors.primary, 
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    height: '100%',
    outlineStyle: 'none',
  },
  clearBtn: {
    padding: 8,
  },
  yearItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  yearItemActive: {
    backgroundColor: theme.colors.primary,
    borderRadius: 12,
    borderBottomWidth: 0,
    marginBottom: 4,
  },
  yearItemText: {
    fontSize: 18,
    color: theme.colors.text,
    fontWeight: '500',
  },
  yearItemTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.textSecondary,
    marginTop: 40,
    fontSize: 16,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    padding: 12,
    backgroundColor: theme.colors.warning + '20',
    borderRadius: 8,
  },
  warningText: {
    color: theme.colors.warning,
    fontWeight: '600',
    fontSize: 14,
  }
}));
