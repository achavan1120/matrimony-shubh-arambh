import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Switch,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';
import { matrimonyService } from '../services/matrimony';
import { AccountStateCard } from '../components/StateViews';
import { colors, radii, shadow, maxContentWidth } from '../theme';
import { resolveMediaUrl } from '../config';
import { useI18n } from '../i18n';
import { useToast } from '../components/ToastProvider';

const SORTS = [
  { key: 'relevance', label: 'relevance', icon: 'star' },
  { key: 'recent', label: 'recentlyActive', icon: 'time' },
  { key: 'newest', label: 'newestFirst', icon: 'sparkles' },
];

const FILTER_CHIPS = [
  { key: 'verified', label: 'verifiedProfilesOnly', icon: 'shield-checkmark' },
  { key: 'photo', label: 'withPhotoOnly', icon: 'camera' },
];

function SearchScreen({ navigation }) {
  const { t } = useI18n();
  const { showSuccess, showError } = useToast();
  const [keyword, setKeyword] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [religion, setReligion] = useState('');
  const [city, setCity] = useState('');
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [diet, setDiet] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [withPhotoOnly, setWithPhotoOnly] = useState(false);
  const [sort, setSort] = useState('relevance');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');

  const runSearch = useCallback(async (overrideParams) => {
    setLoading(true);
    setInfo('');
    setError('');
    const params = overrideParams || {
      keyword,
      religion,
      city,
      minAge: minAge || undefined,
      maxAge: maxAge || undefined,
      diet,
      verifiedOnly: verifiedOnly ? 'true' : undefined,
      withPhotoOnly: withPhotoOnly ? 'true' : undefined,
      sort,
    };
    try {
      const data = await matrimonyService.searchProfiles(params);
      setResults(data || []);
    } catch (e) {
      setError(e.response?.data?.message || e.message || t('searchFailed'));
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [keyword, religion, city, minAge, maxAge, diet, verifiedOnly, withPhotoOnly, sort]);

  useEffect(() => {
    runSearch();
    const unsub = navigation?.addListener?.('focus', () => runSearch());
    return unsub;
  }, [sort, navigation]);

  const handleSaveSearch = async () => {
    try {
      await matrimonyService.saveSearch(keyword || city || 'My Search', {
        keyword, religion, city, minAge, maxAge, diet, verifiedOnly, withPhotoOnly, sort,
      });
      setInfo(t('searchPresetSaved'));
      showSuccess(t('searchPresetSaved'));
    } catch (e) {
      const msg = e.response?.data?.message || e.message || 'Failed to save search.';
      setError(msg);
      showError(msg);
    }
  };

  const hasActiveFilters = religion || city || minAge || maxAge || diet || verifiedOnly || withPhotoOnly;

  const clearFilters = () => {
    setReligion('');
    setCity('');
    setMinAge('');
    setMaxAge('');
    setDiet('');
    setVerifiedOnly(false);
    setWithPhotoOnly(false);
    runSearch({ sort, keyword });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.wrapper}>
        {/* Search Bar */}
        <View style={styles.searchBar}>
          <View style={styles.searchInputWrap}>
            <Ionicons name="search" size={20} color={colors.textMuted} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name, city, or occupation"
              placeholderTextColor={colors.textMuted}
              value={keyword}
              onChangeText={setKeyword}
              onSubmitEditing={() => runSearch()}
              returnKeyType="search"
            />
            {keyword ? (
              <TouchableOpacity onPress={() => { setKeyword(''); runSearch({ sort }); }} style={styles.clearBtn}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
          <TouchableOpacity style={styles.searchBtn} onPress={() => runSearch()}>
            <Ionicons name="search" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>

        {/* Sort Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sortScroll} contentContainerStyle={styles.sortRow}>
          {SORTS.map((s) => (
            <TouchableOpacity
              key={s.key}
              style={[styles.sortPill, sort === s.key && styles.sortPillActive]}
              onPress={() => setSort(s.key)}
            >
              <Ionicons name={s.icon} size={14} color={sort === s.key ? colors.white : colors.textSecondary} />
              <Text style={[styles.sortText, sort === s.key && styles.sortTextActive]}>{t(s.label)}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.filterToggle, showFilters && styles.filterToggleActive]}
            onPress={() => setShowFilters((v) => !v)}
          >
            <Ionicons name="options-outline" size={16} color={showFilters ? colors.white : colors.primary} />
            <Text style={[styles.filterToggleText, showFilters && { color: colors.white }]}>{t('filters')}</Text>
            {hasActiveFilters ? <View style={styles.filterDot} /> : null}
          </TouchableOpacity>
        </ScrollView>

        {/* Quick Filter Chips */}
        <View style={styles.chipRow}>
          {FILTER_CHIPS.map((chip) => {
            const active = chip.key === 'verified' ? verifiedOnly : withPhotoOnly;
            const toggle = chip.key === 'verified' ? setVerifiedOnly : setWithPhotoOnly;
            return (
              <TouchableOpacity
                key={chip.key}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => { toggle(!active); }}
              >
                <Ionicons name={chip.icon} size={14} color={active ? colors.white : colors.primary} />
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{t(chip.label)}</Text>
              </TouchableOpacity>
            );
          })}
          {hasActiveFilters ? (
            <TouchableOpacity style={styles.clearChip} onPress={clearFilters}>
              <Ionicons name="close-circle" size={14} color={colors.danger} />
              <Text style={styles.clearChipText}>{t('clearFilters')}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Advanced Filters Panel */}
        {showFilters ? (
          <View style={[styles.filterCard, shadow]}>
            <View style={styles.filterGrid}>
              <View style={styles.filterField}>
                <Text style={styles.filterLabel}>{t('religion')}</Text>
                <TextInput style={styles.filterInput} placeholder={t('religion')} value={religion} onChangeText={setReligion} />
              </View>
              <View style={styles.filterField}>
                <Text style={styles.filterLabel}>{t('city')}</Text>
                <TextInput style={styles.filterInput} placeholder={t('city')} value={city} onChangeText={setCity} />
              </View>
              <View style={styles.filterField}>
                <Text style={styles.filterLabel}>{t('minAge')}</Text>
                <TextInput style={styles.filterInput} placeholder="18" keyboardType="numeric" value={minAge} onChangeText={setMinAge} />
              </View>
              <View style={styles.filterField}>
                <Text style={styles.filterLabel}>{t('maxAge')}</Text>
                <TextInput style={styles.filterInput} placeholder="45" keyboardType="numeric" value={maxAge} onChangeText={setMaxAge} />
              </View>
              <View style={styles.filterField}>
                <Text style={styles.filterLabel}>{t('diet')}</Text>
                <TextInput style={styles.filterInput} placeholder={t('diet')} value={diet} onChangeText={setDiet} />
              </View>
            </View>
            <View style={styles.filterActions}>
              <TouchableOpacity style={styles.applyBtn} onPress={() => runSearch()}>
                <Ionicons name="search" size={16} color={colors.white} />
                <Text style={styles.applyText}>{t('applyFilters')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveSearch}>
                <Ionicons name="bookmark-outline" size={16} color={colors.primary} />
                <Text style={styles.saveText}>{t('saveSearch')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {info ? (
          <View style={styles.infoBanner}>
            <Ionicons name="checkmark-circle" size={14} color={colors.success} />
            <Text style={styles.infoText}>{info}</Text>
          </View>
        ) : null}
        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={14} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Results */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>{t('searching')}</Text>
          </View>
        ) : (
          <FlatList
            style={{ flex: 1, minHeight: 0 }}
            data={results}
            keyExtractor={(item) => String(item.userId)}
            contentContainerStyle={styles.resultsList}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Ionicons name="search-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>{t('noMatchesFound')}</Text>
                <Text style={styles.emptySub}>{t('tryAdjustingFilters')}</Text>
                {hasActiveFilters ? (
                  <TouchableOpacity style={styles.emptyBtn} onPress={clearFilters}>
                    <Text style={styles.emptyBtnText}>{t('clearFilters')}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.resultCard, shadow]}
                onPress={() => navigation.navigate('ProfileDetail', { userId: item.userId })}
                activeOpacity={0.85}
              >
                <View style={styles.avatar}>
                  {item.photoUrl ? (
                    <Image source={{ uri: resolveMediaUrl(item.photoUrl) }} style={styles.avatarImg} />
                  ) : (
                    <Text style={styles.avatarText}>{(item.fullName || 'M')[0].toUpperCase()}</Text>
                  )}
                  {item.online ? <View style={styles.onlineDot} /> : null}
                </View>
                <View style={styles.resultBody}>
                  <View style={styles.resultNameRow}>
                    <Text style={styles.rName} numberOfLines={1}>{item.fullName}</Text>
                    <View style={styles.matchBadge}>
                      <Text style={styles.matchBadgeText}>{item.matchScore}%</Text>
                    </View>
                  </View>
                  <Text style={styles.rMeta} numberOfLines={1}>
                    {[item.age ? `${item.age} yrs` : null, item.religion, item.city].filter(Boolean).join(' • ')}
                  </Text>
                  <Text style={styles.rSub} numberOfLines={1}>
                    {[item.education, item.occupation].filter(Boolean).join(' • ')}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  wrapper: { flex: 1, minHeight: 0, width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', padding: 14 },
  searchBar: { flexDirection: 'row', marginBottom: 12 },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.lg,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 14, color: colors.text },
  clearBtn: { padding: 4 },
  searchBtn: {
    width: 46,
    height: 46,
    borderRadius: radii.lg,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sortScroll: { marginBottom: 10 },
  sortRow: { flexDirection: 'row', alignItems: 'center' },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    marginRight: 8,
  },
  sortPillActive: { backgroundColor: colors.primary },
  sortText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginLeft: 4 },
  sortTextActive: { color: colors.white },
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryLight,
    marginRight: 8,
  },
  filterToggleActive: { backgroundColor: colors.primary },
  filterToggleText: { fontSize: 12, fontWeight: '600', color: colors.primary, marginLeft: 4 },
  filterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.danger,
    marginLeft: 4,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    marginRight: 8,
    marginBottom: 6,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.text, marginLeft: 4 },
  chipTextActive: { color: colors.white },
  clearChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerLight,
    marginRight: 8,
    marginBottom: 6,
  },
  clearChipText: { fontSize: 12, fontWeight: '600', color: colors.danger, marginLeft: 4 },
  filterCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  filterGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  filterField: { width: '48%', marginBottom: 10 },
  filterLabel: { fontSize: 11, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 },
  filterInput: {
    height: 40,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    backgroundColor: colors.background,
    fontSize: 13,
    color: colors.text,
  },
  filterActions: { flexDirection: 'row', marginTop: 4 },
  applyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    height: 42,
    borderRadius: radii.md,
    marginRight: 8,
  },
  applyText: { color: colors.white, fontWeight: '700', marginLeft: 6 },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: colors.surfaceMuted,
    height: 42,
    borderRadius: radii.md,
  },
  saveText: { color: colors.primary, fontWeight: '700', marginLeft: 6 },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    padding: 10,
    borderRadius: radii.sm,
    marginBottom: 10,
  },
  infoText: { color: colors.success, fontSize: 12, marginLeft: 6 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    padding: 10,
    borderRadius: radii.sm,
    marginBottom: 10,
  },
  errorText: { color: colors.danger, fontSize: 12, marginLeft: 6 },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  loadingText: { marginTop: 12, color: colors.textSecondary, fontSize: 14 },
  resultsList: { paddingBottom: 20 },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 12 },
  emptySub: { fontSize: 13, color: colors.textMuted, marginTop: 4, textAlign: 'center' },
  emptyBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  emptyBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  avatarImg: { width: 52, height: 52 },
  avatarText: { fontSize: 20, fontWeight: '800', color: colors.primary },
  onlineDot: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
  },
  resultBody: { flex: 1 },
  resultNameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rName: { fontSize: 15, fontWeight: '700', color: colors.text, flex: 1, marginRight: 8 },
  matchBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  matchBadgeText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  rMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  rSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});

export default SearchScreen;