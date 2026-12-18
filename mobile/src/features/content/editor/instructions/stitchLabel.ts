import { glossaryLabel, STITCH_CATALOG, type GlossaryEntry } from '@web/domain/recipeContent';

export function stitchLabelFor(value: string, glossary: GlossaryEntry[]): string {
  const id = value.slice(2);
  if (value.startsWith('s:')) {
    const stitch = STITCH_CATALOG.find((item) => item.id === Number(id));
    return stitch ? glossaryLabel({ abbreviation: stitch.abbreviation, term: stitch.name }) : '';
  }
  const entry = glossary.find((item) => item.key === id);
  return entry ? glossaryLabel(entry) : '';
}
