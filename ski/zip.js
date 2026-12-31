// Leest video's uit een zip zonder hem in één keer in het geheugen te laden, ook boven 4 GB (zip64).
// Video's die niet gecomprimeerd zijn, worden direct uit de zip gelezen. De rest wordt pas uitgepakt als hij nodig is.
const TYPE = { mov: 'video/quicktime', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm' };
const view = async b => new DataView(await b.arrayBuffer());
const big = (v, o) => Number(v.getBigUint64(o, true));
const broken = () => Error('deze zip is beschadigd of niet compleet');

export async function videosFromZip(zip) {
  const from = Math.max(0, zip.size - 65557), tail = await view(zip.slice(from));
  let e = tail.byteLength - 22;
  while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('dit is geen zip, of hij is niet compleet');
  let size = tail.getUint32(e + 12, true), at = tail.getUint32(e + 16, true);
  if (at === 0xffffffff || size === 0xffffffff || tail.getUint16(e + 10, true) === 0xffff) {
    const l = e - 20;
    if (l >= 0 && tail.getUint32(l, true) === 0x07064b50) {
      const p = big(tail, l + 8), r = await view(zip.slice(p, p + 56));
      if (r.byteLength < 56 || r.getUint32(0, true) !== 0x06064b50) throw broken();
      size = big(r, 40); at = big(r, 48);
    }
  }
  if (at + size > zip.size) throw broken();
  const dir = await view(zip.slice(at, at + size)), found = [], text = new TextDecoder();
  for (let o = 0; o + 46 <= dir.byteLength;) {
    if (dir.getUint32(o, true) !== 0x02014b50) throw broken();
    const flags = dir.getUint16(o + 8, true), method = dir.getUint16(o + 10, true), nl = dir.getUint16(o + 28, true), xl = dir.getUint16(o + 30, true);
    let packed = dir.getUint32(o + 20, true), full = dir.getUint32(o + 24, true), start = dir.getUint32(o + 42, true);
    const x = o + 46 + nl;
    if (x + xl > dir.byteLength) throw broken();
    const path = text.decode(new Uint8Array(dir.buffer, o + 46, nl));
    for (let q = x; q + 4 <= x + xl; q += 4 + dir.getUint16(q + 2, true)) {
      if (dir.getUint16(q, true) !== 1) continue;
      let z = q + 4;
      if (full === 0xffffffff) { full = big(dir, z); z += 8; }
      if (packed === 0xffffffff) { packed = big(dir, z); z += 8; }
      if (start === 0xffffffff) start = big(dir, z);
      break;
    }
    o = x + xl + dir.getUint16(o + 32, true);
    const name = path.split(/[\\/]/).pop(), type = TYPE[name.split('.').pop().toLowerCase()];
    if (!type || !full || name.startsWith('._') || path.startsWith('__MACOSX/')) continue;
    if (flags & 1) throw Error('deze zip heeft een wachtwoord');
    if (method !== 0 && method !== 8) throw Error('deze soort zip kan ik niet uitpakken');
    const h = await view(zip.slice(start, start + 30));
    if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw broken();
    const data = start + 30 + h.getUint16(26, true) + h.getUint16(28, true), part = zip.slice(data, data + packed, type);
    if (part.size !== packed) throw broken();
    if (method === 0) { found.push(new File([part], name, { type })); continue; }
    found.push({
      name, size: full, type,
      async load() {
        const b = await new Response(part.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
        if (b.size !== full) throw broken();
        return new File([b], name, { type });
      },
    });
  }
  return found;
}
