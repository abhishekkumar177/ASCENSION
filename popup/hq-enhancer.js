// HQ Personal Daily Task Manager — fully user-defined, max 15

const STYLE = `
  #ascension-hq-panel {
    font-family: 'JetBrains Mono', monospace;
    margin: 12px 14px 0;
    border: 1px solid #00d4ff22;
    border-radius: 8px;
    background: rgba(0,212,255,0.03);
    overflow: hidden;
  }
  #ascension-hq-panel .hq-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px 8px;
    border-bottom: 1px solid #00d4ff18;
  }
  #ascension-hq-panel .hq-title {
    font-size: 9px;
    letter-spacing: 0.25em;
    color: #00d4ff;
    font-weight: 600;
  }
  #ascension-hq-panel .hq-count {
    font-size: 9px;
    color: #ffffff33;
    letter-spacing: 0.08em;
  }
  #ascension-hq-panel .hq-add-section {
    padding: 10px 14px;
    border-bottom: 1px solid #00d4ff12;
  }
  #ascension-hq-panel .hq-add-row {
    display: flex;
    gap: 6px;
  }
  #ascension-hq-panel .hq-input {
    flex: 1;
    background: rgba(0,212,255,0.05);
    border: 1px solid #00d4ff22;
    border-radius: 5px;
    padding: 6px 10px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 10px;
    color: #e2e8f0;
    outline: none;
    letter-spacing: 0.04em;
    transition: border 0.15s;
  }
  #ascension-hq-panel .hq-input:focus { border-color: #00d4ff55; }
  #ascension-hq-panel .hq-input::placeholder { color: #ffffff22; }
  #ascension-hq-panel .hq-input-xp {
    width: 58px;
    flex: none;
  }
  #ascension-hq-panel .hq-btn-add {
    background: rgba(0,212,255,0.08);
    border: 1px solid #00d4ff44;
    border-radius: 5px;
    padding: 6px 12px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 10px;
    color: #00d4ff;
    cursor: pointer;
    letter-spacing: 0.1em;
    font-weight: 600;
    transition: all 0.15s;
  }
  #ascension-hq-panel .hq-btn-add:hover { background: rgba(0,212,255,0.15); }
  #ascension-hq-panel .hq-btn-add:disabled { opacity: 0.35; cursor: not-allowed; }
  #ascension-hq-panel .hq-task-list {
    padding: 4px 0;
  }
  #ascension-hq-panel .hq-empty {
    padding: 14px;
    font-size: 9px;
    color: #ffffff18;
    letter-spacing: 0.12em;
    text-align: center;
  }
  #ascension-hq-panel .hq-task-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 14px;
    cursor: pointer;
    transition: background 0.12s;
  }
  #ascension-hq-panel .hq-task-item:hover { background: rgba(0,212,255,0.04); }
  #ascension-hq-panel .hq-task-item.done { opacity: 0.38; }
  #ascension-hq-panel .hq-task-item.done .hq-task-name { text-decoration: line-through; }
  #ascension-hq-panel .hq-check {
    width: 13px; height: 13px;
    border: 1px solid #00d4ff44;
    border-radius: 3px;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    font-size: 9px;
    color: #00d4ff;
  }
  #ascension-hq-panel .hq-task-name {
    flex: 1;
    font-size: 10px;
    color: #cbd5e1;
    letter-spacing: 0.03em;
  }
  #ascension-hq-panel .hq-task-xp {
    font-size: 9px;
    color: #ffd70077;
    letter-spacing: 0.06em;
  }
  #ascension-hq-panel .hq-del {
    font-size: 10px;
    color: transparent;
    cursor: pointer;
    padding: 2px 4px;
    transition: color 0.12s;
  }
  #ascension-hq-panel .hq-task-item:hover .hq-del { color: #ef444455; }
  #ascension-hq-panel .hq-del:hover { color: #ef4444 !important; }
  #ascension-hq-panel .hq-hint {
    padding: 6px 14px 10px;
    font-size: 9px;
    color: #ffffff18;
    letter-spacing: 0.06em;
  }
  #ascension-hq-panel .hq-error { color: #ef444499 !important; }
  #ascension-hq-panel .hq-done-banner {
    background: rgba(0,212,255,0.07);
    border-top: 1px solid #00d4ff22;
    padding: 8px 14px;
    font-size: 9px;
    color: #00d4ff;
    letter-spacing: 0.2em;
    text-align: center;
    font-weight: 600;
    display: none;
  }
  #ascension-hq-panel .hq-streak-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px 4px;
    border-bottom: 1px solid #00d4ff10;
  }
  #ascension-hq-panel .hq-streak-bar-bg {
    flex: 1;
    height: 4px;
    background: rgba(255,255,255,0.06);
    border-radius: 2px;
    position: relative;
    overflow: hidden;
  }
  #ascension-hq-panel .hq-streak-bar-fill {
    height: 100%;
    border-radius: 2px;
    transition: width 0.3s ease, background 0.3s ease;
  }
  #ascension-hq-panel .hq-streak-threshold-marker {
    position: absolute;
    left: 67%;
    top: -2px;
    width: 1px;
    height: 8px;
    background: #ffffff44;
  }
  #ascension-hq-panel .hq-streak-label {
    font-size: 8px;
    letter-spacing: 0.1em;
    color: #ffffff44;
    white-space: nowrap;
    font-weight: 600;
  }
`;

const MAX = 15;
const STREAK_THRESHOLD = 0.67; // 67% = streak counts
let mounted = false;
let tasks = []; // { id, title, xpReward, completed }

function bg(type, payload = {}) {
  return new Promise(r => chrome.runtime.sendMessage({ type, payload }, r));
}

function uid() { return Math.random().toString(36).slice(2, 9); }

// Persist tasks in chrome.storage.local (simple, no background needed for storage)
function saveTasks() {
  chrome.storage.local.set({ hqPersonalTasks: tasks });
}

function loadTasksFromStorage() {
  return new Promise(r => {
    chrome.storage.local.get('hqPersonalTasks', d => {
      tasks = d.hqPersonalTasks ?? [];
      // reset completions daily
      const today = new Date().toDateString();
      chrome.storage.local.get('hqTaskDate', d2 => {
        if (d2.hqTaskDate !== today) {
          tasks.forEach(t => t.completed = false);
          chrome.storage.local.set({ hqTaskDate: today });
          saveTasks();
        }
        r(tasks);
      });
    });
  });
}

function render() {
  const list = document.getElementById('hq-inner');
  if (!list) return;

  const done = tasks.filter(t => t.completed).length;
  const total = tasks.length;
  const threshold = Math.ceil(total * STREAK_THRESHOLD);
  const streakEligible = total > 0 && done >= threshold;
  const count = document.getElementById('hq-count');
  if (count) count.textContent = `${done}/${total}  •  ${total}/${MAX}`;

  // streak bar
  const barEl = document.getElementById('hq-streak-bar-fill');
  const streakLabel = document.getElementById('hq-streak-label');
  if (barEl) {
    const pct = total > 0 ? Math.min(100, Math.floor(done / total * 100)) : 0;
    barEl.style.width = pct + '%';
    barEl.style.background = streakEligible ? '#00d4ff' : (pct >= 50 ? '#f59e0b' : '#ef4444');
  }
  if (streakLabel) {
    streakLabel.textContent = streakEligible
      ? '⬡ STREAK ACTIVE'
      : `${done}/${threshold} FOR STREAK`;
    streakLabel.style.color = streakEligible ? '#00d4ff' : '#ffffff44';
  }

  const banner = document.getElementById('hq-done-banner');
  if (banner) banner.style.display = (total > 0 && done === total) ? 'block' : 'none';

  if (!tasks.length) {
    list.innerHTML = '<div class="hq-empty">NO TASKS — ADD YOURS ABOVE</div>';
    return;
  }

  list.innerHTML = tasks.map(t => `
    <div class="hq-task-item ${t.completed ? 'done' : ''}" data-id="${t.id}">
      <div class="hq-check">${t.completed ? '✓' : ''}</div>
      <span class="hq-task-name">${t.title}</span>
      <span class="hq-task-xp">+${t.xpReward} XP</span>
      <span class="hq-del" data-del="${t.id}">✕</span>
    </div>
  `).join('');

  list.querySelectorAll('.hq-task-item').forEach(el => {
    el.addEventListener('click', async e => {
      if (e.target.dataset.del) return;
      const t = tasks.find(x => x.id === el.dataset.id);
      if (!t || t.completed) return;
      t.completed = true;
      saveTasks();
      await bg('XP_GRANT', { amount: t.xpReward, reason: `Task: ${t.title}` });
      render();
    });
  });

  list.querySelectorAll('[data-del]').forEach(el => {
    el.addEventListener('click', e => {
      e.stopPropagation();
      tasks = tasks.filter(t => t.id !== el.dataset.del);
      saveTasks();
      render();
    });
  });
}

function injectPanel(container) {
  if (document.getElementById('ascension-hq-panel')) return;

  const panel = document.createElement('div');
  panel.id = 'ascension-hq-panel';
  panel.innerHTML = `
    <div class="hq-header">
      <span class="hq-title">⬡ DAILY TASKS</span>
      <span class="hq-count" id="hq-count">0/0  •  0/${MAX}</span>
    </div>
    <div class="hq-streak-row">
      <div class="hq-streak-bar-bg">
        <div class="hq-streak-bar-fill" id="hq-streak-bar-fill" style="width:0%"></div>
        <div class="hq-streak-threshold-marker"></div>
      </div>
      <span class="hq-streak-label" id="hq-streak-label">0/0 FOR STREAK</span>
    </div>
    <div class="hq-add-section">
      <div class="hq-add-row">
        <input class="hq-input" id="hq-title-input" placeholder="Task name..." maxlength="50" />
        <input class="hq-input hq-input-xp" id="hq-xp-input" type="number" placeholder="XP" min="5" max="200" value="30" />
        <button class="hq-btn-add" id="hq-add-btn">+ ADD</button>
      </div>
    </div>
    <div class="hq-task-list">
      <div id="hq-inner"></div>
    </div>
    <div id="hq-done-banner" class="hq-done-banner">⬡ ALL TASKS COMPLETE ⬡</div>
    <div class="hq-hint" id="hq-hint">TAP TO COMPLETE  •  ✕ TO DELETE  •  67% = STREAK</div>
  `;

  container.insertBefore(panel, container.firstChild);

  const addBtn = document.getElementById('hq-add-btn');
  const titleInput = document.getElementById('hq-title-input');
  const xpInput = document.getElementById('hq-xp-input');
  const hint = document.getElementById('hq-hint');

  function showErr(msg) {
    hint.textContent = msg;
    hint.classList.add('hq-error');
    setTimeout(() => { hint.textContent = 'TAP TO COMPLETE  •  ✕ TO DELETE'; hint.classList.remove('hq-error'); }, 2500);
  }

  async function handleAdd() {
    const title = titleInput.value.trim();
    const xp = Math.min(200, Math.max(5, parseInt(xpInput.value) || 30));
    if (!title) { showErr('ENTER A TASK NAME'); return; }
    if (tasks.length >= MAX) { showErr(`MAX ${MAX} TASKS REACHED`); return; }
    tasks.push({ id: uid(), title, xpReward: xp, completed: false });
    saveTasks();
    titleInput.value = '';
    xpInput.value = '30';
    render();
  }

  addBtn.addEventListener('click', handleAdd);
  titleInput.addEventListener('keydown', e => { if (e.key === 'Enter') handleAdd(); });

  loadTasksFromStorage().then(render);
  mounted = true;
}

function removePanel() {
  document.getElementById('ascension-hq-panel')?.remove();
  mounted = false;
}

function isHQActive() {
  const root = document.getElementById('root');
  if (!root) return false;
  const text = root.innerText || '';
  return text.includes('ACTIVE STREAK') && !text.includes('CHARACTER ATTRIBUTES') && !text.includes('INTELLIGENCE REPORT');
}

function findContainer() {
  const root = document.getElementById('root');
  if (!root) return null;
  for (const div of root.querySelectorAll('div')) {
    const s = window.getComputedStyle(div);
    if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && div.children.length > 2) return div;
  }
  return root.children[0]?.children?.[1] ?? root.children[0] ?? root;
}

function check() {
  const active = isHQActive();
  if (active && !mounted) { const c = findContainer(); if (c) injectPanel(c); }
  else if (!active && mounted) removePanel();
}

function init() {
  const s = document.createElement('style');
  s.textContent = STYLE;
  document.head.appendChild(s);
  new MutationObserver(check).observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });
  setInterval(check, 800);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 300));
else setTimeout(init, 300);
