import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Switch,
  Image,
  Platform,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { matrimonyService } from '../services/matrimony';
import { resolveMediaUrl } from '../config';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';
import { useToast } from '../components/ToastProvider';
import DateTimeField from '../components/DateTimeField';

const MAX_DOB = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().slice(0, 10);
})();

const STEP_KEYS = [
  'basicIdentity',
  'communityAndBeliefs',
  'educationAndCareer',
  'familyBackground',
  'lifestyleAndBio',
  'photosAndPrivacy',
];

const BIO_PROMPTS = [
  'Software engineer who enjoys travel, family dinners, and classical music.',
  'Warm, ambitious professional looking for a respectful and supportive life partner.',
  'Balanced blend of traditional values and modern outlook.',
];

export default function ProfileWizardScreen({ navigation }) {
  const { t } = useI18n();
  const { showSuccess, showError } = useToast();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({});
  const [photoInput, setPhotoInput] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const primaryFileInputRef = useRef(null);
  const galleryFileInputRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    matrimonyService.getExtendedProfile()
      .then((data) => setForm(data || {}))
      .finally(() => setLoading(false));
  }, []);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const saveStep = async (exitAfter = false) => {
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const updated = await matrimonyService.saveWizard(form);
      setForm(updated);
      const okMsg = t('savedProfileCompleteness', { percent: updated.completionPercent });
      setMsg(okMsg);
      showSuccess(okMsg);
      if (exitAfter) navigation.goBack();
      else if (step < STEP_KEYS.length - 1) setStep((s) => s + 1);
    } catch (e) {
      const errMsg = e.response?.data?.message || e.message || t('failedToSave');
      setErr(errMsg);
      showError(errMsg);
    } finally {
      setSaving(false);
    }
  };

  const addGalleryPhoto = async () => {
    if (!photoInput.trim()) return;
    setErr('');
    setMsg('');
    try {
      await matrimonyService.addPhoto(photoInput.trim(), !form.photoUrl);
      const updated = await matrimonyService.getExtendedProfile();
      setForm(updated);
      setPhotoInput('');
      setMsg(t('photoAddedToGallery'));
      showSuccess(t('photoAddedToGallery'));
    } catch (e) {
      const errMsg = e.response?.data?.message || e.message;
      setErr(errMsg);
      showError(errMsg);
    }
  };

  const handleFileSelected = async (event, asPrimary = false) => {
    const files = Array.from(event?.target?.files || []);
    if (event?.target) event.target.value = '';
    if (files.length === 0) return;

    const currentCount = (form.photos || []).length;
    const remainingSlots = Math.max(0, 8 - currentCount);
    const toUpload = asPrimary ? files.slice(0, 1) : files.slice(0, remainingSlots);
    if (toUpload.length === 0) {
      const limitMsg = 'Maximum of 8 photos reached. Remove a photo to upload more.';
      setErr(limitMsg);
      showError(limitMsg);
      return;
    }

    for (const file of toUpload) {
      if (!file.type?.startsWith('image/')) {
        const typeMsg = 'Please choose valid image files (JPG, PNG, WebP, or GIF).';
        setErr(typeMsg);
        showError(typeMsg);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        const sizeMsg = 'Each image must be 5 MB or smaller.';
        setErr(sizeMsg);
        showError(sizeMsg);
        return;
      }
    }

    setUploadingPhoto(true);
    setErr('');
    setMsg('');
    try {
      for (const file of toUpload) {
        await matrimonyService.uploadPhotoFile(file, asPrimary);
      }
      const updated = await matrimonyService.getExtendedProfile();
      setForm(updated);
      const okMsg = asPrimary
        ? 'Profile photo updated!'
        : toUpload.length === 1
          ? 'Photo added to your gallery!'
          : toUpload.length + ' photos added to your gallery!';
      setMsg(okMsg);
      showSuccess(okMsg);
    } catch (e) {
      const errMsg = e.response?.data?.message || e.message || 'Failed to upload photo.';
      setErr(errMsg);
      showError(errMsg);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const makePrimaryPhoto = async (photoId) => {
    setErr('');
    setMsg('');
    try {
      await matrimonyService.setPrimaryPhoto(photoId);
      const updated = await matrimonyService.getExtendedProfile();
      setForm(updated);
      setMsg('Primary profile photo updated!');
      showSuccess('Primary profile photo updated!');
    } catch (e) {
      const errMsg = e.response?.data?.message || e.message || 'Failed to set primary photo.';
      setErr(errMsg);
      showError(errMsg);
    }
  };

  const removeGalleryPhoto = async (photoId) => {
    setErr('');
    setMsg('');
    try {
      await matrimonyService.deletePhoto(photoId);
      const updated = await matrimonyService.getExtendedProfile();
      setForm(updated);
      setMsg('Photo removed.');
      showSuccess('Photo removed.');
    } catch (e) {
      const errMsg = e.response?.data?.message || e.message || 'Failed to remove photo.';
      setErr(errMsg);
      showError(errMsg);
    }
  };

  const openFilePicker = (asPrimary) => {
    if (Platform.OS === 'web') {
      const ref = asPrimary ? primaryFileInputRef : galleryFileInputRef;
      if (ref.current) ref.current.click();
    } else {
      showError('Direct file upload is currently supported on web. Please paste a photo URL below.');
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  const progress = Math.round(((step + 1) / STEP_KEYS.length) * 100);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll}>
      <View style={styles.wrapper}>
        <Text style={styles.stepLabel}>{t(STEP_KEYS[step])} ({step + 1}/{STEP_KEYS.length})</Text>
        <View style={styles.track}><View style={[styles.fill, { width: `${progress}%` }]} /></View>

        {err ? <Text style={styles.err}>{err}</Text> : null}
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}

        <View style={[styles.card, shadow]}>
          {step === 0 ? (
            <>
              <Field label={t('fullName')} value={form.fullName} onChange={(v) => setField('fullName', v)} />
              <Toggle label={t('showInitialsOnly')} value={Boolean(form.displayInitialsOnly)} onChange={(v) => setField('displayInitialsOnly', v)} />
              <Field label={t('genderFemaleMaleOther')} value={form.gender} onChange={(v) => setField('gender', v)} />
              <DateTimeField label={t('dateOfBirthFormat')} mode="date" max={MAX_DOB} value={form.dateOfBirth} onChange={(v) => setField('dateOfBirth', v)} />
              <Field label={t('age')} value={form.age} keyboardType="numeric" onChange={(v) => setField('age', v)} />
              <Field label={t('heightCm')} value={form.heightCm} keyboardType="numeric" onChange={(v) => setField('heightCm', v)} />
              <Field label={t('maritalStatus')} value={form.maritalStatus} placeholder="Never Married / Divorced / Widowed" onChange={(v) => setField('maritalStatus', v)} />
              <Field label={t('motherTongue')} value={form.motherTongue} onChange={(v) => setField('motherTongue', v)} />
              <Field label={t('city')} value={form.city} onChange={(v) => setField('city', v)} />
              <Field label={t('state')} value={form.state} onChange={(v) => setField('state', v)} />
              <Field label={t('country')} value={form.country} onChange={(v) => setField('country', v)} />
            </>
          ) : null}

          {step === 1 ? (
            <>
              <Field label={t('religion')} value={form.religion} onChange={(v) => setField('religion', v)} />
              <Field label={t('casteCommunity')} value={form.caste} onChange={(v) => setField('caste', v)} />
              <Toggle label={t('casteNoBar')} value={Boolean(form.casteNoBar)} onChange={(v) => setField('casteNoBar', v)} />
              <Field label={t('subCaste')} value={form.subCaste} onChange={(v) => setField('subCaste', v)} />
              <Field label={t('gotra')} value={form.gotra} onChange={(v) => setField('gotra', v)} />
              <DateTimeField label={t('timeOfBirth')} mode="time" value={form.birthTime} onChange={(v) => setField('birthTime', v)} />
              <Field label={t('placeOfBirth')} value={form.birthPlace} onChange={(v) => setField('birthPlace', v)} />
              <Field label={t('manglikStatus')} value={form.manglik} placeholder="Yes / No / Anshik" onChange={(v) => setField('manglik', v)} />
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Field label={t('highestQualification')} value={form.education} onChange={(v) => setField('education', v)} />
              <Field label={t('collegeUniversity')} value={form.college} onChange={(v) => setField('college', v)} />
              <Field label={t('employmentType')} value={form.employmentType} placeholder="Private / Govt / Business / Self-Employed" onChange={(v) => setField('employmentType', v)} />
              <Field label={t('occupationRole')} value={form.occupation} onChange={(v) => setField('occupation', v)} />
              <Field label={t('annualIncomeLabel')} value={form.annualIncomeLabel} placeholder="e.g. 12–18 LPA" onChange={(v) => setField('annualIncomeLabel', v)} />
              <Field label={t('annualIncomeInr')} value={form.annualIncomeInr} keyboardType="numeric" onChange={(v) => setField('annualIncomeInr', v)} />
            </>
          ) : null}

          {step === 3 ? (
            <>
              <Field label={t('familyType')} value={form.familyType} placeholder="Nuclear / Joint" onChange={(v) => setField('familyType', v)} />
              <Field label={t('familyValues')} value={form.familyValues} placeholder="Traditional / Moderate / Liberal" onChange={(v) => setField('familyValues', v)} />
              <Field label={t('fathersOccupation')} value={form.fatherOccupation} onChange={(v) => setField('fatherOccupation', v)} />
              <Field label={t('mothersOccupation')} value={form.motherOccupation} onChange={(v) => setField('motherOccupation', v)} />
              <Field label={t('brothersCount')} value={form.brothersCount} keyboardType="numeric" onChange={(v) => setField('brothersCount', v)} />
              <Field label={t('brothersMarried')} value={form.brothersMarried} keyboardType="numeric" onChange={(v) => setField('brothersMarried', v)} />
              <Field label={t('sistersCount')} value={form.sistersCount} keyboardType="numeric" onChange={(v) => setField('sistersCount', v)} />
              <Field label={t('sistersMarried')} value={form.sistersMarried} keyboardType="numeric" onChange={(v) => setField('sistersMarried', v)} />
              <Field label={t('ancestralOrigin')} value={form.ancestralOrigin} onChange={(v) => setField('ancestralOrigin', v)} />
            </>
          ) : null}

          {step === 4 ? (
            <>
              <Field label={t('diet')} value={form.diet} placeholder="Veg / Non-Veg / Eggetarian / Jain / Vegan" onChange={(v) => setField('diet', v)} />
              <Field label={t('smoking')} value={form.smoking} placeholder="No / Occasionally / Yes" onChange={(v) => setField('smoking', v)} />
              <Field label={t('drinking')} value={form.drinking} placeholder="No / Socially / Yes" onChange={(v) => setField('drinking', v)} />
              <Field label={t('hobbiesInterests')} value={form.hobbies} placeholder="Travel, Music, Reading" onChange={(v) => setField('hobbies', v)} />
              <Field label={t('aboutMe')} value={form.bio} multiline onChange={(v) => setField('bio', v)} />
              <Text style={styles.promptTitle}>{t('quickBioSuggestions')}</Text>
              {BIO_PROMPTS.map((p) => (
                <TouchableOpacity key={p} style={styles.promptChip} onPress={() => setField('bio', p)}>
                  <Text style={styles.promptText}>{p}</Text>
                </TouchableOpacity>
              ))}
            </>
          ) : null}

          {step === 5 ? (
            <>
              {Platform.OS === 'web' ? (
                <>
                  <input
                    ref={primaryFileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFileSelected(e, true)}
                  />
                  <input
                    ref={galleryFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: 'none' }}
                    onChange={(e) => handleFileSelected(e, false)}
                  />
                </>
              ) : null}

              <Text style={styles.sectionSubTitle}>Profile Photo</Text>
              <Text style={styles.uploadHint}>Shown on Home, Search, and as your main profile image.</Text>
              <View style={styles.profilePhotoRow}>
                {form.photoUrl ? (
                  <Image source={{ uri: resolveMediaUrl(form.photoUrl) }} style={styles.profilePhotoPreview} />
                ) : (
                  <View style={[styles.profilePhotoPreview, styles.profilePhotoEmpty]}>
                    <Ionicons name="person-outline" size={32} color={colors.primary} />
                  </View>
                )}
                <TouchableOpacity
                  style={[styles.uploadBtn, { flex: 1, marginBottom: 0 }, uploadingPhoto && { opacity: 0.7 }]}
                  onPress={() => openFilePicker(true)}
                  disabled={uploadingPhoto}
                  activeOpacity={0.85}
                >
                  {uploadingPhoto ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="camera-outline" size={18} color={colors.white} style={{ marginRight: 8 }} />
                      <Text style={styles.uploadBtnText}>{form.photoUrl ? 'Change Profile Photo' : 'Upload Profile Photo'}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              <Text style={styles.sectionSubTitle}>Photo Gallery ({(form.photos || []).length}/8)</Text>
              <Text style={styles.uploadHint}>Add multiple photos (JPG, PNG, WebP, GIF, max 5 MB each). Tap "Set Profile" to switch your main photo.</Text>
              <TouchableOpacity
                style={[styles.addPhotoBtn, (uploadingPhoto || (form.photos || []).length >= 8) && { opacity: 0.6 }]}
                onPress={() => openFilePicker(false)}
                disabled={uploadingPhoto || (form.photos || []).length >= 8}
                activeOpacity={0.85}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="images-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.addPhotoText}>Add Gallery Photos</Text>
                </View>
              </TouchableOpacity>

              {(form.photos || []).length > 0 ? (
                <View style={styles.galleryGrid}>
                  {(form.photos || []).map((photo) => (
                    <View key={photo.id} style={[styles.galleryItem, photo.primaryPhoto && styles.galleryItemPrimary]}>
                      <Image source={{ uri: resolveMediaUrl(photo.photoUrl) }} style={styles.galleryImg} />
                      {photo.primaryPhoto ? (
                        <View style={styles.primaryTag}>
                          <Text style={styles.primaryTagText}>Profile</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.setPrimaryTag}
                          onPress={() => makePrimaryPhoto(photo.id)}
                        >
                          <Text style={styles.primaryTagText}>Set Profile</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={styles.deletePhotoBtn}
                        onPress={() => removeGalleryPhoto(photo.id)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <Ionicons name="close" size={14} color={colors.white} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ) : null}

              <Field label={t('addGalleryPhotoUrl')} value={photoInput} placeholder="https://example.com/photo.jpg" onChange={setPhotoInput} />
              <TouchableOpacity style={styles.addPhotoBtn} onPress={addGalleryPhoto}>
                <Text style={styles.addPhotoText}>{t('addToGallery')} ({(form.photos || []).length}/8)</Text>
              </TouchableOpacity>

              <Field label={t('phone')} value={form.phone} onChange={(v) => setField('phone', v)} />
              <Text style={styles.label}>{t('contactPrivacy')}</Text>
              <View style={[styles.chipRow, { marginBottom: 10 }]}>
                {[
                  { value: 'ACCEPTED_PAID', label: 'Accepted Matches (Paid)' },
                  { value: 'HIDE_UNTIL_APPROVED', label: 'Hide Until Approved' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.chip, form.contactPrivacy === opt.value && styles.chipActive]}
                    onPress={() => setField('contactPrivacy', opt.value)}
                  >
                    <Text style={[styles.chipText, form.contactPrivacy === opt.value && styles.chipTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.label}>{t('photoVisibility')}</Text>
              <View style={styles.chipRow}>
                {[
                  { value: 'PUBLIC', label: 'Public (Everyone)' },
                  { value: 'ACCEPTED_ONLY', label: 'Accepted Matches Only' },
                  { value: 'BLUR_UNTIL_APPROVED', label: 'Blur Until Approved' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.chip, form.photoPrivacy === opt.value && styles.chipActive]}
                    onPress={() => setField('photoPrivacy', opt.value)}
                  >
                    <Text style={[styles.chipText, form.photoPrivacy === opt.value && styles.chipTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}
        </View>

        <View style={styles.btnRow}>
          {step > 0 ? (
            <TouchableOpacity style={styles.secBtn} onPress={() => setStep((s) => s - 1)}>
              <Text style={styles.secText}>{t('back')}</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.secBtn} onPress={() => saveStep(true)} disabled={saving}>
            <Text style={styles.secText}>{t('saveAndExit')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.priBtn, saving && { opacity: 0.7 }]} onPress={() => saveStep(step === STEP_KEYS.length - 1)} disabled={saving}>
            {saving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.priText}>{step === STEP_KEYS.length - 1 ? t('finish') : t('saveAndNext')}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

function Field({ label, value, onChange, multiline, placeholder, keyboardType }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && { height: 84, textAlignVertical: 'top', paddingTop: 10 }]}
        value={value != null ? String(value) : ''}
        onChangeText={onChange}
        multiline={multiline}
        placeholder={placeholder || label}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType || 'default'}
      />
    </View>
  );
}

function Toggle({ label, value, onChange }) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.label}>{label}</Text>
      <Switch value={value} onValueChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background, overflowY: 'auto' },
  scroll: { padding: 14, paddingBottom: 32, flexGrow: 1 },
  wrapper: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  stepLabel: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 6 },
  track: { height: 8, backgroundColor: colors.surfaceMuted, borderRadius: radii.pill, overflow: 'hidden', marginBottom: 14 },
  fill: { height: '100%', backgroundColor: colors.primary },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 },
  input: { height: 42, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radii.md, paddingHorizontal: 12, backgroundColor: colors.background, color: colors.text },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  promptTitle: { fontSize: 12, fontWeight: '700', color: colors.primary, marginTop: 6, marginBottom: 6 },
  promptChip: { backgroundColor: colors.primaryLight, padding: 8, borderRadius: radii.sm, marginBottom: 6 },
  promptText: { fontSize: 12, color: colors.primary },
  addPhotoBtn: { backgroundColor: colors.primaryLight, padding: 10, borderRadius: radii.md, alignItems: 'center', marginBottom: 12 },
  addPhotoText: { color: colors.primary, fontWeight: '700' },
  uploadHint: { fontSize: 11, color: colors.textMuted, marginBottom: 10 },
  uploadBtn: { backgroundColor: colors.primary, height: 44, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  uploadBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  sectionSubTitle: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 2, marginTop: 4 },
  profilePhotoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  profilePhotoPreview: { width: 72, height: 72, borderRadius: radii.md, marginRight: 12, borderWidth: 1, borderColor: colors.border },
  profilePhotoEmpty: { backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  galleryItem: { width: 92, height: 92, borderRadius: radii.md, overflow: 'hidden', marginRight: 10, marginBottom: 10, borderWidth: 1, borderColor: colors.border, position: 'relative' },
  galleryItemPrimary: { borderWidth: 2, borderColor: colors.primary },
  galleryImg: { width: '100%', height: '100%' },
  primaryTag: { position: 'absolute', bottom: 4, left: 4, backgroundColor: colors.primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radii.sm },
  setPrimaryTag: { position: 'absolute', bottom: 4, left: 4, backgroundColor: 'rgba(17,24,39,0.72)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: radii.sm },
  primaryTagText: { color: colors.white, fontSize: 9, fontWeight: '700' },
  deletePhotoBtn: { position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.65)', width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.borderStrong, marginRight: 6, marginBottom: 6 },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.text },
  chipTextActive: { color: colors.white },
  btnRow: { flexDirection: 'row' },
  secBtn: { flex: 1, backgroundColor: colors.surfaceMuted, height: 46, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  secText: { color: colors.text, fontWeight: '700' },
  priBtn: { flex: 1, backgroundColor: colors.primary, height: 46, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center' },
  priText: { color: colors.white, fontWeight: '700' },
  err: { color: colors.danger, backgroundColor: colors.dangerLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
  msg: { color: colors.success, backgroundColor: colors.successLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
});
