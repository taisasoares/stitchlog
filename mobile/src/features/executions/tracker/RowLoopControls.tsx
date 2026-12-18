import { View } from 'react-native';
import type { ExecutionAction } from '@web/domain/execution';
import { conditionText } from '@web/domain/recipeContent';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';

interface Props {
  loop: { stepKey: string; condition: string; ended: boolean };
  onAction: (action: ExecutionAction) => void;
  unit: number;
}

export function RowLoopControls({ loop, onAction, unit }: Props) {
  return (
    <View style={{ gap: 8 }}>
      <AppText>
        {loop.ended ? 'Repetição encerrada' : 'Repetir até'}: <AppText variant="label">{conditionText(loop.condition)}</AppText>
      </AppText>
      {loop.ended ? (
        <Button
          label="Continuar repetindo"
          onPress={() => onAction({ type: 'reopen_condition', scope: 'rows', stepKey: loop.stepKey, unit })}
          variant="secondary"
        />
      ) : (
        <>
          <Button label="Condição atingida" onPress={() => onAction({ type: 'end_condition', scope: 'rows' })} variant="secondary" />
          <AppText style={{ fontSize: 13 }} variant="muted">Uma volta que você ainda não começou não é contada.</AppText>
        </>
      )}
    </View>
  );
}

