import { useState } from 'react';
import { CONTENT_LIMITS, newKey, type GlossaryEntry, type Step } from '@web/domain/recipeContent';

import { EditorModal, EditorPage } from '../../../../components/ui/EditorSheet';
import { SegmentedControl } from '../../../../components/ui/SegmentedControl';
import { TextField } from '../../../../components/ui/TextField';
import { GlossaryPage } from '../GlossaryPage';
import { StitchPickerPage } from '../instructions/StitchPickerPage';
import { BlockStepFields, GuidanceStepFields, RowStepFields } from './StepFields';
import { useBlockStepForm } from './useBlockStepForm';
import { useGuidanceStepForm } from './useGuidanceStepForm';
import { useRowStepForm } from './useRowStepForm';

interface Props {
  firstRow: number | null;
  glossary: GlossaryEntry[];
  insideBlock: boolean;
  onAddGlossary: (entry: GlossaryEntry) => void;
  onClose: () => void;
  onSave: (step: Step) => void;
  sectionName: string;
  step?: Step;
}

const TITLES = { row: 'Editar carreira', guidance: 'Editar orientação', row_block: 'Editar bloco' };
const KINDS: Array<{ value: Step['kind']; label: string }> = [
  { value: 'row', label: 'Carreira' },
  { value: 'guidance', label: 'Orientação' },
  { value: 'row_block', label: 'Bloco' },
];

type Page = { type: 'main' } | { type: 'stitch'; draftKey: string } | { type: 'glossary'; draftKey: string };

export function StepSheet({ firstRow, glossary, insideBlock, onAddGlossary, onClose, onSave, sectionName, step }: Props) {
  const [kind, setKind] = useState<Step['kind']>(step?.kind ?? 'row');
  const [note, setNote] = useState(step?.note ?? '');
  const [page, setPage] = useState<Page>({ type: 'main' });
  const forms = {
    row: useRowStepForm(step?.kind === 'row' ? step : undefined, firstRow),
    guidance: useGuidanceStepForm(step?.kind === 'guidance' ? step : undefined),
    row_block: useBlockStepForm(step?.kind === 'row_block' ? step : undefined),
  };

  function changeKind(next: Step['kind']) {
    setKind(next);
    forms.row.setUntilMode(false);
    forms.row_block.setUntilMode(false);
    forms.guidance.clear();
  }

  function submit() {
    const built = forms[kind].build({ key: step?.key ?? newKey(), note: note.trim() || null });
    if (built) onSave(built);
  }

  const back = () => setPage({ type: 'main' });
  const selectedStitch = (key: string) => {
    const find = (drafts: typeof forms.row.drafts): string | undefined => {
      for (const draft of drafts) {
        if (draft.key === key) return draft.stitch;
        const inner = find(draft.children);
        if (inner !== undefined) return inner;
      }
      return undefined;
    };
    return find(forms.row.drafts) ?? '';
  };

  return (
    <EditorModal onRequestClose={page.type === 'main' ? onClose : back}>
      {page.type === 'stitch' && (
        <StitchPickerPage
          glossary={glossary}
          onBack={back}
          onNewStitch={() => setPage({ type: 'glossary', draftKey: page.draftKey })}
          onSelect={(value) => {
            forms.row.selectStitch(page.draftKey, value);
            back();
          }}
          selected={selectedStitch(page.draftKey)}
        />
      )}
      {page.type === 'glossary' && (
        <GlossaryPage
          glossary={glossary}
          onCancel={() => setPage({ type: 'stitch', draftKey: page.draftKey })}
          onSave={(entry) => {
            onAddGlossary(entry);
            forms.row.selectStitch(page.draftKey, `g:${entry.key}`);
            back();
          }}
        />
      )}
      {page.type === 'main' && (
        <EditorPage
          doneLabel={step ? 'Concluir' : insideBlock ? 'Adicionar' : 'Adicionar'}
          kicker={sectionName}
          onCancel={onClose}
          onDone={submit}
          title={step ? TITLES[step.kind] : 'Adicionar etapa'}
        >
          {!step && (
            <SegmentedControl<Step['kind']>
              label="Tipo de etapa"
              onChange={changeKind}
              segments={KINDS.filter(({ value }) => !(insideBlock && value === 'row_block'))}
              value={kind}
            />
          )}
          {kind === 'row' && (
            <RowStepFields
              firstRow={firstRow}
              form={forms.row}
              glossary={glossary}
              insideBlock={insideBlock}
              onPickStitch={(draftKey) => setPage({ type: 'stitch', draftKey })}
            />
          )}
          {kind === 'row_block' && <BlockStepFields form={forms.row_block} />}
          {kind === 'guidance' && <GuidanceStepFields form={forms.guidance} />}
          <TextField
            label="Observações (opcional)"
            maxLength={CONTENT_LIMITS.note}
            multiline
            onChangeText={setNote}
            style={{ minHeight: 70, paddingTop: 12, textAlignVertical: 'top' }}
            value={note}
          />
        </EditorPage>
      )}
    </EditorModal>
  );
}
