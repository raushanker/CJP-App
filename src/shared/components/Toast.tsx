/**
 * CJP App — Toast Notification Component
 * 
 * Cross-platform toast that works on both web and native.
 * Provides success, error, warning, and info variants.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Animated, Text, StyleSheet, View, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastMessage {
  id: number;
  text: string;
  type: ToastType;
  duration?: number;
}

let toastHandler: ((msg: string, type?: ToastType, duration?: number) => void) | null = null;

// Global function to show toast from anywhere
export const showToast = (message: string, type: ToastType = 'info', duration: number = 3000) => {
  if (toastHandler) {
    toastHandler(message, type, duration);
  } else if (Platform.OS === 'web') {
    // Fallback for web
    console.log(`[Toast ${type}]: ${message}`);
  }
};

const TOAST_COLORS: Record<ToastType, { bg: string; border: string; icon: string; iconName: keyof typeof Ionicons.glyphMap }> = {
  success: { bg: '#ECFDF5', border: '#A7F3D0', icon: '#059669', iconName: 'checkmark-circle' },
  error: { bg: '#FEF2F2', border: '#FECACA', icon: '#DC2626', iconName: 'alert-circle' },
  warning: { bg: '#FFFBEB', border: '#FDE68A', icon: '#D97706', iconName: 'warning' },
  info: { bg: '#EFF6FF', border: '#BFDBFE', icon: '#2563EB', iconName: 'information-circle' },
};

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: (id: number) => void }> = ({ toast, onDismiss }) => {
  const translateY = useRef(new Animated.Value(80)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const colors = TOAST_COLORS[toast.type];

  useEffect(() => {
    // Slide up
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }),
      Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();

    // Auto dismiss
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translateY, { toValue: 80, duration: 250, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start(() => onDismiss(toast.id));
    }, toast.duration || 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View style={[styles.toast, { backgroundColor: colors.bg, borderColor: colors.border, transform: [{ translateY }], opacity }]}>
      <Ionicons name={colors.iconName} size={20} color={colors.icon} />
      <Text style={[styles.toastText, { color: '#333' }]}>{toast.text}</Text>
      <Pressable onPress={() => onDismiss(toast.id)} hitSlop={8}>
        <Ionicons name="close" size={18} color="#999" />
      </Pressable>
    </Animated.View>
  );
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const idRef = useRef(0);

  const addToast = useCallback((msg: string, type: ToastType = 'info', duration: number = 3000) => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { id, text: msg, type, duration }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    toastHandler = addToast;
    return () => { toastHandler = null; };
  }, [addToast]);

  return (
    <View style={{ flex: 1 }}>
      {children}
      <View style={styles.container} pointerEvents="box-none">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={removeToast} />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: Platform.OS === 'web' ? 80 : 100,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 99999,
    pointerEvents: 'box-none',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    maxWidth: 420,
    width: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    gap: 10,
  },
  toastText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
});

export default ToastProvider;
