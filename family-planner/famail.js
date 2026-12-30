/* The boys' pages (Islamic, Study Plus, Pilot Academy) send their results to the Family Planner's own Google script
   (28 Dec 2026, replacing ntfy.sh):
   - FAMMAIL.send(subject, rows, closing, opt): a finished task. The script emails Mikaeel's school address with Dad and
     the second parent in copy, and the feedback attached as a PDF. Omar's tasks go to the same address as their own email.
   - FAMNET.tick(m) / FAMNET.ticks(days): finished study, so the planner ticks itself.
   The script's address and key come from the planner link this device was opened with (saved by the planner page).
   An email that cannot be sent (no internet, page closing) waits on the device and goes the next time any of these
   pages opens. If this device has never opened the planner, emails go to Dad alone through FormSubmit instead. */
(function () {
  if (window.FAMMAIL && window.FAMNET) return;
  const FS = 'https://formsubmit.co/ajax/c5e62fdbdf4cb4007e6c17d86a79912d', QK = 'fam_mailq2', LK = 'fam_link';
  const link = () => { try { const l = JSON.parse(localStorage.getItem(LK) || 'null'); return l && l.a && l.k ? l : null; } catch (e) { return null; } };
  const api = l => 'https://script.google.com/macros/s/' + l.a + '/exec';
  const q = () => { try { return JSON.parse(localStorage.getItem(QK) || '[]'); } catch (e) { return []; } };
  const setq = a => { try { localStorage.setItem(QK, JSON.stringify(a.slice(-40))); } catch (e) {} };
  const drop = id => setq(q().filter(x => x.id !== id));
  const kidOf = (subject, rows, opt) => (opt && opt.kid) || (/\bOmar\b/.test(subject + ' ' + (rows.Child || rows.Student || '')) ? 'OA' : 'MA');
  function body(m, l) { return JSON.stringify({ action: 'mail', k: l.k, kid: m.kid, subject: m.s, title: m.t, rows: m.r, id: m.id }); }
  function post(m) {
    const l = link();
    if (!l) {   // no planner link on this device: Dad gets it through FormSubmit
      const f = new FormData(); f.append('_subject', m.s); f.append('_template', 'table'); f.append('_captcha', 'false');
      Object.keys(m.r).forEach(k => { const v = m.r[k]; if (v !== undefined && v !== null && v !== '') f.append(k, String(v)); });
      return fetch(FS, { method: 'POST', body: f, headers: { Accept: 'application/json' }, keepalive: true }).then(r => r.json().catch(() => ({})))
        .then(j => { if (j && (j.success === true || j.success === 'true')) return true; throw new Error('not sent'); });
    }
    return fetch(api(l), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body(m, l) })
      .then(r => r.json()).then(j => { if (j && j.ok) return true; throw new Error((j && j.error) || 'not sent'); });
  }
  function send(subject, rows, closing, opt) {
    rows = rows || {};
    const m = { s: subject, r: rows, t: (opt && opt.title) || subject.replace(/^[^·]*·\s*/, '').slice(0, 90), kid: kidOf(subject, rows, opt), at: Date.now(), id: (opt && opt.id) || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)) };   // a fixed id is sent only once
    const a = q(); a.push(m); setq(a);   // kept until the script confirms
    const l = link();
    if (closing && l && navigator.sendBeacon) { try { if (navigator.sendBeacon(api(l), new Blob([body(m, l)], { type: 'text/plain' }))) return; } catch (e) {} }   // stays queued: the id stops a double email
    post(m).then(() => drop(m.id)).catch(() => {});
  }
  function flush() { const a = q(); if (!a.length) return; let p = Promise.resolve();
    a.forEach(m => { p = p.then(() => post(m).then(() => drop(m.id)).catch(() => {})); }); }
  function tick(m, closing) {
    const l = link(); if (!l || !m) return;
    const b = JSON.stringify({ action: 'tick', k: l.k, m });
    if (closing && navigator.sendBeacon) { try { if (navigator.sendBeacon(api(l), new Blob([b], { type: 'text/plain' }))) return; } catch (e) {} }
    fetch(api(l), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: b, keepalive: true }).catch(() => {});
  }
  function ticks(days) { const l = link(); if (!l) return Promise.resolve([]);
    return fetch(api(l) + '?action=ticks&days=' + (days || 2) + '&k=' + encodeURIComponent(l.k) + '&x=' + Date.now(), { cache: 'no-store' })
      .then(r => r.json()).then(j => (j && j.ok && j.m) || []).catch(() => []); }
  const mins = ms => { const m = Math.round(ms / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
  const time = ms => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' });
  window.FAMMAIL = { send, flush, mins, time };
  window.FAMNET = { tick, ticks, link };
  setTimeout(flush, 3000);
})();
