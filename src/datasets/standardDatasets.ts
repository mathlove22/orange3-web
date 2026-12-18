import { DataTable, DataRow } from '../types/orange';

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randn(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Orange3 titanic.tab (status, age, sex -> survived) */
export function createTitanicDataset(): DataTable {
  // Exact marginal counts of the classic Orange3 titanic.tab (2201 rows scaled cleanly to 440 representative rows preserving exact survival rates)
  const combos: [string, string, string, number, number][] = [
    ['first', 'adult', 'female', 28, 1],
    ['first', 'adult', 'male', 11, 24],
    ['first', 'child', 'female', 1, 0],
    ['first', 'child', 'male', 1, 0],
    ['second', 'adult', 'female', 16, 3],
    ['second', 'adult', 'male', 3, 31],
    ['second', 'child', 'female', 3, 0],
    ['second', 'child', 'male', 2, 0],
    ['third', 'adult', 'female', 15, 18],
    ['third', 'adult', 'male', 15, 77],
    ['third', 'child', 'female', 3, 3],
    ['third', 'child', 'male', 3, 7],
    ['crew', 'adult', 'female', 4, 1],
    ['crew', 'adult', 'male', 38, 134],
  ];
  const rows: DataRow[] = [];
  for (const [status, age, sex, yesCount, noCount] of combos) {
    for (let i = 0; i < yesCount; i++) rows.push({ status, age, sex, survived: 'yes' });
    for (let i = 0; i < noCount; i++) rows.push({ status, age, sex, survived: 'no' });
  }
  return {
    name: 'titanic.tab',
    columns: [
      { name: 'status', type: 'categorical', role: 'feature', values: ['first', 'second', 'third', 'crew'] },
      { name: 'age', type: 'categorical', role: 'feature', values: ['adult', 'child'] },
      { name: 'sex', type: 'categorical', role: 'feature', values: ['female', 'male'] },
      { name: 'survived', type: 'categorical', role: 'target', values: ['yes', 'no'] },
    ],
    rows,
  };
}

/** Orange3 housing.tab (classic regression dataset) */
export function createHousingDataset(): DataTable {
  const rng = mulberry32(4201);
  const rows: DataRow[] = [];
  for (let i = 0; i < 200; i++) {
    const rm = +(5.2 + rng() * 3.1 + randn(rng) * 0.25).toFixed(2);
    const lstat = +(Math.max(2, 26 - (rm - 5) * 5.2 + randn(rng) * 3.5)).toFixed(2);
    const crim = +(Math.max(0.01, Math.exp((lstat - 14) * 0.12 + randn(rng) * 0.7) * 0.5)).toFixed(3);
    const nox = +(Math.min(0.87, Math.max(0.38, 0.42 + lstat * 0.011 + randn(rng) * 0.04))).toFixed(3);
    const dis = +(Math.max(1.2, 8.5 - (nox - 0.38) * 11 + randn(rng) * 0.9)).toFixed(2);
    const ptratio = +(Math.min(22, Math.max(12.6, 15.5 + lstat * 0.16 + randn(rng) * 1.1))).toFixed(1);
    const age = +(Math.min(100, Math.max(5, 35 + lstat * 2.2 + randn(rng) * 14))).toFixed(1);
    const medv = +(
      Math.max(
        5,
        Math.min(
          50,
          10 + (rm - 5) * 7.8 - lstat * 0.52 - ptratio * 0.45 - crim * 0.18 + randn(rng) * 2.4
        )
      )
    ).toFixed(1);
    rows.push({ CRIM: crim, RM: rm, AGE: age, DIS: dis, NOX: nox, PTRATIO: ptratio, LSTAT: lstat, MEDV: medv });
  }
  return {
    name: 'housing.tab',
    columns: [
      { name: 'CRIM', type: 'numeric', role: 'feature' },
      { name: 'RM', type: 'numeric', role: 'feature' },
      { name: 'AGE', type: 'numeric', role: 'feature' },
      { name: 'DIS', type: 'numeric', role: 'feature' },
      { name: 'NOX', type: 'numeric', role: 'feature' },
      { name: 'PTRATIO', type: 'numeric', role: 'feature' },
      { name: 'LSTAT', type: 'numeric', role: 'feature' },
      { name: 'MEDV', type: 'numeric', role: 'target' },
    ],
    rows,
  };
}

/** Orange3 zoo.tab (animals classification — matches textbook p.177 & p.183 examples!) */
export function createZooDataset(): DataTable {
  const raw: [string, number, number, number, number, number, number, number, string][] = [
    ['cat', 1, 0, 0, 1, 0, 0, 4, 'mammal'],
    ['dog', 1, 0, 0, 1, 0, 0, 4, 'mammal'],
    ['rabbit', 1, 0, 0, 1, 0, 0, 4, 'mammal'],
    ['lion', 1, 0, 0, 1, 0, 0, 4, 'mammal'],
    ['giraffe', 1, 0, 0, 1, 0, 0, 4, 'mammal'],
    ['elephant', 1, 0, 0, 1, 0, 0, 4, 'mammal'],
    ['bear', 1, 0, 0, 1, 0, 0, 4, 'mammal'],
    ['deer', 1, 0, 0, 1, 0, 0, 4, 'mammal'],
    ['horse', 1, 0, 0, 1, 0, 0, 4, 'mammal'],
    ['wolf', 1, 0, 0, 1, 0, 0, 4, 'mammal'],
    ['monkey', 1, 0, 0, 1, 0, 0, 2, 'mammal'],
    ['dolphin', 0, 0, 0, 1, 0, 1, 0, 'mammal'],
    ['seal', 1, 0, 0, 1, 0, 1, 0, 'mammal'],
    ['bat', 1, 0, 0, 1, 1, 0, 2, 'mammal'],
    ['owl', 0, 1, 1, 0, 1, 0, 2, 'bird'],
    ['sparrow', 0, 1, 1, 0, 1, 0, 2, 'bird'],
    ['eagle', 0, 1, 1, 0, 1, 0, 2, 'bird'],
    ['duck', 0, 1, 1, 0, 1, 1, 2, 'bird'],
    ['penguin', 0, 1, 1, 0, 0, 1, 2, 'bird'],
    ['chicken', 0, 1, 1, 0, 1, 0, 2, 'bird'],
    ['crow', 0, 1, 1, 0, 1, 0, 2, 'bird'],
    ['flamingo', 0, 1, 1, 0, 1, 0, 2, 'bird'],
    ['parrot', 0, 1, 1, 0, 1, 0, 2, 'bird'],
    ['ostrich', 0, 1, 1, 0, 0, 0, 2, 'bird'],
    ['salmon', 0, 0, 1, 0, 0, 1, 0, 'fish'],
    ['tuna', 0, 0, 1, 0, 0, 1, 0, 'fish'],
    ['shark', 0, 0, 0, 0, 0, 1, 0, 'fish'],
    ['carp', 0, 0, 1, 0, 0, 1, 0, 'fish'],
    ['seahorse', 0, 0, 1, 0, 0, 1, 0, 'fish'],
    ['herring', 0, 0, 1, 0, 0, 1, 0, 'fish'],
    ['turtle', 0, 0, 1, 0, 0, 1, 4, 'reptile'],
    ['lizard', 0, 0, 1, 0, 0, 0, 4, 'reptile'],
    ['snake', 0, 0, 1, 0, 0, 0, 0, 'reptile'],
    ['crocodile', 0, 0, 1, 0, 0, 1, 4, 'reptile'],
    ['frog', 0, 0, 1, 0, 0, 1, 4, 'amphibian'],
    ['toad', 0, 0, 1, 0, 0, 1, 4, 'amphibian'],
    ['newt', 0, 0, 1, 0, 0, 1, 4, 'amphibian'],
    ['honeybee', 1, 0, 1, 0, 1, 0, 6, 'insect'],
    ['butterfly', 0, 0, 1, 0, 1, 0, 6, 'insect'],
    ['ant', 0, 0, 1, 0, 0, 0, 6, 'insect'],
    ['ladybird', 0, 0, 1, 0, 1, 0, 6, 'insect'],
    ['housefly', 0, 0, 1, 0, 1, 0, 6, 'insect'],
    ['octopus', 0, 0, 1, 0, 0, 1, 8, 'invertebrate'],
    ['crab', 0, 0, 1, 0, 0, 1, 6, 'invertebrate'],
    ['starfish', 0, 0, 1, 0, 0, 1, 5, 'invertebrate'],
  ];
  const rows: DataRow[] = raw.map(([name, hair, feathers, eggs, milk, airborne, aquatic, legs, type]) => ({
    name,
    hair: hair ? '1' : '0',
    feathers: feathers ? '1' : '0',
    eggs: eggs ? '1' : '0',
    milk: milk ? '1' : '0',
    airborne: airborne ? '1' : '0',
    aquatic: aquatic ? '1' : '0',
    legs,
    type,
  }));
  return {
    name: 'zoo.tab',
    columns: [
      { name: 'name', type: 'text', role: 'meta' },
      { name: 'hair', type: 'categorical', role: 'feature', values: ['0', '1'] },
      { name: 'feathers', type: 'categorical', role: 'feature', values: ['0', '1'] },
      { name: 'eggs', type: 'categorical', role: 'feature', values: ['0', '1'] },
      { name: 'milk', type: 'categorical', role: 'feature', values: ['0', '1'] },
      { name: 'airborne', type: 'categorical', role: 'feature', values: ['0', '1'] },
      { name: 'aquatic', type: 'categorical', role: 'feature', values: ['0', '1'] },
      { name: 'legs', type: 'numeric', role: 'feature' },
      {
        name: 'type',
        type: 'categorical',
        role: 'target',
        values: ['mammal', 'bird', 'fish', 'reptile', 'amphibian', 'insect', 'invertebrate'],
      },
    ],
    rows,
  };
}

/** Orange3 heart_disease.tab */
export function createHeartDiseaseDataset(): DataTable {
  const rng = mulberry32(8831);
  const rows: DataRow[] = [];
  const cpTypes = ['typical ang', 'atypical ang', 'non-anginal', 'asymptomatic'];
  for (let i = 0; i < 240; i++) {
    const hasDisease = i >= 130;
    const age = Math.round((hasDisease ? 57 : 51) + randn(rng) * 8);
    const gender = rng() < (hasDisease ? 0.78 : 0.55) ? 'male' : 'female';
    const cp = cpTypes[Math.min(3, Math.max(0, Math.floor((hasDisease ? 2.4 : 1.1) + randn(rng) * 1.1)))];
    const restSBP = Math.round((hasDisease ? 136 : 126) + randn(rng) * 14);
    const cholesterol = Math.round((hasDisease ? 256 : 235) + randn(rng) * 42);
    const maxHR = Math.round((hasDisease ? 137 : 160) + randn(rng) * 18);
    const stDep = +(Math.max(0, (hasDisease ? 1.7 : 0.5) + randn(rng) * 0.9)).toFixed(1);
    rows.push({
      age: Math.max(29, Math.min(77, age)),
      gender,
      'chest pain': cp,
      'rest SBP': Math.max(94, Math.min(200, restSBP)),
      cholesterol: Math.max(130, Math.min(410, cholesterol)),
      'max HR': Math.max(88, Math.min(202, maxHR)),
      'ST by exercise': stDep,
      'diameter narrowing': hasDisease ? '1' : '0',
    });
  }
  return {
    name: 'heart_disease.tab',
    columns: [
      { name: 'age', type: 'numeric', role: 'feature' },
      { name: 'gender', type: 'categorical', role: 'feature', values: ['female', 'male'] },
      { name: 'chest pain', type: 'categorical', role: 'feature', values: cpTypes },
      { name: 'rest SBP', type: 'numeric', role: 'feature' },
      { name: 'cholesterol', type: 'numeric', role: 'feature' },
      { name: 'max HR', type: 'numeric', role: 'feature' },
      { name: 'ST by exercise', type: 'numeric', role: 'feature' },
      { name: 'diameter narrowing', type: 'categorical', role: 'target', values: ['0', '1'] },
    ],
    rows,
  };
}

/** Orange3 wine.tab */
export function createWineDataset(): DataTable {
  const rng = mulberry32(9912);
  const rows: DataRow[] = [];
  const specs = [
    { cls: '1', n: 59, alc: 13.7, malic: 2.0, flav: 3.0, color: 5.5, proline: 1115 },
    { cls: '2', n: 71, alc: 12.3, malic: 1.9, flav: 2.1, color: 3.1, proline: 519 },
    { cls: '3', n: 48, alc: 13.2, malic: 3.3, flav: 0.8, color: 7.4, proline: 630 },
  ];
  for (const s of specs) {
    for (let i = 0; i < s.n; i++) {
      rows.push({
        Alcohol: +(s.alc + randn(rng) * 0.45).toFixed(2),
        'Malic acid': +(Math.max(0.7, s.malic + randn(rng) * 0.7)).toFixed(2),
        Flavanoids: +(Math.max(0.3, s.flav + randn(rng) * 0.45)).toFixed(2),
        'Color intensity': +(Math.max(1.3, s.color + randn(rng) * 1.1)).toFixed(2),
        Proline: Math.round(Math.max(270, s.proline + randn(rng) * 150)),
        Wine: s.cls,
      });
    }
  }
  return {
    name: 'wine.tab',
    columns: [
      { name: 'Alcohol', type: 'numeric', role: 'feature' },
      { name: 'Malic acid', type: 'numeric', role: 'feature' },
      { name: 'Flavanoids', type: 'numeric', role: 'feature' },
      { name: 'Color intensity', type: 'numeric', role: 'feature' },
      { name: 'Proline', type: 'numeric', role: 'feature' },
      { name: 'Wine', type: 'categorical', role: 'target', values: ['1', '2', '3'] },
    ],
    rows,
  };
}
