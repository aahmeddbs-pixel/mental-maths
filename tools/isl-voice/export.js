/* Builds sections.json: every "Read to me" section of the Islamic topics as it should be spoken.
   Run: node tools/isl-voice/export.js   (from the mental-maths repository) */
const fs = require('fs'), path = require('path');
global.window = globalThis;
const dir = path.join(__dirname, '../../family-planner/islamic');
['ma-1','ma-2','ma-3','ma-4','oa-1','oa-2'].forEach(f => require(path.join(dir, f + '.js')));
const PBUH = 'sallallahu alayhi wa sallam';
function ref(r){ // "Sahih al-Bukhari 6094, Sahih Muslim 2607" -> "reported by al-Bukhari and Muslim"
  const who = []; const add = w => { if (!who.includes(w)) who.push(w); };
  if (/Bukhari/.test(r)) add('al-Bukhari'); if (/Sahih Muslim/.test(r)) add('Muslim'); if (/Abi Dawud/.test(r)) add('Abu Dawud');
  if (/Tirmidhi/.test(r)) add('at-Tirmidhi'); if (/Nasa/.test(r)) add('an-Nasa’i'); if (/Darimi/.test(r)) add('ad-Darimi');
  return who.length ? 'reported by ' + who.join(' and ') : '';
}
function quran(r){ const m = r.match(/(?:Surah ([^,]+), )?Qur’an (\d+)(?::(\d+)(?:[–-](\d+))?)?/); if (!m) return 'from the Qur’an';
  return 'Qur’an, Surah ' + m[2] + (m[3] ? (m[4] ? ', verses ' + m[3] + ' to ' + m[4] : ', verse ' + m[3]) : ''); }
function clean(t){
  return String(t)
    .replace(/ﷺ/g, ', ' + PBUH + ',')
    .replace(/\(((?:Sahih|Sunan|Jami‘|Jami')[^)]*)\)/g, (_, r) => { const x = ref(r); return x ? '(' + x + ')' : ''; })
    .replace(/\(Qur’an ([\d:–\-, ]+)(?:, meaning)?\)/g, (_, r) => '(' + quran('Qur’an ' + r) + ')')
    .replace(/\((\d+:\d+(?:[–-]\d+)?)\)/g, (_, r) => '(' + quran('Qur’an ' + r) + ')')
    .replace(/[‘]/g, '').replace(/’/g, "'").replace(/[“”]/g, '"')
    .replace(/\s+,/g, ',').replace(/,\s*,/g, ',').replace(/,\s*\./g, '.').replace(/\s{2,}/g, ' ').trim();
}
const out = [];
for (const kid of ['MA', 'OA']) ISL[kid].forEach(t => {
  t.read.forEach((b, i) => { if (!b.h) return;
    const parts = [clean(b.h) + '.'];
    for (let j = i + 1; j < t.read.length && !t.read[j].h; j++){ const x = t.read[j];
      if (x.p) parts.push(clean(x.p));
      else if (x.q) parts.push('Allah says: ' + clean(x.q) + ' That is ' + quran(x.r) + '.');
      else if (x.hd) parts.push('The hadith: ' + clean(x.hd) + ' ' + (ref(x.r) ? 'R' + clean(ref(x.r)).slice(1) + '.' : ''));
      else if (x.list) parts.push(x.list.map(clean).map(s => /[.!?]$/.test(s) ? s : s + '.').join(' '));
      else if (x.stop) parts.push(clean(x.stop.replace(/^(Pause and think|Stop and think):\s*/, 'Stop and think. ')));
    }
    out.push({ key: kid + '-' + t.id + '-' + i, kid, topic: t.id, text: parts.join(' ').replace(/\s{2,}/g, ' ') });
  });
});
fs.writeFileSync(path.join(__dirname, 'sections.json'), JSON.stringify(out, null, 0));
console.log(out.length, 'sections,', out.reduce((a, s) => a + s.text.length, 0), 'characters');
