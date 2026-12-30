import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '../theme';

export function OfflineBanner({ message = 'You appear to be offline. Showing cached data.' }) {
  return (
    <View style={styles.offline}>
      <Ionicons name="cloud-offline-outline" size={16} color={colors.white} />
      <Text style={styles.offlineText}>{message}</Text>
    </View>
  );
}

export function AccountStateCard({ state = 'UNDER_REVIEW', onAction }) {
  const configs = {
    UNDER_REVIEW: {
      icon: 'time-outline',
      color: colors.primary,
      title: 'Profile Under Review',
      body: 'Your photos and bio are in our moderation queue. This usually takes under 2 hours.',
      cta: 'Refresh Status',
    },
    SUSPENDED: {
      icon: 'ban-outline',
      color: colors.danger,
      title: 'Account Suspended',
      body: 'Your account was flagged for a policy violation. You may submit an appeal to our Grievance Officer.',
      cta: 'Submit Appeal',
    },
    NO_MATCHES: {
      icon: 'search-outline',
      color: colors.accent,
      title: 'No Matches Found',
      body: 'Your current filters are too strict. Try widening the age, city, or community criteria.',
      cta: 'Relax Filters',
    },
  };
  const cfg = configs[state] || configs.UNDER_REVIEW;

  return (
    <View style={styles.card}>
      <Ionicons name={cfg.icon} size={36} color={cfg.color} />
      <Text style={styles.title}>{cfg.title}</Text>
      <Text style={styles.body}>{cfg.body}</Text>
      {onAction ? (
        <TouchableOpacity style={[styles.btn, { backgroundColor: cfg.color }]} onPress={onAction}>
          <Text style={styles.btnText}>{cfg.cta}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  offline: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#b45309', paddingHorizontal: 12, paddingVertical: 8 },
  offlineText: { color: colors.white, fontSize: 12, fontWeight: '600', marginLeft: 8, flex: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: colors.border, marginTop: 14 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 10 },
  body: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  btn: { marginTop: 14, paddingHorizontal: 18, paddingVertical: 10, borderRadius: radii.pill },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
});
