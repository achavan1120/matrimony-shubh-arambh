import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Platform } from 'react-native';
import { matrimonyService } from '../services/matrimony';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';
import { useToast } from '../components/ToastProvider';

const REASONS = [
  { key: 'FOUND_MATCH_APP', label: 'foundMyMatchOnThisApp' },
  { key: 'FOUND_MATCH_OUTSIDE', label: 'foundMyMatchElsewhere' },
  { key: 'TAKING_BREAK', label: 'takingTemporaryBreak' },
  { key: 'PRIVACY', label: 'privacyConcerns' },
  { key: 'OTHER', label: 'other' },
];

export default function DeactivateAccountScreen() {
  const { t } = useI18n();
  const { showSuccess, showError } = useToast();
  const [reason, setReason] = useState('FOUND_MATCH_APP');
  const [partnerName, setPartnerName] = useState('');
  const [storyText, setStoryText] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const confirmAction = (title, message) =>
    new Promise((resolve) => {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        resolve(window.confirm(`${title}\n\n${message}`));
        return;
      }
      Alert.alert(title, message, [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Confirm', style: 'destructive', onPress: () => resolve(true) },
      ]);
    });

  const submit = async () => {
    setErr('');
    setBusy(true);
    try {
      const res = await matrimonyService.deactivateWithFeedback({
        reason,
        metOnApp: reason === 'FOUND_MATCH_APP',
        partnerName,
        storyText,
      });
      setResult(res);
      showSuccess('Your account has been deactivated.');
    } catch (e) {
      const msg = e.response?.data?.message || e.message || 'Could not deactivate account.';
      setErr(msg);
      showError(msg);
    } finally {
      setBusy(false);
    }
  };

  const requestErasure = async () => {
    const ok = await confirmAction(
      'Permanent Data Erasure',
      'This will schedule your personal data for permanent deletion. Are you sure you want to continue?'
    );
    if (!ok) return;
    setErr('');
    setBusy(true);
    try {
      const res = await matrimonyService.requestErasure();
      setResult({ erasure: true, ...res });
      showSuccess('Data erasure request submitted.');
    } catch (e) {
      const msg = e.response?.data?.message || e.message || 'Could not request data erasure.';
      setErr(msg);
      showError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={true}>
      <View style={[styles.card, shadow]}>
        <Text style={styles.title}>{t('deactivateFoundMyMatch')}</Text>
        {err ? <Text style={styles.err}>{err}</Text> : null}

        {result ? (
          <View style={styles.successBox}>
            <Text style={styles.successTitle}>
              {result.erasure ? 'Data Erasure Scheduled' : 'Account Deactivated'}
            </Text>
            {result.erasure ? (
              <Text style={styles.successText}>
                All personal data will be permanently erased within {result.erasureSlaDays} days.
              </Text>
            ) : result.voucherCode ? (
              <Text style={styles.successText}>
                Congratulations on your match! Thank you for sharing your story. Gift voucher code: {result.voucherCode}
              </Text>
            ) : (
              <Text style={styles.successText}>Thank you for your feedback. Your profile is now hidden.</Text>
            )}
          </View>
        ) : (
          <>
            <Text style={styles.label}>{t('whyAreYouLeaving')}</Text>
            {REASONS.map((r) => (
              <TouchableOpacity
                key={r.key}
                style={[styles.reasonBtn, reason === r.key && styles.reasonActive]}
                onPress={() => setReason(r.key)}
              >
                <Text style={[styles.reasonText, reason === r.key && styles.reasonTextActive]}>{t(r.label)}</Text>
              </TouchableOpacity>
            ))}

            {reason === 'FOUND_MATCH_APP' ? (
              <View style={{ marginTop: 10 }}>
                <TextInput
                  style={styles.input}
                  placeholder="Partner's name (optional)"
                  placeholderTextColor={colors.textMuted}
                  value={partnerName}
                  onChangeText={setPartnerName}
                />
                <TextInput
                  style={[styles.input, { height: 80, textAlignVertical: 'top', paddingTop: 10 }]}
                  placeholder="Share your success story (optional — receive a gift voucher!)"
                  placeholderTextColor={colors.textMuted}
                  multiline
                  value={storyText}
                  onChangeText={setStoryText}
                />
              </View>
            ) : null}

            <TouchableOpacity style={[styles.btn, busy && { opacity: 0.7 }]} onPress={submit} disabled={busy}>
              {busy ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.btnText}>{t('confirmDeactivation')}</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={[styles.erasureBtn, busy && { opacity: 0.7 }]} onPress={requestErasure} disabled={busy}>
              <Text style={styles.erasureText}>{t('requestPermanentDataErasure')}</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  scroll: { padding: 14, paddingBottom: 32 },
  card: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', backgroundColor: colors.surface, borderRadius: radii.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 8 },
  reasonBtn: { padding: 12, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderStrong, marginBottom: 8, backgroundColor: colors.background },
  reasonActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  reasonText: { fontSize: 13, color: colors.text, fontWeight: '600' },
  reasonTextActive: { color: colors.primary, fontWeight: '700' },
  input: { height: 42, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radii.md, paddingHorizontal: 12, backgroundColor: colors.background, color: colors.text, marginBottom: 8 },
  btn: { marginTop: 10, backgroundColor: colors.primary, height: 46, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: colors.white, fontWeight: '700' },
  erasureBtn: { marginTop: 10, backgroundColor: colors.dangerLight, height: 42, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center' },
  erasureText: { color: colors.danger, fontWeight: '700', fontSize: 12 },
  successBox: { backgroundColor: colors.successLight, padding: 16, borderRadius: radii.md },
  successTitle: { fontSize: 16, fontWeight: '800', color: colors.success, marginBottom: 6 },
  successText: { fontSize: 13, color: colors.text, lineHeight: 19 },
  err: { color: colors.danger, backgroundColor: colors.dangerLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
});
