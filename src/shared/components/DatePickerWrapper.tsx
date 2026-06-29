import React from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';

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
  return (
    <DateTimePicker
      value={value}
      mode="date"
      display="default"
      onChange={onChange}
      maximumDate={maximumDate}
    />
  );
};

export default DatePickerWrapper;
