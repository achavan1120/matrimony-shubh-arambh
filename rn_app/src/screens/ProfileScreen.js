import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../AuthContext';
import { profileService } from '../services/profile';
import { matrimonyService } from '../services/matrimony';
import { APP_VERSION } from '../config';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';
import { useToast } from '../components/ToastProvider';
import DateTimeField from '../components/DateTimeField';

const MAX_DOB = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().slice(0, 10);
})();

const SECTIONS = [
  {
    title: 'Basic Details',
    icon: 'person-outline',
    fields: [
      { key: 'fullName', label: 'Full Name', required: true, placeholder: 'e.g. Priya Sharma' },
      { key: 'age', label: 'Age (18–100)', required: true, numeric: true, placeholder: '28' },
      { key: 'dateOfBirth', label: 'Date of Birth', type: 'date', extended: true, placeholder: 'YYYY-MM-DD' },
      { key: 'birthTime', label: 'Time of Birth', type: 'time', extended: true, placeholder: 'e.g. 08:30 AM' },
      { key: 'gender', label: 'Gender', required: true, options: ['Female', 'Male', 'Other'] },
      { key: 'religion', label: 'Religion', required: true, placeholder: 'e.g. Hindu' },
      { key: 'caste', label: 'Caste / Community', placeholder: 'Optional' },
    ],
  },
  {
    title: 'Education & Career',
    icon: 'briefcase-outline',
    fields: [
      { key: 'education', label: 'Education', placeholder: "e.g. Bachelor's Degree" },
      { key: 'occupation', label: 'Occupation', placeholder: 'e.g. Software Engineer' },
    ],
  },
  {
    title: 'Location & Contact',
    icon: 'location-outline',
    fields: [
      { key: 'city', label: 'City', placeholder: 'e.g. Mumbai' },
      { key: 'state', label: 'State', placeholder: 'e.g. Maharashtra' },
      { key: 'phone', label: 'Phone (10 digits)', numeric: true, placeholder: '9876543210' },
    ],
  },
  {
    title: 'About Me',
    icon: 'document-text-outline',
    fields: [
      { key: 'bio', label: 'Bio', multiline: true, placeholder: 'Share a short introduction about yourself...' },
    ],
  },
];

const ALL_FIELDS = SECTIONS.flatMap((s) => s.fields);

function getInitials(name) {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export default function ProfileScreen({ navigation }) {
  const { signOut } = useContext(AuthContext);
  const { t } = useI18n();
  const { showSuccess, showError } = useToast();
  const routeLabelKeys = {
    ProfileWizard: 'profileWizardAndPhotos',
    PartnerPreferences: 'partnerPreferences',
    MembershipPlans: 'membershipPlansAndUpgrade',
    Settings: 'privacyNotificationsAndSettings',
    DeactivateAccount: 'foundMyMatchDeactivate',
  };
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const [data, ext] = await Promise.all([
        profileService.getMyProfile(),
        matrimonyService.getExtendedProfile().catch(() => null),
      ]);
      const merged = {
        ...data,
        ...(ext?.dateOfBirth ? { dateOfBirth: ext.dateOfBirth } : {}),
        ...(ext?.birthTime ? { birthTime: ext.birthTime } : {}),
      };
      setProfile(merged);
      setForm({ ...merged });
      setEditing(false);
    } catch (e) {
      const msg = e.response?.data?.message || e.message || 'Failed to load profile.';
      if (msg === 'Profile not found') {
        setProfile(null);
        setForm({});
        setEditing(true);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    setSaving(true);
    setError('');
    setInfo('');
    try {
      const payload = {};
      const extPayload = {};
      ALL_FIELDS.forEach(({ key, numeric, extended }) => {
        const value = form[key];
        if (value !== undefined && value !== null && String(value).trim() !== '') {
          const clean = key === 'age' && numeric ? parseInt(value, 10) : String(value).trim();
          if (extended) extPayload[key] = clean;
          else payload[key] = clean;
        }
      });
      const saved = await profileService.saveProfile(payload);
      let extResult = null;
      if (Object.keys(extPayload).length > 0) {
        extResult = await matrimonyService.saveWizard(extPayload);
      }
      const merged = {
        ...saved,
        ...extPayload,
        ...(extResult?.age != null ? { age: extResult.age } : {}),
      };
      setProfile(merged);
      setForm({ ...merged });
      setEditing(false);
      const okMsg = profile ? t('profileUpdatedSuccessfully') : t('profileCreatedSuccessfully');
      setInfo(okMsg);
      showSuccess(okMsg);
    } catch (e) {
      const errMsg = e.response?.data?.message || e.message || t('failedToSaveProfile');
      setError(errMsg);
      showError(errMsg);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () =>
    new Promise((resolve) => {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        resolve(window.confirm(t('areYouSureDeleteProfile')));
        return;
      }
      Alert.alert(t('deleteProfile'), t('areYouSureDeleteProfile'), [
        { text: t('cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: t('delete'), style: 'destructive', onPress: () => resolve(true) },
      ]);
    });

  const deleteProfile = async () => {
    const confirmed = await confirmDelete();
    if (!confirmed) return;
    setLoading(true);
    setError('');
    setInfo('');
    try {
      await profileService.deleteMyProfile();
      setProfile(null);
      setForm({});
      setEditing(true);
      setInfo(t('profileDeleted'));
      showSuccess(t('profileDeleted'));
    } catch (e) {
      const errMsg = e.response?.data?.message || e.message || t('failedToDeleteProfile');
      setError(errMsg);
      showError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const filledCount = profile
    ? ALL_FIELDS.filter(({ key }) => profile[key] != null && String(profile[key]).trim() !== '').length
    : 0;
  const completion = Math.round((filledCount / ALL_FIELDS.length) * 100);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.wrapper}>
        {profile && !editing ? (
          <View style={[styles.heroCard, shadow]}>
            <View style={styles.heroTop}>
              <View style={styles.heroAvatar}>
                <Text style={styles.heroAvatarText}>{getInitials(profile.fullName)}</Text>
              </View>
              <View style={styles.heroInfo}>
                <Text style={styles.heroName}>{profile.fullName}</Text>
                <Text style={styles.heroMeta}>
                  {[profile.age ? `${profile.age} yrs` : null, profile.gender, [profile.city, profile.state].filter(Boolean).join(', ') || null]
                    .filter(Boolean)
                    .join('  •  ')}
                </Text>
                <View style={styles.badgeRow}>
                  <View style={styles.roleBadge}>
                    <Text style={styles.roleText}>{profile.role || 'MEMBER'}</Text>
                  </View>
                </View>
              </View>
            </View>
            <View style={styles.completionWrap}>
              <View style={styles.completionHeader}>
                <Text style={styles.completionLabel}>Profile completeness</Text>
                <Text style={styles.completionPct}>{completion}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${completion}%` }]} />
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.formHeader}>
            <Text style={styles.formTitle}>{profile ? t('editProfile') : t('createYourProfile')}</Text>
            <Text style={styles.formSubtitle}>
              {profile
                ? t('keepYourDetailsUpToDate')
                : t('fieldsMarkedRequired')}
            </Text>
          </View>
        )}

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
        {info ? (
          <View style={styles.infoBanner}>
            <Ionicons name="checkmark-circle" size={16} color={colors.success} />
            <Text style={styles.infoText}>{info}</Text>
          </View>
        ) : null}

        {SECTIONS.map((section) => (
          <View key={section.title} style={[styles.sectionCard, shadow]}>
            <View style={styles.sectionHeader}>
              <Ionicons name={section.icon} size={17} color={colors.primary} />
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>

            {section.fields.map((field, idx) => {
              const isLast = idx === section.fields.length - 1;
              if (editing) {
                if (field.type === 'date' || field.type === 'time') {
                  return (
                    <View key={field.key} style={isLast ? { marginBottom: 0 } : undefined}>
                      <DateTimeField
                        label={field.label}
                        mode={field.type}
                        max={field.type === 'date' ? MAX_DOB : undefined}
                        value={form[field.key]}
                        placeholder={field.placeholder}
                        onChange={(v) => {
                          if (field.key === 'dateOfBirth' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
                            const [y, m, d] = v.split('-').map(Number);
                            const today = new Date();
                            let computedAge = today.getFullYear() - y;
                            if (
                              today.getMonth() + 1 < m ||
                              (today.getMonth() + 1 === m && today.getDate() < d)
                            ) {
                              computedAge -= 1;
                            }
                            setForm((prev) => ({
                              ...prev,
                              dateOfBirth: v,
                              ...(computedAge >= 18 && computedAge <= 100 ? { age: computedAge } : {}),
                            }));
                            return;
                          }
                          setForm((prev) => ({ ...prev, [field.key]: v }));
                        }}
                      />
                    </View>
                  );
                }
                return (
                  <View key={field.key} style={[styles.fieldGroup, isLast && { marginBottom: 0 }]}>
                    <Text style={styles.fieldLabel}>
                      {field.label}
                      {field.required ? <Text style={styles.required}> *</Text> : null}
                    </Text>
                    {field.options ? (
                      <View style={styles.chipRow}>
                        {field.options.map((opt) => {
                          const selected = form[field.key] === opt;
                          return (
                            <TouchableOpacity
                              key={opt}
                              style={[styles.chip, selected && styles.chipSelected]}
                              onPress={() => setForm((prev) => ({ ...prev, [field.key]: opt }))}
                              activeOpacity={0.8}
                            >
                              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                                {opt}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    ) : (
                      <TextInput
                        style={[styles.input, field.multiline && styles.bioInput]}
                        placeholder={field.placeholder || field.label}
                        placeholderTextColor={colors.textMuted}
                        keyboardType={field.numeric ? 'numeric' : 'default'}
                        multiline={field.multiline}
                        value={form[field.key] != null ? String(form[field.key]) : ''}
                        onChangeText={(t) => setForm((prev) => ({ ...prev, [field.key]: t }))}
                      />
                    )}
                  </View>
                );
              }

              const value = profile?.[field.key];
              if (field.multiline) {
                return (
                  <View key={field.key} style={[styles.infoRowStacked, isLast && { borderBottomWidth: 0, paddingBottom: 0 }]}>
                    <Text style={styles.infoLabel}>{field.label}</Text>
                    <Text style={[styles.bioValue, !value && styles.infoMuted]}>
                      {value != null && String(value).trim() !== '' ? String(value) : t('notAdded')}
                    </Text>
                  </View>
                );
              }
              return (
                <View key={field.key} style={[styles.infoRow, isLast && { borderBottomWidth: 0, paddingBottom: 0 }]}>
                  <Text style={styles.infoLabel}>{field.label}</Text>
                  <Text style={[styles.infoValue, !value && styles.infoMuted]}>
                    {value != null && String(value).trim() !== '' ? String(value) : t('notAdded')}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}

        {editing ? (
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.saveBtn, saving && styles.btnDisabled]}
              onPress={saveProfile}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.btnText}>{profile ? t('saveChanges') : t('createProfile')}</Text>
              )}
            </TouchableOpacity>
            {profile ? (
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setForm({ ...profile });
                  setEditing(false);
                  setError('');
                }}
              >
                <Text style={styles.cancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : (
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => {
                setInfo('');
                setEditing(true);
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="create-outline" size={17} color={colors.white} />
              <Text style={[styles.btnText, { marginLeft: 6 }]}>{t('editProfile')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteBtn} onPress={deleteProfile} activeOpacity={0.8}>
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
              <Text style={styles.deleteText}>{t('delete')}</Text>
            </TouchableOpacity>
          </View>
        )}

          <View style={[styles.sectionCard, shadow]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="settings-outline" size={17} color={colors.primary} />
              <Text style={styles.sectionTitle}>{t('manageAccountAndFeatures')}</Text>
            </View>
            {profile ? (
              <TouchableOpacity
                style={styles.infoRow}
                onPress={() => navigation.navigate('ProfileDetail', { userId: profile.userId, isSelf: true })}
              >
                <View style={styles.infoRowLeft}>
                  <Ionicons name="eye-outline" size={16} color={colors.primary} style={{ marginRight: 8 }} />
                  <Text style={[styles.infoLabel, { color: colors.primary, fontWeight: '700' }]}>
                    {t('previewProfileAsOthersSeeIt')}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </TouchableOpacity>
            ) : null}
            {[
              ['ProfileWizard', 'Profile Wizard & Photos', 'images-outline'],
              ['PartnerPreferences', 'Partner Preferences', 'heart-outline'],
              ['Settings', 'Privacy & Settings', 'settings-outline'],
              ['DeactivateAccount', 'Deactivate / Found Match', 'power-outline'],
            ].map(([route, label, icon]) => (
              <TouchableOpacity
                key={route}
                style={styles.infoRow}
                onPress={() => navigation.navigate(route)}
              >
                <View style={styles.infoRowLeft}>
                  <Ionicons name={icon} size={16} color={colors.textSecondary} style={{ marginRight: 8 }} />
                  <Text style={styles.infoLabel}>{t(routeLabelKeys[route])}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={signOut} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={17} color={colors.primary} />
          <Text style={styles.logoutText}>{t('signOut')}</Text>
        </TouchableOpacity>

        <Text style={styles.version}>{t('version')} Matrimonial App v{APP_VERSION}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  scroll: { padding: 16, paddingBottom: 36 },
  wrapper: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    padding: 20,
    marginBottom: 14,
    borderWidth: 0,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  heroAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  heroAvatarText: { fontSize: 22, fontWeight: '800', color: colors.white },
  heroInfo: { flex: 1 },
  heroName: { fontSize: 20, fontWeight: '800', color: colors.white },
  heroMeta: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 3 },
  badgeRow: { flexDirection: 'row', marginTop: 8 },
  roleBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.pill,
    marginRight: 6,
  },
  roleText: { fontSize: 10, fontWeight: '700', color: colors.white },
  idBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  idText: { fontSize: 10, fontWeight: '700', color: colors.white },
  completionWrap: { marginTop: 4 },
  completionHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  completionLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },
  completionPct: { fontSize: 12, color: colors.white, fontWeight: '700' },
  progressTrack: { height: 6, borderRadius: radii.pill, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.white },
  formHeader: { marginBottom: 14 },
  formTitle: { fontSize: 24, fontWeight: '800', color: colors.text },
  formSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  errorText: { color: colors.danger, fontSize: 13, marginLeft: 8, flex: 1 },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  infoText: { color: colors.success, fontSize: 13, marginLeft: 8, flex: 1 },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginLeft: 8 },
  fieldGroup: { marginBottom: 12 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
  required: { color: colors.danger },
  input: {
    height: 44,
    backgroundColor: colors.background,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    color: colors.text,
    fontSize: 14,
  },
  bioInput: { height: 92, paddingTop: 10, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    marginRight: 8,
    marginBottom: 6,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  chipTextSelected: { color: colors.white },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoRowStacked: {
    flexDirection: 'column',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  bioValue: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '400',
    textAlign: 'left',
    lineHeight: 20,
    marginTop: 6,
  },
  infoRowLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  infoLabel: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  infoValue: { fontSize: 13, color: colors.text, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  infoMuted: { color: colors.textMuted, fontWeight: '400', fontStyle: 'italic' },
  actions: { marginTop: 6 },
  editBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: radii.md,
  },
  saveBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.success,
    height: 48,
    borderRadius: radii.md,
  },
  btnDisabled: { opacity: 0.7 },
  btnText: { color: colors.white, fontSize: 15, fontWeight: '700' },
  cancelBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    height: 44,
    borderRadius: radii.md,
    marginTop: 8,
  },
  cancelText: { color: colors.textSecondary, fontWeight: '600', fontSize: 14 },
  deleteBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    height: 44,
    borderRadius: radii.md,
    marginTop: 10,
  },
  deleteText: { color: colors.danger, fontWeight: '700', fontSize: 14, marginLeft: 6 },
  logoutBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    height: 46,
    borderRadius: radii.md,
    marginTop: 18,
  },
  logoutText: { color: colors.primary, fontWeight: '700', fontSize: 14, marginLeft: 6 },
  version: { textAlign: 'center', fontSize: 12, color: colors.textMuted, marginTop: 18 },
});


