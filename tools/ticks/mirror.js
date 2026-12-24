/* Keeps every finished-session result (and reflection count) permanently, so the family planner fills itself in
   without anyone having to open the parents' link within 12 hours. Copies new messages from the planner's ntfy
   channel into family-planner/ticks/ticks.ndjson (same format as ntfy), kept for 70 days.
   Reflections keep only their counts here: the deed lists stay private (alert channel and the planner's own store). */
const fs = require('fs'), path = require('path');
const F = path.join(__dirname, '../../family-planner/ticks/ticks.ndjson');
(async () => {
  const old = fs.existsSync(F) ? fs.readFileSync(F, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
  const seen = new Set(old.map(m => m.id));
  const r = await fetch('https://ntfy.sh/sisd-plan-ticks-7f3a9c21e4/json?poll=1&since=12h');
  const fresh = (await r.text()).split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } })
    .filter(m => m && m.event === 'message' && !seen.has(m.id)).map(m => {
      let x; try { x = JSON.parse(m.message); } catch (e) { return null; }
      if (!x || !/^(MA|OA)$/.test(x.k) || !/^\d{4}-\d{2}-\d{2}$/.test(x.d)) return null;
      if (x.rf) x.rf = { g: +x.rf.g || 0, b: +x.rf.b || 0, n: +x.rf.n || 0, at: x.rf.at };
      return { id: m.id, time: m.time, event: 'message', message: JSON.stringify(x) };
    }).filter(Boolean);
  const keep = old.concat(fresh).filter(m => m.time > Date.now() / 1000 - 70 * 86400).sort((a, b) => a.time - b.time);
  if (!fresh.length && keep.length === old.length) { console.log('nothing new'); return; }
  fs.writeFileSync(F, keep.map(m => JSON.stringify(m)).join('\n') + '\n');
  console.log('added', fresh.length, 'kept', keep.length);
})().catch(e => { console.error(e); process.exit(1); });
