import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LANGUAGES } from '../i18n';
import { colors, radii } from '../theme';

/**
 * Friendly 2-column language picker with script badge, native label, and clear selected state.
 */
export default function LanguageSelector({ value, onSelect }) {
  return (
    <View style={styles.grid}>
      {LANGUAGES.map((lang) => {
        const active = value === lang.code;
        return (
          <TouchableOpacity
            key={lang.code}
            style={[styles.tile, active && styles.tileActive]}
            onPress={() => onSelect(lang)}
            activeOpacity={0.8}
          >
            <View style={[styles.scriptBadge, active && styles.scriptBadgeActive]}>
              <Text style={[styles.scriptText, active && styles.scriptTextActive]}>
                {lang.script}
              </Text>
            </View>
            <View style={styles.textWrap}>
              <Text style={[styles.nativeName, active && styles.nativeNameActive]} numberOfLines={1}>
                {lang.nativeName}
              </Text>
              <Text style={[styles.englishName, active && styles.englishNameActive]} numberOfLines={1}>
                {lang.englishName}
              </Text>
            </View>
            <Ionicons
              name={active ? 'checkmark-circle' : 'ellipse-outline'}
              size={20}
              color={active ? colors.primary : colors.borderStrong}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  tile: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    marginBottom: 10,
  },
  tileActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  scriptBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 9,
  },
  scriptBadgeActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  scriptText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textSecondary,
  },
  scriptTextActive: {
    color: colors.white,
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
    marginRight: 4,
  },
  nativeName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  nativeNameActive: {
    color: colors.primary,
  },
  englishName: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  englishNameActive: {
    color: colors.primary,
  },
});
