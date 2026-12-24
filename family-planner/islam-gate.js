/* Islamic first (25 Dec 2026): Study Plus and the Pilot Academy stay closed until today's Islamic topic is complete.
   Same days as the family planner: every holiday weekday and every school day except Tuesday (madrasa). Weekends are open.
   Done = finished on this device, or the finish message is on the planner's channel (any device). */
(function(){
 if(window.ISLGATE)return;
 const ISL0='2026-12-25',ISLB='/mental-maths/family-planner/islamic.html',TICKS='https://ntfy.sh/sisd-plan-ticks-7f3a9c21e4/json?poll=1&since=24h';
 const TERMS=[['2026-08-31','2026-12-11','Term 1'],['2027-01-04','2027-04-02','Term 2'],['2027-04-12','2027-07-02','Term 3']];
 const BREAKS=[['2026-10-10','2026-10-18','Mid-term break'],['2026-12-12','2027-01-03','Winter break'],['2027-04-03','2027-04-11','Spring break'],['2027-07-03','2027-08-29','Summer holiday']];
 const pd=s=>new Date(s+'T12:00:00Z'),addD=(s,n)=>new Date(pd(s).getTime()+n*864e5).toISOString().slice(0,10);
 const today=()=>new Date(Date.now()+4*3600000).toISOString().slice(0,10);
 function mode(s){const wd=pd(s).getUTCDay();if(BREAKS.find(x=>s>=x[0]&&s<=x[1]))return'holiday';if(wd===0||wd===6)return'weekend';return'school';}
 function islDay(s){if(s<ISL0)return false;const m=mode(s),wd=pd(s).getUTCDay();return(m==='holiday'&&wd!==0&&wd!==6)||(m==='school'&&wd!==2);}
 function islIndex(s){let n=0;for(let d=ISL0;d<s;d=addD(d,1))if(islDay(d))n++;return n%8;}
 const local=kid=>{try{return(JSON.parse(localStorage.getItem('isl_done')||'{}')||{})[kid]===today();}catch(e){return false;}};
 function remote(kid){return fetch(TICKS+'&n='+Date.now()).then(r=>r.text()).then(t=>t.split('\n').some(l=>{try{const m=JSON.parse(l);if(m.event!=='message')return false;const x=JSON.parse(m.message);return x.k===kid&&x.d===today()&&x.i==='isl';}catch(e){return false;}})).catch(()=>false);}
 let box=null,timer=null;
 function show(kid){if(box)return;const name=kid==='MA'?'Mikaeel':'Omar',d=today();
  box=document.createElement('div');box.id='islGate';box.style.cssText='position:fixed;inset:0;z-index:2147483000;background:rgba(27,45,78,.92);display:flex;align-items:center;justify-content:center;padding:18px;font-family:Arial,sans-serif';
  box.innerHTML='<div style="background:#fff;border-top:8px solid #C9962B;border-radius:18px;max-width:440px;width:100%;padding:24px;text-align:center;color:#1B2D4E"><div style="font-size:44px">🕌</div><div style="font-size:22px;font-weight:bold;margin:6px 0">Islamic Studies first, '+name+'</div><p style="font-size:15.5px;line-height:1.5">Today’s Islamic topic has to be finished before anything else: read it, answer the stop-and-think questions, then the quiz with every mistake put right.</p><a id="islGo" href="'+ISLB+'?kid='+kid+'&ti='+islIndex(d)+'&pdy='+d+'" style="display:block;background:#C9962B;color:#1b1b1b;text-decoration:none;font-weight:bold;border-radius:12px;padding:14px;margin-top:12px">Open today’s Islamic topic</a><button id="islChk" style="display:block;width:100%;border:2px solid #1B2D4E;background:#fff;color:#1B2D4E;font-weight:bold;border-radius:12px;padding:12px;margin-top:10px">I’ve finished it: check again</button><p id="islMsg" style="font-size:13px;color:#5E6B7E;margin:10px 0 0"></p></div>';
  document.body.appendChild(box);
  box.querySelector('#islChk').onclick=()=>{box.querySelector('#islMsg').textContent='Checking…';check(kid).then(ok=>{if(!ok)box.querySelector('#islMsg').textContent='Not finished yet. Finish the quiz and press “Finish today’s Islamic topic”.';});};}
 function hide(){if(box){box.remove();box=null;}if(timer){clearInterval(timer);timer=null;}}
 function check(kid){if(!islDay(today())||local(kid)){hide();return Promise.resolve(true);}return remote(kid).then(ok=>{if(ok)hide();return ok;});}
 window.ISLGATE={islDay,islIndex,
  guard(kid){if(!islDay(today())||local(kid))return;show(kid);check(kid);timer=setInterval(()=>check(kid),30000);addEventListener('focus',()=>check(kid));addEventListener('storage',()=>check(kid));}};
})();
