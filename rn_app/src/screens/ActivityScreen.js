import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { matrimonyService } from '../services/matrimony';
import { profileService } from '../services/profile';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';
import { useToast } from '../components/ToastProvider';

const TABS = [
  { key: 'received', label: 'received', icon: 'mail-unread-outline' },
  { key: 'accepted', label: 'accepted', icon: 'checkmark-circle-outline' },
  { key: 'sent', label: 'sent', icon: 'paper-plane-outline' },
  { key: 'shortlisted', label: 'shortlisted', icon: 'bookmark-outline' },
  { key: 'visitors', label: 'visitors', icon: 'eye-outline' },
  { key: 'photoRequests', label: 'photoRequests', icon: 'camera-outline' },
];

function ActivityScreen({ navigation }) {
  const { t } = useI18n();
  const { showSuccess, showError } = useToast();
  const [hub, setHub] = useState(null);
  const [tab, setTab] = useState('received');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const data = await matrimonyService.getActivityHub();
      setHub(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const unsub = navigation?.addListener?.('focus', () => load(false));
    return unsub;
  }, [navigation, load]);

  const respond = async (requestId, accept) => {
    try {
      if (accept) await profileService.acceptConnection(requestId);
      else await profileService.rejectConnection(requestId);
      showSuccess(accept ? 'Interest accepted!' : 'Interest declined.');
      await load();
    } catch (e) {
      showError(e.response?.data?.message || e.message || 'Action failed.');
    }
  };

  const respondPhoto = async (requestId, approve) => {
    try {
      await matrimonyService.respondPhotoAccess(requestId, approve);
      showSuccess(approve ? 'Photo access approved.' : 'Photo access rejected.');
      await load();
    } catch (e) {
      showError(e.response?.data?.message || e.message || 'Action failed.');
    }
  };

  const openChat = async (userId, existingRoomId, name) => {
    const roomId = existingRoomId || (await profileService.createRoom(userId)).id;
    navigation.navigate('Chat', { roomId, otherUserId: userId, otherName: name });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>{t('loadingActivity')}</Text>
      </View>
    );
  }

  const list = hub?.[tab] || [];
  const activeTab = TABS.find((t) => t.key === tab);

  return (
    <View style={styles.screen}>
      <View style={styles.wrapper}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('activity')}</Text>
          <Text style={styles.headerSub}>{t('activityHub')}</Text>
        </View>

        {/* Tab Bar (Horizontal Scroll) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll} contentContainerStyle={styles.tabRow}>
          {TABS.map((tabItem) => {
            const count = (hub?.[tabItem.key] || []).length;
            const isActive = tab === tabItem.key;
            return (
              <TouchableOpacity
                key={tabItem.key}
                style={[styles.tabChip, isActive && styles.tabChipActive]}
                onPress={() => setTab(tabItem.key)}
                activeOpacity={0.8}
              >
                <Ionicons name={tabItem.icon} size={16} color={isActive ? colors.white : colors.textSecondary} />
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{t(tabItem.label)}</Text>
                {count > 0 ? (
                  <View style={[styles.countBadge, isActive && styles.countBadgeActive]}>
                    <Text style={[styles.countText, isActive && { color: colors.primary }]}>{count}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Upgrade Banner for locked visitors */}
        {tab === 'visitors' && hub?.visitorsLockedCount > 0 ? (
          <TouchableOpacity style={styles.upgradeBanner} onPress={() => navigation.navigate('MembershipPlans')}>
            <Ionicons name="lock-closed" size={16} color={colors.accent} />
            <Text style={styles.upgradeText}>
              {t('moreVisitorsHiddenUpgrade', { count: hub.visitorsLockedCount })}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.accent} />
          </TouchableOpacity>
        ) : null}

        {/* List */}
        <FlatList
          style={{ flex: 1, minHeight: 0 }}
          data={list}
          keyExtractor={(item, i) => `${tab}-${item.user_id || item.USER_ID || i}`}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name={activeTab?.icon || 'inbox-outline'} size={48} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>{t('noItemsInTab', { tab: t(tab) })}</Text>
              <Text style={styles.emptySub}>{t('checkBackLater')}</Text>
            </View>
          }
          renderItem={({ item }) => {
            const uid = item.user_id ?? item.USER_ID;
            const reqId = item.request_id ?? item.REQUEST_ID;
            const name = item.full_name ?? item.FULL_NAME ?? 'Member';
            const rawStatus = item.status ?? item.STATUS;
            const status = rawStatus
              ? String(rawStatus).toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
              : null;
            const city = item.city ?? item.CITY;
            const roomId = item.chat_room_id ?? item.CHAT_ROOM_ID;
            const viewed = item.viewed ?? item.VIEWED;
            const note = item.private_note ?? item.PRIVATE_NOTE;
            return (
              <View style={[styles.card, shadow]}>
                <TouchableOpacity style={styles.cardHeader} onPress={() => navigation.navigate('ProfileDetail', { userId: uid })} activeOpacity={0.8}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{(name || 'M')[0].toUpperCase()}</Text>
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.name} numberOfLines={1}>{name}</Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {[city, status, viewed ? t('viewed') : null].filter(Boolean).join(' • ') || 'Member'}
                    </Text>
                    {note ? <Text style={styles.note}>{t('note')}: {note}</Text> : null}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </TouchableOpacity>

                {tab === 'received' ? (
                  <View style={styles.btnRow}>
                    <TouchableOpacity style={styles.acceptBtn} onPress={() => respond(reqId, true)} activeOpacity={0.85}>
                      <Ionicons name="checkmark" size={16} color={colors.white} />
                      <Text style={styles.acceptText}>{t('accept')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.declineBtn} onPress={() => respond(reqId, false)} activeOpacity={0.85}>
                      <Ionicons name="close" size={16} color={colors.danger} />
                      <Text style={styles.declineText}>{t('decline')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {tab === 'accepted' ? (
                  <TouchableOpacity style={styles.chatBtn} onPress={() => openChat(uid, roomId, name)} activeOpacity={0.85}>
                    <Ionicons name="chatbubble" size={16} color={colors.white} />
                    <Text style={styles.acceptText}>{t('openChat')}</Text>
                  </TouchableOpacity>
                ) : null}

                {tab === 'photoRequests' ? (
                  <View>
                    <Text style={styles.meta}>
                      {t('status')}: {item.status}
                    </Text>
                    {item.status === 'PENDING' ? (
                      <View style={styles.btnRow}>
                        <TouchableOpacity style={styles.acceptBtn} onPress={() => respondPhoto(item.id, true)} activeOpacity={0.85}>
                          <Ionicons name="checkmark" size={16} color={colors.white} />
                          <Text style={styles.acceptText}>{t('approvePhoto')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.declineBtn} onPress={() => respondPhoto(item.id, false)} activeOpacity={0.85}>
                          <Ionicons name="close" size={16} color={colors.danger} />
                          <Text style={styles.declineText}>{t('reject')}</Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  wrapper: { flex: 1, minHeight: 0, width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', padding: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: colors.textSecondary, fontSize: 14 },
  header: { marginBottom: 12 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  headerSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  tabScroll: { marginBottom: 12 },
  tabRow: { flexDirection: 'row', alignItems: 'center' },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    marginRight: 8,
  },
  tabChipActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginLeft: 4 },
  tabTextActive: { color: colors.white },
  countBadge: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  countBadgeActive: { backgroundColor: colors.white },
  countText: { fontSize: 10, fontWeight: '700', color: colors.white },
  upgradeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accentLight,
    padding: 12,
    borderRadius: radii.md,
    marginBottom: 10,
  },
  upgradeText: { flex: 1, color: colors.accent, fontWeight: '700', fontSize: 12, marginLeft: 8 },
  listContent: { paddingBottom: 20 },
  emptyWrap: { alignItems: 'center', paddingVertical: 40 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 12 },
  emptySub: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: { fontSize: 16, fontWeight: '800', color: colors.primary },
  cardInfo: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  note: { fontSize: 12, color: colors.primary, marginTop: 4, fontStyle: 'italic' },
  btnRow: { flexDirection: 'row', marginTop: 12 },
  acceptBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.success,
    paddingVertical: 9,
    borderRadius: radii.md,
    marginRight: 8,
  },
  declineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerLight,
    paddingVertical: 9,
    borderRadius: radii.md,
  },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 9,
    borderRadius: radii.md,
    marginTop: 12,
  },
  acceptText: { color: colors.white, fontWeight: '700', fontSize: 13, marginLeft: 4 },
  declineText: { color: colors.danger, fontWeight: '700', fontSize: 13, marginLeft: 4 },
});

export default ActivityScreen;