import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useI18n } from '../i18n';
import LanguageSelector from '../components/LanguageSelector';
import { colors, radii, shadow } from '../theme';

export default function SplashLanguageScreen({ navigation }) {
  const { language, setLanguage, t } = useI18n();

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={true}
    >
      <View style={styles.inner}>
        <View style={styles.logoWrap}>
          <Ionicons name="people" size={44} color={colors.white} />
        </View>
        <Text style={styles.brand}>{t('appName')}</Text>
        <Text style={styles.tagline}>{t('tagline')}</Text>

        <View style={[styles.card, shadow]}>
          <View style={styles.cardHeader}>
            <Ionicons name="globe-outline" size={18} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.cardTitle}>{t('chooseLanguage')}</Text>
          </View>
          <LanguageSelector
            value={language}
            onSelect={(lang) => setLanguage(lang.code)}
          />
        </View>

        <View style={styles.highlights}>
          {[
            { icon: 'shield-checkmark-outline', text: t('verifiedProfilesAndTrustShields') },
            { icon: 'people-outline', text: t('selfAndFamilyCoManagerSupport') },
            { icon: 'lock-closed-outline', text: t('privateChatAndPhotoControls') },
          ].map((h) => (
            <View key={h.text} style={styles.highlightRow}>
              <Ionicons name={h.icon} size={18} color={colors.primary} />
              <Text style={styles.highlightText}>{h.text}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.navigate('Register')}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>{t('getStarted')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => navigation.navigate('Login')}
          activeOpacity={0.85}
        >
          <Text style={styles.secondaryBtnText}>{t('login')}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  container: { flexGrow: 1, backgroundColor: colors.background, padding: 24, paddingBottom: 40 },
  inner: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    alignItems: 'center',
    ...(Platform.OS === 'web' ? { marginTop: 'auto', marginBottom: 'auto' } : {}),
  },
  logoWrap: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  brand: { fontSize: 32, fontWeight: '800', color: colors.text },
  tagline: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 6, marginBottom: 24 },
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    marginRight: 8,
    marginBottom: 8,
  },
  langChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  langText: { marginLeft: 6, fontSize: 13, fontWeight: '600', color: colors.text },
  langTextActive: { color: colors.white },
  highlights: { width: '100%', marginBottom: 22 },
  highlightRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  highlightText: { marginLeft: 10, fontSize: 13, color: colors.textSecondary },
  primaryBtn: {
    width: '100%',
    backgroundColor: colors.primary,
    height: 50,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryBtnText: { color: colors.white, fontSize: 15, fontWeight: '700' },
  secondaryBtn: {
    width: '100%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    height: 48,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
});
