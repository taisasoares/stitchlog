import { randomUUID } from 'node:crypto';
import {
  ActionInstruction,
  CONTENT_LIMITS as LIMITS,
  GlossaryEntry,
  GuidanceStep,
  Instruction,
  InstructionGroup,
  RecipeContent,
  Repeat,
  RowBlockStep,
  RowStep,
  Section,
  SimpleInstruction,
  STITCH_CATALOG,
  Step,
  StitchInstruction,
} from './content.types';

interface ContentIssue {
  path: string;
  message: string;
}

type ContentResult =
  | { ok: true; content: RecipeContent }
  | { ok: false; issues: ContentIssue[] };

type Fields = Record<string, unknown>;

const STITCH_IDS = new Set<number>(STITCH_CATALOG.map(({ id }) => id));

const isAbsent = (value: unknown): value is null | undefined => (
  value === undefined || value === null
);

export function parseRecipeContent(
  input: unknown,
  createKey: () => string = randomUUID,
): ContentResult {
  const parser = new ContentParser(createKey);
  const content = parser.parse(input);
  return parser.issues.length > 0
    ? { ok: false, issues: parser.issues }
    : { ok: true, content };
}

class ContentParser {
  readonly issues: ContentIssue[] = [];
  private readonly keys = new Set<string>();
  private readonly glossaryKeys = new Set<string>();

  constructor(private readonly createKey: () => string) {}

  parse(input: unknown): RecipeContent {
    const fields = this.object(input, 'content');
    if (!fields) return { glossary: [], sections: [] };

    const glossary = this.list(
      fields.glossary ?? [], 'glossary', 0, LIMITS.glossaryEntries,
      (item, path) => this.glossaryEntry(item, path),
    );
    this.ensureUniqueTerms(glossary);
    const sections = this.list(
      fields.sections, 'sections', 0, LIMITS.sections,
      (item, path) => this.section(item, path),
    );

    const content = { glossary, sections };
    if (this.issues.length === 0 && countFixedOccurrences(content) > LIMITS.occurrences) {
      this.add('sections', `A receita ultrapassa ${LIMITS.occurrences} carreiras e orientações.`);
    }
    return content;
  }

  private section(fields: Fields, path: string): Section {
    return {
      key: this.key(fields.key, path),
      name: this.text(fields.name, `${path}.name`, LIMITS.sectionName),
      units: isAbsent(fields.units)
        ? 1
        : this.integer(fields.units, `${path}.units`, 1, LIMITS.units),
      note: this.optionalText(fields.note, `${path}.note`, LIMITS.note),
      steps: this.list(
        fields.steps, `${path}.steps`, 1, LIMITS.stepsPerList,
        (item, itemPath) => this.step(item, itemPath),
      ),
    };
  }

  private step(fields: Fields, path: string): Step | null {
    if (fields.kind === 'row') return this.row(fields, path);
    if (fields.kind === 'guidance') return this.guidance(fields, path);
    if (fields.kind === 'row_block') return this.rowBlock(fields, path);
    this.add(`${path}.kind`, 'Use "row", "guidance" ou "row_block".');
    return null;
  }

  private row(fields: Fields, path: string): RowStep {
    const hasCount = !isAbsent(fields.rowCount);
    const hasUntil = !isAbsent(fields.until);
    if (hasCount && hasUntil) {
      this.add(path, 'Informe a quantidade de carreiras ou a condição, não as duas.');
    }
    const until = hasUntil ? this.text(fields.until, `${path}.until`, LIMITS.condition) : null;
    return {
      kind: 'row',
      key: this.key(fields.key, path),
      rowCount: hasUntil
        ? null
        : hasCount ? this.integer(fields.rowCount, `${path}.rowCount`, 1, LIMITS.rowCount) : 1,
      until,
      expectedStitches: isAbsent(fields.expectedStitches)
        ? null
        : this.integer(
          fields.expectedStitches, `${path}.expectedStitches`, 0, LIMITS.expectedStitches,
        ),
      instructions: this.list(
        fields.instructions, `${path}.instructions`, 1, LIMITS.instructionsPerList,
        (item, itemPath) => this.instruction(item, itemPath),
      ),
      note: this.optionalText(fields.note, `${path}.note`, LIMITS.note),
    };
  }

  private guidance(fields: Fields, path: string): GuidanceStep {
    if (typeof fields.requiresCompletion !== 'boolean') {
      this.add(`${path}.requiresCompletion`, 'Informe se a orientação precisa ser concluída.');
    }
    return {
      kind: 'guidance',
      key: this.key(fields.key, path),
      text: this.text(fields.text, `${path}.text`, LIMITS.guidanceText),
      requiresCompletion: fields.requiresCompletion === true,
      note: this.optionalText(fields.note, `${path}.note`, LIMITS.note),
    };
  }

  private rowBlock(fields: Fields, path: string): RowBlockStep {
    const steps = this.list(
      fields.steps, `${path}.steps`, 1, LIMITS.stepsPerList,
      (item, itemPath): RowStep | GuidanceStep | null => {
        if (item.kind === 'guidance') return this.guidance(item, itemPath);
        if (item.kind !== 'row') {
          this.add(`${itemPath}.kind`, 'Um bloco aceita somente carreiras e orientações.');
          return null;
        }
        if (!isAbsent(item.until)) {
          this.add(`${itemPath}.until`, 'Dentro de um bloco, a condição pertence ao bloco.');
        }
        return this.row(item, itemPath);
      },
    );
    if (steps.length > 0 && !steps.some((step) => step.kind === 'row')) {
      this.add(`${path}.steps`, 'Um bloco precisa de pelo menos uma carreira.');
    }
    return {
      kind: 'row_block',
      key: this.key(fields.key, path),
      repeat: this.repeat(fields.repeat, `${path}.repeat`),
      steps,
      note: this.optionalText(fields.note, `${path}.note`, LIMITS.note),
    };
  }

  private instruction(fields: Fields, path: string): Instruction | null {
    if (fields.kind !== 'group') return this.simpleInstruction(fields, path);
    if (!isAbsent(fields.samePoint) && typeof fields.samePoint !== 'boolean') {
      this.add(`${path}.samePoint`, 'Informe verdadeiro ou falso.');
    }
    const group: InstructionGroup = {
      kind: 'group',
      key: this.key(fields.key, path),
      repeat: this.repeat(fields.repeat, `${path}.repeat`),
      samePoint: fields.samePoint === true,
      instructions: this.list(
        fields.instructions, `${path}.instructions`, 1, LIMITS.instructionsPerList,
        (item, itemPath) => {
          if (item.kind === 'group') {
            this.add(`${itemPath}.kind`, 'Um grupo não pode conter outro grupo.');
            return null;
          }
          return this.simpleInstruction(item, itemPath);
        },
      ),
      note: this.optionalText(fields.note, `${path}.note`, LIMITS.note),
    };
    return group;
  }

  private simpleInstruction(fields: Fields, path: string): SimpleInstruction | null {
    if (fields.kind === 'stitch') return this.stitch(fields, path);
    if (fields.kind === 'action') return this.action(fields, path);
    this.add(`${path}.kind`, 'Use "stitch", "action" ou "group".');
    return null;
  }

  private stitch(fields: Fields, path: string): StitchInstruction {
    const { stitchTypeId, glossaryKey } = fields;
    let catalogId: number | null = null;
    let customKey: string | null = null;

    if (isAbsent(stitchTypeId) === isAbsent(glossaryKey)) {
      this.add(path, 'Escolha um ponto do catálogo ou do glossário.');
    } else if (!isAbsent(stitchTypeId)) {
      if (typeof stitchTypeId === 'number' && STITCH_IDS.has(stitchTypeId)) {
        catalogId = stitchTypeId;
      } else {
        this.add(`${path}.stitchTypeId`, 'Ponto desconhecido.');
      }
    } else if (typeof glossaryKey === 'string' && this.glossaryKeys.has(glossaryKey)) {
      customKey = glossaryKey;
    } else {
      this.add(`${path}.glossaryKey`, 'Ponto não encontrado no glossário.');
    }

    return {
      kind: 'stitch',
      key: this.key(fields.key, path),
      stitchTypeId: catalogId,
      glossaryKey: customKey,
      quantity: this.integer(fields.quantity, `${path}.quantity`, 1, LIMITS.quantity),
      note: this.optionalText(fields.note, `${path}.note`, LIMITS.note),
    };
  }

  private action(fields: Fields, path: string): ActionInstruction {
    return {
      kind: 'action',
      key: this.key(fields.key, path),
      text: this.text(fields.text, `${path}.text`, LIMITS.actionText),
      quantity: isAbsent(fields.quantity)
        ? null
        : this.integer(fields.quantity, `${path}.quantity`, 1, LIMITS.quantity),
      note: this.optionalText(fields.note, `${path}.note`, LIMITS.note),
    };
  }

  private repeat(value: unknown, path: string): Repeat {
    const fields = this.object(value, path);
    if (fields?.mode === 'fixed') {
      this.rejectExtra(fields, path, 'condition');
      return {
        mode: 'fixed',
        count: this.integer(fields.count, `${path}.count`, 1, LIMITS.repeatCount),
      };
    }
    if (fields?.mode === 'until') {
      this.rejectExtra(fields, path, 'count');
      return {
        mode: 'until',
        condition: this.text(fields.condition, `${path}.condition`, LIMITS.condition),
      };
    }
    if (fields) this.add(`${path}.mode`, 'Use "fixed" ou "until".');
    return { mode: 'fixed', count: 1 };
  }

  private glossaryEntry(fields: Fields, path: string): GlossaryEntry {
    const key = this.key(fields.key, path);
    this.glossaryKeys.add(key);
    return {
      key,
      term: this.text(fields.term, `${path}.term`, LIMITS.term),
      abbreviation: this.optionalText(
        fields.abbreviation, `${path}.abbreviation`, LIMITS.abbreviation,
      ),
      definition: this.optionalText(fields.definition, `${path}.definition`, LIMITS.definition),
    };
  }

  private ensureUniqueTerms(glossary: GlossaryEntry[]): void {
    const terms = new Set<string>();
    glossary.forEach(({ term }, index) => {
      const normalized = term.toLocaleLowerCase('pt-BR');
      if (term && terms.has(normalized)) {
        this.add(`glossary[${index}].term`, 'Termo repetido no glossário.');
      }
      terms.add(normalized);
    });
  }

  private rejectExtra(fields: Fields, path: string, ...names: string[]): void {
    for (const name of names) {
      if (!isAbsent(fields[name])) {
        this.add(`${path}.${name}`, 'Campo incompatível com o tipo de repetição.');
      }
    }
  }

  private key(value: unknown, path: string): string {
    if (isAbsent(value)) {
      const created = this.createKey();
      this.keys.add(created);
      return created;
    }
    if (typeof value !== 'string' || !value.trim() || value.includes('\0')
      || value.length > LIMITS.key) {
      this.add(`${path}.key`, 'Identificador inválido.');
      return '';
    }
    if (this.keys.has(value)) this.add(`${path}.key`, 'Identificador repetido.');
    this.keys.add(value);
    return value;
  }

  private object(value: unknown, path: string): Fields | null {
    if (value && typeof value === 'object' && !Array.isArray(value)) return value as Fields;
    this.add(path, 'Objeto obrigatório.');
    return null;
  }

  private list<T>(
    value: unknown,
    path: string,
    min: number,
    max: number,
    parseItem: (item: Fields, path: string) => T | null,
  ): T[] {
    if (!Array.isArray(value)) {
      this.add(path, 'Lista obrigatória.');
      return [];
    }
    if (value.length < min) this.add(path, 'A lista não pode ficar vazia.');
    if (value.length > max) {
      this.add(path, `Use no máximo ${max} itens.`);
      return [];
    }
    return value.flatMap((item, index) => {
      const itemPath = `${path}[${index}]`;
      const fields = this.object(item, itemPath);
      const parsed = fields ? parseItem(fields, itemPath) : null;
      return parsed === null ? [] : [parsed];
    });
  }

  private integer(value: unknown, path: string, min: number, max: number): number {
    if (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max) {
      return value;
    }
    this.add(path, `Informe um número inteiro entre ${min} e ${max}.`);
    return min;
  }

  private text(value: unknown, path: string, max: number): string {
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text) this.add(path, 'Preenchimento obrigatório.');
    else if (text.includes('\0')) this.add(path, 'Texto inválido.');
    else if (text.length > max) this.add(path, `Use no máximo ${max} caracteres.`);
    return text;
  }

  private optionalText(value: unknown, path: string, max: number): string | null {
    if (isAbsent(value)) return null;
    if (typeof value !== 'string' || value.includes('\0')) {
      this.add(path, 'Texto inválido.');
      return null;
    }
    const text = value.trim();
    if (text.length > max) this.add(path, `Use no máximo ${max} caracteres.`);
    return text || null;
  }

  private add(path: string, message: string): void {
    this.issues.push({ path, message });
  }
}

function countFixedOccurrences({ sections }: RecipeContent): number {
  const count = (step: Step): number => {
    if (step.kind === 'guidance') return 1;
    if (step.kind === 'row') return step.rowCount ?? 1;
    const passes = step.repeat.mode === 'fixed' ? step.repeat.count : 1;
    return passes * step.steps.reduce((total, child) => total + count(child), 0);
  };
  return sections.reduce((total, section) => (
    total + section.units * section.steps.reduce((sum, step) => sum + count(step), 0)
  ), 0);
}
