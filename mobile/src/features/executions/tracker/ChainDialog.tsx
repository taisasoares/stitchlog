import { useState } from 'react';
import type { ChainEffect } from '@web/features/executions/tracker/chainEffect';

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';

function describe({ kind, count }: ChainEffect) {
  const one = count === 1;
  return kind === 'complete'
    ? {
        title: 'Concluir também as anteriores?',
        message: one
          ? '1 item anterior desta unidade ainda está pendente e será concluído.'
          : `${count} itens anteriores desta unidade ainda estão pendentes e serão concluídos.`,
        confirmLabel: 'Concluir',
        tone: 'default' as const,
      }
    : {
        title: 'Desmarcar também as posteriores?',
        message: one
          ? '1 item posterior desta unidade será desmarcado e volta ao começo.'
          : `${count} itens posteriores desta unidade serão desmarcados e voltam ao começo.`,
        confirmLabel: 'Desmarcar',
        tone: 'danger' as const,
      };
}

interface Props {
  effect: ChainEffect | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function ChainDialog({ effect, onClose, onConfirm }: Props) {
  const [shown, setShown] = useState(effect);
  if (effect && effect !== shown) setShown(effect);
  if (!shown) return null;

  return <ConfirmDialog {...describe(shown)} autoClose onCancel={onClose} onConfirm={onConfirm} open={effect !== null} pendingLabel="Salvando…" />;
}
