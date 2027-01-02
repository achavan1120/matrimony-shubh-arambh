import React, { useState } from 'react';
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
import { authService } from '../services/auth';
import { getApiErrorMessage } from '../services/api';
import { evaluatePasswordStrength, validateRegistration } from '../utils/validation';
import { APP_VERSION } from '../config';
import { colors, radii, shadow } from '../theme';
import { useI18n } from '../i18n';

export default function RegisterScreen({ navigation }) {
  const { t } = useI18n();
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState('');

  const strength = evaluatePasswordStrength(password);

  const handleRegister = async () => {
    const errors = validateRegistration({ fullName, email, password, gender });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError(Object.values(errors)[0]);
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await authService.register({ email: email.trim(), password, fullName: fullName.trim(), gender });
      setSuccess(t('accountCreatedTakingYouBack'));
      setTimeout(() => navigation.goBack(), 700);
    } catch (e) {
      const serverFields = e?.response?.data?.data;
      if (serverFields && typeof serverFields === 'object' && !Array.isArray(serverFields)) {
        setFieldErrors(serverFields);
      }
      setError(getApiErrorMessage(e, t('registrationFailed')));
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
              <Ionicons name="sparkles" size={28} color={colors.accent} />
            </View>
            <Text style={styles.title}>{t('createAnAccount')}</Text>
            <Text style={styles.subtitle}>{t('afterSignInCompleteProfile')}</Text>
          </View>

          <View style={[styles.card, shadow]}>
            {error ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={16} color={colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
            {success ? (
              <View style={styles.successBanner}>
                <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                <Text style={styles.successText}>{success}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>{t('fullName')}</Text>
            <View style={[styles.inputRow, fieldErrors.fullName && styles.inputRowError]}>
              <Ionicons name="person-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. Priya Sharma"
                placeholderTextColor={colors.textMuted}
                value={fullName}
                onChangeText={(val) => {
                  setFullName(val);
                  if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: '' }));
                }}
              />
            </View>
            {fieldErrors.fullName ? <Text style={styles.fieldError}>{fieldErrors.fullName}</Text> : null}

            <Text style={styles.label}>Gender</Text>
            <View style={styles.genderRow}>
              {[
                { value: 'Male', icon: 'male-outline' },
                { value: 'Female', icon: 'female-outline' },
              ].map((opt) => {
                const active = gender === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.genderBtn,
                      active && styles.genderBtnActive,
                      fieldErrors.gender && !active && styles.genderBtnError,
                    ]}
                    onPress={() => {
                      setGender(opt.value);
                      if (fieldErrors.gender) setFieldErrors((p) => ({ ...p, gender: '' }));
                    }}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={18}
                      color={active ? colors.primary : colors.textSecondary}
                    />
                    <Text style={[styles.genderText, active && styles.genderTextActive]}>
                      {opt.value}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {fieldErrors.gender ? <Text style={styles.fieldError}>{fieldErrors.gender}</Text> : null}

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
                placeholder="Min 8 chars, A-Z, a-z, 0-9"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(val) => {
                  setPassword(val);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                }}
                onSubmitEditing={handleRegister}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeBtn}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>
            {fieldErrors.password ? <Text style={styles.fieldError}>{fieldErrors.password}</Text> : null}

            {password.length > 0 ? (
              <View style={styles.strengthBox}>
                <View style={styles.strengthHeader}>
                  <Text style={styles.strengthTitle}>Password strength</Text>
                  <Text style={[styles.strengthLabel, { color: strength.color }]}>{strength.label}</Text>
                </View>
                <View style={styles.strengthBars}>
                  {[1, 2, 3, 4].map((lvl) => (
                    <View
                      key={lvl}
                      style={[
                        styles.strengthBar,
                        { backgroundColor: strength.score >= lvl ? strength.color : colors.border },
                      ]}
                    />
                  ))}
                </View>
                <View style={styles.rulesList}>
                  {[
                    ['length', '8–72 characters'],
                    ['upper', '1 uppercase letter (A-Z)'],
                    ['lower', '1 lowercase letter (a-z)'],
                    ['digit', '1 number (0-9)'],
                    ['noSpaces', 'No spaces'],
                  ].map(([key, text]) => {
                    const ok = strength.checks[key];
                    return (
                      <View key={key} style={styles.ruleRow}>
                        <Ionicons
                          name={ok ? 'checkmark-circle' : 'ellipse-outline'}
                          size={14}
                          color={ok ? colors.success : colors.textMuted}
                        />
                        <Text style={[styles.ruleText, ok && styles.ruleTextOk]}>{text}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}
            <Text style={styles.hint}>{t('afterSignInCompleteProfile')}</Text>

            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>{t('createAccount')}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkRow} onPress={() => navigation.goBack()}>
              <Text style={styles.linkMuted}>{t('alreadyHaveAnAccount')} </Text>
              <Text style={styles.linkBold}>{t('login')}</Text>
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
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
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
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  successText: { color: colors.success, fontSize: 13, marginLeft: 8, flex: 1 },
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
  genderRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  genderBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
  },
  genderBtnActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  genderBtnError: {
    borderColor: colors.danger,
  },
  genderText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 6,
  },
  genderTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  strengthBox: {
    backgroundColor: colors.background,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginBottom: 12,
  },
  strengthHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  strengthTitle: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  strengthLabel: { fontSize: 11, fontWeight: '700' },
  strengthBars: { flexDirection: 'row', marginBottom: 8 },
  strengthBar: { flex: 1, height: 5, borderRadius: 3, marginRight: 4 },
  rulesList: { flexDirection: 'row', flexWrap: 'wrap' },
  ruleRow: { flexDirection: 'row', alignItems: 'center', width: '50%', marginBottom: 4 },
  ruleText: { fontSize: 11, color: colors.textMuted, marginLeft: 5 },
  ruleTextOk: { color: colors.success, fontWeight: '600' },
  input: { flex: 1, fontSize: 15, color: colors.text, height: '100%' },
  eyeBtn: { padding: 4 },
  hint: { fontSize: 12, color: colors.textMuted, marginBottom: 14, lineHeight: 17 },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnDisabled: { opacity: 0.7 },
  primaryBtnText: { color: colors.white, fontSize: 15, fontWeight: '700' },
  linkRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 18 },
  linkMuted: { fontSize: 13, color: colors.textSecondary },
  linkBold: { fontSize: 13, color: colors.primary, fontWeight: '700' },
  version: { textAlign: 'center', fontSize: 12, color: colors.textMuted, marginTop: 18 },
});
