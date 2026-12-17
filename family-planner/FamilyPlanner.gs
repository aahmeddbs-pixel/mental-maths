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

  if (a === 'load') {
    var rev = p.getProperty('REV') || '0';
    if (b.rev && String(b.rev) === rev) return { ok: true, role: role, same: true, rev: rev };
    var all = p.getProperties(), days = {}, assess = {};
    for (var key in all) {
      if (key.indexOf('d_') === 0) {
        var dt = key.slice(5);
        if ((!b.from || dt >= b.from) && (!b.to || dt <= b.to)) { try { days[key.slice(2)] = JSON.parse(all[key]); } catch (x) {} }
      } else if (key.indexOf('a_') === 0) { try { assess[key.slice(2)] = JSON.parse(all[key]); } catch (x) {} }
    }
    var cfg = {}; try { cfg = all.CFG ? JSON.parse(all.CFG) : {}; } catch (x) {}
    return { ok: true, role: role, rev: rev, days: days, assess: assess, cfg: cfg };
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
    return { ok: false, error: 'Unknown action' };
  } finally { lock.releaseLock(); }
}

function prune_() {
  var p = P_(), all = p.getKeys(), cut = new Date(Date.now() - KEEP_DAYS * 864e5);
  var c = Utilities.formatDate(cut, 'Asia/Dubai', 'yyyy-MM-dd');
  all.forEach(function (k) {
    if (k.indexOf('d_') === 0 && k.slice(5) < c) p.deleteProperty(k);
    if (k.indexOf('a_') === 0) { try { if (JSON.parse(p.getProperty(k)).date < c) p.deleteProperty(k); } catch (x) {} }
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
