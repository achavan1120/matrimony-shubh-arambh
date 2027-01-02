import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, shadow } from '../theme';

const ToastContext = createContext({
  showToast: () => {},
  showSuccess: () => {},
  showError: () => {},
  showInfo: () => {},
});

const VARIANT_META = {
  success: {
    bg: colors.success,
    icon: 'checkmark-circle',
  },
  error: {
    bg: colors.danger,
    icon: 'alert-circle',
  },
  info: {
    bg: colors.primary,
    icon: 'information-circle',
  },
};

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const hideToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((message, variant = 'success', durationMs = 3200) => {
    if (!message) return;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast({ id: Date.now(), message: String(message), variant });
    timerRef.current = setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, durationMs);
  }, []);

  const value = useMemo(
    () => ({
      showToast,
      showSuccess: (msg, durationMs) => showToast(msg, 'success', durationMs),
      showError: (msg, durationMs) => showToast(msg, 'error', durationMs ?? 4000),
      showInfo: (msg, durationMs) => showToast(msg, 'info', durationMs),
    }),
    [showToast]
  );

  const meta = toast ? VARIANT_META[toast.variant] || VARIANT_META.info : null;

  return (
    <ToastContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        {toast ? (
          <View style={styles.overlay} pointerEvents="box-none">
            <TouchableOpacity
              style={[styles.toast, { backgroundColor: meta.bg }, shadow]}
              activeOpacity={0.9}
              onPress={hideToast}
            >
              <Ionicons name={meta.icon} size={18} color={colors.white} style={styles.icon} />
              <Text style={styles.text} numberOfLines={3}>{toast.message}</Text>
              <Ionicons name="close" size={16} color="rgba(255,255,255,0.85)" style={styles.close} />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minHeight: 0,
    ...(Platform.OS === 'web' ? { height: '100%', overflow: 'hidden' } : {}),
  },
  overlay: {
    position: Platform.OS === 'web' ? 'fixed' : 'absolute',
    top: Platform.OS === 'web' ? 18 : 52,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 9999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    maxWidth: 460,
    width: '100%',
  },
  icon: {
    marginRight: 10,
  },
  text: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    lineHeight: 18,
  },
  close: {
    marginLeft: 10,
  },
});
