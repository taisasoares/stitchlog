import assert from 'node:assert/strict';
import test from 'node:test';
import { RecipeContent } from '../recipe-content/content.types';
import { parseRecipeContent } from '../recipe-content/content.validator';
import { expandOccurrences } from '../recipe-content/occurrences';
import {
  applyAction,
  ExecutionActionError,
  initialState,
  summarize,
} from './execution-navigator';
import { ExecutionAction, ExecutionState } from './execution.types';

const stitch = (key: string, quantity = 1) => ({ kind: 'stitch', key, stitchTypeId: 3, quantity });
const row = (key: string, extra: object = {}) => (
  { kind: 'row', key, instructions: [stitch(`${key}-i`)], ...extra }
);
const group = (key: string, repeat: object, ...keys: string[]) => (
  { kind: 'group', key, repeat, instructions: keys.map((inner) => stitch(inner)) }
);
const section = (key: string, steps: object[], units = 1) => ({ key, name: key, units, steps });

function build(...sections: object[]): RecipeContent {
  const result = parseRecipeContent({ sections });
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.content;
}

function run(content: RecipeContent) {
  let state: ExecutionState = initialState(content);
  const api = {
    get state() { return state; },
    do(...actions: ExecutionAction[]) {
      for (const action of actions) state = applyAction(content, state, action);
      return api;
    },
    advance(times = 1) {
      for (let index = 0; index < times; index += 1) api.do({ type: 'advance' });
      return api;
    },
    where() {
      const { cursor } = state;
      if (!cursor) return 'fim';
      const place = `${cursor.stepKey}/${cursor.unit}/${cursor.pass}/${cursor.row ?? '-'}`;
      const position = state.rows.find((item) => item.stepKey === cursor.stepKey
        && item.unit === cursor.unit && item.pass === cursor.pass && item.row === cursor.row)?.position;
      if (!position) return place;
      return position.innerKey === null
        ? `${place} ${position.instructionKey}`
        : `${place} ${position.instructionKey}.${position.innerKey}x${position.repetition}`;
    },
    summary: () => summarize(content, state),
  };
  return api;
}

test('o caso combinado tem 9 carreiras por unidade e 18 no total', () => {
  const content = build(section('peca', [
    row('intervalo', {
      rowCount: 3,
      instructions: [group('g1', { mode: 'fixed', count: 2 }, 'a', 'b')],
    }),
    {
      kind: 'row_block',
      key: 'bloco',
      repeat: { mode: 'fixed', count: 3 },
      steps: [
        row('x', { instructions: [group('g2', { mode: 'fixed', count: 4 }, 'c', 'd')] }),
        row('y'),
      ],
    },
  ], 2));
  assert.equal(expandOccurrences(content).length, 18);

  const execution = run(content);
  assert.deepEqual(execution.summary(), {
    completedItems: 0, totalItems: 18, progress: 0, completed: false,
  });

  execution.advance(39);
  assert.equal(execution.where(), 'intervalo/2/1/1');
  assert.deepEqual(execution.summary(), {
    completedItems: 9, totalItems: 18, progress: 50, completed: false,
  });
  execution.advance(39);
  assert.equal(execution.where(), 'fim');
  assert.deepEqual(execution.summary(), {
    completedItems: 18, totalItems: 18, progress: 100, completed: true,
  });
  assert.throws(() => execution.advance(), ExecutionActionError);
});

test('avançar percorre instruções, instrução interna e repetição do grupo', () => {
  const content = build(section('s', [
    row('r', {
      instructions: [stitch('a'), group('g', { mode: 'fixed', count: 2 }, 'b', 'c'), stitch('d')],
    }),
    row('r2'),
  ]));
  const execution = run(content);
  const seen = [execution.where()];
  for (let index = 0; index < 6; index += 1) seen.push(execution.advance().where());
  assert.deepEqual(seen, [
    'r/1/1/1', 'r/1/1/1 g.bx1', 'r/1/1/1 g.cx1', 'r/1/1/1 g.bx2', 'r/1/1/1 g.cx2',
    'r/1/1/1 d', 'r2/1/1/1',
  ]);
  assert.equal(execution.state.rows[0].status, 'completed');
  assert.equal(execution.state.rows[0].groups.g.repetitions, 2);

  const back: string[] = [];
  for (let index = 0; index < 6; index += 1) back.push(execution.do({ type: 'back' }).where());
  assert.deepEqual(back, [
    'r/1/1/1 d', 'r/1/1/1 g.cx2', 'r/1/1/1 g.bx2', 'r/1/1/1 g.cx1', 'r/1/1/1 g.bx1', 'r/1/1/1 a',
  ]);
  assert.equal(execution.summary().completedItems, 1);
  assert.throws(() => execution.do({ type: 'back' }), /início/);
});

test('concluir uma carreira conclui as anteriores só da mesma unidade', () => {
  const content = build(section('asas', [row('r', { rowCount: 3 })], 2));
  const execution = run(content);
  execution.do({ type: 'goto', to: { stepKey: 'r', unit: 2, pass: 1, row: 2 } })
    .do({ type: 'complete_row' });
  assert.equal(execution.where(), 'r/2/1/3');
  assert.deepEqual(done(execution.state), ['r/2/1/1', 'r/2/1/2']);

  execution.advance();
  assert.equal(execution.where(), 'r/1/1/1');
  assert.equal(execution.summary().completed, false);

  assert.deepEqual(done(execution.state), ['r/2/1/1', 'r/2/1/2', 'r/2/1/3']);

  execution.state.rows.splice(execution.state.rows.findIndex((item) => item.row === 1), 1);
  execution.do({ type: 'goto', to: { stepKey: 'r', unit: 2, pass: 1, row: 2 } }).advance();
  assert.deepEqual(done(execution.state), ['r/2/1/2', 'r/2/1/3']);

  execution.do({ type: 'uncomplete_row', at: { stepKey: 'r', unit: 2, pass: 1, row: 2 } });
  assert.deepEqual(done(execution.state), []);
});

const done = (state: ExecutionState) => [
  ...state.rows.filter((item) => item.status === 'completed')
    .map((item) => `${item.stepKey}/${item.unit}/${item.pass}/${item.row}`),
  ...state.guidances.map((item) => `${item.stepKey}/${item.unit}/${item.pass}/-`),
].sort();

const mixed = () => build(
  section('s', [
    row('a', { instructions: [stitch('a1'), stitch('a2')] }),
    { kind: 'guidance', key: 'info', text: 'Leia', requiresCompletion: false },
    { kind: 'guidance', key: 'olhos', text: 'Coloque os olhos', requiresCompletion: true },
    { kind: 'row_block', key: 'bloco', repeat: { mode: 'fixed', count: 2 }, steps: [row('x')] },
    row('z', { rowCount: 2 }),
  ]),
  section('outra', [row('o')]),
);
const at = (stepKey: string, rowNumber: number | null = 1, pass = 1) => (
  { stepKey, unit: 1, pass, row: rowNumber }
);

test('a cadeia passa por blocos e orientações, nos dois sentidos, sem sair da seção', () => {
  const execution = run(mixed());
  execution.do({ type: 'goto', to: at('x', 1, 2) }).advance();
  assert.deepEqual(done(execution.state), ['a/1/1/1', 'olhos/1/1/-', 'x/1/1/1', 'x/1/2/1']);
  assert.equal(execution.where(), 'z/1/1/1');
  assert.equal(execution.state.rows.find((item) => item.stepKey === 'a')!.position!.instructionKey, 'a2');

  execution.do({ type: 'complete_row', at: at('o') });
  execution.do({ type: 'uncomplete_guidance', at: at('olhos', null) });
  assert.deepEqual(done(execution.state), ['a/1/1/1', 'o/1/1/1']);
  assert.equal(execution.state.rows.some((item) => item.stepKey === 'x'), false);

  const other = run(mixed());
  other.do({ type: 'complete_guidance', at: at('olhos', null) });
  assert.deepEqual(done(other.state), ['a/1/1/1', 'olhos/1/1/-']);
});

test('desmarcar mantém o começo das posteriores e não toca no que não estava concluído', () => {
  const execution = run(mixed());
  execution.do({ type: 'complete_row', at: at('x', 1, 2) });
  execution.do({ type: 'uncomplete_row', at: at('x') });
  assert.deepEqual(done(execution.state), ['a/1/1/1', 'olhos/1/1/-']);
  execution.do({ type: 'complete_row', at: at('z', 2) });
  const before = done(execution.state);
  execution.do({ type: 'uncomplete_row', at: at('a') }).do({ type: 'uncomplete_row', at: at('a') });
  assert.equal(before.length, 6);
  assert.deepEqual(done(execution.state), []);
});

test('a cadeia não encerra repetições condicionais', () => {
  const content = build(section('s', [row('altura', { until: 'atingir 20 cm' }), row('fim')]));
  const execution = run(content);
  execution.do({ type: 'complete_row', at: { stepKey: 'fim', unit: 1, pass: 1, row: 1 } });
  assert.deepEqual(done(execution.state), ['altura/1/1/1', 'fim/1/1/1']);
  assert.deepEqual([execution.summary().progress, execution.summary().completed], [null, false]);
});

test('orientações: as que exigem conclusão contam; as informativas só passam', () => {
  const content = build(section('s', [
    { kind: 'guidance', key: 'info', text: 'Leia', requiresCompletion: false },
    { kind: 'guidance', key: 'olhos', text: 'Coloque os olhos', requiresCompletion: true },
  ]));
  const execution = run(content);
  assert.throws(() => execution.do({ type: 'complete_guidance' }), /informativa/);
  assert.throws(() => execution.do({ type: 'complete_row' }), /não é uma carreira/);
  execution.advance();
  assert.equal(execution.summary().totalItems, 1);
  execution.advance();
  assert.equal(execution.where(), 'fim');
  assert.equal(execution.summary().completed, true);

  execution.do({ type: 'back' }).do({ type: 'uncomplete_guidance' });
  assert.deepEqual([execution.summary().completed, execution.summary().progress], [false, 0]);

  const onlyInfo = run(build(section('s', [
    { kind: 'guidance', key: 'a', text: 'Leia', requiresCompletion: false },
  ])));
  assert.equal(onlyInfo.summary().completed, false);
  assert.equal(onlyInfo.advance().summary().completed, true);
});

test('carreira condicional abre voltas até a condição ser atingida', () => {
  const content = build(section('s', [row('altura', { until: 'atingir 20 cm' }), row('fim')]));
  const execution = run(content);
  assert.equal(execution.summary().progress, null);

  execution.advance(2);
  assert.equal(execution.where(), 'altura/1/1/3');
  assert.equal(execution.summary().completed, false);

  execution.do({ type: 'end_condition', scope: 'rows' });
  assert.equal(execution.where(), 'fim/1/1/1');
  assert.deepEqual(execution.state.loops, [{ stepKey: 'altura', unit: 1, rounds: 2, ended: true }]);
  assert.deepEqual(execution.summary(), {
    completedItems: 2, totalItems: 3, progress: 66, completed: false,
  });
  assert.equal(expandOccurrences(content, execution.state.loops).at(-1)!.type, 'row');

  execution.do({ type: 'reopen_condition', scope: 'rows', stepKey: 'altura', unit: 1 });
  assert.equal(execution.where().startsWith('altura/1/1/2'), true);
  execution.advance();
  assert.equal(execution.where(), 'altura/1/1/3');
});

test('encerrar numa volta anterior não descarta o trabalho posterior', () => {
  const execution = run(build(section('s', [row('r', { until: 'medida' })])));
  execution.advance(3).do({ type: 'goto', to: { stepKey: 'r', unit: 1, pass: 1, row: 2 } })
    .do({ type: 'end_condition', scope: 'rows' });
  assert.equal(execution.state.loops[0].rounds, 3);
  assert.equal(execution.summary().completedItems, 3);
});

test('bloco condicional repete a sequência inteira, por unidade', () => {
  const content = build(section('manga', [{
    kind: 'row_block',
    key: 'b',
    repeat: { mode: 'until', condition: 'comprimento' },
    steps: [row('x'), row('y')],
  }], 2));
  const execution = run(content);
  execution.advance(2);
  assert.equal(execution.where(), 'x/1/2/1');
  execution.advance();
  execution.do({ type: 'end_condition', scope: 'rows' });
  assert.equal(execution.where(), 'y/1/2/1');
  execution.advance();
  assert.equal(execution.where(), 'x/2/1/1');
  assert.equal(execution.summary().progress, null);

  execution.advance(2).do({ type: 'end_condition', scope: 'rows' });
  assert.equal(execution.where(), 'fim');
  assert.deepEqual(execution.summary(), {
    completedItems: 6, totalItems: 6, progress: 100, completed: true,
  });
  assert.throws(() => execution.do({ type: 'end_condition', scope: 'rows' }), ExecutionActionError);
});

test('grupo condicional repete até ser encerrado', () => {
  const execution = run(build(section('s', [
    row('r', { instructions: [group('g', { mode: 'until', condition: 'fim' }, 'a', 'b'), stitch('c')] }),
  ])));
  assert.throws(
    () => execution.do({ type: 'end_condition', scope: 'rows' }),
    ExecutionActionError,
  );
  execution.advance(4);
  assert.equal(execution.where(), 'r/1/1/1 g.ax3');
  execution.do({ type: 'end_condition', scope: 'instructions' });
  assert.equal(execution.where(), 'r/1/1/1 c');
  assert.deepEqual(execution.state.rows[0].groups.g, { repetitions: 2, conditionMet: true });

  execution.do({ type: 'back' });
  assert.equal(execution.where(), 'r/1/1/1 g.bx2');
  execution.do({ type: 'reopen_condition', scope: 'instructions', instructionKey: 'g' }).advance();
  assert.equal(execution.where(), 'r/1/1/1 g.ax3');
});

test('reiniciar uma unidade apaga só o progresso dela', () => {
  const content = build(
    section('corpo', [row('c')]),
    section('asas', [row('a', { rowCount: 2 })], 2),
  );
  const execution = run(content);
  execution.advance(5);
  assert.equal(execution.summary().completed, true);
  execution.do({ type: 'restart_unit', sectionKey: 'asas', unit: 1 });
  assert.equal(execution.where(), 'a/1/1/1');
  assert.deepEqual(execution.summary(), {
    completedItems: 3, totalItems: 5, progress: 60, completed: false,
  });
  assert.throws(
    () => execution.do({ type: 'restart_unit', sectionKey: 'asas', unit: 3 }),
    ExecutionActionError,
  );
});

test('ações recusadas não alteram o estado recebido', () => {
  const content = build(section('s', [row('r')]));
  const state = initialState(content);
  const copy = structuredClone(state);
  assert.throws(() => applyAction(content, state, {
    type: 'goto', to: { stepKey: 'r', unit: 2, pass: 1, row: 1 },
  }), /não existe/);
  applyAction(content, state, { type: 'advance' });
  assert.deepEqual(state, copy);
});
