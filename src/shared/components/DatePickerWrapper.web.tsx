import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';

interface DatePickerWrapperProps {
  value: Date;
  onChange: (event: any, selectedDate?: Date) => void;
  maximumDate?: Date;
}

export const DatePickerWrapper: React.FC<DatePickerWrapperProps> = ({
  value,
  onChange,
  maximumDate,
}) => {
  const maxDateStr = maximumDate ? maximumDate.toISOString().split('T')[0] : undefined;

  return (
    <Modal transparent animationType="fade" visible>
      <View style={styles.modalBg}>
        <View style={styles.modalContent}>
          <Text style={styles.title}>Select Date</Text>
          <input
            type="date"
            defaultValue={value.toISOString().split('T')[0]}
            max={maxDateStr}
            onChange={(e) => {
              const val = e.target.value;
              if (val) {
                const parts = val.split('-');
                const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
                onChange({ type: 'set' }, d);
              }
            }}
            style={{
              width: '100%',
              padding: 12,
              borderRadius: 8,
              border: '1px solid #2A2A2A',
              backgroundColor: '#1A1A1A',
              color: '#FFFFFF',
              fontSize: 16,
              outline: 'none',
              marginBottom: 16,
            }}
          />
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => onChange({ type: 'dismissed' })}
          >
            <Text style={styles.closeBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: 280,
    padding: 20,
    backgroundColor: '#161616',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  closeBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#FF6B2C',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default DatePickerWrapper;
