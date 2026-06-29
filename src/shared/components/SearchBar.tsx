import React from 'react';
import {
  Pressable, StyleSheet, TextInput, View,
  type StyleProp, type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../core/theme';

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value, onChangeText, placeholder = 'Search…', style,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();

  return (
    <View style={[styles.container, style]}>
      <Ionicons name="search" size={20} color={theme.colors.textSecondary} style={styles.icon} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textSecondary}
        style={styles.input}
        selectionColor={theme.colors.primary}
        returnKeyType="search"
      />
      {value.length > 0 && (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={8}
          style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <Ionicons name="close-circle" size={18} color={theme.colors.textSecondary} />
        </Pressable>
      )}
    </View>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.full,
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md, height: 44,
  },
  icon: { marginRight: theme.spacing.sm },
  input: {
    flex: 1, color: theme.colors.text, fontSize: 15, height: '100%', paddingVertical: 0,
  },
  clearBtn: { marginLeft: theme.spacing.sm, padding: 4 },
  pressed: { opacity: 0.6 },
}));

export default SearchBar;
