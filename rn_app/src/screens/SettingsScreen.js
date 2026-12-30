import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Switch, TouchableOpacity, StyleSheet, ActivityIndicator, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { matrimonyService } from '../services/matrimony';
import { profileService } from '../services/profile';
import { useI18n, LANGUAGES } from '../i18n';
import { colors, radii, shadow, maxContentWidth } from '../theme';

export default function SettingsScreen() {
  const { language, setLanguage, t } = useI18n();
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
  const [refInput, setRefInput] = useState('');
  const [safetyMsg, setSafetyMsg] = useState('');

  useEffect(() => {
    matrimonyService.getNotifications().then(setNotif);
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
    await matrimonyService.updateSettings(body);
    setMsg(label);
  };
  const unblock = async (userId) => {
    await profileService.unblockUser(userId);
    setSafetyMsg(t('userUnblocked'));
    matrimonyService.getSafetyCenter().then(setSafetyData);
  };
  const sendTicket = async () => {
    if (!subject.trim() || !description.trim()) return;
    await matrimonyService.submitTicket('Safety', subject.trim(), description.trim());
    setSubject('');
    setDescription('');
    setSafetyMsg(t('supportTicketSubmitted'));
    matrimonyService.getSafetyCenter().then(setSafetyData);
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
          <Text style={styles.title}>{t('language')}</Text>
          <View style={styles.chipRow}>
            {LANGUAGES.map((l) => (
              <TouchableOpacity
                key={l.code}
                style={[styles.chip, language === l.code && styles.chipActive]}
                onPress={() => { setLanguage(l.code); setPrivacy({ preferredLanguage: l.code }, t('languageSetTo') + ' ' + l.label); }}
              >
                <Text style={[styles.chipText, language === l.code && styles.chipTextActive]}>{l.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('photoContactPrivacy')}</Text>
          <View style={styles.chipRow}>
            {['PUBLIC', 'ACCEPTED_ONLY', 'BLUR_UNTIL_APPROVED'].map((p) => (
              <TouchableOpacity key={p} style={styles.chip} onPress={() => setPrivacy({ photoPrivacy: p }, `Photo privacy: ${p}`)}>
                <Text style={styles.chipText}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.chipRow}>
            {['ACCEPTED_PAID', 'HIDE_UNTIL_APPROVED'].map((c) => (
              <TouchableOpacity key={c} style={styles.chip} onPress={() => setPrivacy({ contactPrivacy: c }, `Contact privacy: ${c}`)}>
                <Text style={styles.chipText}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('profileVisibilitySnooze')}</Text>
          <View style={styles.chipRow}>
            <TouchableOpacity style={styles.chip} onPress={() => setPrivacy({ accountStatus: 'ACTIVE' }, 'Profile set to ACTIVE')}>
              <Text style={styles.chipText}>{t('profileActive')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.chip} onPress={() => setPrivacy({ accountStatus: 'SNOOZED', snoozeWeeks: 2 }, 'Profile snoozed for 2 weeks')}>
              <Text style={styles.chipText}>{t('snooze2Weeks')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.chip} onPress={() => setPrivacy({ accountStatus: 'DEACTIVATED' }, 'Account deactivated')}>
              <Text style={styles.chipText}>{t('deactivate')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('notificationPreferences')}</Text>
          {[
            ['pushEnabled', t('pushNotifications')],
            ['smsEnabled', t('smsAlerts')],
            ['whatsappEnabled', t('whatsappUpdates')],
            ['emailEnabled', t('emailNotifications')],
            ['notifyInterests', t('newInterests')],
            ['notifyMessages', t('newMessages')],
            ['notifyVisitors', t('profileVisitors')],
            ['notifyMatches', t('dailyMatches')],
          ].map(([k, label]) => (
            <View key={k} style={styles.row}>
              <Text style={styles.label}>{label}</Text>
              <Switch value={Boolean(notif[k])} onValueChange={(v) => updateNotif(k, v)} />
            </View>
          ))}
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('ddpaActConsentManagement')}</Text>
          {[
            ['SENSITIVE_RELIGION_CASTE', t('religionCommunityData')],
            ['HOROSCOPE_DATA', t('horoscopeAstrologyData')],
            ['KYC_ID_PROCESSING', t('kycIdentityVerification')],
          ].map(([purpose, label]) => (
            <View key={purpose} style={styles.row}>
              <Text style={styles.label}>{label}</Text>
              <Switch value={Boolean(consents[purpose])} onValueChange={(v) => toggleConsent(purpose, v)} />
            </View>
          ))}
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('trustAndVerificationCenter')}</Text>
          <TextInput style={styles.input} placeholder={t('documentRefWorkEmail')} value={refInput} onChangeText={setRefInput} />
          {[
            { type: 'GOVT_ID', docType: t('aadhaarPassport'), label: t('identityVerification'), ok: verifyData?.idVerified },
            { type: 'SELFIE', docType: t('selfieLivenessVerification'), label: t('selfieLivenessVerification'), ok: verifyData?.selfieVerified },
            { type: 'EMPLOYMENT', docType: t('educationCareerVerification'), label: t('educationCareerVerification'), ok: verifyData?.careerVerified },
          ].map((item) => (
            <View key={item.type} style={[styles.row, { alignItems: 'center' }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{item.label}</Text>
                <Text style={styles.subLabel}>{item.docType}</Text>
              </View>
              {item.ok ? (
                <View style={styles.verifiedBadge}>
                  <Ionicons name="shield-checkmark" size={14} color={colors.success} />
                  <Text style={styles.verifiedText}>{t('verified')}</Text>
                </View>
              ) : (
                <TouchableOpacity style={styles.smallBtn} onPress={() => submitVerification(item.type, item.docType)}>
                  <Text style={styles.smallBtnText}>{t('verify')}</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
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
                <Text style={styles.item}>{b.full_name ?? b.FULL_NAME ?? `Member #${uid}`}</Text>
                <TouchableOpacity style={styles.smallBtn} onPress={() => unblock(uid)}>
                  <Text style={styles.smallBtnText}>{t('unblock')}</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('helpdeskAndReportTicket')}</Text>
          {safetyMsg ? <Text style={styles.msg}>{safetyMsg}</Text> : null}
          <TextInput style={styles.input} placeholder={t('subject')} value={subject} onChangeText={setSubject} />
          <TextInput style={[styles.input, { height: 74, textAlignVertical: 'top', paddingTop: 8 }]} placeholder={t('describeYourConcern')} multiline value={description} onChangeText={setDescription} />
          <TouchableOpacity style={styles.btn} onPress={sendTicket}>
            <Text style={styles.btnText}>{t('submitTicket')}</Text>
          </TouchableOpacity>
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
  screen: { flex: 1, backgroundColor: colors.background },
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
  btn: { backgroundColor: colors.primary, height: 42, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: colors.white, fontWeight: '700' },
  msg: { color: colors.success, backgroundColor: colors.successLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
  exportBox: { marginTop: 10, backgroundColor: colors.surfaceMuted, padding: 10, borderRadius: radii.sm, fontSize: 11, color: colors.textSecondary },
  subLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  item: { fontSize: 13, color: colors.textSecondary, marginBottom: 4 },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.successLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill },
  verifiedText: { color: colors.success, fontWeight: '700', marginLeft: 4, fontSize: 12 },
  smallBtn: { backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.pill },
  smallBtnText: { color: colors.white, fontWeight: '700', fontSize: 12 },
});
