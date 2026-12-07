import assert from 'node:assert/strict';
import test from 'node:test';
import * as fixtures from './content.fixtures';
import { expandOccurrences, hasOpenLoop, LoopState, Occurrence } from './occurrences';
import { parseContent } from '../testing/parse-content';

const rows = (occurrences: Occurrence[]) => occurrences.flatMap((item) => (
  item.type === 'row' ? [item] : []
));
const identity = (item: Occurrence) => [
  item.sectionKey, item.unit, item.stepKey, item.pass, item.type === 'row' ? item.row : 0,
].join('/');

test('the four repetition mechanisms stay independent', () => {
  const content = parseContent(fixtures.combined);
  const all = rows(expandOccurrences(content));

  assert.equal(all.length, 18);
  for (const unit of [1, 2]) {
    const ofUnit = all.filter((item) => item.unit === unit);
    assert.deepEqual(ofUnit.map((item) => item.rowNumber), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.deepEqual(ofUnit.map((item) => item.pass), [1, 1, 1, 1, 1, 2, 2, 3, 3]);
    assert.deepEqual(ofUnit.slice(0, 3).map((item) => item.row), [1, 2, 3]);
  }
  assert.equal(new Set(all.map(identity)).size, 18, 'cada item tem identidade própria');
  assert.equal(hasOpenLoop(content), false);
});

test('two units share one definition and guidance keeps its place in the order', () => {
  const content = parseContent(fixtures.chick);
  const [body, wings] = content.sections;
  const all = expandOccurrences(content);

  const wingRows = rows(all).filter((item) => item.sectionKey === wings.key);
  assert.equal(wingRows.length, 14);
  assert.equal(new Set(wingRows.map((item) => item.stepKey)).size, 5);

  const bodyItems = all.filter((item) => item.sectionKey === body.key);
  const eyes = bodyItems.findIndex((item) => item.type === 'guidance');
  const before = bodyItems[eyes - 1];
  const after = bodyItems[eyes + 1];
  assert.equal(before.type === 'row' && before.rowNumber, 20);
  assert.equal(after.type === 'row' && after.rowNumber, 21);
});

test('a conditional repetition shows the rounds opened so far, separately per unit', () => {
  const content = parseContent({
    sections: [{
      name: 'Tira',
      units: 2,
      steps: [
        { kind: 'row', until: 'atingir 30 cm', instructions: [{ kind: 'action', text: 'x' }] },
        { kind: 'row', instructions: [{ kind: 'action', text: 'Arremate' }] },
      ],
    }],
  });
  const [loop] = content.sections[0].steps;
  const numbersOf = (loops: LoopState[], unit: number) => rows(expandOccurrences(content, loops))
    .filter((item) => item.unit === unit)
    .map((item) => item.rowNumber);

  assert.deepEqual(numbersOf([], 1), [1, null]);

  const open: LoopState[] = [{ stepKey: loop.key, unit: 1, rounds: 3, ended: false }];
  assert.deepEqual(numbersOf(open, 1), [1, 2, 3, null]);
  assert.deepEqual(numbersOf(open, 2), [1, null]);
  assert.equal(hasOpenLoop(content, open), true);

  const oneEnded: LoopState[] = [{ stepKey: loop.key, unit: 1, rounds: 3, ended: true }];
  assert.deepEqual(numbersOf(oneEnded, 1), [1, 2, 3, 4]);
  assert.equal(hasOpenLoop(content, oneEnded), true, 'a unidade 2 continua em aberto');

  const bothEnded = [...oneEnded, { stepKey: loop.key, unit: 2, rounds: 5, ended: true }];
  assert.deepEqual(numbersOf(bothEnded, 2), [1, 2, 3, 4, 5, 6]);
  assert.equal(hasOpenLoop(content, bothEnded), false);
});

test('each round of a conditional block is a pass with its own row numbers', () => {
  const content = parseContent(fixtures.garment);
  const [front] = content.sections;
  const block = front.steps[1];
  const loops = [{ stepKey: block.key, unit: 1, rounds: 3, ended: false }];
  const inBlock = rows(expandOccurrences(content, loops))
    .filter((item) => item.blockKey === block.key);

  assert.deepEqual(inBlock.map((item) => item.pass), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual(inBlock.map((item) => item.rowNumber), [2, 3, 4, 5, 6, 7]);
});
