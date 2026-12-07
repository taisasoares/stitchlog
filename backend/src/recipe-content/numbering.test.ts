import assert from 'node:assert/strict';
import test from 'node:test';
import * as fixtures from './content.fixtures';
import { Section } from './content.types';
import { numberSection, SectionNumbering } from './numbering';
import { parseContent } from '../testing/parse-content';

function labels(section: Section, numbering: SectionNumbering = numberSection(section)): string[] {
  return section.steps.flatMap((step) => {
    const range = numbering.ranges.get(step.key);
    if (!range) return [];
    const text = (value: number | null) => value ?? '?';
    return [range.first === range.last && range.first !== null
      ? String(range.first)
      : `${text(range.first)}-${text(range.last)}`];
  });
}

test('numbers each section from 1 and guidance does not consume numbers', () => {
  const [body, wings, , , assembly] = parseContent(fixtures.chick).sections;
  assert.deepEqual(labels(body), [
    '1', '2', '3', '4', '5', '6', '7-9', '10', '11-12', '13', '14-20',
    '21', '22', '23', '24', '25', '26', '27',
  ]);
  assert.equal(numberSection(body).totalRows, 27);
  assert.deepEqual(labels(wings), ['1', '2', '3-5', '6', '7']);
  assert.equal(numberSection(assembly).totalRows, 0);
});

test('renumbers excerpts from their order instead of keeping the numbers of the source', () => {
  const [body] = parseContent(fixtures.duckFloat).sections;
  assert.deepEqual(labels(body), ['1-2', '3', '4-8']);
});

test('reordering steps renumbers the rows', () => {
  const [, wings] = parseContent(fixtures.chick).sections;
  const reordered = { ...wings, steps: [wings.steps[2], wings.steps[0], wings.steps[1]] };
  assert.deepEqual(labels(reordered), ['1-3', '4', '5']);
});

test('a row block covers rows per pass times passes', () => {
  const [piece] = parseContent(fixtures.combined).sections;
  const numbering = numberSection(piece);
  assert.deepEqual(labels(piece, numbering), ['1-3', '4-9']);
  const block = piece.steps[1];
  assert.equal(block.kind, 'row_block');
  if (block.kind !== 'row_block') return;
  assert.deepEqual(block.steps.map(({ key }) => numbering.ranges.get(key)), [
    { first: 4, last: 4 },
    { first: 5, last: 5 },
  ]);
});

test('numbers after a conditional repetition are known only once it ends', () => {
  const [front] = parseContent(fixtures.garment).sections;
  const block = front.steps[1];
  assert.deepEqual(labels(front), ['1', '2-?', '?-?']);
  assert.equal(numberSection(front).totalRows, null);

  const closed = numberSection(front, new Map([[block.key, 4]]));
  assert.deepEqual(labels(front, closed), ['1', '2-9', '10']);
  assert.equal(closed.totalRows, 10);
});
