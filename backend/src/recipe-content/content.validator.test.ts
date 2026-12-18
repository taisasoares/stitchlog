import assert from 'node:assert/strict';
import test from 'node:test';
import * as fixtures from './content.fixtures';
import { RecipeContent } from './content.types';
import { parseRecipeContent } from './content.validator';
import { parseContent } from '../testing/parse-content';

function parse(input: unknown): RecipeContent {
  let next = 0;
  return parseContent(input, () => `k${next += 1}`);
}

function issuePaths(input: unknown): string[] {
  const result = parseRecipeContent(input);
  assert.equal(result.ok, false, 'a entrada deveria ser recusada');
  return (result as { issues: Array<{ path: string }> }).issues.map(({ path }) => path);
}

const stitch = { kind: 'stitch', stitchTypeId: 3, quantity: 1 };
const row = { kind: 'row', instructions: [stitch] };
const inSection = (...steps: unknown[]) => ({ sections: [{ name: 'Corpo', steps }] });

test('accepts every reference recipe and parsing the result again changes nothing', () => {
  for (const [name, input] of Object.entries(fixtures)) {
    const content = parse(input);
    assert.deepEqual(parse(JSON.parse(JSON.stringify(content))), content, name);
  }
});

test('preserves totals given by the author and distinguishes absence from zero', () => {
  const [body, , beak, feet] = parse(fixtures.chick).sections;
  const totals = (steps: typeof body.steps) => steps.flatMap((step) => (
    step.kind === 'row' ? [step.expectedStitches] : []
  ));
  assert.deepEqual(totals(feet.steps), [6, 13]);
  assert.deepEqual(totals(beak.steps), [6, null, 10, 12]);

  const zero = parse(inSection({ ...row, expectedStitches: 0 }, row)).sections[0].steps;
  assert.deepEqual(totals(zero), [0, null]);
});

test('applies defaults and allows a recipe that has no content yet', () => {
  assert.deepEqual(parse({ sections: [] }), { glossary: [], sections: [] });
  const [section] = parse(inSection(row)).sections;
  assert.equal(section.units, 1);
  assert.equal(section.steps[0].kind === 'row' && section.steps[0].rowCount, 1);
});

test('rejects invalid structures and points at the offending field', () => {
  const step = (value: unknown) => issuePaths(inSection(value));
  const instruction = (value: unknown) => step({ kind: 'row', instructions: [value] });
  const at = 'sections[0].steps[0]';
  const first = `${at}.instructions[0]`;

  assert.deepEqual(issuePaths(null), ['content']);
  assert.deepEqual(issuePaths({}), ['sections']);
  assert.deepEqual(issuePaths({ sections: [{ name: ' ', units: 0, steps: [] }] }), [
    'sections[0].name', 'sections[0].units', 'sections[0].steps',
  ]);
  assert.deepEqual(step({ kind: 'passo' }), [`${at}.kind`]);
  assert.deepEqual(step({ ...row, rowCount: 2, until: 'medir 30 cm' }), [at]);
  assert.deepEqual(step({ ...row, rowCount: 1.5 }), [`${at}.rowCount`]);
  assert.deepEqual(step({ ...row, expectedStitches: -1 }), [`${at}.expectedStitches`]);
  assert.deepEqual(step({ kind: 'row', instructions: [] }), [`${at}.instructions`]);
  assert.deepEqual(step({ kind: 'guidance', text: 'x' }), [`${at}.requiresCompletion`]);
  assert.deepEqual(instruction({ kind: 'stitch', quantity: 1 }), [first]);
  assert.deepEqual(instruction({ ...stitch, glossaryKey: 'x' }), [first]);
  assert.deepEqual(instruction({ ...stitch, stitchTypeId: 99 }), [`${first}.stitchTypeId`]);
  assert.deepEqual(
    instruction({ kind: 'stitch', glossaryKey: 'ausente', quantity: 1 }),
    [`${first}.glossaryKey`],
  );
  assert.deepEqual(instruction({ ...stitch, quantity: 0 }), [`${first}.quantity`]);
  assert.deepEqual(instruction({ kind: 'action' }), [`${first}.text`]);
  assert.deepEqual(instruction({ kind: 'action', text: 'a\0b' }), [`${first}.text`]);
  assert.deepEqual(instruction({ ...stitch, note: 'a\0b' }), [`${first}.note`]);

  const group = { kind: 'group', repeat: { mode: 'fixed', count: 1 }, instructions: [stitch] };
  assert.deepEqual(instruction({ ...group, instructions: [] }), [`${first}.instructions`]);
  assert.deepEqual(
    instruction({ ...group, instructions: [group] }),
    [`${first}.instructions[0].kind`],
  );
  assert.deepEqual(instruction({ ...group, repeat: undefined }), [`${first}.repeat`]);
  assert.deepEqual(
    instruction({ ...group, repeat: { mode: 'once' } }),
    [`${first}.repeat.mode`],
  );
  assert.deepEqual(instruction({ ...group, samePoint: 'sim' }), [`${first}.samePoint`]);
  assert.deepEqual(
    instruction({ ...group, repeat: { mode: 'fixed', count: 0 } }),
    [`${first}.repeat.count`],
  );
  assert.deepEqual(
    instruction({ ...group, repeat: { mode: 'until' } }),
    [`${first}.repeat.condition`],
  );
  assert.deepEqual(
    instruction({ ...group, repeat: { mode: 'fixed', count: 2, condition: 'x' } }),
    [`${first}.repeat.condition`],
  );

  const block = { kind: 'row_block', repeat: { mode: 'fixed', count: 2 }, steps: [row] };
  assert.deepEqual(step({ ...block, steps: [] }), [`${at}.steps`]);
  assert.deepEqual(step({ ...block, repeat: { mode: 'once' } }), [`${at}.repeat.mode`]);
  assert.deepEqual(step({ ...block, steps: [block] }), [`${at}.steps[0].kind`]);
  assert.deepEqual(
    step({ ...block, steps: [{ kind: 'guidance', text: 'x', requiresCompletion: true }] }),
    [`${at}.steps`],
  );
  assert.deepEqual(
    step({ ...block, steps: [{ ...row, until: 'x' }] }),
    [`${at}.steps[0].until`],
  );
});

test('a group can be worked in the same base stitch and repeated at the same time', () => {
  const group = {
    kind: 'group', repeat: { mode: 'fixed', count: 3 }, instructions: [stitch],
  };
  const [section] = parse(inSection({
    kind: 'row', instructions: [{ ...group, samePoint: true }, group],
  })).sections;
  const [step] = section.steps;
  assert.deepEqual(
    step.kind === 'row' && step.instructions.map((item) => (
      item.kind === 'group' && [item.samePoint, item.repeat]
    )),
    [[true, { mode: 'fixed', count: 3 }], [false, { mode: 'fixed', count: 3 }]],
  );
});

test('rejects repeated identifiers, repeated glossary terms and oversized recipes', () => {
  assert.deepEqual(
    issuePaths(inSection({ ...row, key: 'a' }, { ...row, key: 'a' })),
    ['sections[0].steps[1].key'],
  );
  assert.deepEqual(
    issuePaths({ glossary: [{ term: 'Ponto V' }, { term: 'ponto v' }], sections: [] }),
    ['glossary[1].term'],
  );
  assert.deepEqual(
    issuePaths({ sections: [{ name: 'x', units: 1000, steps: [{ ...row, rowCount: 1000 }] }] }),
    ['sections'],
  );
});

test('accepts up to 1000 units in a section and rejects more', () => {
  const withUnits = (units: number) => ({ sections: [{ name: 'x', units, steps: [row] }] });
  assert.equal(parseRecipeContent(withUnits(1000)).ok, true);
  assert.deepEqual(issuePaths(withUnits(1001)), ['sections[0].units']);
});
