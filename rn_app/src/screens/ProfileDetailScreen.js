import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { matrimonyService } from '../services/matrimony';
import { profileService } from '../services/profile';
import { authService } from '../services/auth';
import { exportBiodataPdf } from '../utils/biodataPdf';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { resolveMediaUrl } from '../config';
import { useI18n } from '../i18n';
import { useToast } from '../components/ToastProvider';

const TABS = ['about', 'family', 'career', 'horoscope'];

export default function ProfileDetailScreen({ route, navigation }) {
  const { userId } = route.params;
  const { t } = useI18n();
  const { showSuccess, showError, showInfo } = useToast();
  const [detail, setDetail] = useState(null);
  const [tab, setTab] = useState('about');
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [showRevealConfirm, setShowRevealConfirm] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [activePhotoUrl, setActivePhotoUrl] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, myId] = await Promise.all([
        matrimonyService.getProfileDetail(userId),
        authService.getCurrentUserId(),
      ]);
      setDetail(data);
      setActivePhotoUrl(data?.photoUrl || data?.photos?.[0]?.photoUrl || null);
      setCurrentUserId(myId);
    } catch (e) {
      setError(e.response?.data?.message || e.message || t('failedToLoadProfile'));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const isSelf =
    route.params?.isSelf === true ||
    (currentUserId != null &&
      String(currentUserId) === String(detail?.userId ?? userId));

  useEffect(() => {
    load();
  }, [load]);

  const sendInterest = async () => {
    if (isSelf || detail?.connectionStatus === 'PENDING' || detail?.connectionStatus === 'ACCEPTED') return;
    try {
      const res = await profileService.sendConnectionRequest(userId);
      setDetail((prev) => (prev ? { ...prev, connectionStatus: res?.status || 'PENDING' } : prev));
      setStatus(t('interestSent'));
      showSuccess(t('interestSent'));
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      setError(msg);
      showError(msg);
    }
  };

  const openChat = async () => {
    if (isSelf) return;
    try {
      const room = await profileService.createRoom(userId);
      navigation.navigate('Chat', {
        roomId: room.id,
        otherUserId: userId,
        otherName: detail?.displayName,
        otherOnline: detail?.online,
      });
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      setError(msg);
      showError(msg);
    }
  };

  const requestPhoto = async () => {
    if (isSelf) return;
    try {
      await matrimonyService.requestPhotoAccess(userId);
      setStatus(t('photoAccessRequestSent'));
      showSuccess(t('photoAccessRequestSent'));
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      setError(msg);
      showError(msg);
    }
  };

  const toggleShortlist = async () => {
    if (isSelf) return;
    try {
      const res = await matrimonyService.toggleShortlist(userId);
      setDetail((prev) => ({ ...prev, shortlisted: res.shortlisted }));
      const msg = res.shortlisted ? t('addedToShortlist') : t('removedFromShortlist');
      setStatus(msg);
      showSuccess(msg);
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      setError(msg);
      showError(msg);
    }
  };

  const hideUser = async () => {
    if (isSelf) return;
    try {
      await matrimonyService.hideProfile(userId);
      showInfo('Profile hidden.');
      navigation.goBack();
    } catch (e) {
      showError(e.response?.data?.message || e.message);
    }
  };

  const blockUser = async () => {
    if (isSelf) return;
    try {
      await profileService.blockUser(userId);
      setStatus(t('userBlocked'));
      showSuccess(t('userBlocked'));
    } catch (e) {
      showError(e.response?.data?.message || e.message);
    }
  };

  const confirmRevealContact = async () => {
    if (isSelf) return;
    setShowRevealConfirm(false);
    setError('');
    try {
      const res = await matrimonyService.revealContact(userId);
      setDetail((prev) => ({ ...prev, phone: res.phone, contactLocked: false }));
      const msg = t('contactRevealed', { phone: res.phone, remaining: res.creditsRemaining, total: res.creditsTotal });
      setStatus(msg);
      showSuccess(msg);
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      setError(msg);
      showError(msg);
    }
  };

  const handleExportBiodata = async () => {
    setError('');
    try {
      const res = await matrimonyService.generateBiodata(userId, !isSelf);
      const exportResult = await exportBiodataPdf(detail, res);
      const msg = exportResult.downloaded
        ? `Biodata PDF downloaded: ${exportResult.fileName}`
        : t('biodataReady', { file: exportResult.fileName });
      setStatus(msg);
      showSuccess(msg);
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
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

  if (!detail) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || t('profileNotFound')}</Text>
      </View>
    );
  }

  const formatEnum = (val) => {
    if (!val) return '';
    return String(val)
      .trim()
      .toLowerCase()
      .split('_')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  const rowsByTab = {
    about: [
      ['maritalStatus', formatEnum(detail.maritalStatus)],
      ['motherTongue', detail.motherTongue],
      ['religionCaste', [detail.religion, detail.casteNoBar ? t('casteNoBar') : detail.caste].filter(Boolean).join(' • ')],
      ['dietSmokingDrinking', [formatEnum(detail.diet), formatEnum(detail.smoking), formatEnum(detail.drinking)].filter(Boolean).join(' • ')],
      ['hobbies', detail.hobbies],
      ['bio', detail.bio],
    ],
    family: [
      ['familyType', formatEnum(detail.familyType)],
      ['familyValues', formatEnum(detail.familyValues)],
      ["fathersOccupation", detail.fatherOccupation],
      ["mothersOccupation", detail.motherOccupation],
      ['siblings', `Brothers: ${detail.brothersCount ?? 0} (${detail.brothersMarried ?? 0} married) • Sisters: ${detail.sistersCount ?? 0} (${detail.sistersMarried ?? 0} married)`],
      ['ancestralOrigin', detail.ancestralOrigin],
    ],
    career: [
      ['education', detail.education],
      ['college', detail.college],
      ['employmentType', formatEnum(detail.employmentType)],
      ['occupation', detail.occupation],
      ['annualIncome', detail.annualIncomeLabel],
      ['location', [detail.city, detail.state, detail.country].filter(Boolean).join(', ')],
    ],
    horoscope: [
      ['timeOfBirth', detail.birthTime],
      ['placeOfBirth', detail.birthPlace],
      ['manglikStatus', formatEnum(detail.manglik)],
      ['gotra', detail.gotra],
    ],
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={true}
      >
        <View style={styles.wrapper}>
          <View style={[styles.hero, shadow]}>
            {(activePhotoUrl || detail.photoUrl) && !detail.photoLocked ? (
              <Image source={{ uri: resolveMediaUrl(activePhotoUrl || detail.photoUrl) }} style={styles.photo} />
            ) : (
              <View style={styles.photoLockedBox}>
                <Ionicons name="lock-closed" size={38} color={colors.primary} />
                <Text style={styles.lockLabel}>{t('photosArePrivate')}</Text>
                {detail.photoLocked && !isSelf ? (
                  <TouchableOpacity style={styles.reqPhotoBtn} onPress={requestPhoto}>
                    <Text style={styles.reqPhotoText}>{t('requestPhoto')}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            )}
            {!detail.photoLocked && Array.isArray(detail.photos) && detail.photos.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryStrip}
              >
                {detail.photos.map((photo) => {
                  const selected = (activePhotoUrl || detail.photoUrl) === photo.photoUrl;
                  return (
                    <TouchableOpacity
                      key={photo.id ?? photo.photoUrl}
                      onPress={() => setActivePhotoUrl(photo.photoUrl)}
                      style={[styles.galleryThumbWrap, selected && styles.galleryThumbSelected]}
                      activeOpacity={0.85}
                    >
                      <Image source={{ uri: resolveMediaUrl(photo.photoUrl) }} style={styles.galleryThumb} />
                      {photo.primaryPhoto ? (
                        <View style={styles.galleryPrimaryDot} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : null}
            <View style={styles.heroMeta}>
              <Text style={styles.name}>{detail.displayName}</Text>
              <Text style={styles.sub}>
                {[detail.age ? `${detail.age} yrs` : null, detail.heightCm ? `${detail.heightCm} cm` : null, detail.city]
                  .filter(Boolean)
                  .join(' • ')}
              </Text>
              <View style={styles.badges}>
                <Text style={styles.badgePrimary}>{detail.matchScore}% Match</Text>
                {detail.idVerified ? <Text style={styles.badgeVerified}>{t('govtIdVerified')}</Text> : null}
                {detail.selfieVerified ? <Text style={styles.badgeVerified}>{t('selfieVerified')}</Text> : null}
                {detail.careerVerified ? <Text style={styles.badgeVerified}>{t('careerVerified')}</Text> : null}
              </View>
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          {status ? <Text style={styles.statusText}>{status}</Text> : null}

          <View style={[styles.card, shadow]}>
            <Text style={styles.cardTitle}>{t('compatibilityBreakdown')}</Text>
            {(detail.compatibilityBreakdown || []).map((item) => (
              <View key={item.criterion} style={styles.compatRow}>
                <Ionicons
                  name={item.matched ? 'checkmark-circle' : 'close-circle'}
                  size={16}
                  color={item.matched ? colors.success : colors.danger}
                />
                <Text style={styles.compatLabel}>{item.criterion}</Text>
                <Text style={styles.compatVal}>{item.actual}</Text>
              </View>
            ))}
          </View>

          <View style={styles.tabs}>
            {TABS.map((tabItem) => (
              <TouchableOpacity
                key={tabItem}
                style={[styles.tab, tab === tabItem && styles.tabActive]}
                onPress={() => setTab(tabItem)}
              >
                <Text style={[styles.tabText, tab === tabItem && styles.tabTextActive]}>{t(tabItem)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.card, shadow]}>
            {rowsByTab[tab].map(([labelKey, val], idx, arr) => {
              const isBio = labelKey === 'bio';
              const isLast = idx === arr.length - 1;
              if (isBio) {
                return (
                  <View key={labelKey} style={[styles.infoRowStacked, isLast && { borderBottomWidth: 0, paddingBottom: 0 }]}>
                    <Text style={styles.infoLabel}>{t(labelKey)}</Text>
                    <Text style={styles.bioVal}>{val || t('notSpecified')}</Text>
                  </View>
                );
              }
              return (
                <View key={labelKey} style={[styles.infoRow, isLast && { borderBottomWidth: 0, paddingBottom: 0 }]}>
                  <Text style={styles.infoLabel}>{t(labelKey)}</Text>
                  <Text style={styles.infoVal}>{val || t('notSpecified')}</Text>
                </View>
              );
            })}
          </View>

          <View style={[styles.card, shadow]}>
            <Text style={styles.cardTitle}>{t('moreActions')}</Text>
            <View style={styles.menuRow}>
              {!isSelf ? (
                <>
                  <TouchableOpacity style={styles.menuChip} onPress={toggleShortlist}>
                    <Text style={styles.menuText}>{detail.shortlisted ? t('shortlisted') : t('shortlist')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.menuChip} onPress={hideUser}>
                    <Text style={styles.menuText}>{t('hideProfile')}</Text>
                  </TouchableOpacity>
                </>
              ) : null}
              <TouchableOpacity style={styles.menuChip} onPress={handleExportBiodata}>
                <Text style={styles.menuText}>{t('exportBiodataPdf')}</Text>
              </TouchableOpacity>
              {!isSelf ? (
                <TouchableOpacity style={styles.menuChipDanger} onPress={blockUser}>
                  <Text style={styles.menuTextDanger}>{t('blockUser')}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {showRevealConfirm && !isSelf ? (
            <View style={[styles.card, shadow, { borderColor: colors.accent }]}>
              <Text style={styles.cardTitle}>{t('confirmContactReveal')}</Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 10 }}>
                Viewing this phone number will deduct 1 Contact View credit from your membership quota.
              </Text>
              <View style={styles.menuRow}>
                <TouchableOpacity style={styles.barBtnPrimary} onPress={confirmRevealContact}>
                  <Text style={styles.barBtnText}>{t('useOneCreditAndReveal')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.barBtnSecondary} onPress={() => setShowRevealConfirm(false)}>
                  <Text style={styles.barBtnTextSec}>{t('cancel')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {!isSelf ? (
        <View style={styles.stickyBar}>
          <TouchableOpacity
            style={[
              styles.barBtnPrimary,
              detail.connectionStatus === 'PENDING' && styles.barBtnPending,
              detail.connectionStatus === 'ACCEPTED' && styles.barBtnAccepted,
            ]}
            onPress={sendInterest}
            disabled={detail.connectionStatus === 'PENDING' || detail.connectionStatus === 'ACCEPTED'}
          >
            <Text style={styles.barBtnText}>
              {detail.connectionStatus === 'ACCEPTED'
                ? t('matched')
                : detail.connectionStatus === 'PENDING'
                ? 'Pending'
                : t('sendInterest')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.barBtnSecondary} onPress={openChat}>
            <Text style={styles.barBtnTextSec}>{t('chat')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.barBtnSecondary}
            onPress={() => {
              if (detail.viewerHasProfile === false) {
                const msg = 'Please create your profile to view contact details.';
                setError(msg);
                showError(msg);
                return;
              }
              if (detail.contactLocked) {
                setShowRevealConfirm(true);
              } else {
                setStatus(`Contact: ${detail.phone || t('notShared')}`);
              }
            }}
          >
            <Text style={styles.barBtnTextSec}>
              {detail.viewerHasProfile === false
                ? t('unlockContact')
                : detail.contactLocked
                ? t('unlockContact')
                : t('viewContact')}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scroll: { padding: 14, paddingBottom: 24 },
  wrapper: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: { backgroundColor: colors.surface, borderRadius: radii.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  photo: { width: '100%', height: 240 },
  galleryStrip: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 2 },
  galleryThumbWrap: { width: 58, height: 58, borderRadius: radii.sm, overflow: 'hidden', marginRight: 8, borderWidth: 2, borderColor: 'transparent', position: 'relative' },
  galleryThumbSelected: { borderColor: colors.primary },
  galleryThumb: { width: '100%', height: '100%' },
  galleryPrimaryDot: { position: 'absolute', bottom: 3, right: 3, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary, borderWidth: 1.5, borderColor: colors.white },
  photoLockedBox: { height: 200, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  lockLabel: { color: colors.primary, fontWeight: '700', marginTop: 8 },
  reqPhotoBtn: { marginTop: 10, backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radii.pill },
  reqPhotoText: { color: colors.white, fontWeight: '700', fontSize: 12 },
  heroMeta: { padding: 16 },
  name: { fontSize: 22, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  badgePrimary: { backgroundColor: colors.primary, color: colors.white, fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.pill, marginRight: 6, marginBottom: 6 },
  badge: { backgroundColor: colors.surfaceMuted, color: colors.textSecondary, fontSize: 11, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.pill, marginRight: 6, marginBottom: 6 },
  badgeVerified: { backgroundColor: colors.successLight, color: colors.success, fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.pill, marginRight: 6, marginBottom: 6 },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 10 },
  compatRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  compatLabel: { fontSize: 13, color: colors.textSecondary, marginLeft: 8, width: 110 },
  compatVal: { fontSize: 13, color: colors.text, fontWeight: '600', flex: 1 },
  tabs: { flexDirection: 'row', marginBottom: 10 },
  tab: { flex: 1, paddingVertical: 9, alignItems: 'center', backgroundColor: colors.surfaceMuted, marginRight: 4, borderRadius: radii.sm },
  tabActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  tabTextActive: { color: colors.white },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  infoRowStacked: { flexDirection: 'column', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  infoLabel: { fontSize: 12, color: colors.textSecondary },
  infoVal: { fontSize: 13, color: colors.text, fontWeight: '600', maxWidth: '60%', textAlign: 'right' },
  bioVal: { fontSize: 13, color: colors.text, fontWeight: '400', textAlign: 'left', lineHeight: 20, marginTop: 6 },
  menuRow: { flexDirection: 'row', flexWrap: 'wrap' },
  menuChip: { backgroundColor: colors.surfaceMuted, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radii.pill, marginRight: 8, marginBottom: 6 },
  menuText: { color: colors.text, fontSize: 12, fontWeight: '700' },
  menuChipDanger: { backgroundColor: colors.dangerLight, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radii.pill, marginRight: 8, marginBottom: 6 },
  menuTextDanger: { color: colors.danger, fontSize: 12, fontWeight: '700' },
  stickyBar: { flexDirection: 'row', padding: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  barBtnPrimary: { flex: 1, backgroundColor: colors.primary, height: 44, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  barBtnPending: { backgroundColor: colors.textMuted },
  barBtnAccepted: { backgroundColor: colors.success },
  barBtnSecondary: { flex: 1, borderWidth: 1, borderColor: colors.primary, height: 44, borderRadius: radii.md, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  barBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  barBtnTextSec: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  errorText: { color: colors.danger, backgroundColor: colors.dangerLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
  statusText: { color: colors.success, backgroundColor: colors.successLight, padding: 10, borderRadius: radii.sm, marginBottom: 10 },
});

