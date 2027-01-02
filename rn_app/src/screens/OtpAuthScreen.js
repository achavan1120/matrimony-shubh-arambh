import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../AuthContext';
import { authService } from '../services/auth';
import { matrimonyService } from '../services/matrimony';
import { apiService, getApiErrorMessage } from '../services/api';
import { useI18n } from '../i18n';
import { colors, radii, shadow } from '../theme';
import DateTimeField from '../components/DateTimeField';

const CREATED_FOR_OPTIONS = ['SELF', 'SON', 'DAUGHTER', 'BROTHER', 'SISTER', 'RELATIVE'];
const MAX_DOB = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().slice(0, 10);
})();

export default function OtpAuthScreen({ navigation }) {
  const { signIn } = useContext(AuthContext);
  const { language, t } = useI18n();
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [timer, setTimer] = useState(0);
  const [profileCreatedFor, setProfileCreatedFor] = useState('SELF');
  const [dob, setDob] = useState('1996-05-15');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (timer <= 0) return;
    const id = setTimeout(() => setTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [timer]);

  const handleSendOtp = async () => {
    if (!identifier.trim()) {
      setError(t('enterMobileOrEmail'));
      return;
    }
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const res = await matrimonyService.sendOtp(identifier.trim());
      setSent(true);
      setTimer(res.data?.resendAfterSeconds || 30);
      if (res.data?.devOtp) {
        setCode(res.data.devOtp);
        setInfo(`Demo OTP auto-filled: ${res.data.devOtp}`);
      } else {
        setInfo(t('sixDigitOtpSent'));
      }
    } catch (e) {
      setError(t('failedToSendOtp'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!consent) {
      setError(t('pleaseAcceptTermsPrivacy'));
      return;
    }
    if (code.trim().length !== 6) {
      setError(t('enter6DigitOtp'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await matrimonyService.verifyOtp({
        identifier: identifier.trim(),
        code: code.trim(),
        profileCreatedFor,
        consentAccepted: consent,
        dateOfBirth: dob.trim() || undefined,
        preferredLanguage: language,
      });
      await apiService.setToken(data.token);
      if (data.userId != null) await AsyncStorage.setItem('user_id', String(data.userId));
      if (data.email) await AsyncStorage.setItem('user_email', data.email);
      signIn();
    } catch (e) {
      setError(getApiErrorMessage(e, t('otpVerificationFailed')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
      >
        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('otpSignInOrRegister')}</Text>
          <Text style={styles.subtitle}>{t('quickVerifiedOnboarding')}</Text>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          {info ? <Text style={styles.infoText}>{info}</Text> : null}

          <Text style={styles.label}>{t('mobileNumberOrEmail')}</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 9876543210 or you@example.com"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            value={identifier}
            onChangeText={setIdentifier}
          />

          <Text style={styles.label}>{t('profileCreatedFor')}</Text>
          <View style={styles.chipRow}>
            {CREATED_FOR_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt}
                style={[styles.chip, profileCreatedFor === opt && styles.chipActive]}
                onPress={() => setProfileCreatedFor(opt)}
              >
                <Text style={[styles.chipText, profileCreatedFor === opt && styles.chipTextActive]}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <DateTimeField
            label={t('dateOfBirthYyyyMmDd18PlusRequired')}
            mode="date"
            value={dob}
            max={MAX_DOB}
            onChange={setDob}
            placeholder="1996-05-15"
          />

          <TouchableOpacity style={styles.consentRow} onPress={() => setConsent((v) => !v)}>
            <Ionicons
              name={consent ? 'checkbox' : 'square-outline'}
              size={20}
              color={consent ? colors.primary : colors.textMuted}
            />
            <Text style={styles.consentText}>{t('agreeToTermsPrivacy')}</Text>
          </TouchableOpacity>

          {sent ? (
            <>
              <Text style={styles.label}>{t('enter6DigitOtpCode')}</Text>
              <TextInput
                style={styles.input}
                placeholder="123456"
                keyboardType="numeric"
                maxLength={6}
                value={code}
                onChangeText={setCode}
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleVerify} disabled={loading}>
                {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryText}>Verify & Continue</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.resendBtn}
                disabled={timer > 0 || loading}
                onPress={handleSendOtp}
              >
                <Text style={styles.resendText}>{timer > 0 ? t('resendOtpIn') + ' ' + timer + 's' : t('resendOtp')}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSendOtp} disabled={loading}>
              {loading ? <ActivityIndicator color={colors.white} /> :                 <Text style={styles.primaryText}>{t('sendOtp')}</Text>}
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.linkText}>{t('useEmailPasswordInstead')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, overflow: 'hidden', backgroundColor: colors.background },
  scrollView: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    ...(Platform.OS === 'web' ? { overflowY: 'auto' } : {}),
  },
  scroll: { flexGrow: 1, padding: 20, paddingBottom: 44 },
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    ...(Platform.OS === 'web' ? { marginTop: 'auto', marginBottom: 'auto' } : {}),
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    color: colors.text,
    marginBottom: 12,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    marginRight: 6,
    marginBottom: 6,
    backgroundColor: colors.background,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.text },
  chipTextActive: { color: colors.white },
  consentRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  consentText: { marginLeft: 8, fontSize: 12, color: colors.textSecondary, flex: 1 },
  primaryBtn: {
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  resendBtn: { alignItems: 'center', marginTop: 10 },
  resendText: { color: colors.primary, fontWeight: '600', fontSize: 13 },
  linkRow: { alignItems: 'center', marginTop: 14 },
  linkText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  errorText: {
    color: colors.danger,
    backgroundColor: colors.dangerLight,
    padding: 10,
    borderRadius: radii.sm,
    fontSize: 12,
    marginBottom: 10,
  },
  infoText: {
    color: colors.success,
    backgroundColor: colors.successLight,
    padding: 10,
    borderRadius: radii.sm,
    fontSize: 12,
    marginBottom: 10,
  },
});
