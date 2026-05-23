import{a as T,c as v,n as k,t as U,d as P,S as f,X as m,m as D}from"../chunks/time-CklPmmjF.js";import{l as c}from"../chunks/logger-BPVuKzBN.js";

// ============================================================
// V3 CONFIG
// ============================================================
const CFG={
  FOCUS_SESSION_BONUS:35,
  DISTRACTION_PENALTY:-5,
  TOXIC_TIER_1_PENALTY:-20,
  TOXIC_TIER_2_PENALTY:-60,
  TOXIC_TIER_3_PENALTY:-150,
  HP_DRAIN_PER_MIN_DISTRACTED:3,
  HP_REGEN_PER_FOCUS_MIN:2,
  DOOMSCROLL_WARNING_MINS:8,
  DOOMSCROLL_PENALTY_MINS:15,
  MAX_DAILY_TASKS:10,
  DAILY_TASK_COMPLETION_BONUS:50,
  TASK_SKIP_PENALTY:-30,
  DAILY_QUEST_COUNT:5,
  STREAK_QUEST_THRESHOLD:0.67,
  // ── PENALTY SYSTEM ──
  DAILY_QUEST_SKIP_DRAIN:0.33,   // 33% of skipped quest XP drained
  WEEKLY_QUEST_SKIP_DRAIN:0.33,  // 33% of skipped weekly XP drained
  PERM_QUEST_SKIP_XP:-50,        // flat penalty per missed permanent quest
  PERM_QUEST_SKIP_HP:10,         // HP drain per missed permanent quest
  SUB_THRESHOLD_XP:-15,          // penalty when <67% daily done at midnight
  SUB_THRESHOLD_HP:5,            // HP drain when <67% daily done
  // ── STREAK ──
  STREAK_MULT_GAIN:0.05,         // +0.05 per day (was 0.03) → 2.0x at day 20
  STREAK_MULT_MAX:2.0,
  // ── COMEBACK ──
  COMEBACK_BONUS_MULT:1.5,       // 1.5x XP for 3 days after streak break
  COMEBACK_DAYS:3,
  // ── WEEKLY QUESTS ──
  WEEKLY_QUEST_COUNT:3,
};

// ============================================================
// STAT SYSTEM — MAX 99999, EXPONENTIAL PER RANK
// ============================================================
const RANK_STAT_CAPS={
  "Weak Human":100,
  "E Rank Human":300,
  "D Rank Individual":800,
  "C Rank Performer":2000,
  "B Rank Specialist":5000,
  "A Rank Builder":12000,
  "S Rank Elite":30000,
  "SS Rank Ascended":70000,
  "SSS Rank Transcendent":99999,
};

// Each base stat point from a quest is multiplied by this factor per rank.
// At Weak Human, 4 quests needed to see +1 stat (0.25x each).
// At S Rank, quests give massive stat gains.
const RANK_STAT_MULTIPLIERS={
  "Weak Human":0.25,
  "E Rank Human":0.30,
  "D Rank Individual":0.5,
  "C Rank Performer":1.0,
  "B Rank Specialist":2.5,
  "A Rank Builder":6,
  "S Rank Elite":15,
  "SS Rank Ascended":40,
  "SSS Rank Transcendent":100,
};

// Fractional stat accumulator — tracks sub-1 gains so they don't vanish
// Stored in state.statAccumulator: { statName: float }

function getStatCap(rank){return RANK_STAT_CAPS[rank]??100}
function getStatMult(rank){return RANK_STAT_MULTIPLIERS[rank]??0.25}

function applyStatBoosts(state, statBoosts, source="quest"){
  if(!state.statAccumulator)state.statAccumulator={};
  const rank=state.xp?.rank??"Weak Human";
  const cap=getStatCap(rank);
  const mult=getStatMult(rank);
  const applied={};

  for(const[stat,baseGain] of Object.entries(statBoosts)){
    if(!(stat in state.stats))state.stats[stat]=0;
    const rawGain=(baseGain??1)*mult;

    // accumulate fractional gains
    if(!state.statAccumulator[stat])state.statAccumulator[stat]=0;
    state.statAccumulator[stat]+=rawGain;

    const wholeGain=Math.floor(state.statAccumulator[stat]);
    if(wholeGain>0){
      state.statAccumulator[stat]-=wholeGain;
      const before=state.stats[stat];
      state.stats[stat]=Math.min(cap,state.stats[stat]+wholeGain);
      applied[stat]={before,after:state.stats[stat],gained:state.stats[stat]-before};
    }
  }
  c.debug(`[Stats] Applied from ${source}`,{rank,mult,applied});
  return applied;
}

// ============================================================
// SITE CLASSIFICATION
// ============================================================
const SITES=[
  {domains:["github.com","gitlab.com","bitbucket.org"],category:"productive",xpPerMinute:2,label:"Coding"},
  {domains:["leetcode.com","hackerrank.com","codeforces.com","atcoder.jp"],category:"productive",xpPerMinute:3,label:"DSA Practice"},
  {domains:["developer.mozilla.org","docs.microsoft.com","devdocs.io","react.dev","nodejs.org","typescriptlang.org","tailwindcss.com"],category:"productive",xpPerMinute:2,label:"Documentation"},
  {domains:["stackoverflow.com","stackexchange.com","dev.to","medium.com","hashnode.com"],category:"productive",xpPerMinute:1,label:"Learning"},
  {domains:["youtube.com"],category:"neutral",xpPerMinute:0,label:"YouTube"},
  {domains:["coursera.org","udemy.com","edx.org","khanacademy.org","frontendmasters.com"],category:"productive",xpPerMinute:2,label:"Course"},
  {domains:["twitter.com","x.com","instagram.com","tiktok.com","reddit.com"],category:"distracting",xpPerMinute:-2,label:"Social Media",toxic:true},
  {domains:["facebook.com"],category:"distracting",xpPerMinute:-2,label:"Social Media",toxic:true},
  {domains:["twitch.tv","netflix.com","primevideo.com","disneyplus.com"],category:"distracting",xpPerMinute:-1,label:"Entertainment",toxic:true},
  {domains:["9gag.com","buzzfeed.com","dailymail.co.uk"],category:"distracting",xpPerMinute:-3,label:"Doomscroll",toxic:true,doomscroll:true},
];
function classifySite(host){const h=host.replace(/^www\./,"");return SITES.find(s=>s.domains.some(d=>h===d||h.endsWith(`.${d}`)))??null}
function getHostname(url){try{return new URL(url).hostname}catch{return""}}
function classifyURL(url){const h=getHostname(url);return h?classifySite(h):null}

// ============================================================
// STATUS DERIVATION (uses absolute stat values now)
// ============================================================
function deriveFocusStatus(state){
  const cap=getStatCap(state.xp?.rank??"Weak Human");
  const pct=(state.stats.focus??0)/cap*100;
  if(pct<20)return"Distracted";if(pct<40)return"Stable";if(pct<60)return"Focused";if(pct<80)return"Locked-In";return"Hyperfocused";
}
function deriveEnergyStatus(state){
  const cap=getStatCap(state.xp?.rank??"Weak Human");
  const pct=(state.stats.endurance??0)/cap*100;
  if(pct<15)return"Drained";if(pct<30)return"Tired";if(pct<50)return"Stable";if(pct<75)return"Energized";return"Overflowing";
}
function deriveConfidenceStatus(state){
  const cap=getStatCap(state.xp?.rank??"Weak Human");
  const pct=(state.stats.confidence??0)/cap*100;
  if(pct<15)return"Hesitant";if(pct<30)return"Recovering";if(pct<50)return"Stable";if(pct<75)return"Confident";return"Fearless";
}
function deriveDeveloperStatus(state){
  const cap=getStatCap(state.xp?.rank??"Weak Human");
  const avg=((state.stats.coding??0)+(state.stats.dsa??0)+(state.stats.learning??0))/3;
  const pct=avg/cap*100;
  if(pct<10)return"Beginner";if(pct<20)return"Learner";if(pct<35)return"Code Apprentice";if(pct<50)return"Builder";if(pct<65)return"Developer";if(pct<80)return"Architect";return"Legendary Engineer";
}
function syncAllStatuses(state){
  if(!state.status)state.status={};
  state.status.focus=deriveFocusStatus(state);
  state.status.energy=deriveEnergyStatus(state);
  state.status.confidence=deriveConfidenceStatus(state);
  state.status.developer=deriveDeveloperStatus(state);
  state.status.rankStatCap=getStatCap(state.xp?.rank??"Weak Human");
  state.status.statMult=getStatMult(state.xp?.rank??"Weak Human");
}

// ============================================================
// HP SYSTEM
// ============================================================
function ensureHP(state){if(!state.hp){const max=D(state.xp.level);state.hp={current:max,max}}}
function drainHP(state,amount,reason){ensureHP(state);const prev=state.hp.current;state.hp.current=Math.max(0,state.hp.current-amount);c.warn(`[HP] -${amount}(${reason}). ${prev}→${state.hp.current}`);if(state.hp.current===0)broadcastAll({type:"HP_DEPLETED",payload:{reason}});else if(state.hp.current<state.hp.max*0.25)broadcastAll({type:"HP_CRITICAL",payload:{current:state.hp.current,max:state.hp.max}})}
function regenHP(state,amount){ensureHP(state);state.hp.current=Math.min(state.hp.max,state.hp.current+amount)}

// ============================================================
// TOXIC PUNISHMENT
// ============================================================
function getDistractionMinutes(state){const cutoff=Date.now()-3600000;return state.sessions.filter(s=>s.category==="distracting"&&s.endTime>cutoff).reduce((acc,s)=>acc+T(s.endTime-s.startTime),0)}
function computeToxicPenalty(mins){if(mins<5)return 0;if(mins<15)return CFG.TOXIC_TIER_1_PENALTY;if(mins<30)return CFG.TOXIC_TIER_2_PENALTY;return CFG.TOXIC_TIER_3_PENALTY}
function getToxicMessage(mins){if(mins<5)return null;if(mins<15)return"WEAK. You let distraction win. XP drained.";if(mins<30)return"PATHETIC. Half an hour wasted. Disappointing.";return"FAILURE MODE. Doomscrolling. XP SEVERELY PUNISHED."}

// ============================================================
// HQ DAILY TASK SYSTEM (10 task cap, custom tasks)
// ============================================================
const DEFAULT_TASKS=[
  {id:"code_30",title:"Code for 30 Minutes",xpReward:40,category:"developer",statBoosts:{coding:1,discipline:1}},
  {id:"dsa_1",title:"Solve 1 DSA Problem",xpReward:55,category:"developer",statBoosts:{dsa:2,intelligence:1}},
  {id:"read_docs",title:"Read Documentation 20min",xpReward:35,category:"developer",statBoosts:{learning:1,retention:1}},
  {id:"push_github",title:"Push Code to GitHub",xpReward:40,category:"developer",statBoosts:{projectBuilding:2,coding:1}},
  {id:"focus_25",title:"25-Min Focus Session",xpReward:45,category:"mental",statBoosts:{focus:2,discipline:1}},
  {id:"no_distract_1h",title:"1 Hour Distraction-Free",xpReward:50,category:"mental",statBoosts:{discipline:2,confidence:1}},
  {id:"pushups_10",title:"10 Push-Ups",xpReward:30,category:"physical",statBoosts:{strength:2,endurance:1}},
  {id:"walk_10",title:"10-Minute Walk",xpReward:25,category:"physical",statBoosts:{recovery:2,confidence:1}},
  {id:"study_45",title:"Study 45 Minutes",xpReward:40,category:"student",statBoosts:{studyConsistency:2,learning:1}},
  {id:"review_work",title:"Review Yesterday's Work",xpReward:25,category:"mental",statBoosts:{retention:2,intelligence:1}},
];

function initDailyTasks(state){
  if(!state.hqTasks)state.hqTasks={custom:[],daily:[],lastReset:null,allCompletedToday:false};
  const today=U();
  if(state.hqTasks.lastReset!==today){
    state.hqTasks.daily=buildDailyTaskList(state);
    state.hqTasks.lastReset=today;
    state.hqTasks.allCompletedToday=false;
  }
}

function buildDailyTaskList(state){
  const custom=(state.hqTasks?.custom??[]).slice(0,CFG.MAX_DAILY_TASKS);
  const needed=CFG.MAX_DAILY_TASKS-custom.length;
  const base=DEFAULT_TASKS.slice(0,needed);
  const all=[...custom,...base];
  const exp=new Date;exp.setHours(23,59,59,999);
  return all.map(t=>({id:t.id??k(),title:t.title,xpReward:t.xpReward??30,category:t.category??"general",statBoosts:t.statBoosts??{},completed:false,expiresAt:exp.getTime(),custom:!!t.custom}));
}

function checkAllTasksCompleted(state){
  if(!state.hqTasks?.daily?.length)return false;
  return state.hqTasks.daily.every(t=>t.completed);
}

// ============================================================
// QUEST SYSTEM
// ============================================================
const DAILY_QUESTS=[
  // ── PHYSICAL (intermediate) ──
  {title:"20 Pull-Ups",description:"Complete 20 pull-ups total — break into sets if needed.",xpReward:55,type:"daily",category:"physical",statBoosts:{strength:3,discipline:2,endurance:2}},
  {title:"50 Push-Ups",description:"50 push-ups total. Sets are fine. No excuses.",xpReward:50,type:"daily",category:"physical",statBoosts:{strength:3,endurance:2,discipline:1}},
  {title:"100 Bodyweight Squats",description:"100 squats. Proper depth. No bouncing.",xpReward:52,type:"daily",category:"physical",statBoosts:{strength:2,endurance:3,discipline:2}},
  {title:"5KM Run",description:"Run 5 kilometres. Track it. Don't stop.",xpReward:80,type:"daily",category:"physical",statBoosts:{endurance:5,discipline:3,confidence:2}},
  {title:"30-Minute Run",description:"Run continuously for 30 minutes.",xpReward:70,type:"daily",category:"physical",statBoosts:{endurance:4,discipline:3,confidence:1}},
  {title:"2-Minute Plank",description:"Hold a plank for a full 2 minutes.",xpReward:48,type:"daily",category:"physical",statBoosts:{strength:2,discipline:4,endurance:2}},
  {title:"Cold Shower",description:"Finish your shower completely cold. No warm. No mercy.",xpReward:45,type:"daily",category:"physical",statBoosts:{discipline:4,confidence:3,recovery:2}},
  {title:"10 Muscle-Ups (or 30 Dips)",description:"10 muscle-ups or substitute 30 tricep dips.",xpReward:60,type:"daily",category:"physical",statBoosts:{strength:4,endurance:2,discipline:2}},
  {title:"1-Hour Walk",description:"A full 60-minute walk. No phone. Just walk.",xpReward:45,type:"daily",category:"physical",statBoosts:{recovery:3,confidence:2,discipline:2}},
  {title:"200 Jump Rope Skips",description:"200 continuous jump rope skips without stopping.",xpReward:50,type:"daily",category:"physical",statBoosts:{endurance:3,discipline:3,strength:1}},

  // ── DSA / CODING ──
  {title:"5 DSA Questions",description:"Solve 5 LeetCode/DSA problems today. Easy counts. Ship it.",xpReward:120,type:"daily",category:"developer",statBoosts:{dsa:5,intelligence:3,discipline:2},permanent:true},
  {title:"3 LeetCode Mediums",description:"3 medium difficulty LeetCode problems. No hints.",xpReward:150,type:"daily",category:"developer",statBoosts:{dsa:6,intelligence:4,discipline:3}},
  {title:"Implement a Data Structure",description:"Code a linked list, tree, heap, or graph from scratch.",xpReward:130,type:"daily",category:"developer",statBoosts:{dsa:5,coding:4,intelligence:3}},
  {title:"Code for 2 Hours",description:"2 solid hours of coding. One project. No tab switching.",xpReward:100,type:"daily",category:"developer",statBoosts:{coding:4,discipline:3,projectBuilding:3}},
  {title:"Push Working Code to GitHub",description:"At least 1 meaningful commit. Not a README edit.",xpReward:60,type:"daily",category:"developer",statBoosts:{projectBuilding:3,coding:2,discipline:2}},
  {title:"Debug a Hard Bug",description:"Fix a bug you've been avoiding. Document what you learned.",xpReward:90,type:"daily",category:"developer",statBoosts:{coding:4,intelligence:3,discipline:2}},

  // ── LEARNING / ECONOMICS / BANKING / FINANCE ──
  {title:"Read 30 Pages",description:"30 pages of a real book. No summaries. No shortcuts.",xpReward:65,type:"daily",category:"learning",statBoosts:{learning:4,retention:3,intelligence:2}},
  {title:"Study Macroeconomics (1hr)",description:"1 hour studying macro: GDP, inflation, monetary policy, business cycles.",xpReward:90,type:"daily",category:"economics",statBoosts:{intelligence:4,learning:4,discipline:2}},
  {title:"Study Microeconomics (1hr)",description:"1 hour on micro: supply/demand, elasticity, market structures, game theory.",xpReward:90,type:"daily",category:"economics",statBoosts:{intelligence:4,learning:4,discipline:2}},
  {title:"Banking & Finance Deep Dive",description:"Study one topic: fractional reserve, central banks, bond pricing, or derivatives.",xpReward:95,type:"daily",category:"economics",statBoosts:{intelligence:5,learning:4,discipline:2}},
  {title:"Read a Finance/Econ Paper",description:"Read one research paper or central bank report. Summarize in 5 bullet points.",xpReward:100,type:"daily",category:"economics",statBoosts:{intelligence:5,retention:4,learning:3}},
  {title:"Study Financial Statements",description:"Analyze a real company's P&L, balance sheet, or cash flow statement.",xpReward:85,type:"daily",category:"economics",statBoosts:{intelligence:4,learning:3,discipline:2}},
  {title:"Commerce Fundamentals (1hr)",description:"Study one: supply chain, trade theory, market entry, or business models.",xpReward:80,type:"daily",category:"economics",statBoosts:{intelligence:3,learning:4,discipline:2}},
  {title:"Watch 1 Lecture (No Skipping)",description:"One full lecture: MIT OCW, Yale Finance, Khan Academy Econ. No skipping.",xpReward:75,type:"daily",category:"learning",statBoosts:{learning:4,retention:3,intelligence:2}},
  {title:"Teach Back What You Learned",description:"Write a 300-word explanation of something you studied today. If you can't explain it, you don't know it.",xpReward:85,type:"daily",category:"learning",statBoosts:{retention:5,intelligence:3,learning:2}},
  {title:"Anki / Flashcard Session",description:"Review or create 30+ flashcards on econ, finance, or DSA concepts.",xpReward:60,type:"daily",category:"learning",statBoosts:{retention:4,learning:3,discipline:2}},

  // ── MENTAL / DISCIPLINE ──
  {title:"2 Full Focus Sessions",description:"Complete two 25-min Pomodoro sessions back to back with 5-min break.",xpReward:80,type:"daily",category:"mental",statBoosts:{focus:4,discipline:3,confidence:2}},
  {title:"Zero Social Media Day",description:"No Instagram, Twitter, Reddit, or YouTube shorts. All day.",xpReward:100,type:"daily",category:"mental",statBoosts:{discipline:5,focus:4,confidence:3}},
  {title:"Morning Planning (10 min)",description:"Write your top 3 goals for the day before touching your phone.",xpReward:40,type:"daily",category:"mental",statBoosts:{discipline:3,confidence:2,focus:2}},
  {title:"Evening Review",description:"Spend 10 minutes reviewing what you completed, what you avoided, and why.",xpReward:40,type:"daily",category:"mental",statBoosts:{retention:3,discipline:2,confidence:1}},
  {title:"No Junk Food Today",description:"Zero processed/junk food. Water and real food only.",xpReward:60,type:"daily",category:"mental",statBoosts:{discipline:4,recovery:3,confidence:2}},
];

const PERMANENT_DAILY_QUESTS=[
  {id:"perm_dsa_5",title:"5 DSA Questions",description:"Solve 5 DSA/LeetCode problems. Every. Single. Day. Non-negotiable.",xpReward:120,type:"daily",category:"developer",permanent:true,statBoosts:{dsa:5,intelligence:3,discipline:2}},
  {id:"perm_mma_train",title:"MMA Training Session",description:"Complete today's MMA training block — striking, grappling, wrestling, or conditioning. 45min minimum. No half-reps.",xpReward:110,type:"daily",category:"physical",permanent:true,statBoosts:{strength:3,endurance:4,discipline:3,confidence:2}},
];


const WEEKLY_QUESTS=[
  {title:"Solve 25 DSA Problems",description:"25 LeetCode/DSA problems this week. 5 per day minimum.",xpReward:500,type:"weekly",category:"developer",statBoosts:{dsa:10,intelligence:6,discipline:5}},
  {title:"Defeat the Weekly Boss",description:"Hit all boss quotas before Sunday ends.",xpReward:400,type:"weekly",category:"mental",statBoosts:{discipline:8,confidence:6,focus:5}},
  {title:"5 Hours of Economics Study",description:"5 hours total this week on econ/finance/banking/commerce.",xpReward:350,type:"weekly",category:"economics",statBoosts:{intelligence:8,learning:6,discipline:4}},
  {title:"Run 20KM This Week",description:"Accumulate 20 kilometres of running across the week.",xpReward:400,type:"weekly",category:"physical",statBoosts:{endurance:8,discipline:5,confidence:5}},
  {title:"Zero Distraction Day (3x)",description:"3 separate days this week with zero social media.",xpReward:350,type:"weekly",category:"mental",statBoosts:{discipline:9,focus:6,confidence:4}},
  {title:"Ship a Project Feature",description:"Build and push a working feature on a real project.",xpReward:450,type:"weekly",category:"developer",statBoosts:{projectBuilding:8,coding:6,discipline:4}},
  {title:"Read One Full Book",description:"Finish a complete book this week. Econ, tech, or self-mastery.",xpReward:380,type:"weekly",category:"learning",statBoosts:{learning:7,retention:6,intelligence:5}},
  {title:"250 Push-Ups This Week",description:"250 push-ups total across 7 days. Track every rep.",xpReward:300,type:"weekly",category:"physical",statBoosts:{strength:7,endurance:5,discipline:4}},
];


function makeDailyQuests(n=5){
  const exp=new Date;exp.setHours(23,59,59,999);
  const expTs=exp.getTime();

  // Always include permanent quests first
  const perms=PERMANENT_DAILY_QUESTS.map(q=>({...q,completed:false,expiresAt:expTs,permanent:true}));

  // Fill remaining slots with variety across categories
  const remaining=Math.max(0, n - perms.length);
  const cats=['physical','developer','economics','learning','mental'];
  const picked=[];
  const used=new Set(perms.map(p=>p.id));

  // One physical, then fill from other categories
  for(const cat of cats){
    if(picked.length>=remaining)break;
    const pool=DAILY_QUESTS.filter(q=>q.category===cat&&!q.permanent&&!used.has(q.title));
    if(!pool.length)continue;
    const q=pool[Math.floor(Math.random()*pool.length)];
    picked.push({id:k(),...q,completed:false,expiresAt:expTs});
    used.add(q.title);
  }

  return [...perms,...picked];
}

function makeWeeklyQuests(){const exp=Date.now()+604800000;return WEEKLY_QUESTS.sort(()=>Math.random()-.5).slice(0,CFG.WEEKLY_QUEST_COUNT).map(q=>({id:k(),...q,completed:false,expiresAt:exp}))}

const QuestEngine={
  refreshExpiredQuests(state){
    const now=Date.now();
    const expired=state.quests.filter(q=>q.expiresAt<=now&&!q.completed);
    const live=state.quests.filter(q=>q.expiresAt>now);

    // ── PENALTY: drain XP for every expired uncompleted quest ──
    let totalPenaltyXP=0;
    let totalPenaltyHP=0;
    const penaltyDetails=[];

    for(const q of expired){
      if(q.permanent){
        // permanent quests: flat penalty
        totalPenaltyXP+=CFG.PERM_QUEST_SKIP_XP;
        totalPenaltyHP+=CFG.PERM_QUEST_SKIP_HP;
        penaltyDetails.push({title:q.title,xp:CFG.PERM_QUEST_SKIP_XP,type:"permanent"});
      } else if(q.type==="daily"){
        const drain=Math.ceil(q.xpReward*CFG.DAILY_QUEST_SKIP_DRAIN);
        totalPenaltyXP-=drain;
        totalPenaltyHP+=3;
        penaltyDetails.push({title:q.title,xp:-drain,type:"daily"});
        // stat drain: 50% of what quest would've given, scaled to rank
        if(q.statBoosts){
          const mult=getStatMult(state.xp?.rank??"Weak Human");
          for(const[stat,base] of Object.entries(q.statBoosts)){
            const lose=Math.floor(base*mult*0.5);
            if(lose>0)state.stats[stat]=Math.max(0,(state.stats[stat]??0)-lose);
          }
        }
      } else if(q.type==="weekly"){
        const drain=Math.ceil(q.xpReward*CFG.WEEKLY_QUEST_SKIP_DRAIN);
        totalPenaltyXP-=drain;
        totalPenaltyHP+=8;
        penaltyDetails.push({title:q.title,xp:-drain,type:"weekly"});
        // weekly stat drain: discipline+confidence
        const cap=getStatCap(state.xp?.rank??"Weak Human");
        const drain2=Math.floor(cap*0.008);
        state.stats.discipline=Math.max(0,(state.stats.discipline??0)-drain2);
        state.stats.confidence=Math.max(0,(state.stats.confidence??0)-drain2);
      }
    }

    if(totalPenaltyXP<0){
      m.grant(state,totalPenaltyXP,"Quest skip penalties");
      c.warn("[QuestPenalty] XP drained",{amount:totalPenaltyXP,quests:penaltyDetails});
    }
    if(totalPenaltyHP>0){
      drainHP(state,totalPenaltyHP,"Quest skip penalties");
    }
    if(penaltyDetails.length>0){
      broadcastAll({type:"QUEST_PENALTY",payload:{
        penalties:penaltyDetails,
        totalXPLost:Math.abs(totalPenaltyXP),
        totalHPLost:totalPenaltyHP,
        message:penaltyDetails.length===1
          ? `QUEST FAILED: ${penaltyDetails[0].title}. ${Math.abs(penaltyDetails[0].xp)} XP drained.`
          : `${penaltyDetails.length} QUESTS FAILED. -${Math.abs(totalPenaltyXP)} XP total.`,
      }});
    }

    // ── SUB-THRESHOLD daily penalty ──
    // if day just rolled over and <67% daily completed
    const expiredDailies=expired.filter(q=>q.type==="daily"||q.permanent);
    if(expiredDailies.length>0){
      const allDailies=[...expiredDailies,...live.filter(q=>q.type==="daily"||q.permanent)];
      // only penalise if it was a real day with quests
      if(allDailies.length>0){
        const completedCount=allDailies.filter(q=>q.completed).length;
        const totalCount=allDailies.length;
        if(completedCount/totalCount<CFG.STREAK_QUEST_THRESHOLD){
          m.grant(state,CFG.SUB_THRESHOLD_XP,"Sub-threshold daily penalty");
          drainHP(state,CFG.SUB_THRESHOLD_HP,"Sub-threshold daily penalty");
          broadcastAll({type:"SUB_THRESHOLD_PENALTY",payload:{
            completed:completedCount,total:totalCount,
            message:`Only ${completedCount}/${totalCount} quests done. Streak BLOCKED. -${Math.abs(CFG.SUB_THRESHOLD_XP)} XP.`
          }});
        }
      }
    }

    // ── CHECK: 3 consecutive misses on permanent quests → break streak ──
    if(!state.streak.permMissDays)state.streak.permMissDays=0;
    const permMissed=expired.filter(q=>q.permanent&&!q.completed).length;
    if(permMissed>0){
      state.streak.permMissDays+=1;
      if(state.streak.permMissDays>=3&&state.streak.current>1){
        const broken=state.streak.current;
        const xpLoss=Math.min(400,broken*15);
        m.grant(state,-xpLoss,"Permanent quest 3-miss streak break");
        broadcastAll({type:"STREAK_BROKEN",payload:{
          streak:broken,xpLost:xpLoss,hpLost:0,
          message:`3 DAYS MISSED MANDATORY QUESTS. Streak broken (${broken} days). -${xpLoss} XP.`
        }});
        state.streak.current=1;state.streak.multiplier=1;
      }
    } else {
      state.streak.permMissDays=0;
    }

    const hasD=live.some(q=>q.type==="daily");
    const hasW=live.some(q=>q.type==="weekly");
    const out=[...live];
    if(!hasD)out.push(...makeDailyQuests(5));
    if(!hasW)out.push(...makeWeeklyQuests());
    state.quests=out;
    return out;
  },
  completeQuest(state,id){
    const q=state.quests.find(x=>x.id===id&&!x.completed);
    if(!q)return null;
    q.completed=true;
    applyStatBoosts(state,q.statBoosts,"quest:"+q.title);
    c.info("[Quest] Completed",{title:q.title,xp:q.xpReward});
    return q;
  },
};

// ============================================================
// STREAK ENGINE
// ============================================================
function questStreakEligible(state){
  const daily=state.quests.filter(q=>q.type==="daily");
  if(!daily.length)return false;
  const done=daily.filter(q=>q.completed).length;
  return done/daily.length>=CFG.STREAK_QUEST_THRESHOLD;
}

// Comeback: apply 1.5x multiplier to XP grants for COMEBACK_DAYS after a streak break
function applyComeback(state,baseXP){
  if(!state.streak.comebackDaysLeft||state.streak.comebackDaysLeft<=0)return baseXP;
  return Math.floor(baseXP*CFG.COMEBACK_BONUS_MULT);
}

const StreakEngine={
  checkAndUpdate(state){
    const today=U(),last=state.streak.lastActiveDate;
    if(!questStreakEligible(state))return;
    if(!last){state.streak.current=1;state.streak.lastActiveDate=today;state.streak.multiplier=1;return}
    if(last===today)return;
    const diff=P(last,today);
    if(diff===1){
      state.streak.current+=1;
      state.streak.longest=Math.max(state.streak.longest,state.streak.current);
      state.streak.multiplier=Math.min(CFG.STREAK_MULT_MAX,1+state.streak.current*CFG.STREAK_MULT_GAIN);
      // countdown comeback days
      if(state.streak.comebackDaysLeft>0)state.streak.comebackDaysLeft--;
      c.info(`[Streak] Day ${state.streak.current}! ${state.streak.multiplier.toFixed(2)}x`);
    } else if(diff>1){
      const broken=state.streak.current,xpLoss=Math.min(400,broken*15),hpLoss=Math.min(60,broken*6);
      m.grant(state,-xpLoss,"Streak broken");
      drainHP(state,hpLoss,"Streak broken");
      const cap=getStatCap(state.xp?.rank??"Weak Human");
      const drain=Math.floor(cap*0.01);
      state.stats.confidence=Math.max(0,(state.stats.confidence??0)-drain);
      state.stats.discipline=Math.max(0,(state.stats.discipline??0)-drain);
      broadcastAll({type:"STREAK_BROKEN",payload:{streak:broken,xpLost:xpLoss,hpLost:hpLoss,message:broken>=7?`${broken}-day streak SHATTERED. -${xpLoss} XP, -${hpLoss} HP.`:`Streak broken (${broken} days). -${xpLoss} XP. Rebuild.`}});
      state.streak.current=1;state.streak.multiplier=1;
      // activate comeback window
      state.streak.comebackDaysLeft=CFG.COMEBACK_DAYS;
      broadcastAll({type:"COMEBACK_ACTIVE",payload:{days:CFG.COMEBACK_DAYS,mult:CFG.COMEBACK_BONUS_MULT,message:`COMEBACK MODE: ${CFG.COMEBACK_BONUS_MULT}x XP for next ${CFG.COMEBACK_DAYS} days. Rebuild.`}});
    }
    state.streak.lastActiveDate=today;
  },
};

// ============================================================
// MEMORY
// ============================================================
const Memory={
  async record(state,type,summary,extra={}){const entry={id:k(),timestamp:Date.now(),type,summary,data:{...extra,level:state.xp.level,rank:state.xp.rank}};state.memory=[entry,...state.memory].slice(0,200);await f.logMemory(entry)},
};

// FOCUS ENGINE REMOVED — no focus timer in v3.1
const FocusEngine={
  start(){c.info("[Focus] Disabled in v3.1")},
  stop(){return null},
  isActive(){return false},
  getProgress(){return 0},
};

// ============================================================
// TITLE ENGINE — 150+ TAGS
// ============================================================
const TITLES=[
  // ── DEVELOPER ──
  {id:"beginner_dev",title:"Beginner Developer",category:"developer",rarity:"common"},
  {id:"code_apprentice",title:"Code Apprentice",category:"developer",rarity:"common"},
  {id:"debug_survivor",title:"Debug Survivor",category:"developer",rarity:"rare"},
  {id:"night_coder",title:"Night Coder",category:"developer",rarity:"rare"},
  {id:"system_builder",title:"System Builder",category:"developer",rarity:"epic"},
  {id:"legendary_eng",title:"Legendary Engineer",category:"developer",rarity:"legendary"},
  {id:"git_pusher",title:"Git Pusher",category:"developer",rarity:"common"},
  {id:"commit_machine",title:"Commit Machine",category:"developer",rarity:"rare"},
  {id:"refactor_lord",title:"Refactor Lord",category:"developer",rarity:"epic"},
  {id:"fullstack_phantom",title:"Fullstack Phantom",category:"developer",rarity:"epic"},
  {id:"algo_slayer",title:"Algo Slayer",category:"developer",rarity:"rare"},
  {id:"dsa_grinder",title:"DSA Grinder",category:"developer",rarity:"rare"},
  {id:"leetcode_monk",title:"LeetCode Monk",category:"developer",rarity:"epic"},
  {id:"500_problems",title:"500 Problems Deep",category:"developer",rarity:"legendary"},
  {id:"open_source",title:"Open Source Warrior",category:"developer",rarity:"epic"},
  {id:"api_architect",title:"API Architect",category:"developer",rarity:"epic"},
  {id:"bug_exterminator",title:"Bug Exterminator",category:"developer",rarity:"rare"},
  {id:"doc_reader",title:"Documentation Reader",category:"developer",rarity:"common"},

  // ── FOCUS / DISCIPLINE ──
  {id:"distracted",title:"Distracted Mind",category:"focus",rarity:"common"},
  {id:"discipline_init",title:"Discipline Initiate",category:"focus",rarity:"common"},
  {id:"focus_monk",title:"Focus Monk",category:"focus",rarity:"epic"},
  {id:"locked_entity",title:"Locked-In Entity",category:"focus",rarity:"legendary"},
  {id:"no_phone_soldier",title:"No Phone Soldier",category:"focus",rarity:"rare"},
  {id:"zero_scroll_day",title:"Zero Scroll Day",category:"focus",rarity:"rare"},
  {id:"distraction_immune",title:"Distraction Immune",category:"focus",rarity:"epic"},
  {id:"deep_work_demon",title:"Deep Work Demon",category:"focus",rarity:"epic"},
  {id:"unbreakable_will",title:"Unbreakable Will",category:"focus",rarity:"legendary"},
  {id:"morning_warrior",title:"Morning Warrior",category:"focus",rarity:"rare"},
  {id:"silent_executor",title:"Silent Executor",category:"focus",rarity:"epic"},
  {id:"no_excuse_machine",title:"No Excuse Machine",category:"focus",rarity:"legendary"},

  // ── FITNESS / PHYSICAL ──
  {id:"survivor",title:"Survivor",category:"fitness",rarity:"common"},
  {id:"rebuilder",title:"Rebuilder",category:"fitness",rarity:"rare"},
  {id:"iron_discipline",title:"Iron Discipline",category:"fitness",rarity:"legendary"},
  {id:"pushup_initiate",title:"Push-Up Initiate",category:"fitness",rarity:"common"},
  {id:"100_pushups",title:"Century Pump",category:"fitness",rarity:"rare"},
  {id:"cold_shower_king",title:"Cold Shower King",category:"fitness",rarity:"rare"},
  {id:"5k_runner",title:"5K Runner",category:"fitness",rarity:"rare"},
  {id:"10k_runner",title:"10K Finisher",category:"fitness",rarity:"epic"},
  {id:"marathon_mind",title:"Marathon Mind",category:"fitness",rarity:"legendary"},
  {id:"iron_body",title:"Iron Body",category:"fitness",rarity:"epic"},
  {id:"no_rest_days",title:"No Rest Needed",category:"fitness",rarity:"rare"},
  {id:"bodyweight_beast",title:"Bodyweight Beast",category:"fitness",rarity:"epic"},
  {id:"plank_master",title:"Plank Master",category:"fitness",rarity:"rare"},

  // ── MMA / COMBAT ──
  {id:"mma_recruit",title:"MMA Recruit",category:"mma",rarity:"common"},
  {id:"doomrunner",title:"Doomrunner",category:"mma",rarity:"rare"},
  {id:"iron_chin",title:"Iron Chin",category:"mma",rarity:"rare"},
  {id:"sprawl_king",title:"Sprawl King",category:"mma",rarity:"rare"},
  {id:"ground_ghost",title:"Ground Ghost",category:"mma",rarity:"epic"},
  {id:"striking_specter",title:"Striking Specter",category:"mma",rarity:"epic"},
  {id:"cage_phantom",title:"Cage Phantom",category:"mma",rarity:"epic"},
  {id:"submission_sorcerer",title:"Submission Sorcerer",category:"mma",rarity:"epic"},
  {id:"phase1_complete",title:"Foundation Fighter",category:"mma",rarity:"rare"},
  {id:"phase2_complete",title:"Range Controller",category:"mma",rarity:"rare"},
  {id:"phase3_complete",title:"Takedown Defender",category:"mma",rarity:"rare"},
  {id:"phase4_complete",title:"Ground Survivor",category:"mma",rarity:"epic"},
  {id:"phase5_complete",title:"Integrated Fighter",category:"mma",rarity:"epic"},
  {id:"150_day_warrior",title:"150-Day Warrior",category:"mma",rarity:"legendary"},
  {id:"combat_ascended",title:"Combat Ascended",category:"mma",rarity:"legendary"},
  {id:"shadowboxer",title:"Shadowboxer",category:"mma",rarity:"common"},
  {id:"clinch_operator",title:"Clinch Operator",category:"mma",rarity:"rare"},
  {id:"grappler_initiate",title:"Grappler Initiate",category:"mma",rarity:"common"},
  {id:"jab_machine",title:"Jab Machine",category:"mma",rarity:"common"},
  {id:"war_machine",title:"War Machine",category:"mma",rarity:"legendary"},

  // ── ECONOMICS / FINANCE ──
  {id:"econ_student",title:"Economics Student",category:"economics",rarity:"common"},
  {id:"market_watcher",title:"Market Watcher",category:"economics",rarity:"common"},
  {id:"macro_mind",title:"Macro Mind",category:"economics",rarity:"rare"},
  {id:"micro_surgeon",title:"Micro Surgeon",category:"economics",rarity:"rare"},
  {id:"finance_phantom",title:"Finance Phantom",category:"economics",rarity:"epic"},
  {id:"balance_sheet_reader",title:"Balance Sheet Reader",category:"economics",rarity:"rare"},
  {id:"central_bank_watcher",title:"Central Bank Watcher",category:"economics",rarity:"rare"},
  {id:"derivatives_diver",title:"Derivatives Diver",category:"economics",rarity:"epic"},
  {id:"econ_lord",title:"Economics Lord",category:"economics",rarity:"legendary"},
  {id:"wealth_architect",title:"Wealth Architect",category:"economics",rarity:"legendary"},

  // ── LEARNING / INTELLIGENCE ──
  {id:"knowledge_seeker",title:"Knowledge Seeker",category:"learning",rarity:"common"},
  {id:"book_finisher",title:"Book Finisher",category:"learning",rarity:"common"},
  {id:"paper_reader",title:"Paper Reader",category:"learning",rarity:"rare"},
  {id:"anki_addict",title:"Anki Addict",category:"learning",rarity:"rare"},
  {id:"feynman_follower",title:"Feynman Follower",category:"learning",rarity:"epic"},
  {id:"retention_king",title:"Retention King",category:"learning",rarity:"epic"},
  {id:"polymath_init",title:"Polymath Initiate",category:"learning",rarity:"epic"},
  {id:"omniscient_one",title:"Omniscient One",category:"learning",rarity:"legendary"},
  {id:"10_books",title:"10 Books Deep",category:"learning",rarity:"rare"},
  {id:"50_books",title:"50 Books Deep",category:"learning",rarity:"legendary"},

  // ── STREAK / CONSISTENCY ──
  {id:"3_day_streak",title:"3-Day Ignition",category:"streak",rarity:"common"},
  {id:"7_day_streak",title:"One Week Warrior",category:"streak",rarity:"common"},
  {id:"14_day_streak",title:"Two Week Titan",category:"streak",rarity:"rare"},
  {id:"30_day_streak",title:"Month of Madness",category:"streak",rarity:"rare"},
  {id:"60_day_streak",title:"60-Day Phantom",category:"streak",rarity:"epic"},
  {id:"100_day_streak",title:"Century Sentinel",category:"streak",rarity:"epic"},
  {id:"150_day_streak",title:"150-Day Legend",category:"streak",rarity:"legendary"},
  {id:"streak_rebuilt",title:"Streak Rebuilt",category:"streak",rarity:"rare"},
  {id:"no_miss_week",title:"Perfect Week",category:"streak",rarity:"rare"},
  {id:"no_miss_month",title:"Perfect Month",category:"streak",rarity:"legendary"},

  // ── XP / LEVEL ──
  {id:"lvl10",title:"Level 10 Reached",category:"xp",rarity:"common"},
  {id:"lvl25",title:"Level 25 Climber",category:"xp",rarity:"common"},
  {id:"lvl50",title:"Level 50 Beast",category:"xp",rarity:"rare"},
  {id:"lvl75",title:"Level 75 Monster",category:"xp",rarity:"epic"},
  {id:"lvl100",title:"Level 100 Transcendent",category:"xp",rarity:"legendary"},
  {id:"xp_100k",title:"100K XP Earned",category:"xp",rarity:"rare"},
  {id:"xp_500k",title:"500K XP Machine",category:"xp",rarity:"epic"},
  {id:"xp_1m",title:"1M XP God",category:"xp",rarity:"legendary"},
  {id:"rank_e",title:"E-Rank Achieved",category:"xp",rarity:"common"},
  {id:"rank_d",title:"D-Rank Rising",category:"xp",rarity:"common"},
  {id:"rank_c",title:"C-Rank Performer",category:"xp",rarity:"rare"},
  {id:"rank_b",title:"B-Rank Specialist",category:"xp",rarity:"rare"},
  {id:"rank_a",title:"A-Rank Builder",category:"xp",rarity:"epic"},
  {id:"rank_s",title:"S-Rank Elite",category:"xp",rarity:"epic"},
  {id:"rank_ss",title:"SS Rank Ascended",category:"xp",rarity:"legendary"},
  {id:"rank_sss",title:"SSS Rank Transcendent",category:"xp",rarity:"legendary"},

  // ── MENTAL / MINDSET ──
  {id:"zero_excuses",title:"Zero Excuses",category:"mental",rarity:"rare"},
  {id:"stoic_mind",title:"Stoic Mind",category:"mental",rarity:"epic"},
  {id:"journaling_monk",title:"Journaling Monk",category:"mental",rarity:"rare"},
  {id:"no_junk_week",title:"Clean Week",category:"mental",rarity:"rare"},
  {id:"sleep_optimized",title:"Sleep Optimized",category:"mental",rarity:"rare"},
  {id:"night_owl_slayer",title:"Night Owl Slayer",category:"mental",rarity:"rare"},
  {id:"anxiety_crusher",title:"Anxiety Crusher",category:"mental",rarity:"epic"},
  {id:"monk_mode",title:"Monk Mode Activated",category:"mental",rarity:"legendary"},
  {id:"dopamine_detox",title:"Dopamine Detox",category:"mental",rarity:"epic"},
  {id:"ego_dead",title:"Ego Dead",category:"mental",rarity:"legendary"},

  // ── QUESTS ──
  {id:"quest_10",title:"10 Quests Slain",category:"quests",rarity:"common"},
  {id:"quest_50",title:"50 Quests Slain",category:"quests",rarity:"rare"},
  {id:"quest_100",title:"Quest Centurion",category:"quests",rarity:"epic"},
  {id:"quest_250",title:"Quest Overlord",category:"quests",rarity:"legendary"},
  {id:"weekly_done",title:"Weekly Crusher",category:"quests",rarity:"rare"},
  {id:"monthly_done",title:"Monthly Dominator",category:"quests",rarity:"epic"},
  {id:"all_daily_done",title:"Daily Sweep",category:"quests",rarity:"rare"},
  {id:"perm_streak_7",title:"Permanent 7 Streak",category:"quests",rarity:"epic"},
];
const TitleEngine={
  checkUnlocks(state){const u=[];for(const t of TITLES){if(!state.profile.titles.includes(t.id)&&TitleEngine._check(t.id,state)){state.profile.titles.push(t.id);u.push(t)}}return{newTitles:u}},
  _check(id,state){
    const pMins=state.sessions.filter(s=>s.category==="productive").reduce((a,s)=>a+(s.endTime-s.startTime)/60000,0);
    const fSess=state.sessions.filter(s=>s.category==="productive"&&s.endTime-s.startTime>=1500000).length;
    const soMins=state.sessions.filter(s=>s.domain.includes("stackoverflow")).reduce((a,s)=>a+(s.endTime-s.startTime)/60000,0);
    const nc=state.sessions.filter(s=>{const h=new Date(s.startTime).getHours();return h>=0&&h<4&&s.category==="productive"}).length;
    const qDone=state.quests.filter(q=>q.completed).length;
    const mmaQuests=(state.quests??[]).filter(q=>q.completed&&q.category==="physical").length;
    const str=state.streak?.current??0;
    const lstr=state.streak?.longest??0;
    const lvl=state.xp?.level??0;
    const rank=state.xp?.rank??"Weak Human";
    const xpTotal=state.xp?.total??0;
    switch(id){
      // developer
      case"beginner_dev":return pMins>=60;
      case"code_apprentice":return pMins>=600;
      case"debug_survivor":return soMins>=300;
      case"night_coder":return nc>=5;
      case"system_builder":return lvl>=30;
      case"legendary_eng":return["S Rank Elite","SS Rank Ascended","SSS Rank Transcendent"].includes(rank);
      case"git_pusher":return pMins>=120;
      case"commit_machine":return pMins>=1200;
      case"refactor_lord":return lvl>=20;
      case"fullstack_phantom":return pMins>=3000;
      case"algo_slayer":return state.stats?.dsa>=50;
      case"dsa_grinder":return state.stats?.dsa>=100;
      case"leetcode_monk":return state.stats?.dsa>=300;
      case"500_problems":return state.stats?.dsa>=500;
      case"open_source":return pMins>=5000;
      case"api_architect":return lvl>=40;
      case"bug_exterminator":return soMins>=600;
      case"doc_reader":return pMins>=300;
      // focus
      case"distracted":return true;
      case"discipline_init":return fSess>=5;
      case"focus_monk":return fSess>=30;
      case"locked_entity":return fSess>=100;
      case"no_phone_soldier":return state.stats?.discipline>=20;
      case"zero_scroll_day":return state.stats?.discipline>=10;
      case"distraction_immune":return state.stats?.discipline>=50;
      case"deep_work_demon":return state.stats?.focus>=50;
      case"unbreakable_will":return state.stats?.discipline>=100;
      case"morning_warrior":return state.stats?.discipline>=30;
      case"silent_executor":return fSess>=50;
      case"no_excuse_machine":return str>=21;
      // fitness
      case"survivor":return str>=3||lstr>=3;
      case"rebuilder":return str>=1&&lstr>str;
      case"iron_discipline":return str>=30||lstr>=30;
      case"pushup_initiate":return state.stats?.strength>=5;
      case"100_pushups":return state.stats?.strength>=20;
      case"cold_shower_king":return state.stats?.discipline>=25;
      case"5k_runner":return state.stats?.endurance>=20;
      case"10k_runner":return state.stats?.endurance>=50;
      case"marathon_mind":return state.stats?.endurance>=150;
      case"iron_body":return state.stats?.strength>=100;
      case"no_rest_days":return str>=14;
      case"bodyweight_beast":return state.stats?.strength>=60;
      case"plank_master":return state.stats?.discipline>=40;
      // mma
      case"mma_recruit":return mmaQuests>=1;
      case"doomrunner":return mmaQuests>=10;
      case"iron_chin":return mmaQuests>=20;
      case"sprawl_king":return state.stats?.strength>=30&&state.stats?.endurance>=30;
      case"ground_ghost":return state.stats?.endurance>=80;
      case"striking_specter":return mmaQuests>=30;
      case"cage_phantom":return mmaQuests>=50;
      case"submission_sorcerer":return mmaQuests>=40;
      case"phase1_complete":return mmaQuests>=5;
      case"phase2_complete":return mmaQuests>=10;
      case"phase3_complete":return mmaQuests>=20;
      case"phase4_complete":return mmaQuests>=30;
      case"phase5_complete":return mmaQuests>=40;
      case"150_day_warrior":return str>=150||lstr>=150;
      case"combat_ascended":return mmaQuests>=60&&state.stats?.endurance>=100;
      case"shadowboxer":return mmaQuests>=3;
      case"clinch_operator":return mmaQuests>=15;
      case"grappler_initiate":return mmaQuests>=7;
      case"jab_machine":return mmaQuests>=2;
      case"war_machine":return mmaQuests>=75;
      // economics
      case"econ_student":return state.stats?.intelligence>=10;
      case"market_watcher":return state.stats?.intelligence>=20;
      case"macro_mind":return state.stats?.intelligence>=40;
      case"micro_surgeon":return state.stats?.intelligence>=60;
      case"finance_phantom":return state.stats?.intelligence>=100;
      case"balance_sheet_reader":return state.stats?.intelligence>=35;
      case"central_bank_watcher":return state.stats?.intelligence>=50;
      case"derivatives_diver":return state.stats?.intelligence>=80;
      case"econ_lord":return state.stats?.intelligence>=200;
      case"wealth_architect":return state.stats?.intelligence>=300;
      // learning
      case"knowledge_seeker":return state.stats?.learning>=10;
      case"book_finisher":return state.stats?.retention>=10;
      case"paper_reader":return state.stats?.retention>=30;
      case"anki_addict":return state.stats?.retention>=50;
      case"feynman_follower":return state.stats?.retention>=80;
      case"retention_king":return state.stats?.retention>=150;
      case"polymath_init":return state.stats?.intelligence>=80&&state.stats?.learning>=80;
      case"omniscient_one":return state.stats?.intelligence>=500;
      case"10_books":return state.stats?.retention>=100;
      case"50_books":return state.stats?.retention>=500;
      // streak
      case"3_day_streak":return str>=3||lstr>=3;
      case"7_day_streak":return str>=7||lstr>=7;
      case"14_day_streak":return str>=14||lstr>=14;
      case"30_day_streak":return str>=30||lstr>=30;
      case"60_day_streak":return str>=60||lstr>=60;
      case"100_day_streak":return str>=100||lstr>=100;
      case"150_day_streak":return str>=150||lstr>=150;
      case"streak_rebuilt":return lstr>str&&str>=1;
      case"no_miss_week":return str>=7;
      case"no_miss_month":return str>=30;
      // xp/level
      case"lvl10":return lvl>=10;
      case"lvl25":return lvl>=25;
      case"lvl50":return lvl>=50;
      case"lvl75":return lvl>=75;
      case"lvl100":return lvl>=100;
      case"xp_100k":return xpTotal>=100000;
      case"xp_500k":return xpTotal>=500000;
      case"xp_1m":return xpTotal>=1000000;
      case"rank_e":return lvl>=5;
      case"rank_d":return lvl>=10;
      case"rank_c":return lvl>=20;
      case"rank_b":return lvl>=35;
      case"rank_a":return lvl>=50;
      case"rank_s":return lvl>=70;
      case"rank_ss":return lvl>=90;
      case"rank_sss":return lvl>=100;
      // mental
      case"zero_excuses":return str>=7;
      case"stoic_mind":return state.stats?.discipline>=70;
      case"journaling_monk":return state.stats?.discipline>=20;
      case"no_junk_week":return state.stats?.discipline>=15;
      case"sleep_optimized":return state.stats?.recovery>=30;
      case"night_owl_slayer":return state.stats?.discipline>=45;
      case"anxiety_crusher":return state.stats?.confidence>=50;
      case"monk_mode":return state.stats?.discipline>=200;
      case"dopamine_detox":return state.stats?.discipline>=80;
      case"ego_dead":return lvl>=80;
      // quests
      case"quest_10":return qDone>=10;
      case"quest_50":return qDone>=50;
      case"quest_100":return qDone>=100;
      case"quest_250":return qDone>=250;
      case"weekly_done":return state.quests.some(q=>q.type==="weekly"&&q.completed);
      case"monthly_done":return qDone>=30;
      case"all_daily_done":return state.quests.filter(q=>q.type==="daily"&&q.expiresAt>Date.now()).every(q=>q.completed);
      case"perm_streak_7":return str>=7&&questStreakEligible(state);
      default:return false;
    }
  }
};

// ============================================================
// SESSION TRACKER
// ============================================================
let activeTab=null;
const SessionTracker={
  tabActivated(tabId,url){activeTab={url,startTime:Date.now(),tabId};c.debug("[Session] Active",{url})},
  tabDeactivated(){if(!activeTab)return null;const now=Date.now(),elapsed=now-activeTab.startTime,mins=T(elapsed);if(mins<0.5)return activeTab=null,null;const site=classifyURL(activeTab.url),cat=site?.category??"neutral",xpRate=site?.xpPerMinute??0,xpEarned=Math.floor(Math.max(0,xpRate)*mins);const session={id:k(),startTime:activeTab.startTime,endTime:now,url:activeTab.url,domain:getHostname(activeTab.url),category:cat,xpEarned};activeTab=null;return session},
};

// ============================================================
// STATE
// ============================================================
let STATE=null;
function createDefaultState(){
  const id=k();
  return{
    profile:{id,name:"Player One",username:"Player One",avatar:null,avatarDataUrl:null,titles:[],activeTitle:null,createdAt:Date.now()},
    xp:{total:0,level:1,currentLevelXP:0,nextLevelXP:80,rank:"Weak Human"},
    hp:{current:100,max:100,lastRegen:Date.now()},
    streak:{current:0,longest:0,lastActiveDate:null,multiplier:1,comebackDaysLeft:0,permMissDays:0},
    stats:{strength:0,endurance:0,recovery:0,intelligence:0,focus:0,discipline:0,confidence:0,coding:0,debugging:0,dsa:0,systemDesign:0,projectBuilding:0,studyConsistency:0,learning:0,retention:0,communication:0,presence:0,energy:100},
    statAccumulator:{},
    status:{focus:"Stable",energy:"Stable",confidence:"Stable",developer:"Beginner"},
    quests:[],
    hqTasks:{daily:[],version:0,allCompletedToday:false},
    sessions:[],
    memory:[],
    lastUpdated:Date.now(),
  };
}
async function loadState(){
  if(STATE)return STATE;
  STATE=await f.loadState();
  if(!STATE){
    STATE=createDefaultState();
    await f.setActiveProfile(STATE.profile.id);
    await f.saveState(STATE);
    c.info("[BG] Fresh install — default state created",{profileId:STATE.profile.id});
  }
  return STATE;
}
async function saveState(){if(STATE){STATE.lastUpdated=Date.now();syncAllStatuses(STATE);await f.saveState(STATE)}}

// ============================================================
// TAB LISTENERS
// ============================================================
chrome.tabs.onActivated.addListener(async t=>{
  try{
    const tab=await chrome.tabs.get(t.tabId);
    if(!tab.url||tab.url.startsWith("chrome://"))return;
    const session=SessionTracker.tabDeactivated();
    if(session){
      const state=await loadState();
      state.sessions=[session,...state.sessions].slice(0,1000);
      initDailyTasks(state);

      if(session.category==="distracting"){
        const dMins=getDistractionMinutes(state),pen=computeToxicPenalty(dMins),msg=getToxicMessage(dMins);
        if(pen<0){
          m.grant(state,pen,"Toxic penalty");
          drainHP(state,Math.floor(CFG.HP_DRAIN_PER_MIN_DISTRACTED*Math.min(T(session.endTime-session.startTime),30)),"Distraction");
          if(msg)broadcastAll({type:"TOXIC_PUNISHMENT",payload:{xpLost:Math.abs(pen),message:msg,distractedMins:Math.floor(dMins)}});
          // drain stats (scaled to rank cap)
          const cap=getStatCap(state.xp?.rank??"Weak Human");
          const drain=Math.floor(cap*0.005);
          state.stats.focus=Math.max(0,(state.stats.focus??0)-drain);
          state.stats.confidence=Math.max(0,(state.stats.confidence??0)-Math.floor(drain/2));
        }
      }

      if(session.xpEarned>0){
        const xpWithComeback=applyComeback(state,session.xpEarned);
        const result=m.grant(state,xpWithComeback,session.domain);
        regenHP(state,Math.floor(CFG.HP_REGEN_PER_FOCUS_MIN*Math.min(T(session.endTime-session.startTime),30)));
        const{newTitles}=TitleEngine.checkUnlocks(state);
        if(newTitles.length)broadcastAll({type:"OVERLAY_SHOW",payload:{type:"title",titles:newTitles}});
        if(result.rankedUp){await Memory.record(state,"rank_up",`Ranked up to ${result.newRank}!`);broadcastAll({type:"RANK_UP",payload:result})}
        if(result.leveledUp)broadcastAll({type:"OVERLAY_SHOW",payload:{type:"xp",xpGained:xpWithComeback,domain:session.domain}});
      }

      StreakEngine.checkAndUpdate(state);
      QuestEngine.refreshExpiredQuests(state);
      await saveState();
    }
    SessionTracker.tabActivated(t.tabId,tab.url);
  }catch(e){c.error("[BG] Tab error",e)}
});

chrome.tabs.onUpdated.addListener(async(tabId,info,tab)=>{
  if(info.status!=="complete"||!tab.url||tab.url.startsWith("chrome://"))return;
  try{
    const state=await loadState(),site=classifyURL(tab.url);
    if(site?.category==="distracting")broadcastTab(tabId,{type:"FOCUS_ALERT",payload:{domain:getHostname(tab.url)}});
    const dMins=getDistractionMinutes(state);
    if(dMins>=CFG.DOOMSCROLL_WARNING_MINS&&dMins<CFG.DOOMSCROLL_PENALTY_MINS)broadcastTab(tabId,{type:"DOOMSCROLL_WARNING",payload:{minutes:Math.floor(dMins)}});
    else if(dMins>=CFG.DOOMSCROLL_PENALTY_MINS)broadcastTab(tabId,{type:"DOOMSCROLL_CRITICAL",payload:{minutes:Math.floor(dMins)}});
  }catch{}
});

chrome.tabs.onRemoved.addListener(async()=>{
  const session=SessionTracker.tabDeactivated();
  if(session)try{const state=await loadState();state.sessions=[session,...state.sessions].slice(0,1000);if(session.xpEarned>0)m.grant(state,session.xpEarned,session.domain);await saveState()}catch{}
});

// ============================================================
// MESSAGE HANDLER
// ============================================================
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{handleMessage(msg,reply);return true});

async function handleMessage(msg,reply){
  try{
    switch(msg.type){
      case"STATE_SYNC":{
        const state=await loadState();
        // ensure all profile fields exist (backwards compat)
        if(!state.profile.username)state.profile.username=state.profile.name||"Player One";
        if(!state.profile.avatarDataUrl)state.profile.avatarDataUrl=null;
        if(!state.statAccumulator)state.statAccumulator={};
        if(!state.hqTasks)state.hqTasks={daily:[],version:0,allCompletedToday:false};
        if(!state.memory)state.memory=[];
        if(!state.sessions)state.sessions=[];
        if(!state.quests)state.quests=[];
        // load memory logs from DB into state for popup
        try{const logs=await f.getMemory(50);state.memory=logs??[];}catch{state.memory=[];}
        ensureHP(state);syncAllStatuses(state);initDailyTasks(state);
        let dirty=false;const now=Date.now();
        if(!state.quests.some(q=>q.type==="daily"&&q.expiresAt>now)){state.quests.push(...makeDailyQuests(5));dirty=true}
        if(!state.quests.some(q=>q.type==="weekly"&&q.expiresAt>now)){state.quests.push(...makeWeeklyQuests());dirty=true}
        if(dirty)await saveState();
        state._rankInfo={cap:getStatCap(state.xp?.rank??"Weak Human"),mult:getStatMult(state.xp?.rank??"Weak Human"),allCaps:RANK_STAT_CAPS,allMults:RANK_STAT_MULTIPLIERS};
        state._comebackActive=(state.streak.comebackDaysLeft??0)>0;
        state._comebackDaysLeft=state.streak.comebackDaysLeft??0;
        state._comebackMult=CFG.COMEBACK_BONUS_MULT;
        reply({ok:true,state});break;
      }
      case"XP_GRANT":{
        const state=await loadState();
        const result=m.grant(state,msg.payload.amount,msg.payload.reason);
        await saveState();reply({ok:true,result});break;
      }
      case"FOCUS_START":case"FOCUS_STOP":{reply({ok:false,error:"Focus timer removed in v3.1"});break}
      case"QUEST_CHECK":{
        const state=await loadState();
        const quest=QuestEngine.completeQuest(state,msg.payload.questId);
        if(quest){
          const xpWithComeback=applyComeback(state,quest.xpReward);
          m.grant(state,xpWithComeback,`Quest: ${quest.title}`);
          await Memory.record(state,"quest",`Quest: ${quest.title}`);
        }
        await saveState();reply({ok:true,quest});break;
      }
      // HQ DAILY TASK SYSTEM
      case"HQ_TASK_COMPLETE":{
        const state=await loadState();
        initDailyTasks(state);
        const task=state.hqTasks.daily.find(t=>t.id===msg.payload.taskId&&!t.completed);
        if(task){
          task.completed=true;
          const xpWithComeback=applyComeback(state,task.xpReward);
          m.grant(state,xpWithComeback,`Task: ${task.title}`);
          const statResult=applyStatBoosts(state,task.statBoosts,"task:"+task.title);
          if(checkAllTasksCompleted(state)&&!state.hqTasks.allCompletedToday){
            state.hqTasks.allCompletedToday=true;
            m.grant(state,CFG.DAILY_TASK_COMPLETION_BONUS,"All tasks done!");
            broadcastAll({type:"ALL_TASKS_DONE",payload:{bonus:CFG.DAILY_TASK_COMPLETION_BONUS}});
          }
          await Memory.record(state,"task",`Task: ${task.title}`);
          reply({ok:true,task,statResult});
        }else reply({ok:false,error:"Task not found or already done"});
        await saveState();break;
      }
      case"HQ_TASK_ADD":{
        const state=await loadState();
        initDailyTasks(state);
        if(!state.hqTasks.custom)state.hqTasks.custom=[];
        const totalCustom=state.hqTasks.custom.length;
        if(totalCustom>=CFG.MAX_DAILY_TASKS){reply({ok:false,error:`Max ${CFG.MAX_DAILY_TASKS} custom tasks`});break}
        const newTask={id:k(),title:msg.payload.title,xpReward:Math.min(80,Math.max(10,msg.payload.xpReward??30)),category:msg.payload.category??"general",statBoosts:msg.payload.statBoosts??{},custom:true};
        state.hqTasks.custom.push(newTask);
        state.hqTasks.daily=buildDailyTaskList(state);
        await saveState();reply({ok:true,task:newTask,total:state.hqTasks.custom.length,remaining:CFG.MAX_DAILY_TASKS-state.hqTasks.custom.length});break;
      }
      case"HQ_TASK_REMOVE":{
        const state=await loadState();
        if(state.hqTasks?.custom){state.hqTasks.custom=state.hqTasks.custom.filter(t=>t.id!==msg.payload.taskId);state.hqTasks.daily=buildDailyTaskList(state)}
        await saveState();reply({ok:true});break;
      }
      case"HQ_GET_TASKS":{
        const state=await loadState();
        initDailyTasks(state);
        reply({ok:true,tasks:state.hqTasks.daily,custom:state.hqTasks.custom??[],limit:CFG.MAX_DAILY_TASKS,completed:state.hqTasks.daily.filter(t=>t.completed).length});break;
      }
      case"GET_MEMORY":{
        const logs=await f.getMemory(50);
        reply({ok:true,memory:logs??[]});break;
      }
      case"GET_STATUSES":{
        const state=await loadState();syncAllStatuses(state);
        reply({ok:true,statuses:state.status,rankInfo:{cap:getStatCap(state.xp?.rank??"Weak Human"),mult:getStatMult(state.xp?.rank??"Weak Human")}});break;
      }
      case"GET_HP":{const state=await loadState();ensureHP(state);reply({ok:true,hp:state.hp});break}
      case"GET_STAT_INFO":{
        const state=await loadState();
        reply({ok:true,stats:state.stats,accumulator:state.statAccumulator??{},cap:getStatCap(state.xp?.rank??"Weak Human"),mult:getStatMult(state.xp?.rank??"Weak Human"),rankCaps:RANK_STAT_CAPS});break;
      }
      default:reply({ok:false,error:"Unknown type"});
    }
  }catch(e){c.error("[BG] Error",e);reply({ok:false,error:String(e)})}
}

// ============================================================
// ALARMS
// ============================================================
chrome.alarms.create("daily-refresh",{periodInMinutes:60});
chrome.alarms.create("streak-check",{periodInMinutes:30});
chrome.alarms.create("doomscroll-drain",{periodInMinutes:5});
chrome.alarms.create("penalty-check",{periodInMinutes:60}); // fires hourly, handles midnight expiry penalties
chrome.alarms.onAlarm.addListener(async n=>{
  try{
    const state=await loadState();
    if(n.name==="daily-refresh"||n.name==="penalty-check"){QuestEngine.refreshExpiredQuests(state);initDailyTasks(state);await saveState()}
    if(n.name==="streak-check"){StreakEngine.checkAndUpdate(state);await saveState()}
    if(n.name==="doomscroll-drain"){
      const dMins=getDistractionMinutes(state);
      if(dMins>=CFG.DOOMSCROLL_PENALTY_MINS){
        m.grant(state,CFG.TOXIC_TIER_3_PENALTY,"Doomscroll auto-drain");
        drainHP(state,8,"Doomscroll auto-drain");
        broadcastAll({type:"TOXIC_PUNISHMENT",payload:{xpLost:Math.abs(CFG.TOXIC_TIER_3_PENALTY),message:"STILL SCROLLING? Auto-drain active. The system is losing patience.",distractedMins:Math.floor(dMins),autoTriggered:true}});
        await saveState();
      }
    }
  }catch{}
});

// ============================================================
// BROADCAST
// ============================================================
function broadcastAll(msg){chrome.tabs.query({},tabs=>{tabs.forEach(t=>{if(t.id)chrome.tabs.sendMessage(t.id,msg).catch(()=>{})})})}
function broadcastTab(tabId,msg){chrome.tabs.sendMessage(tabId,msg).catch(()=>{})}

c.info("[BG] Ascension System v4 — fixed XP curve (80×lv^1.5), quest penalties (33% drain), comeback mechanic (1.5x × 3d), streak mult 0.05/day, 3 weekly quests.");

// ── INIT ON INSTALL ──
chrome.runtime.onInstalled.addListener(async()=>{
  try{
    const state=await loadState();
    QuestEngine.refreshExpiredQuests(state);
    initDailyTasks(state);
    await saveState();
    c.info("[BG] onInstalled — state ready, quests seeded",{profileId:state.profile.id});
  }catch(e){c.error("[BG] onInstalled error",e)}
});

// ── INIT ON STARTUP ──
chrome.runtime.onStartup.addListener(async()=>{
  try{await loadState();c.info("[BG] onStartup — state loaded")}catch(e){c.error("[BG] onStartup error",e)}
});
