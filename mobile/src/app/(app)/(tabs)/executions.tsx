import { router } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ExecutionStatus } from '@web/types/execution';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { ErrorState } from '../../../components/ui/ErrorState';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { Spinner } from '../../../components/ui/Spinner';
import { ExecutionRow } from '../../../features/executions/ExecutionRow';
import { useInfiniteList } from '../../../hooks/useInfiniteList';
import { useReloadOnFocus } from '../../../hooks/useReloadOnFocus';
import { listExecutions } from '../../../services/executionsApi';
import { fonts, radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';

const EMPTY: Record<ExecutionStatus, string> = {
  in_progress: 'Nenhum projeto em andamento.',
  completed: 'Os projetos concluídos aparecerão aqui.',
};

export default function ExecutionsTab() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<ExecutionStatus>('in_progress');
  const [search, setSearch] = useState('');
  const query = search.trim();
  const list = useInfiniteList(
    JSON.stringify([status, query]),
    (page, signal) => listExecutions({ status, search: query || undefined, ...page }, signal),
    { typing: Boolean(query) },
  );
  useReloadOnFocus(list.reload);

  const { error, loading, latest } = list;
  const counts = latest?.counts;
  const nothingAtAll = !loading && !error && !query && counts?.in_progress === 0 && counts.completed === 0;

  const header = (
    <View style={styles.header}>
      <AppText variant="eyebrow">Meu progresso</AppText>
      <AppText variant="title">Meus projetos</AppText>
      {latest && !nothingAtAll && (
        <>
          <SegmentedControl
            label="Situação dos projetos"
            onChange={setStatus}
            segments={[
              { value: 'in_progress', label: 'Em andamento', count: latest.counts.in_progress },
              { value: 'completed', label: 'Concluídos', count: latest.counts.completed },
            ]}
            value={status}
          />
          <View style={[styles.search, { backgroundColor: colors.bgField, borderColor: colors.border }]}>
            <Search color={colors.textMuted} size={20} />
            <TextInput
              accessibilityLabel="Buscar projeto pelo nome"
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              onChangeText={setSearch}
              placeholder="Buscar projeto pelo nome…"
              placeholderTextColor={colors.textMuted}
              style={[styles.searchInput, { color: colors.text }]}
              value={search}
            />
          </View>
        </>
      )}
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgPage, paddingTop: insets.top }]}>
      <FlatList
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListEmptyComponent={
          loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={list.refresh} />
          ) : nothingAtAll ? (
            <View style={styles.empty}>
              <AppText style={{ textAlign: 'center' }} variant="heading">Seu próximo projeto começa com uma receita</AppText>
              <AppText style={{ textAlign: 'center' }} variant="muted">Escolha uma receita e inicie a execução para acompanhar seu progresso por aqui.</AppText>
              <Button label="Explorar receitas" onPress={() => router.navigate('/')} />
            </View>
          ) : (
            <AppText accessibilityLiveRegion="polite" style={{ textAlign: 'center', padding: spacing.xl }} variant="muted">
              {query ? `Nenhum projeto com “${query}” nesta aba.` : EMPTY[status]}
            </AppText>
          )
        }
        ListFooterComponent={
          list.loadingMore ? (
            <Spinner />
          ) : list.moreError ? (
            <ErrorState message={list.moreError} onRetry={() => void list.loadMore()} />
          ) : undefined
        }
        ListHeaderComponent={header}
        contentContainerStyle={styles.content}
        data={!loading && !error ? list.items : []}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(execution) => String(execution.id)}
        onEndReached={() => void list.loadMore()}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl onRefresh={list.refresh} refreshing={list.refreshing} tintColor={colors.bgPrimary} />}
        renderItem={({ item }) => <ExecutionRow execution={item} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  header: { gap: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.lg },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1 },
  searchInput: { flex: 1, minHeight: 48, fontSize: 16, fontFamily: fonts.regular },
  empty: { alignItems: 'stretch', gap: 8, padding: spacing.xl },
});
