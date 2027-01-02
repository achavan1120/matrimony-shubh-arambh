import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Switch, StyleSheet, ActivityIndicator } from 'react-native';
import { matrimonyService } from '../services/matrimony';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';
import { useToast } from '../components/ToastProvider';

export default function PartnerPreferencesScreen() {
  const { t } = useI18n();
  const { showSuccess, showError } = useToast();
  const [prefs, setPrefs] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    matrimonyService.getPreferences().then((d) => setPrefs(d || {})).finally(() => setLoading(false));
  }, []);

  const setField = (k, v) => setPrefs((p) => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      await matrimonyService.savePreferences({
        ...prefs,
        minAge: prefs.minAge ? parseInt(prefs.minAge, 10) : null,
        maxAge: prefs.maxAge ? parseInt(prefs.maxAge, 10) : null,
        minHeightCm: prefs.minHeightCm ? parseInt(prefs.minHeightCm, 10) : null,
        maxHeightCm: prefs.maxHeightCm ? parseInt(prefs.maxHeightCm, 10) : null,
        minIncomeInr: prefs.minIncomeInr ? parseInt(prefs.minIncomeInr, 10) : null,
      });
      setMsg(t('partnerPreferencesSaved'));
      showSuccess(t('partnerPreferencesSaved'));
    } catch (e) {
      showError(e.response?.data?.message || e.message || 'Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={true}>
      <View style={[styles.card, shadow]}>
        <Text style={styles.title}>{t('partnerPreferences')}</Text>
        <Text style={styles.helper}>
          Set your ideal match criteria. For fields with multiple values, separate them with commas.
        </Text>
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}
        {[
          ['minAge', t('minimumAge'), 'numeric', 'e.g. 24'],
          ['maxAge', t('maximumAge'), 'numeric', 'e.g. 32'],
          ['minHeightCm', t('minHeightCmLabel'), 'numeric', 'e.g. 155'],
          ['maxHeightCm', t('maxHeightCmLabel'), 'numeric', 'e.g. 185'],
          ['maritalStatuses', t('maritalStatusesCsv'), 'default', 'e.g. Never Married, Divorced'],
          ['religions', t('religionsCsv'), 'default', 'e.g. Hindu, Jain'],
          ['communities', t('communitiesCsv'), 'default', 'e.g. Brahmin, Maratha'],
          ['minEducation', t('minimumEducation'), 'default', 'e.g. Graduate, Master\'s'],
          ['minIncomeInr', t('minimumAnnualIncomeInr'), 'numeric', 'e.g. 800000'],
          ['locations', t('preferredCitiesStatesCsv'), 'default', 'e.g. Pune, Mumbai, Bengaluru'],
          ['countries', t('preferredCountriesCsv'), 'default', 'e.g. India, USA'],
        ].map(([key, label, kb, placeholder]) => (
          <View key={key} style={{ marginBottom: 10 }}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
              style={styles.input}
              keyboardType={kb}
              placeholder={placeholder}
              placeholderTextColor={colors.textMuted}
              value={prefs[key] != null ? String(prefs[key]) : ''}
              onChangeText={(v) => setField(key, v)}
            />
          </View>
        ))}
        <View style={styles.switchRow}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={styles.label}>{t('strictFilter')}</Text>
            <Text style={styles.helperSmall}>When enabled, only matches meeting your key criteria are prioritized.</Text>
          </View>
          <Switch value={Boolean(prefs.strictFilter)} onValueChange={(v) => setField('strictFilter', v)} />
        </View>
        <TouchableOpacity style={[styles.btn, saving && { opacity: 0.7 }]} onPress={save} disabled={saving}>
          {saving ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.btnText}>{t('savePreferences')}</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  scroll: { padding: 14, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', backgroundColor: colors.surface, borderRadius: radii.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 4 },
  helper: { fontSize: 12, color: colors.textSecondary, marginBottom: 12, lineHeight: 17 },
  helperSmall: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 },
  input: { height: 42, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radii.md, paddingHorizontal: 12, backgroundColor: colors.background, color: colors.text, fontSize: 13 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 },
  btn: { backgroundColor: colors.primary, height: 46, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  msg: { color: colors.success, backgroundColor: colors.successLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
});
