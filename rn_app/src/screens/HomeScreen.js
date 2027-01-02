import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { matrimonyService } from '../services/matrimony';
import { profileService } from '../services/profile';
import { OfflineBanner, AccountStateCard } from '../components/StateViews';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { resolveMediaUrl } from '../config';
import { useI18n } from '../i18n';
import { useToast } from '../components/ToastProvider';

const MatchCard = React.memo(function MatchCard({ item, onOpen, onShortlist, onInterest, onSkip }) {
  const { t } = useI18n();
  return (
    <TouchableOpacity style={[styles.matchCard, shadow]} onPress={() => onOpen(item)} activeOpacity={0.85}>
      <View style={styles.photoBox}>
        {item.photoUrl && !item.photoLocked ? (
          <Image source={{ uri: resolveMediaUrl(item.photoUrl) }} style={styles.photoImg} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name={item.photoLocked ? 'lock-closed-outline' : 'person-outline'} size={40} color={colors.primary} />
            {item.photoLocked ? <Text style={styles.lockedText}>{t('photoProtected')}</Text> : null}
          </View>
        )}
        <View style={styles.scoreBadge}>
          <Text style={styles.scoreText}>{item.matchScore}%</Text>
        </View>
        {item.online ? <View style={styles.onlineDot} /> : null}
      </View>

      <View style={styles.cardBody}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>{item.fullName}</Text>
          {(item.idVerified || item.selfieVerified) ? (
            <Ionicons name="shield-checkmark" size={14} color={colors.info} />
          ) : null}
        </View>
        <Text style={styles.meta} numberOfLines={1}>
          {[item.age ? `${item.age} yrs` : null, item.heightCm ? `${item.heightCm} cm` : null, item.city]
            .filter(Boolean)
            .join(' • ')}
        </Text>
        <Text style={styles.subMeta} numberOfLines={1}>
          {[item.education, item.occupation].filter(Boolean).join(' • ') || item.religion}
        </Text>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => onSkip(item)}>
            <Ionicons name="close" size={18} color={colors.danger} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => onShortlist(item)}>
            <Ionicons
              name={item.shortlisted ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={item.shortlisted ? colors.accent : colors.textSecondary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.interestBtn, item.connectionStatus && styles.interestSent]}
            onPress={() => onInterest(item)}
            disabled={Boolean(item.connectionStatus)}
          >
            <Text style={styles.interestText}>
              {item.connectionStatus === 'ACCEPTED'
                ? t('matched')
                : item.connectionStatus === 'PENDING'
                ? 'Pending'
                : t('sendInterest')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
});

const FEED_STALE_MS = 30_000;

function HomeScreen({ navigation }) {
  const { t } = useI18n();
  const { showSuccess, showError, showInfo } = useToast();
  const [feed, setFeed] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const lastLoadedAtRef = useRef(0);

  const loadFeed = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError('');
    try {
      const data = await matrimonyService.getHomeFeed();
      setFeed(data);
      lastLoadedAtRef.current = Date.now();
    } catch (e) {
      setError(e.response?.data?.message || e.message || t('failedToLoadRecommendations'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    loadFeed(false);
    const unsub = navigation?.addListener?.('focus', () => {
      if (Date.now() - lastLoadedAtRef.current > FEED_STALE_MS) {
        loadFeed(false);
      }
    });
    return unsub;
  }, [navigation, loadFeed]);

  const patchCard = useCallback((userId, updater) => {
    setFeed((prev) => {
      if (!prev) return prev;
      const updateList = (list) =>
        (list || []).map((c) => (c.userId === userId ? updater(c) : c)).filter(Boolean);
      return {
        ...prev,
        dailyTopPicks: updateList(prev.dailyTopPicks),
        newJoinsThisWeek: updateList(prev.newJoinsThisWeek),
        matchesNearYou: updateList(prev.matchesNearYou),
        mutualPreferences: updateList(prev.mutualPreferences),
      };
    });
  }, []);

  const handleShortlist = useCallback(async (item) => {
    try {
      const res = await matrimonyService.toggleShortlist(item.userId);
      patchCard(item.userId, (c) => ({ ...c, shortlisted: res.shortlisted }));
      showSuccess(res.shortlisted ? t('addedToShortlist') : t('removedFromShortlist'));
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      setError(msg);
      showError(msg);
    }
  }, [patchCard, showSuccess, showError, t]);

  const handleInterest = useCallback(async (item) => {
    try {
      const res = await profileService.sendConnectionRequest(item.userId);
      patchCard(item.userId, (c) => ({ ...c, connectionStatus: res.status || 'PENDING' }));
      showSuccess(t('interestSent'));
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      setError(msg);
      showError(msg);
    }
  }, [patchCard, showSuccess, showError, t]);

  const handleSkip = useCallback(async (item) => {
    try {
      await matrimonyService.hideProfile(item.userId);
      patchCard(item.userId, () => null);
      showInfo('Profile removed from feed.');
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      setError(msg);
      showError(msg);
    }
  }, [patchCard, showInfo, showError]);

  const openDetail = useCallback((item) => navigation.navigate('ProfileDetail', { userId: item.userId }), [navigation]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>{t('loadingMatches')}</Text>
      </View>
    );
  }

  const summary = feed?.summary || {};
  const sections = [
    { key: 'dailyTopPicks', title: t('dailyTopPicks'), data: feed?.dailyTopPicks || [], icon: 'star' },
    { key: 'newJoinsThisWeek', title: t('newJoinsThisWeek'), data: feed?.newJoinsThisWeek || [], icon: 'person-add' },
  ];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadFeed(true)} tintColor={colors.primary} />}
    >
      <View style={styles.wrapper}>
        {/* Welcome Header */}
        <View style={styles.welcomeCard}>
          <View style={styles.welcomeLeft}>
            <Text style={styles.welcomeGreeting}>{t('welcomeBack')}</Text>
            <Text style={styles.welcomeSub}>{t('findYourPerfectMatch')}</Text>
          </View>
          <TouchableOpacity style={styles.welcomeBtn} onPress={() => navigation.navigate('Search')}>
            <Ionicons name="search" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>

        {/* Summary Bar */}
        <View style={[styles.summaryBar, shadow]}>
          <TouchableOpacity style={styles.summaryItem} onPress={() => navigation.navigate('ProfileWizard')}>
            <View style={[styles.summaryIcon, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="person" size={16} color={colors.primary} />
            </View>
            <Text style={styles.summaryValue}>{summary.completionPercent ?? 0}%</Text>
            <Text style={styles.summaryLabel}>{t('profileComplete')}</Text>
          </TouchableOpacity>
          <View style={styles.summaryDivider} />
          <TouchableOpacity style={styles.summaryItem} onPress={() => navigation.navigate('Settings')}>
            <View style={[styles.summaryIcon, { backgroundColor: colors.successLight }]}>
              <Ionicons name="shield-checkmark" size={16} color={colors.success} />
            </View>
            <Text style={styles.summaryValue}>{summary.idVerified ? t('verified') : t('verifyNow')}</Text>
            <Text style={styles.summaryLabel}>{t('trustShield')}</Text>
          </TouchableOpacity>
        </View>

        {error ? <OfflineBanner message={error} /> : null}
        {summary.accountStatus === 'UNDER_REVIEW' ? (
          <AccountStateCard state="UNDER_REVIEW" onAction={() => loadFeed(true)} />
        ) : null}
        {summary.accountStatus === 'SUSPENDED' ? (
          <AccountStateCard state="SUSPENDED" onAction={() => navigation.navigate('Settings')} />
        ) : null}

        {sections.map((section) => (
          <View key={section.key} style={styles.section}>
            <View style={styles.sectionHead}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name={section.icon} size={18} color={colors.primary} />
                <Text style={styles.sectionTitle}>{section.title}</Text>
              </View>
              <TouchableOpacity onPress={() => navigation.navigate('Search')}>
                <Text style={styles.seeAll}>{t('seeAll')}</Text>
              </TouchableOpacity>
            </View>
            {section.data.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="people-outline" size={28} color={colors.textMuted} />
                <Text style={styles.emptySection}>{t('noMatchesInSection')}</Text>
              </View>
            ) : (
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                initialNumToRender={4}
                windowSize={5}
                data={section.data}
                keyExtractor={(item) => `${section.key}-${item.userId}`}
                renderItem={({ item }) => (
                  <MatchCard
                    item={item}
                    onOpen={openDetail}
                    onShortlist={handleShortlist}
                    onInterest={handleInterest}
                    onSkip={handleSkip}
                  />
                )}
              />
            )}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  scroll: { padding: 14, paddingBottom: 28 },
  wrapper: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  loadingText: { marginTop: 12, color: colors.textSecondary, fontSize: 14 },
  welcomeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    padding: 18,
    marginBottom: 14,
  },
  welcomeLeft: { flex: 1 },
  welcomeGreeting: { fontSize: 20, fontWeight: '800', color: colors.white },
  welcomeSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  welcomeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  quickBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: radii.lg,
    marginHorizontal: 4,
  },
  quickLabel: { fontSize: 11, fontWeight: '700', color: colors.text, marginTop: 4 },
  summaryBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  summaryValue: { fontSize: 14, fontWeight: '800', color: colors.primary },
  summaryLabel: { fontSize: 10, color: colors.textSecondary, marginTop: 2 },
  summaryDivider: { width: 1, backgroundColor: colors.border },
  section: { marginBottom: 18 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginLeft: 6 },
  seeAll: { fontSize: 13, fontWeight: '700', color: colors.primary },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptySection: { fontSize: 13, color: colors.textMuted, marginTop: 8, fontStyle: 'italic' },
  matchCard: {
    width: 220,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 12,
  },
  photoBox: { height: 140, backgroundColor: colors.primaryLight, position: 'relative' },
  photoImg: { width: '100%', height: '100%' },
  photoPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  lockedText: { fontSize: 11, color: colors.primary, marginTop: 4, fontWeight: '600' },
  scoreBadge: {
    position: 'absolute',
    left: 8,
    top: 8,
    backgroundColor: 'rgba(17,24,39,0.75)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  scoreText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  onlineDot: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
  },
  cardBody: { padding: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 15, fontWeight: '700', color: colors.text, flex: 1, marginRight: 6 },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  subMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  interestBtn: {
    flex: 1,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  interestSent: { backgroundColor: colors.success },
  interestText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  errorText: {
    color: colors.danger,
    backgroundColor: colors.dangerLight,
    padding: 10,
    borderRadius: radii.sm,
    fontSize: 12,
    marginBottom: 12,
  },
});

export default HomeScreen;