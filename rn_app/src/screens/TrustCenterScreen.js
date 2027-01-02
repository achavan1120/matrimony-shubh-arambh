import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { matrimonyService } from '../services/matrimony';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';

export default function TrustCenterScreen() {
  const { t } = useI18n();
  const [data, setData] = useState(null);
  const [refInput, setRefInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => matrimonyService.getVerification().then(setData).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const submit = async (type, docType) => {
    await matrimonyService.submitVerification(type, docType, refInput || 'SAMPLE-DOC');
    setMsg(t('documentTypeVerified', { docType }));
    setRefInput('');
    load();
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

    const items = [
    { type: 'GOVT_ID', docType: t('aadhaarPassport'), label: t('identityVerification'), ok: data?.idVerified },
    { type: 'SELFIE', docType: t('selfieLivenessVerification'), label: t('selfieLivenessVerification'), ok: data?.selfieVerified },
    { type: 'EMPLOYMENT', docType: t('educationCareerVerification'), label: t('educationCareerVerification'), ok: data?.careerVerified },
  ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll}>
      <View style={styles.wrapper}>
        <Text style={styles.title}>{t('trustAndVerificationCenter')}</Text>
        <Text style={styles.sub}>{t('rawIdFilesPurged')}</Text>
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}

          <TextInput
            style={styles.input}
            placeholder={t('documentRefWorkEmail')}
            value={refInput}
            onChangeText={setRefInput}
          />

        {items.map((item) => (
          <View key={item.type} style={[styles.card, shadow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.label}</Text>
              <Text style={styles.cardSub}>{item.docType}</Text>
            </View>
            {item.ok ? (
              <View style={styles.verifiedBadge}>
                <Ionicons name="shield-checkmark" size={16} color={colors.success} />
                <Text style={styles.verifiedText}>{t('verified')}</Text>
              </View>
            ) : (
              <TouchableOpacity style={styles.btn} onPress={() => submit(item.type, item.docType)}>
                <Text style={styles.btnText}>{t('verify')}</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  scroll: { padding: 14 },
  wrapper: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 14 },
  input: { height: 42, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radii.md, paddingHorizontal: 12, backgroundColor: colors.surface, marginBottom: 12 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radii.lg, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  cardSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.successLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill },
  verifiedText: { color: colors.success, fontWeight: '700', marginLeft: 4, fontSize: 12 },
  btn: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radii.pill },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  msg: { color: colors.success, backgroundColor: colors.successLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
});
