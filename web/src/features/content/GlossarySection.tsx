import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'react-toastify'
import {
  CONTENT_LIMITS,
  glossaryLabel,
  glossaryUsage,
  type GlossaryEntry,
  type RecipeContent,
} from '../../domain/recipeContent'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { IconAction, ItemActions } from '../../components/ui/ItemActions'
import { plural } from '../../domain/format'
import { upsert } from './contentEdits'
import { GlossaryModal } from './GlossaryModal'

interface Props {
  content: RecipeContent
  onChange: (glossary: GlossaryEntry[]) => void
}

export function GlossarySection({ content, onChange }: Props) {
  const { glossary } = content
  const [target, setTarget] = useState<string | null>(null)
  const [removal, setRemoval] = useState<GlossaryEntry | null>(null)
  const editing = glossary.find(({ key }) => key === target)

  function askRemoval(entry: GlossaryEntry) {
    const uses = glossaryUsage(content, entry.key)
    if (uses === 0) setRemoval(entry)
    else {
      toast.error(`“${entry.term}” é usado em ${plural(uses, 'instrução', 'instruções')}. Troque o ponto antes de excluir.`)
    }
  }

  return (
    <div className="glossary">
      <div className="glossary-heading">
        <div>
          <h3>Pontos personalizados</h3>
          <p>Pontos e termos desta receita que não estão no catálogo.</p>
        </div>
        <ItemActions>
          <IconAction disabled={glossary.length >= CONTENT_LIMITS.glossaryEntries} icon={Plus} iconSize={20} label="Adicionar ponto personalizado" onClick={() => setTarget('new')} />
        </ItemActions>
      </div>

      {glossary.length > 0 && (
        <ul className="glossary-list">
          {glossary.map((entry) => {
            const uses = glossaryUsage(content, entry.key)
            return (
              <li key={entry.key}>
                <div className="content-step-copy">
                  <p><strong>{glossaryLabel(entry)}</strong></p>
                  {entry.definition && <p>{entry.definition}</p>}
                  <p className="content-step-meta">{uses === 0 ? 'Sem uso' : `Usado em ${plural(uses, 'instrução', 'instruções')}`}</p>
                </div>
                <ItemActions>
                  <IconAction icon={Pencil} label={`Editar ponto ${entry.term}`} onClick={() => setTarget(entry.key)} title="Editar" />
                  <IconAction danger icon={Trash2} label={`Excluir ponto ${entry.term}`} onClick={() => askRemoval(entry)} title="Excluir" />
                </ItemActions>
              </li>
            )
          })}
        </ul>
      )}

      {target !== null && (
        <GlossaryModal
          entry={editing}
          glossary={glossary}
          onClose={() => setTarget(null)}
          onSave={(saved) => {
            onChange(upsert(glossary, saved))
            setTarget(null)
          }}
        />
      )}
      <ConfirmDialog
        confirmLabel="Excluir"
        description={`“${removal?.term ?? ''}” sairá da receita quando você salvar.`}
        onClose={() => setRemoval(null)}
        onConfirm={async () => {
          if (removal) onChange(glossary.filter(({ key }) => key !== removal.key))
        }}
        open={Boolean(removal)}
        title="Excluir ponto personalizado?"
      />
    </div>
  )
}
