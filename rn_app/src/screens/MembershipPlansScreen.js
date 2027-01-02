import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { matrimonyService } from '../services/matrimony';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';

export default function MembershipPlansScreen() {
  const { t } = useI18n();
  const [data, setData] = useState(null);
  const [promo, setPromo] = useState('');
  const [method, setMethod] = useState('UPI');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => matrimonyService.getPlans().then(setData);
  useEffect(() => { load(); }, []);

  const buy = async (planCode) => {
    setMsg('');
    setErr('');
    try {
      const order = await matrimonyService.checkoutPlan(planCode, promo, method);
      setMsg(t('upgradedTo', { tier: order.tier, amount: order.totalAmount, tax: order.taxAmount }));
      load();
    } catch (e) {
      setErr(e.response?.data?.message || e.message);
    }
  };

  if (!data) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll}>
      <View style={styles.wrapper}>
        <Text style={styles.title}>{t('membershipPlans')}</Text>
        <Text style={styles.sub}>Current Plan: {data.currentTier}</Text>
        {err ? <Text style={styles.err}>{err}</Text> : null}
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}

        <TextInput
          style={styles.input}
          placeholder="Promo code (try WELCOME10, FESTIVE20, FAMILY15)"
          value={promo}
          onChangeText={setPromo}
          autoCapitalize="characters"
        />
        <View style={styles.chipRow}>
          {['UPI', 'Card', 'NetBanking'].map((m) => (
            <TouchableOpacity key={m} style={[styles.chip, method === m && styles.chipActive]} onPress={() => setMethod(m)}>
            <Text style={[styles.chipText, method === m && styles.chipTextActive]}>{t(method === 'UPI' ? 'upi' : method === 'Card' ? 'card' : 'netBanking')}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {(data.plans || []).map((plan) => (
          <View key={plan.planCode} style={[styles.card, shadow]}>
            <View style={styles.head}>
              <Text style={styles.planName}>{plan.name}</Text>
              <Text style={styles.price}>{plan.priceInr === 0 ? 'Free' : `₹${plan.priceInr}`}</Text>
            </View>
            <Text style={styles.meta}>
              Contacts: {plan.contactViewsQuota} • Boosts: {plan.boostCredits} • Support: {plan.supportLevel}
            </Text>
            {(plan.highlights || []).map((h) => (
              <Text key={h} style={styles.highlight}>✓ {h}</Text>
            ))}
            {plan.priceInr > 0 ? (
              <TouchableOpacity style={styles.btn} onPress={() => buy(plan.planCode)}>
                <Text style={styles.btnText}>{t('choose', { tier: plan.tier })}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ))}

        {(data.billingHistory || []).length > 0 ? (
          <View style={[styles.card, shadow]}>
            <Text style={styles.planName}>{t('billingHistory')}</Text>
            {data.billingHistory.map((o) => (
              <Text key={o.id} style={styles.meta}>
                {o.tier} • ₹{o.totalAmount} ({o.paymentMethod}) • {o.paymentStatus}
              </Text>
            ))}
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  scroll: { padding: 14, paddingBottom: 30 },
  wrapper: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, color: colors.primary, fontWeight: '700', marginTop: 2, marginBottom: 12 },
  input: { height: 42, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radii.md, paddingHorizontal: 12, backgroundColor: colors.surface, marginBottom: 8 },
  chipRow: { flexDirection: 'row', marginBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.pill, backgroundColor: colors.surfaceMuted, marginRight: 8 },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planName: { fontSize: 16, fontWeight: '800', color: colors.text },
  price: { fontSize: 18, fontWeight: '800', color: colors.accent },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 4, marginBottom: 6 },
  highlight: { fontSize: 13, color: colors.text, marginBottom: 3 },
  btn: { marginTop: 10, backgroundColor: colors.primary, height: 42, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: colors.white, fontWeight: '700' },
  err: { color: colors.danger, backgroundColor: colors.dangerLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
  msg: { color: colors.success, backgroundColor: colors.successLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
});
