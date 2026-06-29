import React, {  useState } from 'react';
import {
  StyleSheet, Text, TextInput, View, Pressable,
  type KeyboardTypeOptions, type StyleProp, type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../core/theme';

export interface InputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  error?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
  editable?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  style?: StyleProp<ViewStyle>;
  labelIcon?: keyof typeof Ionicons.glyphMap;
  onLabelIconPress?: () => void;
  leftContent?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label, value, onChangeText, placeholder, secureTextEntry = false,
  error, icon, multiline = false, keyboardType, maxLength, editable = true, autoCapitalize = 'sentences', style,
  labelIcon, onLabelIconPress, leftContent
}) => {
  const theme = useAppTheme();
  const styles = useStyles();

  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = secureTextEntry;
  const borderColor = error ? theme.colors.error : isFocused ? theme.colors.primary : theme.colors.border;

  return (
    <View style={[styles.wrapper, style]}>
      {label && (
        <View style={styles.labelContainer}>
          <Text style={styles.label}>{label}</Text>
          {labelIcon && (
            <Pressable onPress={onLabelIconPress} hitSlop={10} style={styles.labelIconWrapper}>
              <Ionicons name={labelIcon} size={14} color={theme.colors.textSecondary} />
            </Pressable>
          )}
        </View>
      )}
      <View style={[styles.container, { borderColor }]}>
        {leftContent}
        {icon && !leftContent && (
          <Ionicons
            name={icon} size={20}
            color={isFocused ? theme.colors.primary : theme.colors.textSecondary}
            style={styles.icon}
          />
        )}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textSecondary}
          secureTextEntry={isPassword ? !showPassword : false}
          multiline={multiline}
          keyboardType={keyboardType}
          maxLength={maxLength}
          editable={editable}
          autoCapitalize={autoCapitalize}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[
            styles.input,
            multiline && styles.multiline,
            !editable && styles.disabled,
            { outlineStyle: 'none' } as any
          ]}
          selectionColor={theme.colors.primary}
        />
        {isPassword && (
          <Pressable onPress={() => setShowPassword(!showPassword)} style={{ padding: 8 }}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={theme.colors.textSecondary} />
          </Pressable>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  wrapper: { marginBottom: theme.spacing.md },
  labelContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.xs },
  labelIconWrapper: { marginLeft: 6, marginBottom: 2 },
  label: { color: theme.colors.text, fontSize: 13, fontWeight: '600', letterSpacing: 0.3 },
  container: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.surface,
    borderWidth: 1, borderRadius: theme.borderRadius.md, paddingHorizontal: theme.spacing.md,
  },
  icon: { marginRight: theme.spacing.sm },
  input: { flex: 1, color: theme.colors.text, fontSize: 15, paddingVertical: theme.spacing.md, height: 52 },
  multiline: { height: 120, textAlignVertical: 'top', paddingTop: theme.spacing.md },
  disabled: { opacity: 0.5 },
  error: { color: theme.colors.error, fontSize: 12, marginTop: theme.spacing.xs },
}));

export default Input;
