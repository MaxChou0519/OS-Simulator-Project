(function () {
  const $ = id => document.getElementById(id);
  const COLORS = ['#4263eb', '#e8590c', '#2b8a3e'];
  let sim = null;
  let timer = null;

  const mode = () => document.querySelector('input[name=mode]:checked').value;
  const setMode = m => { document.querySelector(`input[name=mode][value=${m}]`).checked = true; };

  function reset() {
    stopDemo();
    const n = Number($('threadCount').value);
    let init = Number($('initVal').value);
    if (!Number.isInteger(init)) { init = 0; $('initVal').value = 0; }
    sim = Sync.create(n, mode(), init);
    render();
  }

  function render(flash) {
    const n = sim.threads.length;
    const c = $('counter');
    c.textContent = sim.counter;
    if (flash) { c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }
    $('expected').textContent = `初值 ${sim.init}，${n} 個 Thread 各加 1 → 正確結果應為 ${sim.init + n}`;

    // Mutex 區塊
    const isMutex = sim.mode === 'mutex';
    $('lockBox').classList.toggle('disabled', !isMutex);
    if (!isMutex) {
      $('lockState').innerHTML = '<span class="muted">無鎖模式（未使用）</span>';
      $('waitQueue').innerHTML = '<span class="muted">—</span>';
    } else {
      $('lockState').innerHTML = sim.lockHolder === null
        ? '🔓 未上鎖'
        : `🔒 由 <span class="chip" style="background:${COLORS[sim.lockHolder]}">${sim.threads[sim.lockHolder].name}</span> 持有`;
      $('waitQueue').innerHTML = sim.waitQueue.length
        ? sim.waitQueue.map(j => `<span class="chip" style="background:${COLORS[j]}">${sim.threads[j].name}</span>`).join(' → ')
        : '<span class="muted">（空）</span>';
    }

    // Thread 卡片
    const demoOn = !!timer;
    $('threads').innerHTML = sim.threads.map((t, i) => {
      const statusText = { ready: '可執行', blocked: '等待鎖', done: '完成' }[t.status];
      const items = sim.prog.map((ins, k) => {
        const cls = k < t.pc ? 'done' : (k === t.pc && t.status !== 'done' ? 'cur' : '');
        return `<li class="${cls}">${k === t.pc && t.status !== 'done' ? '▶ ' : ''}${ins}<span class="d">${Sync.DESC[ins]}</span></li>`;
      }).join('');
      const next = sim.prog[t.pc];
      const btnText = t.status === 'done' ? '已完成' : t.status === 'blocked' ? '等待鎖釋放中…' : `執行 ${next}`;
      return `<div class="thread ${t.status} ${sim.lockHolder === i ? 'holder' : ''}">
        <div class="thread-head"><b style="color:${COLORS[i]}">${t.name}</b><span class="badge ${t.status}">${statusText}</span></div>
        <div class="reg">reg = <b>${t.reg === null ? '—' : t.reg}</b></div>
        <ul class="prog">${items}</ul>
        <button data-t="${i}" ${t.status !== 'ready' || demoOn ? 'disabled' : ''} style="${t.status === 'ready' ? 'background:' + COLORS[i] + ';border-color:' + COLORS[i] : ''}">${btnText}</button>
      </div>`;
    }).join('');

    // 執行紀錄
    const head = `<thead><tr><th>#</th><th>Thread</th><th>指令</th><th>說明</th><th>counter</th>${sim.threads.map(t => `<th>${t.name}.reg</th>`).join('')}</tr></thead>`;
    const body = sim.log.map((e, k) => `<tr class="${e.warn ? 'warn' : ''} ${k === sim.log.length - 1 ? 'latest' : ''}">
      <td>${e.no}</td><td>${e.thread}</td><td class="mono">${e.ins}</td>
      <td class="left">${e.desc}${e.warn ? '<br>' + e.warn : ''}</td>
      <td class="mono">${e.counter}</td>${e.regs.map(r => `<td class="mono">${r === null ? '—' : r}</td>`).join('')}</tr>`).join('');
    $('logTable').innerHTML = head + `<tbody>${body || `<tr><td colspan="${5 + n}" class="muted">尚未執行任何指令</td></tr>`}</tbody>`;

    // 結果
    const msg = $('resultMsg');
    if (Sync.allDone(sim)) {
      const expect = sim.init + n;
      msg.classList.remove('hidden', 'ok', 'bad');
      if (sim.counter === expect) {
        msg.classList.add('ok');
        msg.innerHTML = `✅ 全部完成：counter = <b>${sim.counter}</b>，等於預期的 ${expect}。` +
          (sim.mode === 'mutex' ? ' Mutex 保證了 LOAD→ADD→STORE 不會被其他 Thread 打斷。' : ' 這次的執行順序剛好沒有交錯，但無鎖模式不保證每次都正確。');
      } else {
        msg.classList.add('bad');
        msg.innerHTML = `❌ 全部完成：counter = <b>${sim.counter}</b>，預期應為 ${expect}，少了 ${expect - sim.counter} 次更新（Lost Update）。` +
          ' 原因是 Thread 讀到舊值後才寫回，覆蓋了別人的結果。試試切換到 Mutex 模式。';
      }
    } else {
      msg.classList.add('hidden');
    }
  }

  $('threads').addEventListener('click', e => {
    const i = e.target.dataset.t;
    if (i === undefined || timer) return;
    const entry = Sync.step(sim, Number(i));
    render(entry && entry.ins === 'STORE');
  });

  /* ---------- 示範 ---------- */
  function startDemo(nextIndex) {
    stopDemo();
    $('stopDemo').classList.remove('hidden');
    timer = setInterval(() => {
      const i = nextIndex();
      if (i === null || i === undefined) return stopDemo();
      const entry = Sync.step(sim, i);
      render(entry && entry.ins === 'STORE');
    }, 850);
    render();
  }
  function stopDemo() {
    if (timer) clearInterval(timer);
    timer = null;
    $('stopDemo').classList.add('hidden');
    if (sim) render();
  }
  function scripted(m, script) {
    setMode(m);
    $('threadCount').value = '2';
    $('initVal').value = 0;
    reset();
    let k = 0;
    startDemo(() => (k < script.length ? script[k++] : null));
  }
  // T1 LOAD, T2 LOAD, T1 ADD, T1 STORE, T2 ADD, T2 STORE → 結果 1
  $('demoLost').onclick = () => scripted('none', [0, 1, 0, 0, 1, 1]);
  // 同樣的「點擊順序」在 Mutex 模式：T2 會被擋下，直到 T1 UNLOCK → 結果 2
  $('demoMutex').onclick = () => scripted('mutex', [0, 1, 0, 0, 0, 0, 1, 1, 1, 1]);
  $('demoRandom').onclick = () => {
    reset();
    startDemo(() => {
      const r = Sync.readyThreads(sim);
      return r.length ? r[Math.floor(Math.random() * r.length)] : null;
    });
  };
  $('stopDemo').onclick = stopDemo;
  $('resetBtn').onclick = reset;
  document.querySelectorAll('input[name=mode]').forEach(r => (r.onchange = reset));
  $('threadCount').onchange = reset;
  $('initVal').onchange = reset;

  reset();
})();
