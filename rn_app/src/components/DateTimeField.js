import React from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radii } from '../theme';

const MONTHS = [
  { value: '01', label: 'Jan' },
  { value: '02', label: 'Feb' },
  { value: '03', label: 'Mar' },
  { value: '04', label: 'Apr' },
  { value: '05', label: 'May' },
  { value: '06', label: 'Jun' },
  { value: '07', label: 'Jul' },
  { value: '08', label: 'Aug' },
  { value: '09', label: 'Sep' },
  { value: '10', label: 'Oct' },
  { value: '11', label: 'Nov' },
  { value: '12', label: 'Dec' },
];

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

function parseDateParts(val) {
  if (!val) return { year: '', month: '', day: '' };
  const m = String(val).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return { year: '', month: '', day: '' };
  return {
    year: m[1],
    month: m[2].padStart(2, '0'),
    day: m[3].padStart(2, '0'),
  };
}

function daysInMonth(year, month) {
  const y = parseInt(year, 10) || 2000;
  const m = parseInt(month, 10) || 1;
  return new Date(y, m, 0).getDate();
}

/**
 * Reusable cross-platform Date / Time picker field.
 * On web, `mode="date"` renders Day / Month / Year dropdowns so selecting any past year
 * (e.g. Date of Birth) takes a single click instead of paging backwards month by month.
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
    if (isTime) {
      const htmlValue = to24Hour(value);
      const handleChange = (e) => {
        const raw = e?.target?.value || '';
        onChange(to12Hour(raw));
      };
      return (
        <View style={styles.wrap}>
          {label ? <Text style={styles.label}>{label}</Text> : null}
          <input
            type="time"
            value={htmlValue}
            onChange={handleChange}
            placeholder={placeholder}
            style={webInputStyle}
          />
        </View>
      );
    }

    // Date mode: Day / Month / Year selects
    const currentYear = new Date().getFullYear();
    const minYear = min ? parseInt(String(min).slice(0, 4), 10) : currentYear - 100;
    const maxYear = max ? parseInt(String(max).slice(0, 4), 10) : currentYear;
    const years = [];
    for (let y = maxYear; y >= minYear; y--) {
      years.push(String(y));
    }

    const parts = parseDateParts(value);
    const maxDay = daysInMonth(parts.year, parts.month);
    const days = [];
    for (let d = 1; d <= maxDay; d++) {
      days.push(String(d).padStart(2, '0'));
    }

    const updatePart = (next) => {
      const y = next.year !== undefined ? next.year : (parts.year || String(maxYear - 7));
      const m = next.month !== undefined ? next.month : (parts.month || '01');
      const rawD = next.day !== undefined ? next.day : (parts.day || '01');
      const clampedD = String(Math.min(parseInt(rawD, 10) || 1, daysInMonth(y, m))).padStart(2, '0');
      let iso = `${y}-${m}-${clampedD}`;
      if (max && iso > max) iso = max;
      if (min && iso < min) iso = min;
      onChange(iso);
    };

    return (
      <View style={styles.wrap}>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        <div style={{ display: 'flex', gap: 8, width: '100%' }}>
          <select
            aria-label="Day"
            value={parts.day}
            onChange={(e) => updatePart({ day: e.target.value })}
            style={{ ...webSelectStyle, flex: 1 }}
          >
            <option value="">Day</option>
            {days.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            aria-label="Month"
            value={parts.month}
            onChange={(e) => updatePart({ month: e.target.value })}
            style={{ ...webSelectStyle, flex: 1.25 }}
          >
            <option value="">Month</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>

          <select
            aria-label="Year"
            value={parts.year}
            onChange={(e) => updatePart({ year: e.target.value })}
            style={{ ...webSelectStyle, flex: 1.35 }}
          >
            <option value="">Year</option>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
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
  colorScheme: 'light',
};

const webSelectStyle = {
  height: 42,
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: colors.borderStrong,
  borderRadius: radii.md,
  paddingLeft: 10,
  paddingRight: 8,
  backgroundColor: colors.background,
  color: colors.text,
  fontSize: 14,
  boxSizing: 'border-box',
  outline: 'none',
  fontFamily: 'inherit',
  cursor: 'pointer',
  colorScheme: 'light',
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
