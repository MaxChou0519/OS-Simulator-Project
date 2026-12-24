/* 程序同步模擬引擎
 * 每個 Thread 執行 counter++，拆成機器指令：
 *   無鎖模式：LOAD → ADD → STORE
 *   Mutex 模式：LOCK → LOAD → ADD → STORE → UNLOCK
 */
(function (root) {
  const PROGRAMS = {
    none: ['LOAD', 'ADD', 'STORE'],
    mutex: ['LOCK', 'LOAD', 'ADD', 'STORE', 'UNLOCK'],
  };
  const DESC = {
    LOAD: 'reg ← counter',
    ADD: 'reg ← reg + 1',
    STORE: 'counter ← reg',
    LOCK: 'acquire(mutex)',
    UNLOCK: 'release(mutex)',
  };

  function create(nThreads, mode, init) {
    return {
      mode,
      prog: PROGRAMS[mode],
      init,
      counter: init,
      version: 0,        // counter 每被寫入一次 +1，用來偵測 Lost Update
      lastWriter: null,
      lockHolder: null,
      waitQueue: [],
      threads: Array.from({ length: nThreads }, (_, i) => ({
        name: 'T' + (i + 1), pc: 0, reg: null, loadVersion: null, status: 'ready',
      })),
      log: [],
      lostUpdates: 0,
    };
  }

  function step(sim, i) {
    const th = sim.threads[i];
    if (!th || th.status !== 'ready') return null;
    const ins = sim.prog[th.pc];
    let desc = '', warn = '';
    switch (ins) {
      case 'LOCK':
        if (sim.lockHolder === null) {
          sim.lockHolder = i;
          th.pc++;
          desc = `${th.name} 取得鎖`;
        } else {
          th.status = 'blocked';
          sim.waitQueue.push(i);
          desc = `鎖被 ${sim.threads[sim.lockHolder].name} 持有，${th.name} 被阻擋，進入等待佇列`;
        }
        break;
      case 'LOAD':
        th.reg = sim.counter;
        th.loadVersion = sim.version;
        th.pc++;
        desc = `${th.name}.reg ← counter（讀到 ${th.reg}）`;
        break;
      case 'ADD':
        th.reg += 1;
        th.pc++;
        desc = `${th.name}.reg ← ${th.reg - 1} + 1 = ${th.reg}`;
        break;
      case 'STORE':
        if (th.loadVersion !== sim.version) {
          warn = `⚠ Lost Update：${th.name} 讀取後 counter 已被 ${sim.lastWriter} 改過，${th.name} 用舊值覆蓋了它的更新！`;
          sim.lostUpdates++;
        }
        sim.counter = th.reg;
        sim.version++;
        sim.lastWriter = th.name;
        th.pc++;
        desc = `counter ← ${th.name}.reg（寫入 ${th.reg}）`;
        break;
      case 'UNLOCK':
        sim.lockHolder = null;
        th.pc++;
        desc = `${th.name} 釋放鎖`;
        if (sim.waitQueue.length) {
          const j = sim.waitQueue.shift();
          const w = sim.threads[j];
          sim.lockHolder = j;
          w.status = 'ready';
          w.pc++; // 被喚醒的 Thread 完成 LOCK
          desc += `，喚醒等待中的 ${w.name} 並把鎖交給它`;
        }
        break;
    }
    if (th.pc >= sim.prog.length) th.status = 'done';
    const entry = {
      no: sim.log.length + 1, thread: th.name, ins, desc, warn,
      counter: sim.counter, regs: sim.threads.map(t => t.reg),
    };
    sim.log.push(entry);
    return entry;
  }

  function allDone(sim) { return sim.threads.every(t => t.status === 'done'); }
  function readyThreads(sim) {
    return sim.threads.map((t, i) => (t.status === 'ready' ? i : -1)).filter(i => i >= 0);
  }

  const api = { create, step, allDone, readyThreads, PROGRAMS, DESC };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Sync = api;
})(this);
