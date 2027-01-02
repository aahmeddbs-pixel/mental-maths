/* Salah pop-up (2 Jan 2027). Loaded by every family page: planner, Islamic, Omar's Learning, Study Plus, Quiz Challenge.
   At each prayer time a full-screen reminder appears on top of the page; it only closes with OK.
   If the page is in the background, a system notification is shown too (once allowed). Dubai prayer times, same as the planner. */
(function(){
  if (window.__salahPop) return; window.__salahPop = 1;
  var t2m = function(x){ var p = String(x).split(':'); return (+p[0]) * 60 + (+p[1]); };
  const DEC={1:'05:25 12:11 15:09 17:32 18:50',2:'05:26 12:11 15:09 17:32 18:50',3:'05:26 12:11 15:10 17:32 18:50',4:'05:27 12:12 15:10 17:32 18:51',5:'05:28 12:12 15:10 17:32 18:51',6:'05:28 12:13 15:10 17:33 18:51',7:'05:29 12:13 15:10 17:33 18:51',8:'05:29 12:14 15:11 17:33 18:52',9:'05:30 12:14 15:11 17:33 18:52',10:'05:31 12:14 15:11 17:33 18:52',11:'05:31 12:15 15:12 17:34 18:53',12:'05:32 12:15 15:12 17:34 18:53',13:'05:32 12:16 15:12 17:34 18:53',14:'05:33 12:16 15:13 17:35 18:54',15:'05:34 12:17 15:13 17:35 18:54',16:'05:34 12:17 15:13 17:36 18:54',17:'05:35 12:18 15:14 17:36 18:55',18:'05:35 12:18 15:14 17:36 18:55',19:'05:36 12:19 15:15 17:37 18:56',20:'05:36 12:19 15:15 17:37 18:56',21:'05:37 12:20 15:16 17:38 18:57',22:'05:37 12:20 15:16 17:38 18:57',23:'05:38 12:21 15:17 17:39 18:58',24:'05:38 12:21 15:17 17:39 18:58',25:'05:39 12:22 15:18 17:40 18:59',26:'05:39 12:22 15:18 17:40 18:59',27:'05:40 12:23 15:19 17:41 19:00',28:'05:40 12:23 15:20 17:42 19:01',29:'05:41 12:24 15:20 17:42 19:01',30:'05:41 12:24 15:21 17:43 19:02',31:'05:41 12:25 15:21 17:44 19:02'};
const PT={};
function prayerTimes(s){
  if(PT[s])return PT[s];
  const[y,m,d]=s.split('-').map(Number);
  if(y===2026&&m===12&&DEC[d])return PT[s]=DEC[d].split(' ').map(t2m);
  const lat=25.2048,lng=55.2708,tz=4,D2R=Math.PI/180,R2D=180/Math.PI;
  const jd=Date.UTC(y,m-1,d)/864e5+2440587.5-lng/360;
  const sun=j=>{const D=j-2451545;const g=(357.529+.98560028*D)%360,q=(280.459+.98564736*D)%360;
    const L=(q+1.915*Math.sin(g*D2R)+.02*Math.sin(2*g*D2R))%360,e=23.439-3.6e-7*D;
    const RA=Math.atan2(Math.cos(e*D2R)*Math.sin(L*D2R),Math.cos(L*D2R))*R2D/15;
    const decl=Math.asin(Math.sin(e*D2R)*Math.sin(L*D2R))*R2D;let E=q/15-((RA%24)+24)%24;E-=24*Math.round(E/24);return{decl,E};};
  const noon=t=>12-sun(jd+t/24).E;
  const T=(a,t,ccw)=>{const s2=sun(jd+t/24),n=noon(t);const x=(-Math.sin(a*D2R)-Math.sin(s2.decl*D2R)*Math.sin(lat*D2R))/(Math.cos(s2.decl*D2R)*Math.cos(lat*D2R));const v=Math.acos(x)*R2D/15;return n+(ccw?-v:v);};
  const asrA=t=>{const s2=sun(jd+t/24);return -Math.atan(1/(1+Math.tan(Math.abs(lat-s2.decl)*D2R)))*R2D;};
  const adj=h=>h+tz-lng/15;
  const r=[adj(T(18.2,5,1)),adj(noon(12)),adj(T(asrA(13),13,0)),adj(T(.833,18,0)),adj(T(18.2,18,0))].map(h=>Math.round(h*60));
  r[1]+=3;r[2]+=1;r[3]+=4;
  return PT[s]=r;
}

  var NAMES = ['Fajr','Dhuhr','Asr','Maghrib','Isha'], WINDOW = 45;   // show from the adhan until 45 min after
  function ymd(d){ return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
  function hm(m){ var h = Math.floor(m/60), mm = m % 60; return (h%12||12) + ':' + String(mm).padStart(2,'0') + (h < 12 ? ' am' : ' pm'); }
  function key(day, i){ return 'salah_ok_' + day + '_' + i; }
  function due(){ var now = new Date(), day = ymd(now), nm = now.getHours()*60 + now.getMinutes(), pt = prayerTimes(day);
    for (var i = 0; i < 5; i++){ if (i === 0 && nm > pt[0] + 20) continue;
      if (nm >= pt[i] && nm < pt[i] + WINDOW){ try { if (localStorage.getItem(key(day, i))) return null; } catch(e){} return { i: i, day: day, at: pt[i], left: Math.max(0, pt[i] + 10 - nm) }; } }
    return null; }
  var box = null, shownFor = '';
  function show(d){
    var id = d.day + '_' + d.i; if (box && shownFor === id) { upd(d); return; }
    if (box) box.remove(); shownFor = id;
    box = document.createElement('div');
    box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(10,30,25,.92);display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,-apple-system,Segoe UI,sans-serif';
    box.innerHTML = '<div style="background:#fff;max-width:440px;width:100%;border-radius:20px;padding:26px 22px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.4)">'
      + '<div style="font-size:54px;line-height:1">🕌</div>'
      + '<h2 style="margin:10px 0 6px;font-size:26px;color:#0b5d45">Time for ' + NAMES[d.i] + '</h2>'
      + '<p style="margin:0 0 12px;color:#333;font-size:16px">The adhan was at <b>' + hm(d.at) + '</b>. Stop what you are doing, make wudu and pray now.</p>'
      + '<p id="salahWarn" style="margin:0 0 18px;padding:12px;border-radius:12px;background:#fdecea;color:#a12622;font-size:15px;font-weight:600"></p>'
      + '<button id="salahOk" style="font-size:19px;font-weight:700;padding:14px 34px;border:0;border-radius:14px;background:#0b8a5f;color:#fff;cursor:pointer">OK, I am going to pray</button></div>';
    document.documentElement.appendChild(box);
    upd(d);
    box.querySelector('#salahOk').onclick = function(){ try { localStorage.setItem(key(d.day, d.i), String(Date.now())); } catch(e){} box.remove(); box = null;
      try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch(e){} };
    box.addEventListener('keydown', function(e){ if (e.key === 'Escape') e.preventDefault(); }, true);
    try { box.querySelector('#salahOk').focus(); } catch(e){}
    try { if (document.hidden && window.Notification && Notification.permission === 'granted') new Notification('Time for ' + NAMES[d.i], { body: 'Pray now. Not done within 10 minutes = you lose your privileges today.', requireInteraction: true, tag: 'salah-' + id }); } catch(e){}
    try { if (navigator.vibrate) navigator.vibrate([400, 200, 400]); } catch(e){}
  }
  function upd(d){ var w = box && box.querySelector('#salahWarn'); if (!w) return;
    w.textContent = d.left > 0 ? 'Pray within 10 minutes (' + d.left + ' min left). If it is not done in time, you lose your privileges today.' : 'More than 10 minutes have passed. Pray right now: your privileges are at risk today.'; }
  function tick(){ var d = due(); if (d) show(d); }
  window.SALAHPOP = { check: tick, times: prayerTimes };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
  setInterval(tick, 20000);
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) tick(); });
})();
