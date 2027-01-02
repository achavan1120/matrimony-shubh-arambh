import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { matrimonyService } from '../services/matrimony';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';

export default function CoManagerScreen() {
  const { t } = useI18n();
  const [links, setLinks] = useState({ invitedByMe: [], managingProfiles: [] });
  const [contact, setContact] = useState('');
  const [relationship, setRelationship] = useState('Father');
  const [canAccept, setCanAccept] = useState(true);
  const [canChat, setCanChat] = useState(true);
  const [canEdit, setCanEdit] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => matrimonyService.getCoManagers().then((d) => setLinks(d || { invitedByMe: [], managingProfiles: [] }));
  useEffect(() => { load(); }, []);

  const createInvite = async () => {
    setErr('');
    setMsg('');
    try {
      const link = await matrimonyService.createCoManagerInvite({
        inviteeContact: contact,
        relationship,
        canAcceptInterests: canAccept,
        canChat,
        canEditProfile: canEdit,
      });
      setMsg(t('inviteCreatedShareCode', { code: link.inviteCode, label: link.senderLabel }));
      setContact('');
      load();
    } catch (e) {
      setErr(e.response?.data?.message || e.message);
    }
  };

  const acceptInvite = async () => {
    setErr('');
    setMsg('');
    try {
      await matrimonyService.acceptCoManagerInvite(inviteCodeInput.trim());
      setMsg(t('linkedSuccessfullyAsCoManager'));
      setInviteCodeInput('');
      load();
    } catch (e) {
      setErr(e.response?.data?.message || e.message);
    }
  };

  const revoke = async (id) => {
    await matrimonyService.revokeCoManager(id);
      setMsg(t('coManagerLinkRevoked'));
    load();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll}>
      <View style={styles.wrapper}>
        {err ? <Text style={styles.err}>{err}</Text> : null}
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('inviteFamilyCoManager')}</Text>
          <TextInput style={styles.input} placeholder={t('parentSiblingEmailOrMobile')} value={contact} onChangeText={setContact} />
          <View style={styles.chipRow}>
            {['Father', 'Mother', 'Sibling', 'Relative'].map((r) => (
              <TouchableOpacity key={r} style={[styles.chip, relationship === r && styles.chipActive]} onPress={() => setRelationship(r)}>
                <Text style={[styles.chipText, relationship === r && styles.chipTextActive]}>{t(r.toLowerCase())}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.row}><Text style={styles.label}>{t('canAcceptRejectInterests')}</Text><Switch value={canAccept} onValueChange={setCanAccept} /></View>
          <View style={styles.row}><Text style={styles.label}>{t('canChatSentByRelationship', { relationship })}</Text><Switch value={canChat} onValueChange={setCanChat} /></View>
          <View style={styles.row}><Text style={styles.label}>{t('canEditProfile')}</Text><Switch value={canEdit} onValueChange={setCanEdit} /></View>
          <TouchableOpacity style={styles.btn} onPress={createInvite}><Text style={styles.btnText}>{t('generateInviteCode')}</Text></TouchableOpacity>
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('linkUsingInviteCode')}</Text>
          <TextInput style={styles.input} placeholder="e.g. CM-123456" value={inviteCodeInput} onChangeText={setInviteCodeInput} autoCapitalize="characters" />
          <TouchableOpacity style={styles.btnSec} onPress={acceptInvite}><Text style={styles.btnSecText}>{t('acceptInviteAndLink')}</Text></TouchableOpacity>
        </View>

        <View style={[styles.card, shadow]}>
          <Text style={styles.title}>{t('invitedFamilyMembers')} ({links.invitedByMe.length})</Text>
          {links.invitedByMe.map((l) => (
            <View key={l.id} style={styles.linkItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.linkName}>{l.relationship} • {l.status}</Text>
                <Text style={styles.linkMeta}>Code: {l.inviteCode} • Tag: {l.senderLabel}</Text>
              </View>
              {l.status !== 'REVOKED' ? (
                <TouchableOpacity onPress={() => revoke(l.id)}><Text style={styles.revokeText}>{t('revoke')}</Text></TouchableOpacity>
              ) : null}
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  scroll: { padding: 14, paddingBottom: 30 },
  wrapper: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 10 },
  input: { height: 42, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radii.md, paddingHorizontal: 12, backgroundColor: colors.background, marginBottom: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill, backgroundColor: colors.surfaceMuted, marginRight: 6, marginBottom: 6 },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 4 },
  label: { fontSize: 12, color: colors.textSecondary, flex: 1, marginRight: 8 },
  btn: { marginTop: 10, backgroundColor: colors.primary, height: 42, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: colors.white, fontWeight: '700' },
  btnSec: { borderWidth: 1, borderColor: colors.primary, height: 42, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center' },
  btnSecText: { color: colors.primary, fontWeight: '700' },
  linkItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  linkName: { fontSize: 13, fontWeight: '700', color: colors.text },
  linkMeta: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  revokeText: { color: colors.danger, fontWeight: '700', fontSize: 12 },
  err: { color: colors.danger, backgroundColor: colors.dangerLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
  msg: { color: colors.success, backgroundColor: colors.successLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
});
