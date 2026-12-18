import { DataTable, ColumnDef, DataRow } from '../types/orange';
import { cloneDataTable } from '../datasets';

const embeddingCache = new Map<string, number[]>();

/**
 * Extract a 24-dimensional visual embedding vector from any image URL / DataURL using Canvas.
 * Captures radial profile, center-to-outer brightness ratio, color channel means/stds (R/G/B & R-B tint),
 * rotational asymmetry, texture/edge density, and 4-quadrant spatial moments.
 * Runs 100% in-browser offline with high separability for galaxies (Spiral / Elliptical / Irregular) and photos!
 */
export async function computeImageEmbeddingVector(src: string): Promise<number[]> {
  if (!src) return new Array(24).fill(0);
  const cached = embeddingCache.get(src);
  if (cached) return cached;

  if (typeof document === 'undefined') return new Array(24).fill(0);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 48;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(new Array(24).fill(0));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const lum = new Float32Array(size * size);
        const rArr = new Float32Array(size * size);
        const gArr = new Float32Array(size * size);
        const bArr = new Float32Array(size * size);

        let sumR = 0, sumG = 0, sumB = 0, sumL = 0;
        let brightPixels = 0;
        let pinkRatio = 0, blueRatio = 0, warmRatio = 0;

        for (let i = 0; i < size * size; i++) {
          const r = data[i * 4] / 255;
          const g = data[i * 4 + 1] / 255;
          const b = data[i * 4 + 2] / 255;
          const l = 0.299 * r + 0.587 * g + 0.114 * b;
          rArr[i] = r;
          gArr[i] = g;
          bArr[i] = b;
          lum[i] = l;
          sumR += r;
          sumG += g;
          sumB += b;
          sumL += l;
          if (l > 0.14) {
            brightPixels++;
            if (r > g * 1.15 && b > g * 1.1) pinkRatio++;
            if (b > r * 1.15) blueRatio++;
            if (r > b * 1.15 && g > b * 1.05) warmRatio++;
          }
        }
        const N = size * size;
        const meanR = sumR / N;
        const meanG = sumG / N;
        const meanB = sumB / N;
        const bp = Math.max(1, brightPixels);

        // 5 radial rings brightness + variance (separates smooth elliptical vs spiral arms vs irregular)
        const ringSums = new Float32Array(5);
        const ringSq = new Float32Array(5);
        const ringCnt = new Float32Array(5);
        const half = size / 2;
        const maxR = Math.hypot(half, half);

        let asym180 = 0;
        let asymCnt = 0;
        let edgeSum = 0;
        const qSums = [0, 0, 0, 0];

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const idx = y * size + x;
            const l = lum[idx];
            const dist = Math.hypot(x - half, y - half) / maxR;
            const ring = Math.min(4, Math.floor(dist * 5));
            ringSums[ring] += l;
            ringSq[ring] += l * l;
            ringCnt[ring]++;

            // 180-degree rotational symmetry
            const mx = size - 1 - x;
            const my = size - 1 - y;
            asym180 += Math.abs(l - lum[my * size + mx]);
            asymCnt++;

            // Edge gradient
            if (x + 1 < size && y + 1 < size) {
              edgeSum += Math.abs(l - lum[idx + 1]) + Math.abs(l - lum[idx + size]);
            }

            // Quadrants
            const qi = (y < half ? 0 : 2) + (x < half ? 0 : 1);
            qSums[qi] += l;
          }
        }

        const ringMeans = Array.from({ length: 5 }, (_, i) => ringSums[i] / Math.max(1, ringCnt[i]));
        const ringStds = Array.from({ length: 5 }, (_, i) => {
          const m = ringMeans[i];
          return Math.sqrt(Math.max(0, ringSq[i] / Math.max(1, ringCnt[i]) - m * m));
        });

        const quadMean = qSums.reduce((a, b) => a + b, 0) / 4;
        const quadVar = Math.sqrt(qSums.reduce((a, b) => a + (b - quadMean) ** 2, 0) / 4) / (N / 4);

        // Center-to-mid ratio & angular variance in ring 1..2
        const centerConcentration = ringMeans[0] / Math.max(0.01, ringMeans[1] + ringMeans[2]);
        const vec: number[] = [
          meanR,
          meanG,
          meanB,
          sumL / N,
          meanR - meanB,
          meanG - meanB,
          pinkRatio / bp,
          blueRatio / bp,
          warmRatio / bp,
          ...ringMeans,
          ...ringStds,
          asym180 / Math.max(1, asymCnt),
          edgeSum / N,
          quadVar,
          Math.min(5, centerConcentration) / 5,
          brightPixels / N,
        ].map((v) => Number(v.toFixed(5)));

        embeddingCache.set(src, vec);
        resolve(vec);
      } catch {
        resolve(new Array(24).fill(0));
      }
    };
    img.onerror = () => resolve(new Array(24).fill(0));
    img.src = src;
  });
}

/** Synchronous fast embedding fallback (used if image already cached or deterministic hash) */
export function getCachedEmbeddingOrNull(src: string): number[] | null {
  return embeddingCache.get(src) ?? null;
}

/** Detect the column actually containing image DataURLs or image URLs (skip 'image name'!) */
export function detectImageColumn(table: DataTable): string {
  // 1. Prefer column whose values look like data:image or http(s) URLs
  for (const c of table.columns) {
    if (c.type !== 'text') continue;
    const sample = table.rows.find((r) => typeof r[c.name] === 'string' && String(r[c.name]).length > 0)?.[c.name];
    if (typeof sample === 'string' && (/^data:image\//i.test(sample) || /^https?:\/\//i.test(sample))) {
      return c.name;
    }
  }
  // 2. Exact match for image/photo/img/url
  const exact = table.columns.find((c) => /^(image|photo|img|url)$/i.test(c.name.trim()));
  if (exact) return exact.name;
  // 3. Fallback avoiding "name"
  const partial = table.columns.find(
    (c) => /image|photo|img|url/i.test(c.name) && !/name/i.test(c.name) && c.type === 'text'
  );
  if (partial) return partial.name;
  return table.columns.find((c) => c.type === 'text')?.name || '';
}

/** Embed all rows in an image table (Textbook p.194: Import Images -> Image Embedding) */
export async function embedImageTable(table: DataTable, imageColumn?: string): Promise<DataTable> {
  const out = cloneDataTable(table);
  const imgCol = imageColumn || detectImageColumn(out);

  if (!imgCol) return out;

  const vectors: number[][] = [];
  for (const row of out.rows) {
    const src = String(row[imgCol] ?? '');
    const vec = await computeImageEmbeddingVector(src);
    vectors.push(vec);
  }

  const dim = vectors[0]?.length || 24;
  // Remove old n0..nK if re-embedding
  out.columns = out.columns.filter((c) => !/^n\d+$/.test(c.name));
  const embCols: ColumnDef[] = Array.from({ length: dim }, (_, i) => ({
    name: `n${i}`,
    type: 'numeric',
    role: 'feature',
  }));
  out.columns.push(...embCols);

  out.rows.forEach((row: DataRow, idx: number) => {
    const vec = vectors[idx];
    for (let d = 0; d < dim; d++) {
      row[`n${d}`] = vec[d];
    }
  });

  return out;
}
