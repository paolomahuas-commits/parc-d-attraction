// Compresse les fichiers de modèles produits par les scripts Blender (tools/make_*.py).
// À relancer après chacun d'eux :  node tools/pack_models.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../js/', import.meta.url));
for (const name of ['character-data', 'models-data', 'creatures-data']) {
  const file = `${root}${name}.js`;
  const source = fs.readFileSync(file, 'utf8');
  if (source.includes('unpack(')) {
    console.log(`${name} : déjà compressé`);
    continue;
  }
  const head = source.split('\n')[0];
  const scale = /export const SCALE = ([\d.]+);/.exec(source)[1];
  const tree = JSON.parse(/export const MODELS = (\{[\s\S]*\});/.exec(source)[1]);
  const chunks = [];
  let at = 0;
  const push = (buffer) => {
    chunks.push(buffer);
    const where = [at, buffer.length];
    at += buffer.length;
    return where;
  };
  const words = (b64, stride) => {
    const raw = Buffer.from(b64, 'base64'), n = raw.length / 2, out = Buffer.alloc(raw.length);
    for (let k = 0; k < n; k++) {
      const d = (raw.readUInt16LE(k * 2) - (k >= stride ? raw.readUInt16LE((k - stride) * 2) : 0)) & 0xffff;
      out[k] = d & 255;
      out[n + k] = d >> 8;
    }
    return push(out);
  };
  const normals = (b64) => {
    const raw = Buffer.from(b64, 'base64'), out = Buffer.alloc(raw.length);
    for (let k = 0; k < raw.length; k++) out[k] = (raw[k] - (k >= 3 ? raw[k - 3] : 0)) & 255;
    return push(out);
  };
  for (const model of Object.values(tree)) {
    for (const part of Object.values(model)) {
      part.p = words(part.p, 3);
      part.n = normals(part.n);
      part.i = words(part.i, 1);
    }
  }
  const packed = zlib.gzipSync(Buffer.concat(chunks), { level: 9 }).toString('base64');
  const out = `${head}\nimport { unpack } from './paquet.js';\nexport const SCALE = ${scale};\nexport const MODELS = await unpack(${JSON.stringify(tree)},\n'${packed}');\n`;
  fs.writeFileSync(file, out);
  console.log(`${name} : ${source.length} → ${out.length} octets`);
}
