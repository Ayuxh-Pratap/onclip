// Development aid: writes benchmark | actual crops side by side, enlarged.
// usage: node scripts/dev/crop.mjs <benchmark.png> <actual.png> <out.png> <x> <y> <w> <h> [scale]
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const [a, b, out, xs, ys, ws, hs, ss] = process.argv.slice(2);
const [x, y, w, h, scale] = [xs, ys, ws, hs, ss ?? '3'].map(Number);
const images = [a, b].map((file) => PNG.sync.read(readFileSync(file)));
const gap = 8;
const result = new PNG({ width: w * scale * 2 + gap, height: h * scale });
result.data.fill(128);
images.forEach((image, index) => {
  for (let py = 0; py < h * scale; py += 1) {
    for (let px = 0; px < w * scale; px += 1) {
      const sx = x + Math.floor(px / scale);
      const sy = y + Math.floor(py / scale);
      const si = (sy * image.width + sx) * 4;
      const di = (py * result.width + px + index * (w * scale + gap)) * 4;
      image.data.copy(result.data, di, si, si + 4);
    }
  }
});
writeFileSync(out, PNG.sync.write(result));
