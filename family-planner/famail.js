/* Emails to Dad for every submission on the boys' pages (Islamic topics, reflections, Qur'an practice, Pilot Academy).
   Goes through FormSubmit to his private alias (his address is not in the page). An email that cannot be sent
   (no internet, page closing) is kept on the device and sent the next time any of these pages opens. */
(function () {
  if (window.FAMMAIL) return;
  const URL = 'https://formsubmit.co/ajax/c5e62fdbdf4cb4007e6c17d86a79912d', QK = 'fam_mailq';
  const q = () => { try { return JSON.parse(localStorage.getItem(QK) || '[]'); } catch (e) { return []; } };
  const setq = a => { try { localStorage.setItem(QK, JSON.stringify(a.slice(-30))); } catch (e) {} };
  const form = (subject, rows) => { const f = new FormData(); f.append('_subject', subject); f.append('_template', 'table'); f.append('_captcha', 'false');
    Object.keys(rows).forEach(k => { const v = rows[k]; if (v !== undefined && v !== null && v !== '') f.append(k, String(v)); }); return f; };
  function post(m) { return fetch(URL, { method: 'POST', body: form(m.s, m.r), headers: { Accept: 'application/json' }, keepalive: true })
    .then(r => r.json().catch(() => ({}))).then(j => { if (j && (j.success === true || j.success === 'true')) return true; throw new Error('not sent'); }); }
  function send(subject, rows, closing) {
    const m = { s: subject, r: rows, at: Date.now(), id: Math.random().toString(36).slice(2) };
    const a = q(); a.push(m); setq(a);   // kept until FormSubmit confirms
    if (closing && navigator.sendBeacon) { try { if (navigator.sendBeacon(URL, form(subject, rows))) { setq(q().filter(x => x.id !== m.id)); return; } } catch (e) {} }
    post(m).then(() => setq(q().filter(x => x.id !== m.id))).catch(() => {});
  }
  function flush() { const a = q(); if (!a.length) return; let p = Promise.resolve();
    a.forEach(m => { p = p.then(() => post(m).then(() => setq(q().filter(x => x.id !== m.id))).catch(() => {})); }); }
  const mins = ms => { const m = Math.round(ms / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
  const time = ms => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' });
  window.FAMMAIL = { send, flush, mins, time };
  setTimeout(flush, 3000);
})();
