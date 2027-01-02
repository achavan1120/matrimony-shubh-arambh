import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { profileService } from '../services/profile';
import { authService } from '../services/auth';
import { chatService } from '../services/chat';
import { colors, radii, maxContentWidth } from '../theme';
import { useI18n } from '../i18n';
import { useToast } from '../components/ToastProvider';

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Today';
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function receiptIcon(status) {
  if (status === 'READ') return { name: 'checkmark-done', color: '#93c5fd' };
  if (status === 'DELIVERED') return { name: 'checkmark-done', color: 'rgba(255,255,255,0.6)' };
  return { name: 'checkmark', color: 'rgba(255,255,255,0.6)' };
}

function ChatBubble({ item, isMe, currentUserId }) {
  const time = formatTime(item.sentAt);
  const receipt = isMe ? receiptIcon(item.status || (item.read ? 'READ' : 'SENT')) : null;
  return (
    <View style={[styles.bubbleWrap, isMe ? styles.bubbleWrapMe : styles.bubbleWrapOther]}>
      {item.senderLabel && !isMe ? (
        <Text style={styles.senderLabel}>{item.senderLabel}</Text>
      ) : null}
      <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
        <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextOther]}>
          {item.content}
        </Text>
        <View style={styles.metaRow}>
          {time ? (
            <Text style={[styles.timeText, isMe ? styles.timeMe : styles.timeOther]}>{time}</Text>
          ) : null}
          {receipt ? (
            <Ionicons name={receipt.name} size={13} color={receipt.color} style={{ marginLeft: 3 }} />
          ) : null}
        </View>
      </View>
    </View>
  );
}

function ChatScreen({ route }) {
  const { t } = useI18n();
  const { showSuccess, showError } = useToast();
  const { roomId, otherUserId, otherName, otherOnline: initialOnline } = route.params;
  const listRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [otherOnline, setOtherOnline] = useState(Boolean(initialOnline));
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const appendUnique = useCallback((msg) => {
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === msg.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], ...msg };
        return next;
      }
      return [...prev, msg];
    });
  }, []);

  const loadMessages = useCallback(async () => {
    setError('');
    try {
      const [userId, data] = await Promise.all([
        authService.getCurrentUserId(),
        profileService.getMessages(roomId),
      ]);
      setCurrentUserId(userId);
      setMessages(data || []);
    } catch (e) {
      setError(e.response?.data?.message || e.message || t('failedToLoadMessages'));
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    let active = true;
    loadMessages();
    (async () => {
      const token = (await AsyncStorage.getItem('jwt_token')) || null;
      const myId = await authService.getCurrentUserId();
      if (active && token) {
        chatService.connect(
          token,
          (msg) => {
            if (Number(msg.chatRoomId) === Number(roomId)) {
              appendUnique(msg);
              if (myId != null && msg.senderId !== myId) {
                chatService.sendReadReceipt(roomId);
              }
            }
          },
          {
            onReceipt: (event) => {
              if (Number(event.chatRoomId) !== Number(roomId)) return;
              setMessages((prev) =>
                prev.map((m) => {
                  if (myId != null && m.senderId === myId) {
                    if (event.status === 'READ') {
                      return { ...m, status: 'READ', read: true };
                    }
                    if (event.status === 'DELIVERED' && m.status === 'SENT') {
                      return { ...m, status: 'DELIVERED' };
                    }
                  }
                  return m;
                })
              );
            },
            onPresence: (event) => {
              if (Number(event.userId) === Number(otherUserId)) {
                setOtherOnline(Boolean(event.online));
              }
            },
          }
        );
      }
    })();
    return () => {
      active = false;
      chatService.disconnect();
    };
  }, [roomId, otherUserId, loadMessages, appendUnique]);

  const sendMessage = async () => {
    const content = input.trim();
    if (!content || sending) return;
    setSending(true);
    setError('');
    setStatus('');
    try {
      const saved = await profileService.sendMessage(roomId, content);
      if (saved) appendUnique(saved);
      setInput('');
    } catch (e) {
      setError(e.response?.data?.message || e.message || t('failedToSendMessage'));
    } finally {
      setSending(false);
    }
  };

  const confirmChatAction = (title, message) =>
    new Promise((resolve) => {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        resolve(window.confirm(`${title}\n\n${message}`));
        return;
      }
      resolve(true);
    });

  const handleBlock = async () => {
    if (!otherUserId) return;
    const ok = await confirmChatAction('Block User', 'Are you sure you want to block this user? You will no longer receive messages from them.');
    if (!ok) return;
    setError('');
    setStatus('');
    try {
      await profileService.blockUser(otherUserId);
      setStatus(t('userBlocked'));
      showSuccess(t('userBlocked'));
    } catch (e) {
      const msg = e.response?.data?.message || e.message || t('failedToBlockUser');
      setError(msg);
      showError(msg);
    }
  };

  const handleUnblock = async () => {
    if (!otherUserId) return;
    setError('');
    setStatus('');
    try {
      await profileService.unblockUser(otherUserId);
      setStatus(t('userUnblocked'));
      showSuccess(t('userUnblocked'));
      await loadMessages();
    } catch (e) {
      const msg = e.response?.data?.message || e.message || t('failedToUnblockUser');
      setError(msg);
      showError(msg);
    }
  };

  const handleReport = async () => {
    const ok = await confirmChatAction('Report Conversation', 'Report this conversation to our safety team for review?');
    if (!ok) return;
    setError('');
    setStatus('');
    try {
      await profileService.reportRoom(roomId, 'Reported inappropriate behavior via chat');
      setStatus(t('reported'));
      showSuccess('Conversation reported to our safety team.');
    } catch (e) {
      const msg = e.response?.data?.message || e.message || t('failedToReportUser');
      setError(msg);
      showError(msg);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const initials = otherName ? otherName[0].toUpperCase() : '?';

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={styles.wrapper}>
        {/* Chat Header */}
        <View style={styles.chatHeader}>
          <View style={styles.headerLeft}>
            <View style={styles.headerAvatar}>
              <Text style={styles.headerAvatarText}>{initials}</Text>
              {otherOnline ? <View style={styles.headerOnlineDot} /> : null}
            </View>
            <View>
              <Text style={styles.headerName} numberOfLines={1}>{otherName || 'Member'}</Text>
              <Text style={[styles.headerStatus, otherOnline && { color: colors.success }]}>
                {otherOnline ? t('online') : t('offline')}
              </Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.headerBtn} onPress={handleReport} activeOpacity={0.7}>
              <Ionicons name="flag-outline" size={18} color={colors.accent} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerBtn} onPress={handleBlock} activeOpacity={0.7}>
              <Ionicons name="ban-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerBtn} onPress={handleUnblock} activeOpacity={0.7}>
              <Ionicons name="checkmark-circle-outline" size={18} color={colors.info} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Safety Banner */}
        <View style={styles.safetyBanner}>
          <Ionicons name="shield-outline" size={13} color={colors.accent} />
          <Text style={styles.safetyText}>{t('safetyTip')}</Text>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={15} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
        {status ? (
          <View style={styles.statusBanner}>
            <Ionicons name="checkmark-circle" size={15} color={colors.success} />
            <Text style={styles.statusText}>{status}</Text>
          </View>
        ) : null}

        {/* Messages */}
        <FlatList
          ref={listRef}
          style={{ flex: 1, minHeight: 0 }}
          data={messages}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={messages.length === 0 ? styles.emptyList : styles.listContent}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => listRef.current?.scrollToEnd?.({ animated: true })}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="chatbubble-ellipses-outline" size={40} color={colors.textMuted} />
              <Text style={styles.emptyText}>{t('sayHelloToBreakTheIce')}</Text>
              <View style={styles.icebreakerRow}>
                {['Hi! Loved your profile.', 'What do you enjoy doing on weekends?', 'Would love to connect & talk further.'].map((prompt) => (
                  <TouchableOpacity key={prompt} style={styles.iceChip} onPress={() => setInput(prompt)} activeOpacity={0.8}>
                    <Text style={styles.iceText} numberOfLines={1}>{prompt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const isMe = currentUserId != null && item.senderId === currentUserId;
            return <ChatBubble item={item} isMe={isMe} currentUserId={currentUserId} />;
          }}
        />

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder={t('writeAMessage')}
            placeholderTextColor={colors.textMuted}
            onSubmitEditing={sendMessage}
            blurOnSubmit={true}
            returnKeyType="send"
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || sending) && styles.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!input.trim() || sending}
            activeOpacity={0.85}
          >
            {sending ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Ionicons name="send" size={18} color={colors.white} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  wrapper: { flex: 1, minHeight: 0, width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  headerAvatarText: { color: colors.primary, fontWeight: '800', fontSize: 14 },
  headerOnlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
  },
  headerName: { fontSize: 15, fontWeight: '700', color: colors.text },
  headerStatus: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  headerActions: { flexDirection: 'row' },
  headerBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  safetyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accentLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  safetyText: { fontSize: 11, color: colors.accent, marginLeft: 6, flex: 1 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  errorText: { color: colors.danger, fontSize: 12, marginLeft: 6, flex: 1 },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  statusText: { color: colors.success, fontSize: 12, marginLeft: 6, flex: 1 },
  listContent: { padding: 14, paddingBottom: 10 },
  emptyList: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyWrap: { alignItems: 'center', padding: 24 },
  emptyText: { color: colors.textMuted, fontSize: 14, marginTop: 8, textAlign: 'center' },
  bubbleWrap: { marginBottom: 8 },
  bubbleWrapMe: { alignItems: 'flex-end' },
  bubbleWrapOther: { alignItems: 'flex-start' },
  senderLabel: { fontSize: 10, fontWeight: '700', color: colors.primary, marginBottom: 2, marginLeft: 4 },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radii.lg,
  },
  bubbleMe: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTextMe: { color: colors.white },
  bubbleTextOther: { color: colors.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4 },
  timeText: { fontSize: 10 },
  timeMe: { color: 'rgba(255,255,255,0.7)' },
  timeOther: { color: colors.textMuted },
  icebreakerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 12,
  },
  iceChip: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    margin: 4,
  },
  iceText: { fontSize: 11, color: colors.primary, fontWeight: '600' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: colors.background,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 8,
    color: colors.text,
    marginRight: 8,
    fontSize: 14,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.45 },
});

export default ChatScreen;