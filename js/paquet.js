// 254. Les modèles 3D sont rangés dans un seul paquet compressé par fichier (voir tools/pack_models.mjs) :
// une arborescence qui donne, pour chaque pièce, l'endroit et la longueur de ses données.
export async function unpack(tree, packed) {
  const zipped = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0));
  const stream = new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data = new Uint8Array(await new Response(stream).arrayBuffer());
  // Positions et indices sont rangés en écarts, octets faibles puis octets forts.
  const words = (at, length, stride, Type) => {
    const n = length / 2, out = new Type(n);
    for (let k = 0; k < n; k++) out[k] = (data[at + k] | (data[at + n + k] << 8)) + (k >= stride ? out[k - stride] : 0);
    return out.buffer;
  };
  const normals = (at, length) => {
    const out = new Int8Array(length);
    for (let k = 0; k < length; k++) out[k] = data[at + k] + (k >= 3 ? out[k - 3] : 0);
    return out.buffer;
  };
  for (const model of Object.values(tree)) {
    for (const part of Object.values(model)) {
      part.p = words(...part.p, 3, Int16Array);
      part.n = normals(...part.n);
      part.i = words(...part.i, 1, Uint16Array);
    }
  }
  return tree;
}
