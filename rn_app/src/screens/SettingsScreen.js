import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Switch, TouchableOpacity, StyleSheet, ActivityIndicator, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { matrimonyService } from '../services/matrimony';
import { profileService } from '../services/profile';
import { useI18n } from '../i18n';
import { useToast } from '../components/ToastProvider';
import LanguageSelector from '../components/LanguageSelector';
import { colors, radii, shadow, maxContentWidth } from '../theme';

export default function SettingsScreen() {
  const { language, setLanguage, t } = useI18n();
  const { showSuccess, showError } = useToast();
  const [notif, setNotif] = useState(null);
  const [consents, setConsents] = useState({
    SENSITIVE_RELIGION_CASTE: true,
    HOROSCOPE_DATA: true,
    KYC_ID_PROCESSING: true,
  });
  const [safetyData, setSafetyData] = useState(null);
  const [verifyData, setVerifyData] = useState(null);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [ticketCategory, setTicketCategory] = useState('Safety');
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [ticketError, setTicketError] = useState('');
  const [ticketSuccess, setTicketSuccess] = useState('');
  const [refInput, setRefInput] = useState('');
  const [safetyMsg, setSafetyMsg] = useState('');
  const [photoPrivacy, setPhotoPrivacy] = useState('PUBLIC');
  const [contactPrivacy, setContactPrivacy] = useState('ACCEPTED_PAID');
  const [accountStatus, setAccountStatus] = useState('ACTIVE');

  useEffect(() => {
    matrimonyService.getNotifications().then(setNotif);
    matrimonyService.getExtendedProfile().then((ext) => {
      if (ext?.photoPrivacy) setPhotoPrivacy(ext.photoPrivacy);
      if (ext?.contactPrivacy) setContactPrivacy(ext.contactPrivacy);
      if (ext?.accountStatus) setAccountStatus(ext.accountStatus);
    }).catch(() => {});
    matrimonyService.getConsents().then((logs) => {
      if (!Array.isArray(logs) || logs.length === 0) return;
      const latest = {};
      logs.forEach((l) => {
        if (latest[l.purpose] === undefined) latest[l.purpose] = Boolean(l.granted);
      });
      setConsents((prev) => ({ ...prev, ...latest }));
    }).catch(() => {});
    matrimonyService.getSafetyCenter().then(setSafetyData).catch(() => {});
    matrimonyService.getVerification().then(setVerifyData).catch(() => {});
  }, []);

  const toggleConsent = async (purpose, granted) => {
    setConsents((prev) => ({ ...prev, [purpose]: granted }));
    await matrimonyService.recordConsent(purpose, granted);
    setMsg(`Consent updated for ${purpose}.`);
  };

  const updateNotif = async (key, val) => {
    const next = { ...notif, [key]: val };
    setNotif(next);
    await matrimonyService.saveNotifications(next);
  };

  const setPrivacy = async (body, label) => {
    try {
      if (body.photoPrivacy) setPhotoPrivacy(body.photoPrivacy);
      if (body.contactPrivacy) setContactPrivacy(body.contactPrivacy);
      if (body.accountStatus) setAccountStatus(body.accountStatus);
      await matrimonyService.updateSettings(body);
      setSafetyMsg(label);
      showSuccess(label);
    } catch (e) {
      showError(e.response?.data?.message || e.message || 'Failed to update setting.');
    }
  };
  const unblock = async (userId) => {
    try {
      await profileService.unblockUser(userId);
      setSafetyMsg(t('userUnblocked'));
      showSuccess(t('userUnblocked'));
      matrimonyService.getSafetyCenter().then(setSafetyData);
    } catch (e) {
      showError(e.response?.data?.message || e.message || 'Failed to unblock user.');
    }
  };
  const sendTicket = async () => {
    setTicketError('');
    setTicketSuccess('');
    if (!subject.trim()) {
      setTicketError('Please enter a short subject for your ticket.');
      return;
    }
    if (!description.trim()) {
      setTicketError('Please describe your concern so our team can help.');
      return;
    }
    setSubmittingTicket(true);
    try {
      await matrimonyService.submitTicket(ticketCategory, subject.trim(), description.trim());
      setSubject('');
      setDescription('');
      setTicketSuccess(t('supportTicketSubmitted'));
      showSuccess(t('supportTicketSubmitted'));
      const updated = await matrimonyService.getSafetyCenter();
      setSafetyData(updated);
    } catch (e) {
      const msg = e.response?.data?.message || e.message || 'Could not submit ticket. Please try again.';
      setTicketError(msg);
      showError(msg);
    } finally {
      setSubmittingTicket(false);
    }
  };
  const submitVerification = async (type, docType) => {
    await matrimonyService.submitVerification(type, docType, refInput || 'SAMPLE-DOC');
    setSafetyMsg(t('documentTypeVerified', { docType }));
    setRefInput('');
    matrimonyService.getVerification().then(setVerifyData);
  };

  if (!notif) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll}>
      <View style={styles.wrapper}>
        {safetyMsg ? <Text style={styles.msg}>{safetyMsg}</Text> : null}

        <View style={[styles.card, shadow]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Ionicons name="globe-outline" size={18} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={[styles.title, { marginBottom: 0 }]}>{t('language')}</Text>
          </View>
          <LanguageSelector
            value={language}
            onSelect={(l) => {
              setLanguage(l.code);
              setPrivacy({ preferredLanguage: l.code }, t('languageSetTo') + ' ' + l.label);
            }}
          />
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('photoContactPrivacy')}</Text>
          <Text style={styles.fieldLabel}>Photo Visibility</Text>
          <View style={styles.chipRow}>
            {[
              { value: 'PUBLIC', label: 'Public (Everyone)' },
              { value: 'ACCEPTED_ONLY', label: 'Accepted Matches Only' },
              { value: 'BLUR_UNTIL_APPROVED', label: 'Blur Until Approved' },
            ].map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[styles.chip, photoPrivacy === opt.value && styles.chipActive]}
                onPress={() => setPrivacy({ photoPrivacy: opt.value }, `Photo privacy: ${opt.label}`)}
              >
                <Text style={[styles.chipText, photoPrivacy === opt.value && styles.chipTextActive]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.fieldLabel}>Contact Number Privacy</Text>
          <View style={styles.chipRow}>
            {[
              { value: 'ACCEPTED_PAID', label: 'Accepted Matches (Paid)' },
              { value: 'HIDE_UNTIL_APPROVED', label: 'Hide Until Approved' },
            ].map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[styles.chip, contactPrivacy === opt.value && styles.chipActive]}
                onPress={() => setPrivacy({ contactPrivacy: opt.value }, `Contact privacy: ${opt.label}`)}
              >
                <Text style={[styles.chipText, contactPrivacy === opt.value && styles.chipTextActive]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('profileVisibilitySnooze')}</Text>
          <View style={styles.chipRow}>
            <TouchableOpacity
              style={[styles.chip, accountStatus === 'ACTIVE' && styles.chipActive]}
              onPress={() => setPrivacy({ accountStatus: 'ACTIVE' }, 'Profile set to ACTIVE')}
            >
              <Text style={[styles.chipText, accountStatus === 'ACTIVE' && styles.chipTextActive]}>{t('profileActive')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, accountStatus === 'SNOOZED' && styles.chipActive]}
              onPress={() => setPrivacy({ accountStatus: 'SNOOZED', snoozeWeeks: 2 }, 'Profile snoozed for 2 weeks')}
            >
              <Text style={[styles.chipText, accountStatus === 'SNOOZED' && styles.chipTextActive]}>{t('snooze2Weeks')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, accountStatus === 'DEACTIVATED' && styles.chipActive]}
              onPress={() => setPrivacy({ accountStatus: 'DEACTIVATED' }, 'Account deactivated')}
            >
              <Text style={[styles.chipText, accountStatus === 'DEACTIVATED' && styles.chipTextActive]}>{t('deactivate')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('redFlagSafetyGuidelines')}</Text>
          {(safetyData?.guidelines || []).map((g) => (
            <Text key={g} style={styles.item}>• {g}</Text>
          ))}
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('blockedUsers')} ({safetyData?.blockedUsers?.length || 0})</Text>
          {(safetyData?.blockedUsers || []).map((b) => {
            const uid = b.user_id ?? b.USER_ID;
            return (
              <View key={uid} style={styles.row}>
                <Text style={styles.item}>{b.full_name ?? b.FULL_NAME ?? 'Member'}</Text>
                <TouchableOpacity style={styles.smallBtn} onPress={() => unblock(uid)}>
                  <Text style={styles.smallBtnText}>{t('unblock')}</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('helpdeskAndReportTicket')}</Text>
          <Text style={styles.helperText}>
            Need help or want to report a concern? Send us a ticket and our support team will respond shortly.
          </Text>

          {ticketSuccess ? (
            <View style={styles.ticketSuccessBanner}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.ticketSuccessText}>{ticketSuccess}</Text>
            </View>
          ) : null}
          {ticketError ? (
            <View style={styles.ticketErrorBanner}>
              <Ionicons name="alert-circle" size={16} color={colors.danger} />
              <Text style={styles.ticketErrorText}>{ticketError}</Text>
            </View>
          ) : null}

          <Text style={styles.fieldLabel}>Category</Text>
          <View style={styles.chipRow}>
            {['Safety', 'Fake Profile', 'Account', 'Technical', 'Other'].map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, ticketCategory === cat && styles.chipActive]}
                onPress={() => setTicketCategory(cat)}
              >
                <Text style={[styles.chipText, ticketCategory === cat && styles.chipTextActive]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>{t('subject')}</Text>
          <TextInput
            style={styles.input}
            placeholder="Brief summary of your issue"
            placeholderTextColor={colors.textMuted}
            value={subject}
            onChangeText={(v) => { setSubject(v); if (ticketError) setTicketError(''); }}
          />

          <Text style={styles.fieldLabel}>Details</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder={t('describeYourConcern')}
            placeholderTextColor={colors.textMuted}
            multiline
            value={description}
            onChangeText={(v) => { setDescription(v); if (ticketError) setTicketError(''); }}
          />

          <TouchableOpacity
            style={[styles.btn, submittingTicket && styles.btnDisabled]}
            onPress={sendTicket}
            disabled={submittingTicket}
            activeOpacity={0.85}
          >
            {submittingTicket ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.btnText}>{t('submitTicket')}</Text>
            )}
          </TouchableOpacity>

          {Array.isArray(safetyData?.tickets) && safetyData.tickets.length > 0 ? (
            <View style={styles.ticketHistory}>
              <Text style={styles.historyTitle}>Recent Tickets</Text>
              {safetyData.tickets.slice(0, 5).map((tk, idx) => (
                <View key={tk.id ?? idx} style={styles.ticketRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.ticketSubject} numberOfLines={1}>{tk.subject}</Text>
                    <Text style={styles.subLabel}>{tk.category || 'Support'}</Text>
                  </View>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusPillText}>{tk.status || 'OPEN'}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('grievanceOfficerAndLegal')}</Text>
          <Text style={styles.item}>{safetyData?.grievanceOfficer?.name}</Text>
          <Text style={styles.item}>Email: {safetyData?.grievanceOfficer?.email}</Text>
          <Text style={styles.item}>SLA: {safetyData?.grievanceOfficer?.responseSla}</Text>
        </View>

      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  scroll: { padding: 14, paddingBottom: 30 },
  wrapper: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  title: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.borderStrong, marginRight: 6, marginBottom: 6, backgroundColor: colors.background },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.text },
  chipTextActive: { color: colors.white },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  label: { fontSize: 13, color: colors.text },
  helperText: { fontSize: 12, color: colors.textSecondary, marginBottom: 12, lineHeight: 17 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 6, marginTop: 4 },
  input: {
    height: 44,
    backgroundColor: colors.background,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    color: colors.text,
    fontSize: 13,
    marginBottom: 10,
  },
  textArea: { height: 90, textAlignVertical: 'top', paddingTop: 10 },
  btn: { backgroundColor: colors.primary, height: 44, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center', marginTop: 2 },
  btnDisabled: { opacity: 0.65 },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  ticketSuccessBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.successLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
  ticketSuccessText: { color: colors.success, fontSize: 12, fontWeight: '600', marginLeft: 8, flex: 1 },
  ticketErrorBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.dangerLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
  ticketErrorText: { color: colors.danger, fontSize: 12, fontWeight: '600', marginLeft: 8, flex: 1 },
  ticketHistory: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  historyTitle: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 8 },
  ticketRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  ticketSubject: { fontSize: 13, fontWeight: '600', color: colors.text },
  statusPill: { backgroundColor: colors.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.pill },
  statusPillText: { fontSize: 10, fontWeight: '700', color: colors.primary },
  msg: { color: colors.success, backgroundColor: colors.successLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
  exportBox: { marginTop: 10, backgroundColor: colors.surfaceMuted, padding: 10, borderRadius: radii.sm, fontSize: 11, color: colors.textSecondary },
  subLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  item: { fontSize: 13, color: colors.textSecondary, marginBottom: 4 },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.successLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill },
  verifiedText: { color: colors.success, fontWeight: '700', marginLeft: 4, fontSize: 12 },
  smallBtn: { backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.pill },
  smallBtnText: { color: colors.white, fontWeight: '700', fontSize: 12 },
});
