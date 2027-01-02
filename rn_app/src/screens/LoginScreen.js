import React, { useState, useContext } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../AuthContext';
import { authService } from '../services/auth';
import { getApiErrorMessage } from '../services/api';
import { validateLogin } from '../utils/validation';
import { APP_VERSION, OTP_ENABLED } from '../config';
import { colors, radii, shadow } from '../theme';
import { useI18n } from '../i18n';

export default function LoginScreen({ navigation }) {
  const { signIn } = useContext(AuthContext);
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleLogin = async () => {
    const errors = validateLogin({ email, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError(Object.values(errors)[0]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      await authService.login({ email: email.trim(), password });
      signIn();
    } catch (e) {
      const serverFields = e?.response?.data?.data;
      if (serverFields && typeof serverFields === 'object' && !Array.isArray(serverFields)) {
        setFieldErrors(serverFields);
      }
      setError(getApiErrorMessage(e, t('loginFailedCheckCredentials')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
      >
        <View style={styles.wrapper}>
          <View style={styles.brand}>
            <View style={styles.logoCircle}>
              <Ionicons name="people" size={30} color={colors.primary} />
            </View>
            <Text style={styles.title}>{t('appName')}</Text>
            <Text style={styles.subtitle}>{t('tagline')}</Text>
          </View>

          <View style={[styles.card, shadow]}>
            <Text style={styles.cardTitle}>{t('welcomeBack')}</Text>
            <Text style={styles.cardSubtitle}>{t('signInToViewProfilesAndContinue')}</Text>

            {error ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={16} color={colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>{t('emailAddress')}</Text>
            <View style={[styles.inputRow, fieldErrors.email && styles.inputRowError]}>
              <Ionicons name="mail-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={(val) => {
                  setEmail(val);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                }}
              />
            </View>
            {fieldErrors.email ? <Text style={styles.fieldError}>{fieldErrors.email}</Text> : null}

            <Text style={styles.label}>{t('password')}</Text>
            <View style={[styles.inputRow, fieldErrors.password && styles.inputRowError]}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(val) => {
                  setPassword(val);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                }}
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeBtn}
                accessibilityLabel={showPassword ? t('hidePassword') : t('showPassword')}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>
            {fieldErrors.password ? <Text style={styles.fieldError}>{fieldErrors.password}</Text> : null}

            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>{t('signIn')}</Text>
              )}
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>{t('newHere')}</Text>
              <View style={styles.divider} />
            </View>

            {OTP_ENABLED ? (
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => navigation.navigate('OtpAuth')}
                activeOpacity={0.8}
              >
                <Text style={styles.secondaryBtnText}>{t('signInWithOtp')}</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[styles.secondaryBtn, OTP_ENABLED && { marginTop: 10 }]}
              onPress={() => navigation.navigate('Register')}
              activeOpacity={0.8}
            >
              <Text style={styles.secondaryBtnText}>{t('createAnAccount')}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.version}>{t('version')} {APP_VERSION}</Text>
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
  wrapper: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    ...(Platform.OS === 'web' ? { marginTop: 'auto', marginBottom: 'auto' } : {}),
  },
  brand: { alignItems: 'center', marginBottom: 24 },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  cardSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 18 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errorText: { color: colors.danger, fontSize: 13, marginLeft: 8, flex: 1 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    marginBottom: 14,
    height: 48,
  },
  inputIcon: { marginRight: 8 },
  inputRowError: { borderColor: colors.danger, marginBottom: 4 },
  fieldError: { color: colors.danger, fontSize: 12, marginBottom: 12 },
  input: { flex: 1, fontSize: 15, color: colors.text, height: '100%' },
  eyeBtn: { padding: 4 },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  btnDisabled: { opacity: 0.7 },
  primaryBtnText: { color: colors.white, fontSize: 15, fontWeight: '700' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 11, fontWeight: '600', color: colors.textMuted, marginHorizontal: 10, letterSpacing: 0.8 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.md,
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  secondaryBtnText: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  version: { textAlign: 'center', fontSize: 12, color: colors.textMuted, marginTop: 18 },
});
