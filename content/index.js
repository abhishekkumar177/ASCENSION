import{l as r}from"../chunks/logger-BPVuKzBN.js";
const s="ascension-overlay-root";
function a(){let t=document.getElementById(s);return t||(t=document.createElement("div"),t.id=s,t.style.cssText=`position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:2147483647;font-family:'JetBrains Mono',monospace;`,document.body.appendChild(t)),t}

function showXPFloat(xp,domain){
  const e=a(),n=document.createElement("div");
  n.style.cssText=`position:absolute;bottom:80px;right:24px;background:rgba(0,212,255,0.12);border:1px solid #00d4ff55;border-radius:8px;padding:10px 18px;color:#00d4ff;font-size:14px;font-weight:bold;letter-spacing:0.1em;backdrop-filter:blur(8px);animation:ascXPFloat 2.5s ease-out forwards;pointer-events:none;`;
  n.innerHTML=`<span style="color:#ffd700">+${xp} XP</span>&nbsp;&nbsp;<span style="opacity:0.6;font-size:11px">${domain}</span>`;
  e.appendChild(n);setTimeout(()=>n.remove(),2600);
}

function showFocusAlert(domain){
  const o=a(),e=document.createElement("div");
  e.style.cssText=`position:absolute;top:16px;left:50%;transform:translateX(-50%);background:rgba(239,68,68,0.15);border:1px solid #ef444466;border-radius:8px;padding:10px 24px;color:#ef4444;font-size:13px;font-weight:bold;letter-spacing:0.08em;backdrop-filter:blur(8px);animation:ascFadeIn 0.4s ease-out;pointer-events:none;`;
  e.textContent=`⚠ DISTRACTION DETECTED — ${domain}`;
  o.appendChild(e);setTimeout(()=>e.remove(),4000);
}

function showRankUp(rank){
  const o=a(),e=document.createElement("div");
  e.style.cssText=`position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,0.85);border:2px solid #ffd700;border-radius:12px;padding:32px 48px;text-align:center;backdrop-filter:blur(16px);animation:ascRankUp 4s ease-out forwards;pointer-events:none;box-shadow:0 0 40px #ffd70044;`;
  e.innerHTML=`<div style="color:#ffd700;font-size:11px;letter-spacing:0.3em;margin-bottom:8px">RANK ASCENSION</div><div style="color:#fff;font-size:22px;font-weight:bold;letter-spacing:0.1em">${rank}</div><div style="color:#ffd70066;font-size:11px;margin-top:10px;letter-spacing:0.2em">THE SYSTEM HAS RECOGNIZED YOUR GROWTH</div>`;
  o.appendChild(e);setTimeout(()=>e.remove(),4200);
}

// NEW: Toxic punishment overlay
function showToxicPunishment(payload){
  const o=a(),e=document.createElement("div");
  const tier=payload.distractedMins>=30?3:payload.distractedMins>=15?2:1;
  const colors={1:["rgba(239,68,68,0.2)","#ef4444"],2:["rgba(239,68,68,0.3)","#ff2222"],3:["rgba(150,0,0,0.5)","#ff0000"]};
  const [bg,border]=colors[tier];
  e.style.cssText=`position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:${bg};border:2px solid ${border};border-radius:12px;padding:28px 40px;text-align:center;backdrop-filter:blur(20px);animation:ascToxic ${tier===3?5:3.5}s ease-out forwards;pointer-events:none;box-shadow:0 0 60px ${border}66;max-width:500px;`;
  e.innerHTML=`
    <div style="color:#ff4444;font-size:10px;letter-spacing:0.4em;margin-bottom:6px">⚠ SYSTEM PUNISHMENT ⚠</div>
    <div style="color:#ff2222;font-size:${tier===3?20:17}px;font-weight:bold;letter-spacing:0.05em;line-height:1.4">${payload.message}</div>
    <div style="color:#ff666699;font-size:12px;margin-top:12px;letter-spacing:0.1em">-${payload.xpLost} XP &nbsp;|&nbsp; ${payload.distractedMins}min wasted</div>
    ${tier===3?`<div style="color:#ff000088;font-size:10px;margin-top:8px;letter-spacing:0.2em">PULL YOURSELF TOGETHER</div>`:""}
  `;
  o.appendChild(e);setTimeout(()=>e.remove(),tier===3?5000:3500);
}

// NEW: Streak broken overlay
function showStreakBroken(payload){
  const o=a(),e=document.createElement("div");
  e.style.cssText=`position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,0.9);border:2px solid #6b2020;border-radius:12px;padding:32px 48px;text-align:center;backdrop-filter:blur(20px);animation:ascStreakBreak 5s ease-out forwards;pointer-events:none;box-shadow:0 0 60px #6b202066;`;
  e.innerHTML=`
    <div style="color:#ef4444;font-size:11px;letter-spacing:0.4em;margin-bottom:10px">💀 STREAK SHATTERED</div>
    <div style="color:#ff6b6b;font-size:18px;font-weight:bold;letter-spacing:0.05em;line-height:1.5">${payload.message}</div>
    <div style="color:#ef444466;font-size:12px;margin-top:14px;letter-spacing:0.1em">Broken streak: ${payload.streak} days &nbsp;|&nbsp; -${payload.xpLost} XP</div>
  `;
  o.appendChild(e);setTimeout(()=>e.remove(),5500);
}

// NEW: HP critical overlay
function showHPCritical(payload){
  const o=a(),e=document.createElement("div");
  e.style.cssText=`position:absolute;bottom:120px;left:50%;transform:translateX(-50%);background:rgba(120,0,0,0.3);border:1px solid #ef444488;border-radius:8px;padding:10px 24px;color:#ef4444;font-size:13px;font-weight:bold;letter-spacing:0.08em;backdrop-filter:blur(8px);animation:ascFadeIn 0.4s ease-out;pointer-events:none;`;
  const pct=Math.round(payload.current/payload.max*100);
  e.innerHTML=`❤️ HP CRITICAL — ${payload.current}/${payload.max} (${pct}%)`;
  o.appendChild(e);setTimeout(()=>e.remove(),4000);
}

// NEW: HP depleted overlay
function showHPDepleted(payload){
  const o=a(),e=document.createElement("div");
  e.style.cssText=`position:absolute;top:0;left:0;width:100%;height:100%;background:rgba(100,0,0,0.25);border:3px solid #ef4444;display:flex;align-items:center;justify-content:center;animation:ascHPDepleted 0.3s ease-out;pointer-events:none;`;
  e.innerHTML=`<div style="text-align:center;"><div style="color:#ff2222;font-size:32px;font-weight:bold;letter-spacing:0.2em;text-shadow:0 0 30px #ff0000">HP DEPLETED</div><div style="color:#ff666699;font-size:14px;margin-top:12px;letter-spacing:0.3em">YOU HAVE FAILED THE SYSTEM</div></div>`;
  o.appendChild(e);setTimeout(()=>e.remove(),4000);
}

// NEW: Doomscroll warning
function showDoomscrollWarning(mins){
  const o=a(),e=document.createElement("div");
  e.style.cssText=`position:absolute;top:60px;right:16px;background:rgba(245,158,11,0.15);border:1px solid #f59e0b88;border-radius:8px;padding:10px 18px;color:#f59e0b;font-size:12px;font-weight:bold;letter-spacing:0.08em;backdrop-filter:blur(8px);animation:ascFadeIn 0.4s ease-out;pointer-events:none;`;
  e.textContent=`⏱ ${mins}min on distracting sites — still counting`;
  o.appendChild(e);setTimeout(()=>e.remove(),4000);
}

// NEW: Doomscroll critical
function showDoomscrollCritical(mins){
  const o=a(),e=document.createElement("div");
  e.style.cssText=`position:absolute;top:60px;right:16px;background:rgba(239,68,68,0.2);border:1px solid #ef444488;border-radius:8px;padding:12px 20px;color:#ef4444;font-size:13px;font-weight:bold;letter-spacing:0.08em;backdrop-filter:blur(8px);animation:ascPulse 1s ease-in-out infinite;pointer-events:none;`;
  e.innerHTML=`⛔ ${mins}min WASTED — XP draining now`;
  o.appendChild(e);setTimeout(()=>e.remove(),5000);
}

function injectStyles(){
  const t=document.createElement("style");
  t.textContent=`
    @keyframes ascXPFloat{0%{opacity:0;transform:translateY(10px)}20%{opacity:1;transform:translateY(0)}80%{opacity:1;transform:translateY(-10px)}100%{opacity:0;transform:translateY(-30px)}}
    @keyframes ascFadeIn{from{opacity:0;transform:translateX(-50%) translateY(-10px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
    @keyframes ascRankUp{0%{opacity:0;transform:translate(-50%,-50%) scale(0.8)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}20%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(0.95)}}
    @keyframes ascToxic{0%{opacity:0;transform:translate(-50%,-50%) scale(0.9)}10%{opacity:1;transform:translate(-50%,-50%) scale(1.02)}15%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(0.98)}}
    @keyframes ascStreakBreak{0%{opacity:0;transform:translate(-50%,-50%) scale(0.85)}15%{opacity:1;transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0}}
    @keyframes ascHPDepleted{0%{opacity:0}100%{opacity:1}}
    @keyframes ascPulse{0%,100%{opacity:1}50%{opacity:0.5}}
  `;
  document.head.appendChild(t);
}

chrome.runtime.onMessage.addListener(t=>{
  switch(t.type){
    case"OVERLAY_SHOW":{
      const{type:o,xpGained:e,domain:n}=t.payload;
      if(o==="xp")showXPFloat(e,n);
      break;
    }
    case"FOCUS_ALERT":{showFocusAlert(t.payload.domain);break}
    case"RANK_UP":{showRankUp(t.payload.newRank);break}
    case"TOXIC_PUNISHMENT":{showToxicPunishment(t.payload);break}
    case"STREAK_BROKEN":{showStreakBroken(t.payload);break}
    case"HP_CRITICAL":{showHPCritical(t.payload);break}
    case"HP_DEPLETED":{showHPDepleted(t.payload);break}
    case"DOOMSCROLL_WARNING":{showDoomscrollWarning(t.payload.minutes);break}
    case"DOOMSCROLL_CRITICAL":{showDoomscrollCritical(t.payload.minutes);break}
  }
});

injectStyles();
a();
r.debug("[Content] Enhanced Ascension overlay v2 injected.");
