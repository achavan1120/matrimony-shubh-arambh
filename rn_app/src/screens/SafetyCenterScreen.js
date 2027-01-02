import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { matrimonyService } from '../services/matrimony';
import { profileService } from '../services/profile';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';

export default function SafetyCenterScreen() {
  const { t } = useI18n();
  const [data, setData] = useState(null);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => matrimonyService.getSafetyCenter().then(setData);
  useEffect(() => { load(); }, []);

  const unblock = async (userId) => {
    await profileService.unblockUser(userId);
    setMsg(t('userUnblocked'));
    load();
  };

  const sendTicket = async () => {
    if (!subject.trim() || !description.trim()) return;
    await matrimonyService.submitTicket('Safety', subject.trim(), description.trim());
    setSubject('');
    setDescription('');
    setMsg(t('supportTicketSubmitted'));
    load();
  };

  if (!data) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll}>
      <View style={styles.wrapper}>
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('redFlagSafetyGuidelines')}</Text>
          {(data.guidelines || []).map((g) => (
            <Text key={g} style={styles.item}>• {g}</Text>
          ))}
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('blockedUsers')} ({data.blockedUsers?.length || 0})</Text>
          {(data.blockedUsers || []).map((b) => {
            const uid = b.user_id ?? b.USER_ID;
            return (
              <View key={uid} style={styles.row}>
                <Text style={styles.item}>{b.full_name ?? b.FULL_NAME ?? 'Member'}</Text>
                <TouchableOpacity style={styles.unblockBtn} onPress={() => unblock(uid)}>
                  <Text style={styles.unblockText}>{t('unblock')}</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('helpdeskAndReportTicket')}</Text>
            <Text style={styles.input} placeholder={t('subject')} value={subject} onChangeText={setSubject} />
            <TextInput style={[styles.input, { height: 74, textAlignVertical: 'top', paddingTop: 8 }]} placeholder={t('describeYourConcern')} multiline value={description} onChangeText={setDescription} />
            <TouchableOpacity style={styles.btn} onPress={sendTicket}>
              <Text style={styles.btnText}>{t('submitTicket')}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('grievanceOfficerAndLegal')}</Text>
          <Text style={styles.item}>{data.grievanceOfficer?.name}</Text>
          <Text style={styles.item}>Email: {data.grievanceOfficer?.email}</Text>
          <Text style={styles.item}>SLA: {data.grievanceOfficer?.responseSla}</Text>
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
  title: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 8 },
  item: { fontSize: 13, color: colors.textSecondary, marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  unblockBtn: { backgroundColor: colors.primaryLight, paddingHorizontal: 12, paddingVertical: 5, borderRadius: radii.pill },
  unblockText: { color: colors.primary, fontWeight: '700', fontSize: 12 },
  input: { height: 42, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radii.md, paddingHorizontal: 12, backgroundColor: colors.background, marginBottom: 8 },
  btn: { backgroundColor: colors.primary, height: 42, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: colors.white, fontWeight: '700' },
  msg: { color: colors.success, backgroundColor: colors.successLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
});
