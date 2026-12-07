const stitch = (stitchTypeId: number, quantity: number) => (
  { kind: 'stitch', stitchTypeId, quantity }
);
const action = (text: string) => ({ kind: 'action', text });
const group = (count: number, ...instructions: object[]) => (
  { kind: 'group', repeat: { mode: 'fixed', count }, instructions }
);
const row = (instructions: object[], extra: object = {}) => ({ kind: 'row', instructions, ...extra });
const guidance = (text: string, requiresCompletion = true) => (
  { kind: 'guidance', text, requiresCompletion }
);

const CORR = 1;
const PBX = 2;
const PB = 3;
const PA = 5;
const AUM = 7;
const DIM = 8;

export const SEED_CONTENT: Record<string, object> = {
  'Amigurumi Urso Pelúcia': {
    sections: [
      {
        name: 'Cabeça',
        units: 1,
        steps: [
          row([action('Anel mágico'), stitch(PB, 6)], { expectedStitches: 6 }),
          row([group(6, stitch(AUM, 1))], { expectedStitches: 12 }),
          row([group(6, stitch(PB, 1), stitch(AUM, 1))], { expectedStitches: 18 }),
          row([stitch(PB, 18)], { rowCount: 3, expectedStitches: 18 }),
          guidance('Coloque os olhos de segurança.'),
          row([group(6, stitch(PB, 1), stitch(DIM, 1))], { expectedStitches: 12 }),
          row([group(6, stitch(DIM, 1))], { expectedStitches: 6 }),
          guidance('Encha a cabeça e feche a abertura.'),
        ],
      },
      {
        name: 'Orelhas',
        units: 2,
        steps: [
          row([action('Anel mágico'), stitch(PB, 6)], { expectedStitches: 6 }),
          row([stitch(PB, 6)], { rowCount: 2, expectedStitches: 6 }),
          guidance('Arremate deixando um fio longo para costurar.'),
        ],
      },
      {
        name: 'Montagem',
        units: 1,
        steps: [guidance('Costure as orelhas na cabeça.')],
      },
    ],
  },
  'Cachecol de Lã Clássico': {
    sections: [
      {
        name: 'Cachecol',
        units: 1,
        steps: [
          row([stitch(CORR, 33)], { expectedStitches: 33 }),
          row([stitch(PA, 30)], { until: 'atingir 1,5 m de comprimento', expectedStitches: 30 }),
          guidance('Arremate e esconda os fios.'),
        ],
      },
    ],
  },
  'Manta de Sofá Boho': {
    glossary: [
      {
        key: 'pipoca',
        term: 'Ponto pipoca',
        abbreviation: 'pip',
        definition: 'Cinco pontos altos no mesmo ponto de base, unidos pelo topo.',
      },
    ],
    sections: [
      {
        name: 'Quadrados',
        units: 12,
        steps: [
          row([action('Anel mágico'), stitch(PA, 12), stitch(PBX, 1)], { expectedStitches: 12 }),
          {
            kind: 'row_block',
            repeat: { mode: 'fixed', count: 2 },
            steps: [
              row([group(
                4,
                { kind: 'stitch', glossaryKey: 'pipoca', quantity: 1 },
                stitch(CORR, 2),
              )]),
              row([stitch(PB, 24)]),
            ],
          },
        ],
      },
      {
        name: 'Montagem',
        units: 1,
        steps: [
          guidance('Una os quadrados e faça o acabamento das bordas.'),
          guidance('Prenda as franjas nas duas pontas.'),
        ],
      },
    ],
  },
};
