import React from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radii } from '../theme';

// Convert "08:30 AM" / "02:15 PM" / "14:15" -> "HH:mm" (24h) for HTML <input type="time">
function to24Hour(val) {
  if (!val) return '';
  const s = String(val).trim();
  const m12 = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (m12) {
    let h = parseInt(m12[1], 10);
    const min = m12[2];
    const period = m12[3].toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${min}`;
  }
  const m24 = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    return `${String(parseInt(m24[1], 10)).padStart(2, '0')}:${m24[2]}`;
  }
  return '';
}

// Convert "HH:mm" (24h) -> "08:30 AM" / "02:15 PM" for display & storage
function to12Hour(val) {
  if (!val) return '';
  const m = String(val).trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return val;
  let h = parseInt(m[1], 10);
  const min = m[2];
  const period = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${String(h).padStart(2, '0')}:${min} ${period}`;
}

/**
 * Reusable cross-platform Date / Time picker field.
 * Uses native HTML <input type="date|time"> on web and a clean TextInput fallback on mobile.
 */
export default function DateTimeField({
  label,
  value,
  onChange,
  mode = 'date', // 'date' | 'time'
  placeholder,
  min,
  max,
}) {
  const isTime = mode === 'time';

  if (Platform.OS === 'web') {
    const htmlValue = isTime ? to24Hour(value) : (value ? String(value).slice(0, 10) : '');
    const handleChange = (e) => {
      const raw = e?.target?.value || '';
      onChange(isTime ? to12Hour(raw) : raw);
    };

    return (
      <View style={styles.wrap}>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        <input
          type={isTime ? 'time' : 'date'}
          value={htmlValue}
          min={!isTime ? min : undefined}
          max={!isTime ? max : undefined}
          onChange={handleChange}
          placeholder={placeholder}
          style={webInputStyle}
        />
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        style={styles.input}
        value={value != null ? String(value) : ''}
        onChangeText={onChange}
        placeholder={placeholder || (isTime ? 'e.g. 08:30 AM' : 'YYYY-MM-DD')}
        placeholderTextColor={colors.textMuted}
      />
    </View>
  );
}

const webInputStyle = {
  width: '100%',
  height: 42,
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: colors.borderStrong,
  borderRadius: radii.md,
  paddingLeft: 12,
  paddingRight: 12,
  backgroundColor: colors.background,
  color: colors.text,
  fontSize: 14,
  boxSizing: 'border-box',
  outline: 'none',
  fontFamily: 'inherit',
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  input: {
    height: 42,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    color: colors.text,
    fontSize: 14,
  },
});
