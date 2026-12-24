(function () {
  const $ = id => document.getElementById(id);
  const COLORS = ['#4263eb', '#e8590c', '#2b8a3e', '#ae3ec9', '#1098ad', '#f08c00', '#c2255c', '#5c940d', '#7048e8', '#0b7285'];
  const colorOf = pid => COLORS[(parseInt(pid.slice(1), 10) - 1) % COLORS.length];
  const fmt = x => (Number.isInteger(x) ? String(x) : x.toFixed(2));
  const PRESETS = {
    p1: [[0, 8], [1, 4], [2, 9], [3, 5]],
    p2: [[0, 5], [1, 3], [2, 1], [10, 2]],
  };
  const NAMES = { FCFS: 'FCFS', SJF: 'SJF（非搶先）', RR: 'RR' };
  const HINTS = {
    FCFS: 'FCFS：依到達順序執行，先到的先做完。實作簡單，但長工作排在前面時，後面的短工作會等很久（Convoy Effect）。',
    SJF: 'SJF（非搶先）：CPU 空出來時，從已到達的程序中挑 Burst Time 最短的執行到完成。能讓平均等待時間最小，但長工作可能一直被延後（Starvation）。',
    RR: 'RR：每個程序最多執行一個 Time Quantum，用完就排回佇列尾端。回應快、公平；Quantum 太小切換頻繁，太大則接近 FCFS。',
  };

  let procs = [];
  let result = null;
  let curT = 0;
  let timer = null;

  /* ---------- 程序輸入表 ---------- */
  function setProcs(list) {
    procs = list.map((x, i) => ({ id: 'P' + (i + 1), arrival: x[0], burst: x[1] }));
    renderTable();
  }
  function renderTable() {
    const tb = $('procTable').querySelector('tbody');
    tb.innerHTML = '';
    procs.forEach((p, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        `<td><span class="dot" style="background:${colorOf(p.id)}"></span><b>${p.id}</b></td>` +
        `<td><input type="number" min="0" step="1" value="${isNaN(p.arrival) ? '' : p.arrival}" data-i="${i}" data-k="arrival"></td>` +
        `<td><input type="number" min="1" step="1" value="${isNaN(p.burst) ? '' : p.burst}" data-i="${i}" data-k="burst"></td>` +
        `<td><button class="ghost small" data-del="${i}">刪除</button></td>`;
      tb.appendChild(tr);
    });
  }
  $('procTable').addEventListener('input', e => {
    const el = e.target;
    if (!el.dataset.k) return;
    const v = el.value.trim();
    procs[+el.dataset.i][el.dataset.k] = v === '' ? NaN : Number(v);
  });
  $('procTable').addEventListener('click', e => {
    const d = e.target.dataset.del;
    if (d === undefined) return;
    procs.splice(+d, 1);
    procs.forEach((p, i) => (p.id = 'P' + (i + 1)));
    renderTable();
  });
  $('addBtn').onclick = () => {
    if (procs.length >= 10) return showError('最多 10 個程序');
    const lastArr = procs.length ? procs[procs.length - 1].arrival || 0 : 0;
    procs.push({ id: 'P' + (procs.length + 1), arrival: lastArr + 1, burst: 3 });
    renderTable();
  };
  $('preset1').onclick = () => setProcs(PRESETS.p1);
  $('preset2').onclick = () => setProcs(PRESETS.p2);
  $('randomBtn').onclick = () => {
    const n = 4 + Math.floor(Math.random() * 2);
    const list = [];
    for (let i = 0; i < n; i++) list.push([Math.floor(Math.random() * 9), 1 + Math.floor(Math.random() * 9)]);
    list.sort((a, b) => a[0] - b[0]);
    setProcs(list);
  };

  /* ---------- 驗證 ---------- */
  function showError(m) { $('error').textContent = m; $('error').classList.remove('hidden'); }
  function clearError() { $('error').classList.add('hidden'); }
  function validate(needQuantum) {
    if (!procs.length) return '請至少輸入一個程序';
    for (const p of procs) {
      if (!Number.isInteger(p.arrival) || p.arrival < 0) return `${p.id} 的 Arrival Time 必須是 ≥ 0 的整數`;
      if (!Number.isInteger(p.burst) || p.burst < 1) return `${p.id} 的 Burst Time 必須是 ≥ 1 的整數`;
      if (p.burst > 50 || p.arrival > 100) return `${p.id} 的數值太大（Arrival ≤ 100、Burst ≤ 50）`;
    }
    if (needQuantum) {
      const q = Number($('quantum').value);
      if (!Number.isInteger(q) || q < 1) return 'Time Quantum 必須是 ≥ 1 的整數';
    }
    return null;
  }

  function updateAlgoUI() {
    const a = $('algo').value;
    $('qWrap').classList.toggle('hidden', a !== 'RR');
    $('algoHint').textContent = HINTS[a];
  }
  $('algo').onchange = updateAlgoUI;

  /* ---------- 執行 ---------- */
  function run() {
    stop();
    const algo = $('algo').value;
    const err = validate(algo === 'RR');
    if (err) return showError(err);
    clearError();
    const q = Number($('quantum').value);
    result = Scheduler.schedule(algo, procs.map(p => ({ ...p })), q);
    result.algo = algo;
    result.procs = procs.map(p => ({ ...p }));
    $('resultTitle').textContent = `③ Gantt Chart — ${NAMES[algo]}${algo === 'RR' ? `（Quantum = ${q}）` : ''}`;
    $('resultCard').classList.remove('hidden');
    $('tableCard').classList.remove('hidden');
    buildGantt();
    renderResultTable();
    $('timeSlider').max = result.end;
    setTime(result.end);
  }
  $('runBtn').onclick = run;

  function buildGantt() {
    const g = $('gantt');
    g.innerHTML = '';
    const end = result.end;
    result.segments.forEach(s => {
      const d = document.createElement('div');
      d.className = 'seg' + (s.pid ? '' : ' idle');
      d.style.width = ((s.end - s.start) / end) * 100 + '%';
      d.title = `${s.pid || 'CPU 閒置'}：t=${s.start} → t=${s.end}`;
      d.innerHTML = `<div class="fill" style="${s.pid ? 'background:' + colorOf(s.pid) : ''}"></div><span>${s.pid || 'idle'}</span>`;
      g.appendChild(d);
    });
    const marks = new Set([0]);
    result.segments.forEach(s => { marks.add(s.start); marks.add(s.end); });
    $('ticks').innerHTML = [...marks].sort((a, b) => a - b)
      .map(m => `<span style="left:${(m / end) * 100}%">${m}</span>`).join('');
  }

  function executedBy(pid, t) {
    return result.segments.filter(s => s.pid === pid)
      .reduce((sum, s) => sum + Math.max(0, Math.min(t, s.end) - s.start), 0);
  }

  function setTime(t) {
    if (!result) return;
    curT = Math.max(0, Math.min(result.end, t));
    $('timeSlider').value = curT;
    $('timeLabel').textContent = 't = ' + curT;
    const segEls = $('gantt').children;
    result.segments.forEach((s, i) => {
      const vis = Math.max(0, Math.min(curT, s.end) - s.start) / (s.end - s.start);
      segEls[i].querySelector('.fill').style.width = vis * 100 + '%';
      segEls[i].querySelector('span').style.opacity = vis > 0 ? 1 : 0.15;
    });
    $('cursor').style.left = `calc(${(curT / result.end) * 100}% - 1px)`;

    // CPU 狀態
    const seg = result.segments.find(s => s.start <= curT && curT < s.end);
    const running = seg && seg.pid;
    const remain = pid => result.procs.find(p => p.id === pid).burst - executedBy(pid, curT);
    if (curT >= result.end) $('cpuBox').innerHTML = '<span class="muted">全部完成 ✔</span>';
    else if (running) $('cpuBox').innerHTML = `<span class="chip" style="background:${colorOf(running)}">${running}</span> <span class="muted" style="font-size:14px">剩餘 ${remain(running)}</span>`;
    else $('cpuBox').innerHTML = '<span class="muted">閒置 (idle)</span>';

    // Ready Queue：取最近一次派工的佇列，再加上之後新到達的程序
    const snap = [...result.snapshots].reverse().find(s => s.time <= curT);
    let q = snap ? [...snap.queue] : [];
    const after = snap ? snap.time : -1;
    [...result.procs].sort((a, b) => a.arrival - b.arrival).forEach(p => {
      if (p.arrival <= curT && p.arrival > after && !q.includes(p.id) && p.id !== running && remain(p.id) > 0) q.push(p.id);
    });
    q = q.filter(id => id !== running && remain(id) > 0);
    if (result.algo === 'SJF') {
      const b = id => result.procs.find(p => p.id === id);
      q.sort((x, y) => b(x).burst - b(y).burst || b(x).arrival - b(y).arrival);
    }
    $('readyQueue').innerHTML = q.length
      ? q.map(id => `<span class="chip" style="background:${colorOf(id)}">${id}</span>`).join('<span class="arrow">→</span>')
      : '<span class="empty">（空）</span>';

    const done = result.rows.filter(r => r.completion <= curT).sort((a, b) => a.completion - b.completion);
    $('doneList').innerHTML = done.length
      ? done.map(r => `<span class="chip" style="background:${colorOf(r.id)}">${r.id} @${r.completion}</span>`).join('')
      : '<span class="empty">（尚無）</span>';

    if (curT >= result.end) {
      $('eventText').textContent = `t = ${result.end}：所有程序執行完畢。平均 Waiting Time = ${fmt(result.avgWaiting)}，平均 Turnaround Time = ${fmt(result.avgTurnaround)}`;
    } else {
      $('eventText').textContent = snap ? `t = ${snap.time}：${snap.note}` : '';
    }
  }

  function renderResultTable() {
    const rows = result.rows.map(r => `<tr>
      <td><span class="dot" style="background:${colorOf(r.id)}"></span><b>${r.id}</b></td>
      <td>${r.arrival}</td><td>${r.burst}</td><td>${r.completion}</td>
      <td>${r.turnaround}</td><td>${r.waiting}</td></tr>`).join('');
    $('resultTable').innerHTML =
      `<thead><tr><th>Process</th><th>Arrival</th><th>Burst</th><th>Completion</th><th>Turnaround</th><th>Waiting</th></tr></thead>
       <tbody>${rows}</tbody>
       <tfoot><tr><td colspan="4">平均</td><td>${fmt(result.avgTurnaround)}</td><td>${fmt(result.avgWaiting)}</td></tr></tfoot>`;
  }

  /* ---------- 播放控制 ---------- */
  function play() {
    if (!result) return;
    if (timer) return stop();
    if (curT >= result.end) setTime(0);
    $('playBtn').textContent = '⏸ 暫停';
    timer = setInterval(() => {
      if (curT >= result.end) return stop();
      setTime(curT + 1);
    }, Number($('speed').value));
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    $('playBtn').textContent = '▶ 播放';
  }
  $('playBtn').onclick = play;
  $('stepFwd').onclick = () => { stop(); setTime(curT + 1); };
  $('stepBack').onclick = () => { stop(); setTime(curT - 1); };
  $('timeSlider').oninput = e => { stop(); setTime(Number(e.target.value)); };
  $('speed').onchange = () => { if (timer) { stop(); play(); } };

  /* ---------- 比較 ---------- */
  function miniGantt(r) {
    return '<div class="mini">' + r.segments.map(s =>
      `<div class="${s.pid ? '' : 'idle'}" style="width:${((s.end - s.start) / r.end) * 100}%;${s.pid ? 'background:' + colorOf(s.pid) : ''}" title="${s.pid || 'idle'} ${s.start}→${s.end}">${s.end - s.start >= 1 ? (s.pid || '') : ''}</div>`
    ).join('') + '</div>';
  }
  $('compareBtn').onclick = () => {
    const err = validate(true);
    if (err) return showError(err);
    clearError();
    const q = Number($('quantum').value);
    const list = ['FCFS', 'SJF', 'RR'].map(a => ({ a, r: Scheduler.schedule(a, procs.map(p => ({ ...p })), q) }));
    const best = Math.min(...list.map(x => x.r.avgWaiting));
    const maxW = Math.max(...list.map(x => x.r.avgWaiting)) || 1;
    const html = list.map(({ a, r }) => {
      const isBest = Math.abs(r.avgWaiting - best) < 1e-9;
      return `<div class="cmp-item ${isBest ? 'best' : ''}">
        <div class="cmp-head"><b>${NAMES[a]}${a === 'RR' ? `（q=${q}）` : ''}${isBest ? ' 🏆' : ''}</b>
        <span>平均 Waiting = <b>${fmt(r.avgWaiting)}</b>　平均 Turnaround = <b>${fmt(r.avgTurnaround)}</b></span></div>
        ${miniGantt(r)}
        <div class="bar" style="width:${Math.max(2, (r.avgWaiting / maxW) * 100)}%"></div>
      </div>`;
    }).join('');
    const winners = list.filter(x => Math.abs(x.r.avgWaiting - best) < 1e-9).map(x => NAMES[x.a]).join('、');
    $('compareBox').innerHTML = html +
      `<div class="msg ok">這組輸入下，平均 Waiting Time 最短的是 <b>${winners}</b>（${fmt(best)}）。長條越短代表平均等待時間越少。</div>`;
    $('compareCard').classList.remove('hidden');
    $('compareCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* ---------- 初始化 ---------- */
  setProcs(PRESETS.p1);
  updateAlgoUI();
})();
