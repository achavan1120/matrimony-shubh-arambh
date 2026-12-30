import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { profileService } from '../services/profile';
import { authService } from '../services/auth';
import { chatService } from '../services/chat';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';

function getInitials(name) {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

function formatPreviewTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function RoomsScreen({ navigation }) {
  const { t } = useI18n();
  const [contacts, setContacts] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadContacts = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError('');
    try {
      const [userId, data] = await Promise.all([
        authService.getCurrentUserId(),
        profileService.getContacts(false),
      ]);
      setCurrentUserId(userId);
      setContacts(data || []);
    } catch (e) {
      setError(e.response?.data?.message || e.message || t('failedToLoadContacts'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadContacts();
    const unsubscribe = navigation?.addListener?.('focus', () => loadContacts(false));

    (async () => {
      const token = (await AsyncStorage.getItem('jwt_token')) || null;
      if (active && token) {
        chatService.connect(
          token,
          (msg) => {
            setContacts((prev) =>
              prev.map((c) =>
                Number(c.chatRoomId) === Number(msg.chatRoomId)
                  ? {
                      ...c,
                      lastMessage: msg.content,
                      lastMessageAt: msg.sentAt,
                      lastMessageSenderId: msg.senderId,
                      lastMessageStatus: msg.status,
                      unreadCount:
                        currentUserId != null && msg.senderId !== currentUserId
                          ? (c.unreadCount || 0) + 1
                          : c.unreadCount,
                    }
                  : c
              )
            );
          },
          {
            onPresence: (event) => {
              setContacts((prev) =>
                prev.map((c) =>
                  Number(c.userId) === Number(event.userId)
                    ? { ...c, online: Boolean(event.online) }
                    : c
                )
              );
            },
          }
        );
      }
    })();

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [navigation, loadContacts, currentUserId]);

  const openChatWith = async (contact) => {
    setError('');
    try {
      const roomId = contact.chatRoomId
        ? contact.chatRoomId
        : (await profileService.createRoom(contact.userId)).id;
      navigation.navigate('Chat', {
        roomId,
        otherUserId: contact.userId,
        otherName: contact.fullName,
        otherOnline: contact.online,
      });
    } catch (e) {
      setError(e.response?.data?.message || e.message || t('couldNotOpenChat'));
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.wrapper}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.heading}>{t('matchesAndChats')}</Text>
            <Text style={styles.subheading}>
              {contacts.length === 0
                ? t('noProfilesAvailableYet')
                : `${contacts.length} ${contacts.length === 1 ? t('profile') : t('profiles')}`}
              {currentUserId != null ? `  •  ${t('yourId', { id: currentUserId })}` : ''}
            </Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <FlatList
          data={contacts}
          keyExtractor={(item) => String(item.userId)}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadContacts(true)}
              tintColor={colors.primary}
            />
          }
          contentContainerStyle={contacts.length === 0 ? styles.emptyContainer : styles.listContent}
          ListEmptyComponent={
            <View style={[styles.emptyCard, shadow]}>
              <View style={styles.emptyIcon}>
                <Ionicons name="people-outline" size={32} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>{t('noContactsYet')}</Text>
              <Text style={styles.emptyText}>
                {t('registerAnotherAccount')}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const time = formatPreviewTime(item.lastMessageAt);
            const hasUnread = item.unreadCount > 0;
            return (
              <TouchableOpacity
                style={[styles.contactCard, shadow]}
                onPress={() => openChatWith(item)}
                activeOpacity={0.8}
              >
                <View style={styles.avatarWrap}>
                  {item.photoUrl ? (
                    <Image source={{ uri: item.photoUrl }} style={styles.avatarImg} />
                  ) : (
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{getInitials(item.fullName)}</Text>
                    </View>
                  )}
                  <View
                    style={[
                      styles.presenceDot,
                      item.online ? styles.presenceOnline : styles.presenceOffline,
                    ]}
                  />
                </View>

                <View style={styles.contactBody}>
                  <View style={styles.topLine}>
                    <Text style={styles.contactName} numberOfLines={1}>
                      {item.fullName}
                    </Text>
                    {time ? <Text style={styles.timeText}>{time}</Text> : null}
                  </View>

                  <View style={styles.bottomLine}>
                    <Text style={styles.previewText} numberOfLines={1}>
                      {item.blocked
                        ? t('blockedConversation')
                        : item.lastMessage
                        ? item.lastMessage
                        : `Member #${item.userId}  •  ${t('tapToSayHello')}`}
                    </Text>
                    {hasUnread ? (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadText}>{item.unreadCount}</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.tagRow}>
                    <Text style={styles.metaTag}>
                      {item.online ? t('online') : t('offline')}
                    </Text>
                    {item.connectionStatus ? (
                      <Text style={[styles.metaTag, styles.connTag]}>
                        {item.connectionStatus}
                      </Text>
                    ) : null}
                    {item.reported ? (
                      <Text style={[styles.metaTag, styles.reportedTag]}>{t('reported')}</Text>
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  wrapper: { flex: 1, width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  heading: { fontSize: 22, fontWeight: '800', color: colors.text },
  subheading: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  errorText: { color: colors.danger, fontSize: 13, marginLeft: 8, flex: 1 },
  listContent: { paddingBottom: 20 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center', paddingBottom: 40 },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 6 },
  emptyText: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', lineHeight: 19, maxWidth: 300 },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: radii.md,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarWrap: { position: 'relative', marginRight: 12 },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImg: { width: 50, height: 50, borderRadius: 25 },
  avatarText: { color: colors.primary, fontWeight: '800', fontSize: 16 },
  presenceDot: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  presenceOnline: { backgroundColor: colors.success },
  presenceOffline: { backgroundColor: colors.textMuted },
  contactBody: { flex: 1 },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  contactName: { fontSize: 15, fontWeight: '700', color: colors.text, flex: 1, marginRight: 8 },
  timeText: { fontSize: 11, color: colors.textMuted },
  bottomLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 },
  previewText: { fontSize: 13, color: colors.textSecondary, flex: 1, marginRight: 8 },
  unreadBadge: {
    backgroundColor: colors.primary,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  metaTag: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    marginRight: 6,
  },
  connTag: { color: colors.success, backgroundColor: colors.successLight },
  reportedTag: { color: colors.danger, backgroundColor: colors.dangerLight },
});
