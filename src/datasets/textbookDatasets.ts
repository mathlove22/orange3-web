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

/**
 * Textbook p.71-73: 태양광 발전 데이터 (결측치 2개 + 이상치 5개 포함!)
 */
export function createSolarPowerDataset(): DataTable {
  const rng = mulberry32(2024071);
  const rows: DataRow[] = [];
  for (let i = 0; i < 600; i++) {
    const day = Math.floor(i / 24) + 1;
    const hour = i % 24;
    const minute = (i % 2) * 30;
    const sunCurve = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));
    const humidity = +(Math.min(98, Math.max(18, 72 - sunCurve * 34 + randn(rng) * 11))).toFixed(2);
    const temp = +(Math.max(-5, Math.min(36, 12 + sunCurve * 13 + randn(rng) * 3.5))).toFixed(1);
    const wind = +(Math.max(0.2, 2.8 + randn(rng) * 1.3)).toFixed(1);
    const dhi = sunCurve > 0.05 ? Math.round(Math.max(0, sunCurve * 260 + randn(rng) * 35)) : 0;
    const dni = sunCurve > 0.05 ? Math.round(Math.max(0, sunCurve * 580 * (1 - humidity / 140) + randn(rng) * 55)) : 0;
    const power = sunCurve > 0.05
      ? +(Math.max(0, Math.min(92, (dhi * 0.09 + dni * 0.11) + randn(rng) * 3.2))).toFixed(4)
      : 0;

    rows.push({
      일: day,
      시: hour,
      분: minute,
      산란일사량: dhi,
      직달일사량: dni,
      풍속: wind,
      습도: humidity,
      온도: temp,
      '태양광 발전량(kW)': power,
    });
  }

  // Inject exact 2 missing values (산란일사량 1개, 풍속 1개) matching textbook p.71-72!
  rows[42]['산란일사량'] = null;
  rows[187]['풍속'] = null;

  // Inject exact 5 outliers where 습도 + 태양광 발전량(kW) > 150 matching textbook p.72-73!
  const outlierSpecs = [
    { idx: 112, hum: 80.98, pwr: 83.4152 },
    { idx: 205, hum: 84.2, pwr: 78.2691 },
    { idx: 318, hum: 88.5, pwr: 70.0913 },
    { idx: 440, hum: 91.2, pwr: 66.4136 },
    { idx: 511, hum: 97.4, pwr: 54.8054 },
  ];
  for (const o of outlierSpecs) {
    rows[o.idx]['습도'] = o.hum;
    rows[o.idx]['태양광 발전량(kW)'] = o.pwr;
    rows[o.idx]['산란일사량'] = 511;
    rows[o.idx]['직달일사량'] = 397;
  }

  return {
    name: '태양광 발전.xlsx',
    columns: [
      { name: '일', type: 'numeric', role: 'feature' },
      { name: '시', type: 'numeric', role: 'feature' },
      { name: '분', type: 'numeric', role: 'feature' },
      { name: '산란일사량', type: 'numeric', role: 'feature' },
      { name: '직달일사량', type: 'numeric', role: 'feature' },
      { name: '풍속', type: 'numeric', role: 'feature' },
      { name: '습도', type: 'numeric', role: 'feature' },
      { name: '온도', type: 'numeric', role: 'feature' },
      { name: '태양광 발전량(kW)', type: 'numeric', role: 'feature' },
    ],
    rows,
  };
}

/**
 * Textbook p.74-78 & p.192-193: calories.csv & exercise.csv (share User_ID for Merge Data!)
 */
export function createCaloriesPair(): { calories: DataTable; exercise: DataTable } {
  const rng = mulberry32(2024074);
  const calRows: DataRow[] = [];
  const exRows: DataRow[] = [];

  for (let i = 0; i < 400; i++) {
    const uid = 10000000 + Math.floor(rng() * 8999999);
    const gender = i % 2 === 0 ? 'female' : 'male';
    const age = Math.min(79, Math.max(20, Math.round(20 + rng() * 58)));
    const height = +(
      (gender === 'male' ? 184.5 : 164.4) + randn(rng) * (gender === 'male' ? 9.8 : 10.2)
    ).toFixed(1);
    const weight = +(
      (gender === 'male' ? 86.6 : 63.3) + (height - (gender === 'male' ? 184 : 164)) * 0.6 + randn(rng) * 7.5
    ).toFixed(1);
    const duration = +(Math.max(1, Math.min(30, 1 + Math.floor(rng() * 30)))).toFixed(1);
    const heartRate = Math.round(Math.max(67, Math.min(128, 76 + duration * 1.15 + randn(rng) * 4.5)));
    const bodyTemp = +(Math.min(41.5, Math.max(37.1, 37.3 + Math.sqrt(duration) * 0.67 + randn(rng) * 0.25))).toFixed(1);

    const calories = +(
      Math.max(
        1,
        -112 + duration * 6.55 + heartRate * 1.98 - (gender === 'female' ? 4 : -4) + age * 0.45 + randn(rng) * 8.2
      )
    ).toFixed(1);

    calRows.push({ User_ID: uid, Calories: calories });
    exRows.push({
      User_ID: uid,
      Gender: gender,
      Age: age,
      Height: Math.max(130, Math.min(220, height)),
      Weight: Math.max(38, Math.min(132, weight)),
      Duration: duration,
      Heart_Rate: heartRate,
      Body_Temp: bodyTemp,
    });
  }

  return {
    calories: {
      name: 'calories.csv',
      columns: [
        { name: 'User_ID', type: 'numeric', role: 'feature' },
        { name: 'Calories', type: 'numeric', role: 'feature' },
      ],
      rows: calRows,
    },
    exercise: {
      name: 'exercise.csv',
      columns: [
        { name: 'User_ID', type: 'numeric', role: 'feature' },
        { name: 'Gender', type: 'categorical', role: 'feature', values: ['female', 'male'] },
        { name: 'Age', type: 'numeric', role: 'feature' },
        { name: 'Height', type: 'numeric', role: 'feature' },
        { name: 'Weight', type: 'numeric', role: 'feature' },
        { name: 'Duration', type: 'numeric', role: 'feature' },
        { name: 'Heart_Rate', type: 'numeric', role: 'feature' },
        { name: 'Body_Temp', type: 'numeric', role: 'feature' },
      ],
      rows: exRows,
    },
  };
}

/**
 * Textbook p.79: 전국 초중등학교 위치 표준 데이터 샘플 (Geo Map + Time Slice!)
 */
export function createKoreaSchoolsDataset(): DataTable {
  const rng = mulberry32(19460505);
  const hubs: [string, number, number, number][] = [
    ['서울', 37.566, 126.978, 55],
    ['경기', 37.275, 127.009, 50],
    ['인천', 37.456, 126.705, 22],
    ['부산', 35.179, 129.075, 32],
    ['대구', 35.871, 128.601, 24],
    ['대전', 36.35, 127.385, 18],
    ['광주', 35.16, 126.851, 18],
    ['울산', 35.538, 129.311, 14],
    ['강원', 37.75, 128.25, 22],
    ['충북', 36.63, 127.7, 16],
    ['충남', 36.52, 126.8, 18],
    ['전북', 35.82, 127.15, 18],
    ['전남', 34.82, 126.89, 18],
    ['경북', 36.49, 128.88, 22],
    ['경남', 35.24, 128.4, 22],
    ['제주', 33.48, 126.52, 12],
  ];
  const levels = ['초등학교', '중학교', '고등학교'];
  const rows: DataRow[] = [];
  let seq = 1;
  for (const [region, lat0, lon0, count] of hubs) {
    for (let i = 0; i < count; i++) {
      const level = rng() < 0.52 ? '초등학교' : rng() < 0.78 ? '중학교' : '고등학교';
      // Give a distinct historical spike in 1946 matching textbook p.79!
      const year =
        rng() < 0.16
          ? 1946
          : Math.min(2022, Math.max(1910, Math.round(1945 + rng() * 75)));
      const month = String(Math.floor(rng() * 12) + 1).padStart(2, '0');
      const day = String(Math.floor(rng() * 28) + 1).padStart(2, '0');
      rows.push({
        학교명: `${region}${seq++}${level}`,
        '학교급 구분': level,
        설립일자: `${year}-${month}-${day}`,
        위도: +(lat0 + randn(rng) * 0.24).toFixed(5),
        경도: +(lon0 + randn(rng) * 0.26).toFixed(5),
      });
    }
  }
  return {
    name: '전국 초중등학교 위치 표준 데이터.csv',
    columns: [
      { name: '학교명', type: 'text', role: 'meta' },
      { name: '학교급 구분', type: 'categorical', role: 'feature', values: levels },
      { name: '설립일자', type: 'datetime', role: 'feature' },
      { name: '위도', type: 'numeric', role: 'feature' },
      { name: '경도', type: 'numeric', role: 'feature' },
    ],
    rows,
  };
}

/**
 * Textbook p.196-197: 불법 조업 의심 선박 AIS 데이터 샘플 (Geo Map + Select Rows + k-Means!)
 */
export function createAisVesselsDataset(): DataTable {
  const rng = mulberry32(2022196);
  const rows: DataRow[] = [];
  const vesselClasses = ['drifting_longlines', 'squid_jigger', 'trawlers', 'tuna_purse_seines', 'other'];

  // Clusters in waters around Korea (30~50 lat, 120~135 lon) + global hotspots
  const clusters: { flag: string; lat: number; lon: number; spread: number; n: number }[] = [
    { flag: 'KOR', lat: 34.4, lon: 127.5, spread: 1.1, n: 45 },
    { flag: 'KOR', lat: 37.2, lon: 130.6, spread: 1.3, n: 40 },
    { flag: 'KOR', lat: 35.8, lon: 124.9, spread: 0.9, n: 38 },
    { flag: 'KOR', lat: 32.5, lon: 126.4, spread: 1.0, n: 35 },
    { flag: 'KOR', lat: 41.2, lon: 131.5, spread: 1.2, n: 24 },
    { flag: 'KOR', lat: -12.5, lon: -79.2, spread: 2.5, n: 18 },
    { flag: 'KOR', lat: 5.2, lon: 162.4, spread: 3.0, n: 18 },
    { flag: 'CHN', lat: 34.2, lon: 123.5, spread: 1.8, n: 55 },
    { flag: 'CHN', lat: 38.5, lon: 122.4, spread: 1.4, n: 35 },
    { flag: 'JPN', lat: 36.4, lon: 133.5, spread: 1.5, n: 35 },
    { flag: 'RUS', lat: 44.2, lon: 134.1, spread: 1.5, n: 25 },
    { flag: 'TWN', lat: 31.4, lon: 125.6, spread: 1.4, n: 20 },
  ];

  let gid = 1001;
  for (const c of clusters) {
    for (let i = 0; i < c.n; i++) {
      const lat = +(c.lat + randn(rng) * c.spread).toFixed(4);
      const lon = +(c.lon + randn(rng) * c.spread).toFixed(4);
      rows.push({
        gap_id: `G${gid++}`,
        flag: c.flag,
        vessel_class: vesselClasses[Math.floor(rng() * vesselClasses.length)],
        gap_end_lat: lat,
        gap_end_lon: lon,
        gap_hours: +(Math.max(12, 18 + rng() * 140)).toFixed(1),
        vessel_tonnage_gt: Math.round(120 + rng() * 1200),
      });
    }
  }
  return {
    name: 'ais_disabling_events.csv',
    columns: [
      { name: 'gap_id', type: 'text', role: 'meta' },
      { name: 'flag', type: 'categorical', role: 'feature', values: ['KOR', 'CHN', 'JPN', 'RUS', 'TWN'] },
      { name: 'vessel_class', type: 'categorical', role: 'feature', values: vesselClasses },
      { name: 'gap_end_lat', type: 'numeric', role: 'feature' },
      { name: 'gap_end_lon', type: 'numeric', role: 'feature' },
      { name: 'gap_hours', type: 'numeric', role: 'feature' },
      { name: 'vessel_tonnage_gt', type: 'numeric', role: 'feature' },
    ],
    rows,
  };
}

/**
 * Textbook p.202-203: 초미세먼지(PM2.5) + 기상 데이터 샘플
 */
export function createPm25Dataset(): DataTable {
  const rng = mulberry32(2024202);
  const daysOfWeek = ['월', '화', '수', '목', '금', '토', '일'];
  const rows: DataRow[] = [];
  for (let i = 0; i < 360; i++) {
    const dt = new Date(2018, 0, 1 + i);
    const dateStr = dt.toISOString().slice(0, 10);
    const dow = daysOfWeek[dt.getDay() === 0 ? 6 : dt.getDay() - 1];
    const season = Math.cos(((i - 30) / 365) * 2 * Math.PI); // winter high
    const temp = +(13 - season * 14 + randn(rng) * 4).toFixed(1);
    const wind = +(Math.max(0.4, 2.2 + randn(rng) * 0.9)).toFixed(1);
    const hum = +(Math.min(95, Math.max(25, 60 - season * 12 + randn(rng) * 14))).toFixed(1);
    const pressure = +(1015 + season * 8 + randn(rng) * 5).toFixed(1);
    const co = +(Math.max(0.2, 0.45 + season * 0.18 - wind * 0.05 + randn(rng) * 0.12)).toFixed(2);
    const no2 = +(Math.max(0.008, 0.028 + season * 0.01 - wind * 0.004 + randn(rng) * 0.008)).toFixed(3);
    const o3 = +(Math.max(0.005, 0.025 - season * 0.012 + randn(rng) * 0.007)).toFixed(3);
    const visibility = Math.round(Math.max(250, Math.min(2000, 1650 - co * 800 - hum * 4 + randn(rng) * 180)));
    const pm25 = Math.round(
      Math.max(4, 14 + co * 36 + no2 * 240 - wind * 3.8 - visibility * 0.009 + season * 5 + randn(rng) * 4.5)
    );
    const pm10 = Math.round(pm25 * 1.75 + 8 + randn(rng) * 6);
    rows.push({
      날짜: dateStr,
      요일: dow,
      PM10: pm10,
      PM25: pm25,
      오존: o3,
      이산화질소: no2,
      일산화탄소: co,
      '평균기온(℃)': temp,
      '평균 풍속(m/s)': wind,
      '평균 상대습도(%)': hum,
      '평균 현지기압(hPa)': pressure,
      가시거리: visibility,
    });
  }
  rows[28]['가시거리'] = null;
  rows[145]['평균 풍속(m/s)'] = null;
  return {
    name: '초미세먼지_기상데이터.csv',
    columns: [
      { name: '날짜', type: 'datetime', role: 'feature' },
      { name: '요일', type: 'categorical', role: 'feature', values: daysOfWeek },
      { name: 'PM10', type: 'numeric', role: 'skip' },
      { name: 'PM25', type: 'numeric', role: 'target' },
      { name: '오존', type: 'numeric', role: 'feature' },
      { name: '이산화질소', type: 'numeric', role: 'feature' },
      { name: '일산화탄소', type: 'numeric', role: 'feature' },
      { name: '평균기온(℃)', type: 'numeric', role: 'feature' },
      { name: '평균 풍속(m/s)', type: 'numeric', role: 'feature' },
      { name: '평균 상대습도(%)', type: 'numeric', role: 'feature' },
      { name: '평균 현지기압(hPa)', type: 'numeric', role: 'feature' },
      { name: '가시거리', type: 'numeric', role: 'feature' },
    ],
    rows,
  };
}

/**
 * Procedural Galaxy Image Dataset generator (Textbook p.80 & p.194-195: 나선은하 / 불규칙은하 / 타원은하)
 * Renders realistic astronomical images to data URLs in browser so students can test Image Analytics without local files!
 */
let cachedGalaxyDataset: DataTable | null = null;

function renderGalaxyImage(category: '나선은하' | '불규칙은하' | '타원은하', seed: number): string {
  const rng = mulberry32(seed);
  if (typeof document === 'undefined') return '';
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Deep space background
  ctx.fillStyle = '#050711';
  ctx.fillRect(0, 0, size, size);

  // Faint background stars
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = `rgba(220,230,255,${0.25 + rng() * 0.5})`;
    ctx.fillRect(rng() * size, rng() * size, 1, 1);
  }

  const cx = size / 2 + (rng() - 0.5) * 6;
  const cy = size / 2 + (rng() - 0.5) * 6;

  if (category === '타원은하') {
    // Smooth warm golden-white elliptical glow
    const angle = rng() * Math.PI;
    const rx = 24 + rng() * 10;
    const ry = rx * (0.55 + rng() * 0.35);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
    grad.addColorStop(0, 'rgba(255, 248, 225, 1)');
    grad.addColorStop(0.28, 'rgba(255, 224, 168, 0.88)');
    grad.addColorStop(0.62, 'rgba(225, 175, 110, 0.38)');
    grad.addColorStop(1, 'rgba(30, 20, 10, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (category === '나선은하') {
    // Bright core + bluish swirling spiral arms
    const arms = rng() < 0.7 ? 2 : 3;
    const baseAngle = rng() * Math.PI * 2;
    const twist = 2.6 + rng() * 1.4;
    const tilt = 0.65 + rng() * 0.35;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rng() * Math.PI);
    ctx.scale(1, tilt);

    // Spiral arms dots & glow
    for (let a = 0; a < arms; a++) {
      const armOffset = (a * Math.PI * 2) / arms + baseAngle;
      for (let t = 0.12; t <= 1.0; t += 0.015) {
        const r = t * 36;
        const theta = armOffset + t * twist;
        for (let k = 0; k < 3; k++) {
          const scatter = (rng() - 0.5) * (3 + t * 5);
          const x = Math.cos(theta) * r + scatter;
          const y = Math.sin(theta) * r + scatter;
          const alpha = (1 - t * 0.72) * (0.45 + rng() * 0.5);
          ctx.fillStyle = rng() < 0.75
            ? `rgba(130, 185, 255, ${alpha})`
            : `rgba(215, 235, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.3 + rng() * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Core bulge
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, 12);
    core.addColorStop(0, 'rgba(255, 252, 235, 1)');
    core.addColorStop(0.5, 'rgba(210, 225, 255, 0.75)');
    core.addColorStop(1, 'rgba(90, 140, 240, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // 불규칙은하: asymmetric chaotic pink/cyan star-forming knots without central symmetry
    const knots = 8 + Math.floor(rng() * 7);
    for (let k = 0; k < knots; k++) {
      const kx = cx + (rng() - 0.5) * 44;
      const ky = cy + (rng() - 0.5) * 44;
      const kr = 6 + rng() * 11;
      const isPink = rng() < 0.45;
      const g = ctx.createRadialGradient(kx, ky, 0.5, kx, ky, kr);
      if (isPink) {
        g.addColorStop(0, 'rgba(255, 155, 215, 0.92)');
        g.addColorStop(0.5, 'rgba(210, 95, 185, 0.45)');
        g.addColorStop(1, 'rgba(80, 20, 90, 0)');
      } else {
        g.addColorStop(0, 'rgba(170, 235, 255, 0.85)');
        g.addColorStop(0.5, 'rgba(95, 160, 225, 0.4)');
        g.addColorStop(1, 'rgba(20, 40, 90, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(kx, ky, kr, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let s = 0; s < 45; s++) {
      const sx = cx + (rng() - 0.5) * 52;
      const sy = cy + (rng() - 0.5) * 52;
      ctx.fillStyle = rng() < 0.4 ? 'rgba(255,170,220,0.85)' : 'rgba(190,235,255,0.8)';
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
  }

  return canvas.toDataURL('image/png');
}

export function createGalaxyImagesDataset(): DataTable {
  if (cachedGalaxyDataset) return cachedGalaxyDataset;
  const categories: ('나선은하' | '불규칙은하' | '타원은하')[] = ['나선은하', '불규칙은하', '타원은하'];
  const rows: DataRow[] = [];
  let idx = 1;
  for (const cat of categories) {
    for (let i = 1; i <= 20; i++) {
      const url = renderGalaxyImage(cat, idx * 977 + i * 31);
      rows.push({
        category: cat,
        'image name': `${cat}${i}`,
        image: url,
        size: url.length,
        width: 96,
        height: 96,
      });
      idx++;
    }
  }
  cachedGalaxyDataset = {
    name: '은하 이미지 (60 images / 3 categories)',
    isImageTable: true,
    columns: [
      { name: 'category', type: 'categorical', role: 'target', values: categories },
      { name: 'image name', type: 'text', role: 'meta' },
      { name: 'image', type: 'text', role: 'meta' },
      { name: 'size', type: 'numeric', role: 'meta' },
      { name: 'width', type: 'numeric', role: 'meta' },
      { name: 'height', type: 'numeric', role: 'meta' },
    ],
    rows,
  };
  return cachedGalaxyDataset;
}
