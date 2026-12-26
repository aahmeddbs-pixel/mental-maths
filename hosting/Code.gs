/* Quiz Challenge: game rooms.
   Passes messages between players' devices. Rooms are kept for up to 6 hours, then deleted by Google.
   It cannot see your email, files or anything else in your Google account. */
var KEEP = 21600, MAX = 90000;

function doGet(e) { return out_(run_((e && e.parameter) || {}, null)); }

function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents); } catch (x) {}
  return out_(run_(b, b.m));
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function run_(b, msg) {
  var code = String(b.r || '').toUpperCase(), after = Number(b.a) || 0;
  if (!/^[A-Z0-9]{5}$/.test(code)) return { ok: false, error: 'code' };
  var cache = CacheService.getScriptCache(), key = 'room_' + code;
  if (!msg) return reply_(read_(cache, key), after);

  var text = JSON.stringify(msg);
  if (text.length > 600 || !msg.id || !msg.mid || !/^(join|start|cp)$/.test(msg.t)) return { ok: false, error: 'message' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'busy' };
  try {
    var room = read_(cache, key) || { e: Utilities.getUuid().slice(0, 8), n: 0, m: [] };
    var known = room.m.some(function (x) { return x.m.mid === msg.mid; });
    if (!known) {
      // a player's newer "join" replaces the older one; scores from earlier games are dropped when a new game starts
      if (msg.t === 'join') room.m = room.m.filter(function (x) { return !(x.m.t === 'join' && x.m.id === msg.id); });
      if (msg.t === 'start') room.m = room.m.filter(function (x) { return !(x.m.t === 'cp' && x.m.g < msg.g); });
      room.n++;
      room.m.push({ n: room.n, t: Date.now(), m: msg });
      var s = JSON.stringify(room);
      while (s.length > MAX) {
        var i = room.m.map(function (x) { return x.m.t; }).indexOf('cp');
        room.m.splice(Math.max(0, i), 10);
        s = JSON.stringify(room);
      }
      cache.put(key, s, KEEP);
    }
    return reply_(room, after);
  } finally { lock.releaseLock(); }
}

function read_(cache, key) {
  var s = cache.get(key);
  return s ? JSON.parse(s) : null;
}

function reply_(room, after) {
  if (!room) return { ok: true, e: '', n: 0, now: Date.now(), m: [] };
  return { ok: true, e: room.e, n: room.n, now: Date.now(), m: room.m.filter(function (x) { return x.n > after; }) };
}
