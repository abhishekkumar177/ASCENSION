# ASCENSION
# ASCENSION SYSTEM — v5.0.0

> **A real-life RPG productivity system for Chrome.**
> Track focus, punish distraction, level up your stats, and get coached by Claude AI.

---

## Table of Contents

1. [What Is This?](#what-is-this)
2. [Installation](#installation)
3. [Core Concepts](#core-concepts)
4. [Leveling System](#leveling-system)
5. [Rank Progression](#rank-progression)
6. [XP Sources](#xp-sources)
7. [Penalties & Punishments](#penalties--punishments)
8. [Streak System](#streak-system)
9. [Stats System](#stats-system)
10. [HP System](#hp-system)
11. [Quest System](#quest-system)
12. [Daily Tasks (HQ Panel)](#daily-tasks-hq-panel)
13. [GenAI Features](#genai-features)
14. [Tab Navigation](#tab-navigation)
15. [File Structure](#file-structure)
16. [Changelog v5](#changelog-v5)

---

## What Is This?

Ascension System turns your browser into a Solo Leveling–style self-improvement tracker. Every minute you spend coding, studying, or doing deep work earns XP. Every minute on social media, doomscrolling, or entertainment drains it. Your real-world habits directly determine your in-game rank.

**v5 adds:** a completely reworked leveling curve, F Rank (levels 1–14), and three GenAI-powered features running on Claude via the Anthropic API.

---

## Installation

1. Unzip `dist-v5.zip`
2. Go to `chrome://extensions`
3. Enable **Developer Mode** (top right)
4. Click **Load unpacked**
5. Select the `dist-v5` folder
6. Pin the extension — click the puzzle icon → pin Ascension

The popup opens on click. First launch asks you to create your profile (username + avatar).

---

## Core Concepts

| Concept | Description |
|---|---|
| **XP** | Earned through focus sessions, quests, and tasks. Lost through distraction and penalties. |
| **Level** | Increases as total XP accumulates. Higher levels need exponentially more XP. |
| **Rank** | Milestone title unlocked at specific levels (F → SSS). |
| **Stats** | 17 tracked attributes (strength, coding, focus, etc.) that grow from quest completion. |
| **HP** | Hit Points. Drained by missing quests, doomscrolling, and streak breaks. Regenerates per level. |
| **Streak** | Consecutive days with ≥67% of daily quests completed. Adds an XP multiplier. |

---

## Leveling System

### Formula (v5)

```
XP required for level N = floor(600 × N^1.21)
```

This replaced the old `80 × N^1.5` formula. The new curve is flatter at low levels (more achievable early on) and steeper at high levels (endgame is brutal).

**Sample thresholds:**

| Level | XP to reach this level | Cumulative XP needed |
|---|---|---|
| 1 | 600 | 600 |
| 5 | ~868 | ~3,700 |
| 10 | ~1,558 | ~9,700 |
| 20 | ~2,800 | ~26,000 |
| 35 | ~5,560 | ~64,000 |
| 50 | ~9,100 | ~130,000 |
| 100 | ~21,800 | ~440,000 |

> The old formula hit level 5 after only ~1,400 XP total. The new formula requires ~3,700 — progression feels earned.

---

## Rank Progression

Ranks unlock at specific levels. Each rank raises your stat caps and stat multipliers.

| Rank | Min Level | Stat Cap | Stat Multiplier | Color |
|---|---|---|---|---|
| Weak Human | 0 | 100 | 0.25× | Gray |
| **F Rank Human** | **1** | **150** | **0.27×** | Light Gray |
| E Rank Human | 15 | 300 | 0.30× | Green |
| D Rank Individual | 35 | 800 | 0.50× | Blue |
| C Rank Performer | 55 | 2,000 | 1.00× | Purple |
| B Rank Specialist | 75 | 5,000 | 2.50× | Amber |
| A Rank Builder | 95 | 12,000 | 6.00× | Orange |
| S Rank Elite | 115 | 30,000 | 15.00× | Red |
| SS Rank Ascended | 135 | 70,000 | 40.00× | Cyan |
| SSS Rank Transcendent | 150 | 99,999 | 100.00× | Gold |

**Spacing pattern:** F Rank spans 14 levels (1–14). Then every rank after E is separated by 20 levels.

> At SSS Rank, each quest point gives 100× more stat gain than at Weak Human. Endgame is exponential.

---

## XP Sources

### Productive Browsing (per minute)

| Category | Domains | XP/min |
|---|---|---|
| DSA Practice | leetcode.com, hackerrank.com, codeforces.com, atcoder.jp | +3 |
| Coding | github.com, gitlab.com, bitbucket.org | +2 |
| Documentation | MDN, React.dev, TypeScript docs, Tailwind | +2 |
| Courses | Coursera, Udemy, edX, Khan Academy, Frontend Masters | +2 |
| Learning | StackOverflow, dev.to, Medium, Hashnode | +1 |
| YouTube | youtube.com | 0 |

### Quests & Tasks

| Source | XP Range |
|---|---|
| Daily quests | 25–150 XP per quest |
| Weekly quests | 80–200 XP per quest |
| Custom HQ tasks | 5–200 XP (user-defined) |
| All tasks completed bonus | +50 XP |
| Permanent quests (MMA, DSA) | 110–120 XP each |

### Streak Multiplier

Completing ≥67% of daily quests each day builds a streak. The multiplier grows:

```
Multiplier = min(2.0, 1 + (streak_days × 0.05))
```

- Day 1 streak: 1.05×
- Day 10 streak: 1.50×
- Day 20+: capped at 2.0×

All XP grants are multiplied by this value.

### Comeback Bonus

After a streak break, the next 3 days give **1.5× XP** on all grants to help you rebuild.

---

## Penalties & Punishments

### Toxic Browsing (per hour of distraction)

| Time on Toxic Sites | Penalty |
|---|---|
| 5–14 min | −20 XP |
| 15–29 min | −60 XP |
| 30+ min | −150 XP (auto-drain every 5 min) |

**Toxic sites:** Twitter/X, Instagram, TikTok, Reddit, Facebook, Twitch, Netflix, Prime Video, Disney+

**Doomscroll sites** (9gag, BuzzFeed, Daily Mail): −3 XP/min

### Daily Quest Failure

If you complete fewer than 67% of daily quests by midnight:
- −15 XP
- −5 HP
- Streak is **blocked** (no streak progress that day)

### Streak Break

Breaking a streak costs:
- `streak_length × 10` XP lost
- `streak_length × 2` HP drained
- Comeback Mode activates automatically

### Quest Skip Drain

Skipping a daily quest: 33% of its XP is drained from your total.
Skipping a weekly quest: 33% of its XP is drained.
Missing a permanent quest 3 days in a row: flat −50 XP penalty.

---

## Streak System

The streak tracks consecutive days where you complete ≥67% of your active daily quests.

```
streak_eligible = (quests_completed / total_quests) >= 0.67
```

The streak check runs at midnight via an alarm. If you were active that day and hit the threshold, streak increments. If not, streak resets to 0 and penalties apply.

**Streak multiplier max:** 2.0× (reached at day 20)

---

## Stats System

17 stats tracked across 5 categories. Stats grow when you complete quests with `statBoosts`.

**Categories:**

- **Physical:** Strength, Endurance, Recovery
- **Mental:** Intelligence, Focus, Discipline, Confidence
- **Developer:** Coding, Debugging, DSA, System Design, Project Building
- **Student:** Study Consistency, Learning, Retention
- **Social:** Communication, Presence

Each rank has a **stat cap** (max value) and **stat multiplier** (how much each quest point counts). At F Rank, quests give 0.27× of their listed stat boost. At SSS Rank, they give 100×.

Sub-1 gains are tracked in a fractional accumulator — no XP is ever wasted.

---

## HP System

HP (Hit Points) represents your mental and physical resilience.

```
Max HP at level N = 100 + (N - 1) × 10
```

- Level 1 → 110 HP
- Level 10 → 200 HP
- Level 50 → 590 HP

HP drains from: sub-threshold daily failures, streak breaks, doomscrolling auto-drain.

HP does not regenerate automatically — it recovers only when you level up or complete specific recovery quests.

---

## Quest System

Three quest types run in parallel:

**Daily Quests** — 5 quests generated per day, expire at midnight. Categories rotate across Physical, Developer, Learning, Mental, and Economics.

**Weekly Quests** — generated weekly, expire Sunday midnight. Higher XP, require sustained effort (e.g. "Code for 10+ hours this week").

**Permanent Quests** — always active, never expire. Examples:
- 5 DSA Questions (daily) — 120 XP
- MMA Training Session (daily) — 110 XP

These are personal goals that the system enforces permanently. Missing them 3 days in a row triggers a flat −50 XP penalty.

### Quest Completion

Click **DONE** on any quest in the QUESTS tab. XP, stat boosts, and streak credit all apply immediately.

---

## Daily Tasks (HQ Panel)

The HQ Panel appears on the **HQ tab** as an injected overlay. It is separate from the main quest system — it's for personal tasks you define yourself.

**Limits:** Up to 15 tasks per day. Tasks reset daily at midnight.

**Streak bar:** Complete ≥67% to keep your streak active. The bar shows progress in real time.

**Adding tasks:**
1. Type a task name
2. Set XP reward (5–200)
3. Click **+ ADD** or press Enter

**Completing tasks:** Tap the task row. XP is granted to your background state immediately.

**Streak rule:** Same as quests — 67% completion threshold.

---

## GenAI Features

All GenAI features require an **Anthropic API key** (`sk-ant-...`). The key is stored locally in `chrome.storage.local` and never leaves your device except in direct API calls to `api.anthropic.com`.

Model used: `claude-sonnet-4-20250514`

---

### Setup

1. Open the extension popup
2. Go to the **HQ tab**
3. Find the **◈ AI COACH** panel
4. Paste your Anthropic API key
5. Click **SAVE**

---

### ◈ AI Recommendation Corner

An always-available coaching panel on the HQ tab.

**Daily Briefing (auto-loaded):**
On each new day, the panel auto-fetches a personalized briefing with no button press needed. It tells you what to focus on, gives one brutal truth about your current stats, and names one specific action to take right now. The result is cached so it only calls the API once per day.

**Quick Questions (one tap):**

| Button | Question sent |
|---|---|
| Today's focus | "What should I focus on today?" |
| Rate my progress | "Rate my progress and be brutally honest." |
| Next habit | "What habit should I build next?" |
| Weakness check | "What's my biggest weakness right now?" |
| Motivate me | "Give me a motivational kick in 2 sentences." |
| Level up faster | "How can I level up faster?" |

**Custom questions:** Type anything in the text area. Press Enter or click ASK.

**Context injected automatically** into every question:
```
[Player: Lv{level} {rank}, {streak}d streak, {total_xp} XP,
 focus:{focus_status}, discipline:{discipline_stat}]
```

This means Claude always knows your current state without you having to explain it.

---

### ★ AI Quest Designer

Generates 5 personalized quests based on your actual stat weaknesses.

**How it works:**
1. Click **⚡ GENERATE QUESTS FOR ME**
2. System reads your weakest 3 stats and strongest 2 stats, rank, level, streak
3. Sends a structured prompt to Claude asking for 5 JSON-formatted quests targeting your weak points
4. Quests render as tappable cards showing title, XP, category, and the reason this quest was chosen for you

**Adding to daily tasks:** Tap any quest card → instantly added to your HQ task list with the AI-suggested XP value. Cards gray out once added.

**JSON format Claude returns:**
```json
[
  {
    "title": "...",
    "xpReward": 80,
    "category": "physical|mental|developer|learning",
    "reason": "targets your low discipline stat"
  }
]
```

---

### Background AI Handler (`AI_COACH_ASK`)

All AI calls go through the service worker to avoid CORS issues in the extension context.

**Message type:** `AI_COACH_ASK`

**Payload:**
```json
{
  "apiKey": "sk-ant-...",
  "question": "your question with context injected"
}
```

**Response:**
```json
{
  "ok": true,
  "answer": "Claude's response text"
}
```

The service worker injects additional context from the current state (level, rank, streak, recent memory) into the system prompt before calling the API.

---

## Tab Navigation

| Tab | Label | Content |
|---|---|---|
| ⬡ HQ | Dashboard | XP bar, rank, streak, status stats + HQ Panel (tasks + AI) |
| ◈ PLAYER | Profile | Username, avatar, title editor |
| ▦ STATS | Stats | All 17 stats with progress bars by category |
| ◎ QUESTS | Quests | Daily, weekly, and permanent quests |
| ◇ INTEL | Analytics | XP chart, rank progress, HP bar, insights, top domains |
| ⌖ MEMORY | Memory | Full history log of sessions, quests, achievements |

---

## File Structure

```
dist-v5/
├── manifest.json              Chrome extension manifest (v3)
├── background/
│   └── index.js               Service worker: XP engine, quest engine,
│                              streak engine, stat engine, AI_COACH_ASK handler
├── popup/
│   ├── index.html             Popup shell (420px wide)
│   ├── index.js               React app (compiled) — all 6 tabs
│   └── hq-enhancer.js         Vanilla JS overlay — HQ Panel, AI Corner,
│                              AI Quest Designer (injected into React DOM)
├── content/
│   └── index.js               Content script — tracks active tab sessions,
│                              detects productive vs distracting sites
├── chunks/
│   ├── time-CklPmmjF.js       XP math, rank table, level formula, storage layer
│   └── logger-BPVuKzBN.js     Debug logger
└── assets/
    └── popup-B3VqfdyD.css     Compiled styles for the React popup
```

---

## Changelog v5

### Leveling Formula

- **Old:** `80 × level^1.5` — level 1 cost 80 XP, too easy
- **New:** `600 × level^1.21` — level 1 costs 600 XP, curve is gentler mid-game, harder endgame
- Initial state `nextLevelXP` updated from 80 → 600

### F Rank Added

- New rank between Weak Human (level 0) and E Rank (now level 15)
- F Rank spans levels 1–14
- Stat cap: 150 (between Weak Human's 100 and E Rank's 300)
- Stat multiplier: 0.27×

### Rank Threshold Reshuffle

All rank thresholds shifted to accommodate F Rank and a consistent 20-level spacing:

| Rank | Old Min Level | New Min Level |
|---|---|---|
| Weak Human | 0 | 0 (unchanged) |
| F Rank Human | — | 1 (NEW) |
| E Rank Human | 5 | 15 |
| D Rank Individual | 10 | 35 |
| C Rank Performer | 20 | 55 |
| B Rank Specialist | 35 | 75 |
| A Rank Builder | 50 | 95 |
| S Rank Elite | 70 | 115 |
| SS Rank Ascended | 90 | 135 |
| SSS Rank Transcendent | 100 | 150 |

### GenAI Integration (v5)

- **`AI_COACH_ASK`** message handler added to service worker
- **AI Recommendation Corner** — daily briefing, quick questions, custom chat
- **AI Quest Designer** — generates 5 personalized quests from stat analysis
- API key stored in `chrome.storage.local` under `ascension_ai_key`
- Daily briefing cached in `ascension_daily_rec` (one API call per day)

---

## Notes

- The extension uses **IndexedDB** (via `idb`) for persistent state storage and a local cache in `chrome.storage.local` for fast XP reads.
- All background logic runs in a **Manifest V3 service worker**. The worker can be suspended; state is always reloaded from IndexedDB on each message.
- Cloud sync is supported (see `CloudSyncManager` in `background/index.js`) but requires a separate backend endpoint.
- The popup is a compiled **React 18** app. The HQ Panel and AI features are injected via `hq-enhancer.js` as a DOM overlay without touching the compiled bundle.

---

*Built for the grind. Punishes the weak. Rewards the disciplined.*
