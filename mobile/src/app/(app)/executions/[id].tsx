import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { parseId } from '@web/domain/routeId';

import { EmptyState } from '../../../components/ui/EmptyState';
import { Spinner } from '../../../components/ui/Spinner';
import { TrackedExecutionView } from '../../../features/executions/tracker/TrackedExecutionView';
import { useAsync } from '../../../hooks/useAsync';
import { getExecution } from '../../../services/executionsApi';
import { useTheme } from '../../../theme/useTheme';

export default function ExecutionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const executionId = parseId(id);
  const { data: execution, error } = useAsync((signal) => getExecution(executionId!, signal), executionId);

  const message = (title: string, text: string) => (
    <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>
      <EmptyState actionLabel="Voltar aos projetos" message={text} onAction={() => router.back()} title={title} />
    </View>
  );

  if (executionId === null) return message('Execução inválida', 'O endereço informado não corresponde a uma execução válida.');
  if (error) return message('Não foi possível abrir este projeto', error);
  if (!execution) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>
        <Spinner />
      </View>
    );
  }
  return <TrackedExecutionView execution={execution} key={executionId} />;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
