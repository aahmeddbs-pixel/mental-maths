/* Builds family-planner/islamic/quran/<unit>.json for every recitation in quran-units.js:
   Arabic (Uthmani), tajweed colour markup, transliteration and plain text from alquran.cloud (Tanzil text),
   and sound features + scoring anchors from the qaris' ayah recordings (everyayah.com). Also tests the scoring. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
global.window = globalThis;
const ROOT = path.join(__dirname, '../..'), ISLD = path.join(ROOT, 'family-planner/islamic');
require(path.join(ISLD, 'quran-units.js')); const Q = require(path.join(ISLD, 'qfeat.js'));
const OUT = path.join(ISLD, 'quran'); fs.mkdirSync(OUT, { recursive: true });
const TMP = '/tmp/qaudio'; fs.mkdirSync(TMP, { recursive: true });
const pad = (n, w) => String(n).padStart(w, '0');
const REFS = ['husary', 'minshawi'], ANCH = ['alafasy', 'abdulbasit'];
const URL = Object.fromEntries(ISL.QARIS.map(q => [q.id, q.url])); URL.ghamdi = 'https://everyayah.com/data/Ghamadi_40kbps/';
function pcm(qari, s, a, filt) {
  const mp3 = path.join(TMP, qari + pad(s, 3) + pad(a, 3) + '.mp3');
  if (!fs.existsSync(mp3)) execFileSync('curl', ['-sfL', '--retry', '4', '-o', mp3, URL[qari] + pad(s, 3) + pad(a, 3) + '.mp3']);
  const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', mp3, ...(filt ? ['-af', filt] : []), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
}
async function getJSON(u) { for (let i = 0; i < 5; i++) { try { const r = await fetch(u); if (r.ok) return (await r.json()).data; } catch (e) {} await new Promise(r => setTimeout(r, 2000 * (i + 1))); } throw new Error('fetch ' + u); }
const EDS = 'quran-uthmani,quran-tajweed,en.transliteration,quran-simple-clean';
const BASM = (s, n) => s !== 1 && s !== 9 && n === 1;
const dropBasm = (t, k) => t.split(' ').slice(k).join(' ');
const report = [];
(async () => {
  for (const U of ISL.QURAN) {
    const ayahs = [];
    for (let a = U.a[0]; a <= U.a[1]; a++) {
      const eds = await getJSON(`https://api.alquran.cloud/v1/ayah/${U.s}:${a}/editions/${EDS}`), E = Object.fromEntries(eds.map(e => [e.edition.identifier, e.text]));
      let ar = E['quran-uthmani'], tj = E['quran-tajweed'], tr = E['en.transliteration'], pl = E['quran-simple-clean'];
      if (BASM(U.s, a)) { const k = 4; if (ar.split(' ').length > k + 1 && /^بِسْمِ/.test(ar)) ar = dropBasm(ar, k);
        if (/بسم/.test(pl.split(' ')[0])) pl = dropBasm(pl, k); if (/بِسْمِ|بسم/.test(tj.replace(/\[[^\[]*\[/g, '').split(' ')[0])) tj = dropBasm(tj, k);
        if (/^Bismi/i.test(tr)) tr = tr.replace(/^Bismi\s+Allahi\s+alrrahmani\s+alrraheemi\s*/i, ''); }
      // sound: two reference qaris, anchors from two other qaris
      const R = REFS.map(q => Q.features(pcm(q, U.s, a)));
      const best = X => { let b = null; for (const r of R) { const c = Q.costs(r, X); if (!b || c.sound < b.sound) b = c; } return b; };
      const good = ANCH.map(q => best(Q.features(pcm(q, U.s, a))));
      const rev = ANCH.map(q => best(Q.features(pcm(q, U.s, a, 'areverse'))));
      const shuf = ANCH.map(q => { const x = pcm(q, U.s, a), n = x.length, k = Math.floor(n / 4), y = new Float32Array(n); [2, 0, 3, 1].forEach((p, i) => y.set(x.subarray(p * k, p * k + k), i * k)); return best(Q.features(y)); });
      const paus = ANCH.map(q => { const x = pcm(q, U.s, a), sr = 16000, out = []; for (let i = 0; i < x.length; i += 2 * sr) { out.push(x.subarray(i, i + 2 * sr)); out.push(new Float32Array(Math.round(1.3 * sr))); } const y = new Float32Array(out.reduce((s, b) => s + b.length, 0)); let o = 0; out.forEach(b => { y.set(b, o); o += b.length; }); return best(Q.features(y)); });
      const avg = (L, k) => L.reduce((s, c) => s + c[k], 0) / L.length;
      const g = { sound: avg(good, 'sound'), timing: avg(good, 'timing'), flow: avg(good, 'flow') };
      const anchors = { sound: [g.sound, Math.max(avg(rev, 'sound'), g.sound * 1.6)], timing: [Math.max(g.timing, 0.04), Math.max(avg(shuf, 'timing'), g.timing * 2.5, 0.3)], flow: [Math.max(g.flow, 0.005), Math.max(avg(paus, 'flow'), 0.12)] };
      ayahs.push({ n: a, ar, tj, tr, pl, dur: +R[0].dur.toFixed(2), refs: Object.fromEntries(REFS.map((q, i) => [q, Q.pack(R[i])])), anchors });
      // test: an unseen qari, a child-pitched voice, and the wrong ayah
      const pc = (x, opt) => { const s = Q.score(x, R, anchors, opt); return s ? Object.values(s.lines).join('/') : '-'; };
      const other = a < U.a[1] ? a + 1 : (U.a[0] < a ? a - 1 : null);
      report.push(`${U.id} ${a}: ghamdi ${pc(pcm('ghamdi', U.s, a))} · child-pitch ${pc(pcm('ghamdi', U.s, a, 'asetrate=16000*1.35,aresample=16000,atempo=0.8'))}` + (other ? ` · wrong ayah ${pc(pcm('ghamdi', U.s, other))}` : '') + ` · anchors ${JSON.stringify(anchors, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v)}`);
      console.log(report[report.length - 1]);
    }
    const basm = U.s !== 1 && U.s !== 9 && U.a[0] === 1;
    fs.writeFileSync(path.join(OUT, U.id + '.json'), JSON.stringify({ id: U.id, s: U.s, basmala: basm, ayahs }));
  }
  fs.writeFileSync(path.join(__dirname, 'report.txt'), report.join('\n') + '\n');
})().catch(e => { console.error(e); process.exit(1); });
