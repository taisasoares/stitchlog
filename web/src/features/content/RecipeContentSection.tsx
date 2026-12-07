import {
  STITCH_CATALOG,
  usedStitchIds,
  type RecipeContent,
} from '../../domain/recipeContent'
import { useAsync } from '../../hooks/useAsync'
import { getRecipeContent } from '../../services/contentApi'
import { ContentFrame } from './ContentFrame'
import { ContentSectionCard } from './ContentSectionCard'

export function RecipeContentSection({ recipeId }: { recipeId: number }) {
  const { data, error } = useAsync((signal) => getRecipeContent(recipeId, signal), recipeId)
  const content = data?.content
  const sections = content?.sections ?? []

  return (
    <ContentFrame
      count={content && sections.length}
      empty={{ title: 'Nenhum passo a passo cadastrado', hint: 'Edite a receita para criar as seções e carreiras.' }}
    >
      {error && <p className="error-message details-inline-alert" role="alert">{error}</p>}
      {!content && !error && <p className="content-loading" role="status">Carregando passo a passo…</p>}
      {content && sections.length > 0 && (
        <>
          <Legend content={content} />
          <ol className="content-sections content-view">
            {sections.map((section) => (
              <li key={section.key}><ContentSectionCard glossary={content.glossary} section={section} /></li>
            ))}
          </ol>
        </>
      )}
    </ContentFrame>
  )
}

function Legend({ content }: { content: RecipeContent }) {
  const used = usedStitchIds(content)
  const entries = [
    ...STITCH_CATALOG.filter(({ id }) => used.has(id)).map(({ abbreviation, name }) => ({
      key: abbreviation, term: abbreviation, meaning: name, definition: null,
    })),
    ...content.glossary.map(({ key, abbreviation, term, definition }) => ({
      key, term: abbreviation ?? term, meaning: abbreviation ? term : null, definition,
    })),
  ]
  if (entries.length === 0) return null

  return (
    <div className="content-legend">
      <h3>Abreviações e pontos</h3>
      <dl>
        {entries.map((entry) => (
          <div key={entry.key}>
            <dt>{entry.term}</dt>
            {entry.meaning && <dd>{entry.meaning}</dd>}
            {entry.definition && <dd className="content-legend-definition">{entry.definition}</dd>}
          </div>
        ))}
      </dl>
    </div>
  )
}
