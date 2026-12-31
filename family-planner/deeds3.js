/* Today's 3 good deeds (31 Dec 2026), shared by the planner and the Islamic page's reflection.
   Each child has 21 new good deeds: every week (Monday to Sunday) they are shuffled and handed out
   3 a day, so each one comes up once a week. In the reflection, any good deed (prayers apart) already
   ticked on 3 days this week is switched off until Monday. */
(function(){
  var POOL = {
    MA: ['Gave salaam first to 3 people','Made someone smile today','Gave sadaqah (even a little)','Tidied a room without being asked',
         'Called or visited Grandma and Grandpa','Thanked Mum or Dad for something','Made du‘a for someone else','Helped cook or set the table',
         'Learned the meaning of an ayah','Fed or watered an animal or plant','Forgave someone quickly','Read to Omar or helped him learn',
         'Shared something I like','Did a chore before being asked','Said sorry first after an argument','Stayed calm when I felt angry',
         'Kept my promise today','Said kind words to a friend','Picked up litter outside','Made dhikr for 5 minutes','Helped a neighbour or a guest'],
    OA: ['Said salaam first to someone','Made someone smile','Gave sadaqah (a coin or a toy)','Tidied my toys without being asked',
         'Gave Grandma and Grandpa a hug or call','Said thank you to Mum or Dad','Made du‘a for my family','Helped set the table',
         'Learned a new short du‘a','Watered a plant or fed an animal','Forgave someone','Played kindly with Mikaeel',
         'Shared my snack or toy','Helped carry something','Said sorry when I was wrong','Stayed calm and didn’t shout',
         'Kept my promise','Drew a card for someone','Put rubbish in the bin','Said SubhanAllah 33 times','Helped a guest feel welcome']
  };
  var EXEMPT = /^Prayed /;   // the five daily prayers are never switched off
  function d2(d){ return new Date(d + 'T12:00:00Z'); }
  function ymd(t){ return t.toISOString().slice(0, 10); }
  function monday(d){ var t = d2(d), wd = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - wd); return ymd(t); }
  function dayIdx(d){ return (d2(d).getUTCDay() + 6) % 7; }
  function key(x){ return String(x || '').replace(/ ✎$/, '').trim().slice(0, 40).toLowerCase(); }
  function rng(seed){ var h = 2166136261; for (var i = 0; i < seed.length; i++){ h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); } return function(){ h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  function today3(kid, d){ var P = (POOL[kid] || []).slice(), r = rng(kid + '|' + monday(d));
    for (var i = P.length - 1; i > 0; i--){ var j = Math.floor(r() * (i + 1)), x = P[i]; P[i] = P[j]; P[j] = x; }
    var k = dayIdx(d) * 3; return P.slice(k, k + 3); }
  /* days: {date: {G:[names]}} ; counts the days this week, before day d, each good deed was ticked */
  function usedThisWeek(d, days){ var from = monday(d), c = {};
    Object.keys(days || {}).forEach(function(day){ if (day < from || day >= d) return; var seen = {};
      ((days[day] && days[day].G) || []).forEach(function(x){ var k = key(x); if (!seen[k]){ seen[k] = 1; c[k] = (c[k] || 0) + 1; } }); });
    return c; }
  function blocked(name, d, days){ if (EXEMPT.test(name)) return false; return (usedThisWeek(d, days)[key(name)] || 0) >= 3; }
  function done3(kid, d, G){ var have = {}; (G || []).forEach(function(x){ have[key(x)] = 1; }); return today3(kid, d).filter(function(x){ return have[key(x)]; }).length; }
  window.DEEDS3 = { POOL: POOL, today3: today3, usedThisWeek: usedThisWeek, blocked: blocked, done3: done3, key: key, monday: monday };
})();
