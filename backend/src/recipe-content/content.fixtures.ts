import { STITCH_CATALOG } from './content.types';

type Abbreviation = typeof STITCH_CATALOG[number]['abbreviation'];

function stitch(abbreviation: Abbreviation, quantity: number, note?: string) {
  const { id } = STITCH_CATALOG.find((item) => item.abbreviation === abbreviation)!;
  return { kind: 'stitch', stitchTypeId: id, quantity, note };
}
const custom = (glossaryKey: string, quantity: number) => (
  { kind: 'stitch', glossaryKey, quantity }
);
const action = (text: string, quantity?: number) => ({ kind: 'action', text, quantity });
const times = (count: number, ...instructions: object[]) => (
  { kind: 'group', repeat: { mode: 'fixed', count }, instructions }
);
const samePoint = (...instructions: object[]) => (
  { ...times(1, ...instructions), samePoint: true }
);
const row = (expectedStitches: number | null, ...instructions: object[]) => (
  { kind: 'row', expectedStitches, instructions }
);
const interval = (rowCount: number, expectedStitches: number | null, ...instructions: object[]) => (
  { kind: 'row', rowCount, expectedStitches, instructions }
);
const todo = (text: string) => ({ kind: 'guidance', text, requiresCompletion: true });
const remark = (text: string) => ({ kind: 'guidance', text, requiresCompletion: false });
const section = (name: string, units: number, ...steps: object[]) => ({ name, units, steps });

const magicRing = () => [action('Faça um anel mágico'), stitch('pb', 6, 'no anel mágico')];
const shaping = (total: number, plain: number, change: 'aum' | 'dim') => (
  row(total, times(6, stitch('pb', plain), stitch(change, 1)))
);
const turn = () => [stitch('corr', 1), action('Vire o trabalho')];

export const chick = {
  sections: [
    section(
      'Corpo', 1,
      row(6, ...magicRing()),
      row(12, stitch('aum', 6)),
      shaping(18, 1, 'aum'),
      shaping(24, 2, 'aum'),
      shaping(30, 3, 'aum'),
      shaping(36, 4, 'aum'),
      interval(3, 36, stitch('pb', 36)),
      shaping(42, 5, 'aum'),
      interval(2, 42, stitch('pb', 42)),
      shaping(48, 6, 'aum'),
      interval(7, 48, stitch('pb', 48)),
      todo('Coloque os olhos'),
      shaping(42, 6, 'dim'),
      shaping(36, 5, 'dim'),
      shaping(30, 4, 'dim'),
      shaping(24, 3, 'dim'),
      shaping(18, 2, 'dim'),
      todo('Coloque fibra siliconada'),
      shaping(12, 1, 'dim'),
      row(6, stitch('dim', 6)),
    ),
    section(
      'Asas', 2,
      row(6, ...magicRing()),
      row(12, stitch('aum', 6)),
      interval(3, 12, stitch('pb', 12)),
      row(8, times(4, stitch('pb', 1), stitch('dim', 1))),
      row(null, stitch('pbx', 1)),
    ),
    section(
      'Bico', 1,
      row(6, ...magicRing()),
      row(
        null,
        stitch('pb', 1), stitch('aum', 1), stitch('pb', 1),
        stitch('pb', 1), stitch('aum', 1), stitch('pb', 1),
      ),
      row(10, stitch('pb', 2), stitch('aum', 1), stitch('pb', 3), stitch('aum', 1), stitch('pb', 1)),
      row(12, stitch('pb', 3), stitch('aum', 1), stitch('pb', 4), stitch('aum', 1), stitch('pb', 1)),
      todo('Finalize com 1 ponto baixíssimo'),
    ),
    section(
      'Pés', 2,
      row(6, ...magicRing()),
      row(
        13,
        stitch('aum', 2),
        times(3, stitch('pb', 1), stitch('pa', 1), stitch('pb', 1)),
        stitch('aum', 1),
      ),
    ),
    section('Montagem', 1, todo('Monte o amigurumi')),
  ],
};

export const duckFloat = {
  sections: [
    section(
      'Corpo', 1,
      todo('Faça 42 correntinhas e insira a agulha no primeiro ponto para formar um círculo'),
      interval(2, 42, stitch('pb', 42, 'em toda a volta')),
      row(
        60,
        stitch('pb', 4), stitch('aum', 1),
        times(5, stitch('pb', 8), stitch('aum', 1)),
        stitch('pb', 4),
      ),
      interval(5, 72, stitch('pb', 72, 'em toda a volta')),
    ),
    section(
      'Cabeça', 1,
      interval(4, 24, stitch('pb', 24, 'em toda a volta')),
      shaping(18, 2, 'dim'),
      remark('Os olhos devem ficar entre as carreiras 7 e 8, com seis pontos de distância'),
      shaping(12, 1, 'dim'),
    ),
    section(
      'Bico', 1,
      todo('Faça quatro correntinhas e comece no segundo ponto a partir da agulha'),
      row(null, stitch('pb', 1), stitch('mpa', 1), samePoint(stitch('pb', 1), stitch('mpa', 1))),
    ),
  ],
};

export const elephantExcerpts = {
  glossary: [{
    key: 'aum-mpa',
    term: 'Aumento de meio ponto alto',
    abbreviation: 'aum-mpa',
  }],
  sections: [
    section(
      'Alças da frente e de trás', 1,
      row(24, stitch('pb', 24, 'apenas nas alças de trás')),
      row(24, stitch('pb', 24, 'apenas nas alças da frente restantes')),
      row(24, stitch('pb', 24, 'em toda a volta')),
    ),
    section(
      'Tromba', 1,
      row(21, stitch('pb', 4), times(4, stitch('aum', 1), stitch('pb', 1)), stitch('pb', 5)),
    ),
    section(
      'Orelhas', 1,
      row(null, stitch('pb', 6, 'no anel mágico'), ...turn()),
      row(null, times(3, stitch('pb', 1), stitch('aum', 1)), ...turn()),
      row(
        null,
        stitch('mpa', 4), custom('aum-mpa', 1), stitch('mpa', 3), stitch('pb', 1),
        stitch('aum', 1), stitch('pb', 4), stitch('aum', 1), ...turn(),
      ),
      row(
        null,
        stitch('pb', 5), stitch('aum', 1), stitch('pb', 5), custom('aum-mpa', 1),
        stitch('mpa', 5), custom('aum-mpa', 1), action('Corte o fio'),
      ),
    ),
  ],
};

export const bag = {
  sections: [
    section('Fundo', 1, row(30, stitch('pb', 30))),
    section('Corpo', 1, {
      kind: 'row', until: 'atingir 25 cm de altura', expectedStitches: 60,
      instructions: [stitch('pa', 60)],
    }),
    section('Alças', 2, interval(40, 6, stitch('pb', 6))),
    section('Montagem', 1, todo('Costure o fundo ao corpo'), todo('Costure as alças')),
  ],
};

export const garment = {
  glossary: [{ key: 'concha', term: 'Ponto concha', abbreviation: 'conc' }],
  sections: [
    section(
      'Parte da frente', 1,
      row(40, stitch('pb', 40)),
      {
        kind: 'row_block',
        repeat: { mode: 'until', condition: 'atingir o comprimento desejado' },
        steps: [row(40, stitch('pa', 40)), row(40, stitch('pb', 40))],
      },
      row(null, action('Troque a cor do fio'), custom('concha', 8)),
    ),
    section(
      'Parte de trás', 1,
      row(40, { kind: 'group', repeat: { mode: 'until', condition: 'até o final da carreira' },
        instructions: [stitch('pb', 1)] }),
    ),
    section('Mangas', 2, interval(20, 30, stitch('pa', 30))),
    section('Montagem', 1, todo('Una os ombros'), todo('Costure as mangas')),
  ],
};

export const combined = {
  sections: [
    section(
      'Peça', 2,
      interval(3, 12, times(2, stitch('pb', 5), stitch('aum', 1))),
      {
        kind: 'row_block',
        repeat: { mode: 'fixed', count: 3 },
        steps: [
          row(12, times(4, stitch('pa', 2), stitch('dim', 1))),
          row(12, stitch('pb', 12)),
        ],
      },
    ),
  ],
};
