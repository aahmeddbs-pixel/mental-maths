/**
 * Family Planner – saving and live updates for MA & OA.
 *
 * ONE-TIME SET-UP (about 5 minutes, use your PERSONAL Google account):
 *  1. Go to script.google.com and click "New project".
 *  2. Delete everything in Code.gs, paste this whole file in, and click Save (disk icon).
 *  3. Click Deploy > New deployment. Click the cog next to "Select type" and pick "Web app".
 *       Execute as: Me
 *       Who has access: Anyone
 *     Click Deploy, then "Authorize access", pick your account, Advanced > Go to project > Allow.
 *  4. Copy the "Web app" URL (it ends in /exec).
 *  5. Open https://aahmeddbs-pixel.github.io/mental-maths/family-planner/ , paste the URL
 *     into the box and press Connect. The page gives you your two links:
 *       Parents link  – tick, edit, change settings
 *       Kids link     – view only, updates live
 *
 * Lost the links? Open this project, pick showMyLinks in the function list at the top,
 * click Run, then open View > Logs (or Execution log).
 * To make new links (old ones stop working): run resetLinks, then showMyLinks.
 */

var PAGE = 'https://aahmeddbs-pixel.github.io/mental-maths/family-planner/';
var KEEP_DAYS = 150;

function doGet(e) { return out_(handle_((e && e.parameter) || {})); }
function doPost(e) {
  var b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) {}
  return out_(handle_(b));
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function P_() { return PropertiesService.getScriptProperties(); }
function rnd_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 18); }
function role_(k) {
  if (!k) return null;
  var p = P_();
  if (k === p.getProperty('KEY_EDIT')) return 'edit';
  if (k === p.getProperty('KEY_VIEW')) return 'view';
  return null;
}
function bump_(p) { p.setProperty('REV', String(Date.now())); }
function okKid_(k) { return k === 'MA' || k === 'OA'; }
function okDate_(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); }

function handle_(b) {
  var a = b.action, p = P_();
  if (a === 'ping') return { ok: true, ready: !!p.getProperty('KEY_EDIT') };
  if (a === 'setup') {
    var l0 = LockService.getScriptLock(); l0.waitLock(10000);
    try {
      if (p.getProperty('KEY_EDIT')) return { ok: false, error: 'already' };
      var ed = rnd_(), vw = rnd_();
      p.setProperties({ KEY_EDIT: ed, KEY_VIEW: vw, REV: String(Date.now()) });
      return { ok: true, edit: ed, view: vw };
    } finally { l0.releaseLock(); }
  }
  var role = role_(b.k);
  if (!role) return { ok: false, error: 'This link is not valid.' };

  /* 28 Dec 2026: results from the boys' pages (Study Plus, Islamic, Pilot Academy) come here instead of ntfy.sh */
  if (a === 'tick') return tick_(b.m);
  if (a === 'ticks') return { ok: true, m: ticks_(b.days) };
  if (a === 'mail') return mail_(b);

  if (a === 'load') {
    var rev = p.getProperty('REV') || '0';
    if (b.rev && String(b.rev) === rev) return { ok: true, role: role, same: true, rev: rev };
    var all = p.getProperties(), days = {}, assess = {}, scores = {};
    for (var key in all) {
      if (key.indexOf('d_') === 0) {
        var dt = key.slice(5);
        if ((!b.from || dt >= b.from) && (!b.to || dt <= b.to)) { try { days[key.slice(2)] = JSON.parse(all[key]); } catch (x) {} }
      } else if (key.indexOf('a_') === 0) { try { assess[key.slice(2)] = JSON.parse(all[key]); } catch (x) {} }
      else if (key.indexOf('r_') === 0) { try { scores[key.slice(2)] = JSON.parse(all[key]); } catch (x) {} }
    }
    var cfg = {}; try { cfg = all.CFG ? JSON.parse(all.CFG) : {}; } catch (x) {}
    return { ok: true, role: role, rev: rev, days: days, assess: assess, scores: scores, cfg: cfg };
  }

  if (role !== 'edit') return { ok: false, error: 'This is a view-only link.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (a === 'saveDay') {
      if (!okKid_(b.kid) || !okDate_(b.date)) return { ok: false, error: 'Bad day' };
      var body = JSON.stringify({ st: b.st || {}, at: Date.now() });
      if (body.length > 8000) return { ok: false, error: 'Too much data for one day' };
      var empty = !b.st || Object.keys(b.st).length === 0;
      if (empty) p.deleteProperty('d_' + b.kid + '_' + b.date); else p.setProperty('d_' + b.kid + '_' + b.date, body);
      bump_(p);
      if (Math.random() < 0.05) prune_();
      return { ok: true };
    }
    if (a === 'saveCfg') {
      var c = JSON.stringify({ settings: b.settings || {}, overrides: b.overrides || {} });
      if (c.length > 8000) return { ok: false, error: 'Too many settings' };
      p.setProperty('CFG', c); bump_(p);
      return { ok: true };
    }
    if (a === 'addAssess') {
      var x = b.item || {};
      if (!okKid_(x.kid) || !okDate_(x.date)) return { ok: false, error: 'Bad assessment' };
      var id = 'x' + Date.now();
      p.setProperty('a_' + id, JSON.stringify({ kid: x.kid, date: x.date, subject: String(x.subject || '').slice(0, 40), type: String(x.type || '').slice(0, 40), notes: String(x.notes || '').slice(0, 120) }));
      bump_(p);
      return { ok: true, id: id };
    }
    if (a === 'delAssess') { p.deleteProperty('a_' + String(b.id || '')); bump_(p); return { ok: true }; }
    if (a === 'addScore') {
      var r = b.item || {}, sc = Number(r.score), of = Number(r.outOf);
      if (!okKid_(r.kid) || !okDate_(r.date) || !(of > 0) || !(sc >= 0)) return { ok: false, error: 'Check the date, score and out-of.' };
      var rid = 'r' + Date.now();
      p.setProperty('r_' + rid, JSON.stringify({ kid: r.kid, date: r.date, subject: String(r.subject || '').slice(0, 40), topic: String(r.topic || '').slice(0, 80), type: String(r.type || '').slice(0, 40), score: sc, outOf: of }));
      bump_(p);
      return { ok: true, id: rid };
    }
    if (a === 'delScore') { p.deleteProperty('r_' + String(b.id || '')); bump_(p); return { ok: true }; }
    if (a === 'saveEmails') {
      var cfg0 = {}; try { cfg0 = JSON.parse(p.getProperty('CFG') || '{}'); } catch (x) {}
      cfg0.settings = cfg0.settings || {}; cfg0.settings.emails = cleanEmails_(b.emails || {});
      p.setProperty('CFG', JSON.stringify(cfg0)); bump_(p);
      setupWeeklyEmail();
      return { ok: true };
    }
    if (a === 'sendNow') { var n = sendWeeklyReport(true); return { ok: true, sent: n }; }
    return { ok: false, error: 'Unknown action' };
  } finally { lock.releaseLock(); }
}

function prune_() {
  var p = P_(), all = p.getKeys(), cut = new Date(Date.now() - KEEP_DAYS * 864e5);
  var c = Utilities.formatDate(cut, 'Asia/Dubai', 'yyyy-MM-dd');
  var c2 = Utilities.formatDate(new Date(Date.now() - 400 * 864e5), 'Asia/Dubai', 'yyyy-MM-dd');
  all.forEach(function (k) {
    if (k.indexOf('d_') === 0 && k.slice(5) < c) p.deleteProperty(k);
    if (k.indexOf('a_') === 0) { try { if (JSON.parse(p.getProperty(k)).date < c) p.deleteProperty(k); } catch (x) {} }
    if (k.indexOf('r_') === 0) { try { if (JSON.parse(p.getProperty(k)).date < c2) p.deleteProperty(k); } catch (x) {} }
  });
}

function showMyLinks() {
  var p = P_(), url = ScriptApp.getService().getUrl();
  if (!p.getProperty('KEY_EDIT')) { Logger.log('Not set up yet: open ' + PAGE + ' and paste your web app URL.'); return; }
  var id = (String(url).match(/\/s\/([^/]+)\/exec/) || [])[1] || url;
  Logger.log('Parents link (edit): ' + PAGE + '?a=' + id + '&k=' + p.getProperty('KEY_EDIT'));
  Logger.log('Kids link (view only): ' + PAGE + '?a=' + id + '&k=' + p.getProperty('KEY_VIEW'));
}

function resetLinks() {
  var p = P_();
  p.setProperties({ KEY_EDIT: rnd_(), KEY_VIEW: rnd_() });
  bump_(p);
  Logger.log('New links made. Run showMyLinks to see them.');
}


/* ---------- weekly score emails ---------- */
var NAMES = { MA: 'MA (Grade 7 · MYP 2)', OA: 'OA (Grade 3 · PYP)' };
function cleanEmails_(e) {
  var ok = function (v) { v = String(v || '').trim(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : ''; };
  return { me: ok(e.me), parent2: ok(e.parent2), MA: ok(e.MA), OA: ok(e.OA), parent2Name: String(e.parent2Name || '').slice(0, 40), MAName: String(e.MAName || '').slice(0, 40), OAName: String(e.OAName || '').slice(0, 40) };
}
function setupWeeklyEmail() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sendWeeklyReport') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sendWeeklyReport').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(19).inTimezone('Asia/Dubai').create();
}
function ymd_(d) { return Utilities.formatDate(d, 'Asia/Dubai', 'yyyy-MM-dd'); }
function weekRange_(endDate) {
  // week = Monday..Sunday ending on the Sunday on/before endDate (Dubai time)
  var d = new Date(endDate.getTime());
  var dow = Number(Utilities.formatDate(d, 'Asia/Dubai', 'u')); // 1=Mon..7=Sun
  var end = new Date(d.getTime() - ((dow % 7) * 864e5));
  if (dow === 7) end = d;
  var start = new Date(end.getTime() - 6 * 864e5);
  return { from: ymd_(start), to: ymd_(end) };
}
function weekToDate_(d) {
  var dow = Number(Utilities.formatDate(d, 'Asia/Dubai', 'u'));
  return { from: ymd_(new Date(d.getTime() - (dow - 1) * 864e5)), to: ymd_(d) };
}
function pct_(r) { return Math.round(r.score / r.outOf * 1000) / 10; }
function avg_(a) { return a.length ? Math.round(a.reduce(function (s, x) { return s + x; }, 0) / a.length * 10) / 10 : null; }
function sendWeeklyReport(soFar) {
  soFar = soFar === true;
  var p = P_(), all = p.getProperties(), cfg = {};
  try { cfg = JSON.parse(all.CFG || '{}'); } catch (x) {}
  var em = (cfg.settings || {}).emails || {};
  var wk = soFar ? weekToDate_(new Date()) : weekRange_(new Date()), prevEnd = new Date(new Date(wk.from + 'T12:00:00').getTime() - 864e5), pw = weekRange_(prevEnd);
  var scores = [];
  for (var k in all) if (k.indexOf('r_') === 0) { try { scores.push(JSON.parse(all[k])); } catch (x) {} }
  var sent = 0;
  ['MA', 'OA'].forEach(function (kid) {
    var to = [em.me, em.parent2, em[kid]].filter(function (x) { return x; });
    if (!to.length) return;
    var mine = scores.filter(function (r) { return r.kid === kid; });
    var thisW = mine.filter(function (r) { return r.date >= wk.from && r.date <= wk.to; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var lastW = mine.filter(function (r) { return r.date >= pw.from && r.date <= pw.to; });
    var subs = {};
    thisW.forEach(function (r) { (subs[r.subject] = subs[r.subject] || []).push(pct_(r)); });
    var lastSubs = {};
    lastW.forEach(function (r) { (lastSubs[r.subject] = lastSubs[r.subject] || []).push(pct_(r)); });
    var overall = avg_(thisW.map(pct_)), lastOverall = avg_(lastW.map(pct_));
    var name = em[kid + 'Name'] || NAMES[kid];
    var th = 'style="text-align:left;padding:8px;border-bottom:2px solid #1B2D4E;color:#1B2D4E;font-size:13px"', td = 'style="padding:8px;border-bottom:1px solid #e3e7ef;font-size:14px"';
    var change = function (now, before) { if (now == null || before == null) return '–'; var d = Math.round((now - before) * 10) / 10; return (d > 0 ? '▲ +' : d < 0 ? '▼ ' : '') + d + ' pts'; };
    var h = '<div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;border-top:6px solid #DC2B3E;padding:18px;background:#fff">' +
      '<h2 style="color:#8E1B2E;margin:0">Weekly scores · ' + name + '</h2>' +
      '<p style="color:#1B2D4E;margin:6px 0 16px">' + (soFar ? 'This week so far: ' : 'Week ') + wk.from + ' to ' + wk.to + '</p>' +
      '<p style="font-size:16px"><b>Overall average: ' + (overall == null ? 'no scores this week' : overall + '%') + '</b>' + (overall != null && lastOverall != null ? ' <span style="color:#6b7280">(' + change(overall, lastOverall) + ' on last week)</span>' : '') + '</p>';
    if (thisW.length) {
      h += '<h3 style="color:#1B2D4E;font-size:15px">Average by subject</h3><table style="border-collapse:collapse;width:100%"><tr><th ' + th + '>Subject</th><th ' + th + '>Average</th><th ' + th + '>Pieces</th><th ' + th + '>vs last week</th></tr>';
      Object.keys(subs).sort().forEach(function (s) { var a = avg_(subs[s]); h += '<tr><td ' + td + '>' + s + '</td><td ' + td + '><b>' + a + '%</b></td><td ' + td + '>' + subs[s].length + '</td><td ' + td + '>' + change(a, avg_(lastSubs[s] || [])) + '</td></tr>'; });
      h += '</table><h3 style="color:#1B2D4E;font-size:15px">Every score this week</h3><table style="border-collapse:collapse;width:100%"><tr><th ' + th + '>Date</th><th ' + th + '>Subject</th><th ' + th + '>Topic</th><th ' + th + '>Score</th></tr>';
      thisW.forEach(function (r) { h += '<tr><td ' + td + '>' + r.date + '</td><td ' + td + '>' + r.subject + '</td><td ' + td + '>' + (r.topic || '') + (r.type ? ' <span style="color:#6b7280">(' + r.type + ')</span>' : '') + '</td><td ' + td + '><b>' + r.score + '/' + r.outOf + '</b> · ' + pct_(r) + '%</td></tr>'; });
      h += '</table>';
      var weak = Object.keys(subs).filter(function (s) { return avg_(subs[s]) < 60; });
      if (weak.length) h += '<p style="background:#fde6e8;color:#c62836;padding:10px;border-radius:8px;margin-top:14px"><b>Focus next week:</b> ' + weak.join(', ') + ' (below 60%).</p>';
    } else h += '<p style="color:#6b7280">No scores were recorded this week.</p>';
    h += '<p style="color:#6b7280;font-size:12px;margin-top:20px">Full details: open the Family Planner and choose Scores.</p></div>';
    MailApp.sendEmail({ to: to.join(','), subject: 'Weekly scores · ' + name + ' · week ending ' + wk.to, htmlBody: h, name: 'Family Planner' });
    sent++;
  });
  return sent;
}

/* ---------- results from the boys' pages (28 Dec 2026) ----------
   tick: a finished study block or free study, so the planner ticks itself. Kept per child per day for 3 days.
   mail: a finished task. Emailed straight away to Mikaeel's school address, with Dad and the second parent
   (the planner's email settings) in copy, and the feedback attached as a PDF. Omar's feedback goes to the same
   address as its own email and attachment, so Mikaeel can forward it to him. */
/* Mikaeel's school address is not written here (this file is public): it is kept in this project's private
   Script properties (Project Settings > Script properties > SUBMIT_TO), or else taken from the planner's email settings. */
function submitTo_(em) { return String(P_().getProperty('SUBMIT_TO') || em.MA || '').trim(); }
function tick_(m) {
  if (!m || typeof m !== 'object' || !okKid_(m.k) || !okDate_(m.d)) return { ok: false, error: 'bad tick' };
  var text = JSON.stringify(m); if (text.length > 1500) return { ok: false, error: 'too big' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var p = P_(), key = 'tk_' + m.k + '_' + m.d, list = [];
    try { list = JSON.parse(p.getProperty(key) || '[]'); } catch (x) {}
    m.at = m.at || Date.now(); list.push(m);
    while (JSON.stringify(list).length > 8500) list.shift();
    p.setProperty(key, JSON.stringify(list));
    var old = ymd_(new Date(Date.now() - 4 * 864e5));
    p.getKeys().forEach(function (k) { if (k.indexOf('tk_') === 0 && k.slice(6) < old) p.deleteProperty(k); });
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function ticks_(days) {
  var n = Math.min(Math.max(Number(days) || 2, 1), 4), out = [], p = P_(), all = p.getProperties(), from = ymd_(new Date(Date.now() - (n - 1) * 864e5));
  for (var k in all) if (k.indexOf('tk_') === 0 && k.slice(6) >= from) { try { out = out.concat(JSON.parse(all[k])); } catch (x) {} }
  return out;
}
function esc_(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function mail_(b) {
  var kid = okKid_(b.kid) ? b.kid : 'MA', rows = b.rows && typeof b.rows === 'object' ? b.rows : {};
  var subject = String(b.subject || 'Submission').slice(0, 180), size = JSON.stringify(rows).length;
  if (size > 30000 || Object.keys(rows).length > 40) return { ok: false, error: 'too big' };
  var id = String(b.id || '').slice(0, 40), p = P_();
  if (id && p.getProperty('ms_' + id)) return { ok: true, dup: true };   // the same email sent twice (page closed and reopened)
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var cfg = {}; try { cfg = JSON.parse(p.getProperty('CFG') || '{}'); } catch (x) {}
    var em = (cfg.settings || {}).emails || {}, to = submitTo_(em), cc = [em.me, em.parent2].filter(function (x) { return x && x !== to; });
    if (!to) { to = cc.shift(); if (!to) return { ok: false, error: 'no email address set' }; }
    var child = kid === 'OA' ? 'Omar' : 'Mikaeel', grade = kid === 'OA' ? 'Grade 3 · PYP' : 'Grade 7 · MYP 2';
    var th = 'style="text-align:left;vertical-align:top;padding:7px 10px;border:1px solid #d5dbe5;background:#f2f5fa;width:34%"', td = 'style="vertical-align:top;padding:7px 10px;border:1px solid #d5dbe5;white-space:pre-wrap"';
    var tab = '<table style="border-collapse:collapse;width:100%;font-size:13px">';
    Object.keys(rows).forEach(function (k) { var v = rows[k]; if (v === '' || v == null) return;
      var bg = /well/i.test(k) ? ' style="background:#e8f5e9"' : /improve|next time|gap/i.test(k) ? ' style="background:#fff8e1"' : '';
      tab += '<tr' + bg + '><th ' + th + '>' + esc_(k) + '</th><td ' + td + '>' + esc_(v) + '</td></tr>'; });
    tab += '</table>';
    var doc = '<html><body style="font-family:Arial,sans-serif;color:#1b2d4e"><h2 style="margin:0 0 4px">' + esc_(child) + ' · ' + esc_(b.title || subject) + '</h2>' +
      '<p style="margin:0 0 12px;color:#56607a">' + grade + ' · ' + Utilities.formatDate(new Date(), 'Asia/Dubai', 'EEE d MMM yyyy, HH:mm') + ' (Dubai)</p>' + tab +
      '<p style="margin-top:14px;font-size:12px;color:#56607a">Feedback from the Family Planner.</p></body></html>';
    var file = (child + ' feedback ' + Utilities.formatDate(new Date(), 'Asia/Dubai', 'yyyy-MM-dd HHmm') + ' ' + String(b.title || '').replace(/[^A-Za-z0-9 ]+/g, ' ').trim().slice(0, 50)).replace(/\s+/g, ' ').trim() + '.pdf';
    var pdf = Utilities.newBlob(doc, MimeType.HTML, 'feedback.html').getAs(MimeType.PDF).setName(file);
    var intro = kid === 'OA'
      ? '<p>Hi Mikaeel,</p><p>Omar has finished a task. His feedback is attached as a PDF: <b>please forward this email to Omar</b> so he can read what he did well and what to improve.</p>'
      : '<p>Hi Mikaeel,</p><p>Here is the feedback on the task you just finished. It is also attached as a PDF: read what went well and what to improve before your next session.</p>';
    if (MailApp.getRemainingDailyQuota() < 1 + cc.length) return { ok: false, error: 'quota' };
    MailApp.sendEmail({ to: to, cc: cc.join(','), subject: subject, htmlBody: intro + tab + '<p style="font-size:12px;color:#56607a">Sent automatically by the Family Planner.</p>', attachments: [pdf], name: 'Family Planner' });
    if (id) p.setProperty('ms_' + id, String(Date.now()));
    if (Math.random() < 0.1) p.getKeys().forEach(function (k) { if (k.indexOf('ms_') === 0 && Date.now() - Number(p.getProperty(k)) > 3 * 864e5) p.deleteProperty(k); });
    return { ok: true };
  } finally { lock.releaseLock(); }
}
