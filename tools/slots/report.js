/* Slot report emails. Runs every 5 minutes on GitHub. When a study slot on the family planner has ended (one minute
   after its end time), emails Dad what happened in it, whether or not the child opened or submitted anything:
   started or not, time studied and active time, questions and score, what was done, what went well, what to improve,
   what is carried to tomorrow (knowledge gaps, missed minutes, a missed reflection), time away from the screen and
   idle spells, and the child's own reflection. Data: the planner's channel (slot plans from the planner, progress
   notes from Study Plus, the Pilot Academy and the Islamic page). Sent to Dad's ntfy alerts channel, and by email once the SLOT_EMAIL secret is set. */
const fs = require('fs'), path = require('path');
const TOPIC = 'https://ntfy.sh/sisd-plan-ticks-7f3a9c21e4/json?poll=1&since=20h';
const OUT = 'sisd-sp-031ed9e22c9e0187';   // Dad's alerts channel in the ntfy app
const STATE = path.join(__dirname, 'sent.json'), START = +(process.env.START || 0);
const NAME = { MA: 'Mikaeel', OA: 'Omar' };
const OAG = { maths: ['Maths', 'Tables'], spelling: ['Spelling'], lessons: ['Explore', 'Writing'] }, MAG = { maths: 'Maths', english: 'English', science: 'Science', ins: 'I&S' };
const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const mins = ms => { const m = Math.round((ms || 0) / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
const clock = ms => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' });
const dayStart = d => Date.parse(d + 'T00:00:00+04:00');
(async () => {
  const st = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : { sent: {} };
  const now = Date.now();
  Object.keys(st.sent).forEach(k => { if (now - st.sent[k] > 4 * 864e5) delete st.sent[k]; });
  const raw = await (await fetch(TOPIC)).text();
  const M = raw.split('\n').map(l => { try { const m = JSON.parse(l); if (m.event !== 'message') return null; const x = JSON.parse(m.message); x._t = m.time * 1000; return x; } catch (e) { return null; } }).filter(Boolean);
  if (process.env.TEST) { const d = new Date(now + 4 * 3600e3).toISOString().slice(0, 10), m0 = Math.floor((now - dayStart(d)) / 60000) - 31;
    M.push({ t: 'plan', k: 'MA', d, at: now, slots: [{ i: 'TEST', ti: 'TEST EMAIL (sample data)', s: m0, e: m0 + 30, m: 30, subj: 'Maths' }] },
      { t: 'rep', k: 'MA', d, i: 'TEST', sid: 'test', t0: now - 31 * 6e4, at: now - 6e4, act: 26 * 6e4, wall: 30 * 6e4, qn: 22, right: 18, pm: 25, pq: 20, aw: [1, 40000], idl: [0, 0], st: 'done', log: ['Sample: Fractions set 1'], refl: { l: 'sample reflection', d: 'sample', i: 'sample' } }); }
  const plans = {}; M.filter(x => x.t === 'plan' && x.k && x.d && Array.isArray(x.slots)).forEach(x => { const k = x.k + '|' + x.d; if (!plans[k] || x.at > plans[k].at) plans[k] = x; });
  let sent = 0;
  for (const P of Object.values(plans)) for (const sl of P.slots) {
    const s0 = dayStart(P.d) + sl.s * 60000, e0 = dayStart(P.d) + sl.e * 60000, key = P.k + '|' + P.d + '|' + sl.i;
    if (now < e0 + 60000 || now - e0 > 14 * 3600000 || e0 < START || st.sent[key]) continue;
    const near = x => (x.t0 || x._t) < e0 + 20 * 60000 && (x.at || x._t) > s0 - 15 * 60000;
    const subjOK = x => { if (!x.g) return false; if (P.k === 'OA') return (OAG[x.g] || []).includes(sl.subj); return MAG[x.g] === sl.subj; };
    const mine = x => x.k === P.k && x.d === P.d && (x.i ? x.i === sl.i : subjOK(x) && near(x));
    const reps = {}; M.filter(x => x.t === 'rep' && mine(x)).forEach(x => { const o = reps[x.sid]; if (!o || x.at >= o.at) reps[x.sid] = x; });
    const R = Object.values(reps), subs = M.filter(x => x.t === 'sub' && mine(x)), ticks = M.filter(x => !x.t && x.k === P.k && x.d === P.d && x.i === sl.i);
    const rfl = M.filter(x => x.t === 'rfl' && mine(x)), refl = (R.find(r => r.refl) || {}).refl;
    const act = R.reduce((a, r) => a + (r.act || 0), 0) || subs.reduce((a, x) => Math.max(a, x.act || 0), 0) || (ticks.length ? Math.max(...ticks.map(t => t.m || 0)) * 60000 : 0);
    const wall = R.reduce((a, r) => a + (r.wall || 0), 0) || subs.reduce((a, x) => Math.max(a, x.wall || 0), 0);
    const qn = R.reduce((a, r) => a + (r.qn || 0), 0) || subs.reduce((a, x) => a + (x.qn || 0), 0), right = R.reduce((a, r) => a + (r.right || 0), 0) || subs.reduce((a, x) => a + (x.right || 0), 0);
    const aw = R.reduce((a, r) => [a[0] + ((r.aw || [])[0] || 0), a[1] + ((r.aw || [])[1] || 0)], [0, 0]), idl = R.reduce((a, r) => [a[0] + ((r.idl || [])[0] || 0), a[1] + ((r.idl || [])[1] || 0)], [0, 0]);
    const last = R.reduce((a, r) => Math.max(a, r.at || 0), 0), anyDone = R.some(r => r.st === 'done') || ticks.length > 0;
    const pm = (R[0] && R[0].pm) || Math.round(sl.m * 25 / 30), pq = (R[0] && R[0].pq) || 0;
    let status;
    if (!R.length && !subs.length && !ticks.length) status = 'NOT STARTED: nothing was opened for this slot';
    else if (anyDone) status = 'COMPLETED';
    else if (now - last < 4 * 60000) status = 'STILL WORKING (report sent at the slot end; the session is still running)';
    else if (R.some(r => r.st === 'inc')) status = 'INCOMPLETE: time ran out before the minimum was reached';
    else if (R.some(r => r.st === 'closed' || r.st === 'left')) status = 'LEFT BEFORE THE END: the page was closed';
    else status = 'INCOMPLETE: stopped before the end';
    const sc = qn ? Math.round(right / qn * 100) : null, actM = Math.round(act / 60000);
    const short = anyDone ? 0 : Math.max(0, sl.m - actM), carry = [];
    if (short >= 15) carry.push(short + ' min of study added to tomorrow (missed time of 15 min or more moves to the next day)');
    else if (short > 0) carry.push(short + ' min short: under 15 min, forgiven');
    const reflected = !!refl || rfl.some(x => x.ok), reflMissed = !reflected && (R.length > 0) && rfl.some(x => !x.ok);
    if (reflMissed) carry.push('5 min added to tomorrow: no end-of-session reflection');
    subs.forEach(x => { if (x.next) carry.push('Knowledge gap set for next time: ' + x.next); });
    const well = [...new Set(subs.flatMap(x => x.well || []))].slice(0, 5), improve = [...new Set(subs.flatMap(x => x.improve || []))].slice(0, 6);
    const log = [...new Set(R.flatMap(r => r.log || []).concat(subs.flatMap(x => (x.topics || []).map(t => 'Topic: ' + t))))].slice(0, 12);
    if (sc != null && sc >= 80 && !well.length) well.push(sc + '% correct');
    if (sc != null && sc < 70) improve.push('Score under 70%: this topic is reviewed again next time');
    if (aw[0]) improve.push('Left the screen ' + aw[0] + ' time' + (aw[0] > 1 ? 's' : '') + ' (' + mins(aw[1]) + ' away)');
    if (idl[0]) improve.push('Not engaging ' + idl[0] + ' time' + (idl[0] > 1 ? 's' : '') + ' (' + mins(idl[1]) + ')');
    if (R.length && actM < pm && !anyDone) improve.push('Active time ' + actM + ' min, below the ' + pm + ' min needed');
    if (pq && qn < pq && !anyDone) improve.push(qn + ' questions, below the ' + pq + ' needed');
    const rows = {
      Child: NAME[P.k], Slot: hm(sl.s) + '–' + hm(sl.e) + ' · ' + sl.ti, Date: P.d, Result: status,
      'Time studied (on the page)': R.length || subs.length ? mins(wall) : '0 min', 'Active study time': mins(act) + (pm ? ' (needed ' + pm + ' min)' : ''),
      Questions: qn + (pq ? ' (target ' + pq + ')' : ''), 'Score': sc == null ? '–' : sc + '% (' + right + '/' + qn + ')',
      'Screen changes / time away': aw[0] ? aw[0] + '× · ' + mins(aw[1]) : (R.length ? 'none' : '–'), 'Not engaging (idle)': idl[0] ? idl[0] + '× · ' + mins(idl[1]) : (R.length ? 'none' : '–'),
      'Started – last activity': R.length ? clock(Math.min(...R.map(r => r.t0))) + ' – ' + clock(last) : '–',
      'What was done': log.length ? log.map(x => '• ' + x).join('\n') : '–', 'What went well': well.length ? well.map(x => '• ' + x).join('\n') : '–',
      'What to improve': improve.length ? improve.map(x => '• ' + x).join('\n') : '–', 'Carried to tomorrow': carry.length ? carry.map(x => '• ' + x).join('\n') : 'nothing',
      'Reflection: what I learned': refl ? refl.l : (reflMissed ? 'NOT DONE' : '–'), 'Reflection: what I found difficult': refl ? refl.d : '', 'Reflection: how I will improve': refl ? refl.i : ''
    };
    const subject = 'Slot report · ' + NAME[P.k] + ' · ' + hm(sl.s) + '–' + hm(sl.e) + ' ' + sl.ti + ' · ' + (status.split(':')[0].split(' (')[0]) + (R.length || subs.length ? ' · ' + actM + ' min active' + (sc != null ? ', ' + sc + '%' : '') : '');
    if (process.env.DRY) { console.log('DRY', subject); st.sent[key] = now; continue; }
    // pushed to Dad's ntfy app; also emailed by ntfy when the repo's private SLOT_EMAIL secret holds his address
    const text = Object.entries(rows).filter(([k, v]) => v !== '' && v != null).map(([k, v]) => String(v).includes('\n') ? k + ':\n' + v : k + ': ' + v).join('\n');
    const r = await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: OUT, title: subject.slice(0, 200), priority: 4, message: text.slice(0, 3800), ...(process.env.SLOT_EMAIL ? { email: process.env.SLOT_EMAIL } : {}), tags: [status.startsWith('COMPLETED') ? 'white_check_mark' : status.startsWith('NOT') ? 'x' : 'warning'] }) });
    const j = await r.json().catch(() => ({}));
    console.log(key, r.status, j.id ? 'ok' : JSON.stringify(j).slice(0, 160));
    if (r.ok && j.id) { st.sent[key] = now; sent++; } else if (r.status === 429) break;
  }
  fs.writeFileSync(STATE, JSON.stringify(st));
  console.log('sent', sent);
})().catch(e => { console.error(e); process.exit(1); });
