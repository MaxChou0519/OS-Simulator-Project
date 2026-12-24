(function () {
  const $ = id => document.getElementById(id);
  const NAMES = { FIFO: 'FIFO', LRU: 'LRU', CLOCK: 'Clock', OPT: 'OPT' };
  const HINTS = {
    FIFO: 'FIFO：換出「最早被載入」的頁面，不管它最近有沒有被用到。實作簡單，但可能發生 Belady 異常（Frame 變多，Fault 反而變多）。',
    LRU: 'LRU：換出「最久沒被使用」的頁面，利用時間區域性（最近用過的很可能再被用）。效果通常比 FIFO 好，但需要記錄每個頁面的使用時間。',
    CLOCK: 'Clock（Second Chance）：LRU 的近似做法。每個 Frame 有 reference bit，指針繞圈，遇到 R=1 就清成 0 並給第二次機會，遇到 R=0 才換出。',
    OPT: 'OPT：換出「未來最晚才會被用到」的頁面。需要預知未來，實際上做不到，用來當作其他演算法的比較基準（Page Fault 最少）。',
  };

  let sim = null, refs = [], nFrames = 3, algo = 'FIFO', cur = 0, timer = null;

  function showError(m) { $('error').textContent = m; $('error').classList.remove('hidden'); }
  function clearError() { $('error').classList.add('hidden'); }

  function parseInput() {
    const toks = $('refs').value.split(/[\s,，、]+/).filter(Boolean);
    if (!toks.length) throw '請輸入 Reference String';
    if (toks.length > 40) throw 'Reference String 最多 40 個頁面';
    const list = toks.map(t => {
      if (!/^\d{1,3}$/.test(t)) throw `「${t}」不是有效的頁碼（請輸入 0～999 的整數）`;
      return Number(t);
    });
    const f = Number($('frames').value);
    if (!Number.isInteger(f) || f < 1 || f > 10) throw 'Frame 數量必須是 1～10 的整數';
    return { list, f };
  }

  function run() {
    stop();
    let input;
    try { input = parseInput(); } catch (e) { return showError(e); }
    clearError();
    refs = input.list; nFrames = input.f; algo = $('algo').value;
    sim = Paging.simulate(refs, nFrames, algo);
    $('resultTitle').textContent = `② ${NAMES[algo]}：每次存取後的 Frame 內容（${nFrames} 個 Frame）`;
    $('clockLegend').classList.toggle('hidden', algo !== 'CLOCK');
    buildTable();
    $('resultCard').classList.remove('hidden');
    setStep(refs.length - 1);
  }

  function buildTable() {
    const head = '<tr><th class="rowh">存取 →</th>' + refs.map((p, t) => `<th data-c="${t}">${p}</th>`).join('') + '</tr>';
    let body = '';
    for (let r = 0; r < nFrames; r++) {
      body += `<tr><th class="rowh">Frame ${r}</th>` + sim.steps.map((s, t) => {
        const isThis = s.frameIdx === r;
        const cls = isThis ? (s.hit ? 'hit' : 'fault') : '';
        const val = s.frames[r] === null ? '' : s.frames[r];
        const bit = algo === 'CLOCK' && s.frames[r] !== null ? `<sub>${s.refBits[r]}</sub>` : '';
        const hand = algo === 'CLOCK' && s.hand === r && s.frames.every(x => x !== null) ? '<span class="hand">▸</span>' : '';
        return `<td data-c="${t}" class="${cls}">${hand}${val}${bit}</td>`;
      }).join('') + '</tr>';
    }
    body += '<tr><th class="rowh">結果</th>' + sim.steps.map((s, t) =>
      `<td data-c="${t}" class="${s.hit ? 'res-h' : 'res-f'}">${s.hit ? 'H' : 'F'}</td>`).join('') + '</tr>';
    body += '<tr><th class="rowh">換出</th>' + sim.steps.map((s, t) =>
      `<td data-c="${t}" class="victim">${s.victim === null ? '' : s.victim}</td>`).join('') + '</tr>';
    $('frameTable').innerHTML = `<thead>${head}</thead><tbody>${body}</tbody>`;
  }

  function setStep(k) {
    if (!sim) return;
    cur = Math.max(0, Math.min(refs.length - 1, k));
    document.querySelectorAll('#frameTable [data-c]').forEach(el => {
      const c = Number(el.dataset.c);
      el.classList.toggle('future', c > cur && el.tagName === 'TD');
      el.classList.toggle('cur', c === cur);
    });
    const s = sim.steps[cur];
    $('sTotal').textContent = cur + 1;
    $('sHit').textContent = s.hits;
    $('sFault').textContent = s.faults;
    $('sRatio').textContent = ((s.hits / (cur + 1)) * 100).toFixed(1) + '%';
    $('stepLabel').textContent = `第 ${cur + 1} / ${refs.length} 次存取（頁面 ${s.page}）`;
    let text = `第 ${cur + 1} 次存取頁面 ${s.page}：${s.reason}`;
    if (cur === refs.length - 1) text += `。　全部完成：共 ${sim.faults} 次 Page Fault、${sim.hits} 次 Page Hit。`;
    $('reason').textContent = text;
    $('reason').className = 'msg ' + (s.hit ? 'ok' : 'warn');
    const col = document.querySelector(`#frameTable th[data-c="${cur}"]`);
    if (col && timer) col.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function play() {
    if (!sim) return;
    if (timer) return stop();
    if (cur >= refs.length - 1) setStep(0);
    else setStep(cur + 1);
    $('playBtn').textContent = '⏸ 暫停';
    timer = setInterval(() => {
      if (cur >= refs.length - 1) return stop();
      setStep(cur + 1);
    }, 800);
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    $('playBtn').textContent = '▶ 播放';
  }

  /* ---------- 比較 ---------- */
  function compare() {
    let input;
    try { input = parseInput(); } catch (e) { return showError(e); }
    clearError();
    const { list, f } = input;
    const algos = ['FIFO', 'LRU', 'CLOCK', 'OPT'];
    const now = algos.map(a => ({ a, r: Paging.simulate(list, f, a) }));
    const minF = Math.min(...now.map(x => x.r.faults));
    let html = `<h3 style="font-size:15px;margin:0 0 8px">目前輸入（${f} 個 Frame）</h3>
      <table class="cmp-table"><thead><tr><th>演算法</th><th>Page Fault</th><th>Page Hit</th><th>Hit Ratio</th></tr></thead><tbody>` +
      now.map(({ a, r }) => `<tr><td><b>${NAMES[a]}</b></td><td class="${r.faults === minF ? 'best' : ''}">${r.faults}</td><td>${r.hits}</td><td>${((r.hits / list.length) * 100).toFixed(1)}%</td></tr>`).join('') +
      '</tbody></table>';

    const fifo = now[0].r.faults, lru = now[1].r.faults;
    html += fifo !== lru
      ? `<div class="msg ok">FIFO 與 LRU 結果不同：FIFO ${fifo} 次 Fault，LRU ${lru} 次 Fault。</div>`
      : `<div class="msg info">這組輸入下 FIFO 與 LRU 的 Fault 次數相同（${fifo} 次）。試試「FIFO ≠ LRU」範例。</div>`;

    // 不同 Frame 數量
    const maxF = Math.min(8, Math.max(3, new Set(list).size));
    const fs = Array.from({ length: maxF }, (_, i) => i + 1);
    const table = algos.map(a => fs.map(n => Paging.simulate(list, n, a).faults));
    let anomaly = false;
    html += `<h3 style="font-size:15px;margin:18px 0 8px">Frame 數量 vs. Page Fault 次數</h3>
      <div class="table-scroll"><table class="cmp-table"><thead><tr><th>演算法 \\ Frame 數</th>${fs.map(n => `<th>${n}</th>`).join('')}</tr></thead><tbody>` +
      algos.map((a, ai) => `<tr><td><b>${NAMES[a]}</b></td>` + fs.map((n, k) => {
        const bad = k > 0 && table[ai][k] > table[ai][k - 1];
        if (bad) anomaly = true;
        return `<td class="${bad ? 'anomaly' : ''} ${n === f ? 'cur-col' : ''}" title="${bad ? 'Frame 變多，Fault 反而增加！' : ''}">${table[ai][k]}</td>`;
      }).join('') + '</tr>').join('') + '</tbody></table></div>';
    html += anomaly
      ? '<div class="msg bad">⚠ 發現 Belady 異常（紅色格子）：Frame 數增加，Page Fault 反而變多。這只會發生在 FIFO、Clock 這類非「堆疊式（stack algorithm）」的演算法；LRU 與 OPT 不會發生。</div>'
      : '<p class="hint">一般來說 Frame 越多，Page Fault 越少。試試「Belady 異常」範例，看看 FIFO 的例外情況。</p>';

    $('compareBox').innerHTML = html;
    $('compareCard').classList.remove('hidden');
    $('compareCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- 事件 ---------- */
  function preset(r, f, a) {
    $('refs').value = r; $('frames').value = f;
    if (a) $('algo').value = a;
    updateHint();
    run();
  }
  function updateHint() { $('algoHint').textContent = HINTS[$('algo').value]; }

  $('runBtn').onclick = run;
  $('compareBtn').onclick = compare;
  $('algo').onchange = () => { updateHint(); if (sim) run(); };
  $('ex1').onclick = () => { preset('1,2,3,1,4,2', 3, 'FIFO'); compare(); };
  $('ex2').onclick = () => preset('7,0,1,2,0,3,0,4,2,3,0,3,2,1,2,0,1,7,0,1', 3);
  $('ex3').onclick = () => { preset('1,2,3,4,1,2,5,1,2,3,4,5', 3, 'FIFO'); compare(); };
  $('exRand').onclick = () => {
    const n = 12 + Math.floor(Math.random() * 6);
    preset(Array.from({ length: n }, () => Math.floor(Math.random() * 6)).join(','), 3);
  };
  $('playBtn').onclick = play;
  $('next').onclick = () => { stop(); setStep(cur + 1); };
  $('prev').onclick = () => { stop(); setStep(cur - 1); };
  $('first').onclick = () => { stop(); setStep(0); };
  $('last').onclick = () => { stop(); setStep(refs.length - 1); };

  updateHint();
  run();
})();
