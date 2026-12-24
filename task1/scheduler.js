/* CPU 排程演算法：FCFS、SJF（非搶先）、RR
 * 輸入：procs = [{ id, arrival, burst }]
 * 輸出：segments（Gantt 區段）、snapshots（每次派工時的狀態與說明）、rows（各程序計算結果）
 */
(function (root) {
  function withOrder(procs) {
    return procs.map((p, k) => ({ ...p, order: k }));
  }
  function byArrival(a, b) {
    return a.arrival - b.arrival || a.order - b.order;
  }

  function fcfs(procs) {
    const ps = withOrder(procs).sort(byArrival);
    const segs = [], snaps = [], finish = {};
    let t = 0;
    ps.forEach((p, k) => {
      if (t < p.arrival) {
        segs.push({ pid: null, start: t, end: p.arrival });
        snaps.push({ time: t, running: null, queue: [], note: `CPU 閒置，等待 ${p.id} 在 t=${p.arrival} 到達` });
        t = p.arrival;
      }
      const queue = ps.slice(k + 1).filter(x => x.arrival <= t).map(x => x.id);
      snaps.push({ time: t, running: p.id, queue, note: `${p.id} 是目前最早到達的程序（Arrival=${p.arrival}），開始執行 ${p.burst} 單位直到完成` });
      segs.push({ pid: p.id, start: t, end: t + p.burst });
      t += p.burst;
      finish[p.id] = t;
    });
    return finalize(procs, segs, snaps, finish);
  }

  function sjf(procs) {
    const left = withOrder(procs);
    const segs = [], snaps = [], finish = {};
    let t = 0;
    while (left.length) {
      const ready = left.filter(p => p.arrival <= t);
      if (!ready.length) {
        const next = Math.min(...left.map(p => p.arrival));
        segs.push({ pid: null, start: t, end: next });
        snaps.push({ time: t, running: null, queue: [], note: `CPU 閒置，下一個程序在 t=${next} 到達` });
        t = next;
        continue;
      }
      ready.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival || a.order - b.order);
      const p = ready[0];
      const note = ready.length > 1
        ? `就緒程序中 ${p.id} 的 Burst Time 最短（${p.burst}），開始執行直到完成（非搶先）`
        : `只有 ${p.id} 已到達，開始執行直到完成`;
      snaps.push({ time: t, running: p.id, queue: ready.slice(1).map(x => x.id), note });
      segs.push({ pid: p.id, start: t, end: t + p.burst });
      t += p.burst;
      finish[p.id] = t;
      left.splice(left.indexOf(p), 1);
    }
    return finalize(procs, segs, snaps, finish);
  }

  function rr(procs, quantum) {
    const ps = withOrder(procs).sort(byArrival).map(p => ({ ...p, rem: p.burst }));
    const n = ps.length;
    const segs = [], snaps = [], finish = {};
    const queue = [];
    let t = 0, i = 0, done = 0;
    const admit = upTo => { while (i < n && ps[i].arrival <= upTo) queue.push(ps[i++]); };
    admit(t);
    while (done < n) {
      if (!queue.length) {
        const next = ps[i].arrival;
        segs.push({ pid: null, start: t, end: next });
        snaps.push({ time: t, running: null, queue: [], note: `Ready Queue 是空的，CPU 閒置到 t=${next}` });
        t = next;
        admit(t);
        continue;
      }
      const p = queue.shift();
      const run = Math.min(quantum, p.rem);
      const willFinish = run === p.rem;
      const note = `${p.id} 從 Ready Queue 前端取出，執行 ${run} 單位` +
        (willFinish ? `後完成` : `；時間片用完後剩 ${p.rem - run}，會排回佇列尾端（先讓這段期間新到達的程序排入）`);
      snaps.push({ time: t, running: p.id, queue: queue.map(x => x.id), note });
      segs.push({ pid: p.id, start: t, end: t + run });
      t += run;
      p.rem -= run;
      admit(t);
      if (p.rem > 0) queue.push(p);
      else { finish[p.id] = t; done++; }
    }
    return finalize(procs, segs, snaps, finish);
  }

  function finalize(procs, rawSegs, snaps, finish) {
    const segments = [];
    rawSegs.forEach(s => {
      const last = segments[segments.length - 1];
      if (last && last.pid === s.pid && last.end === s.start) last.end = s.end;
      else segments.push({ ...s });
    });
    const rows = procs.map(p => {
      const completion = finish[p.id];
      const turnaround = completion - p.arrival;
      return { id: p.id, arrival: p.arrival, burst: p.burst, completion, turnaround, waiting: turnaround - p.burst };
    });
    const n = rows.length || 1;
    return {
      segments,
      snapshots: snaps,
      rows,
      avgWaiting: rows.reduce((s, r) => s + r.waiting, 0) / n,
      avgTurnaround: rows.reduce((s, r) => s + r.turnaround, 0) / n,
      end: segments.length ? segments[segments.length - 1].end : 0,
    };
  }

  function schedule(algo, procs, quantum) {
    if (algo === 'FCFS') return fcfs(procs);
    if (algo === 'SJF') return sjf(procs);
    if (algo === 'RR') return rr(procs, quantum);
    throw new Error('Unknown algorithm: ' + algo);
  }

  const api = { fcfs, sjf, rr, schedule };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Scheduler = api;
})(this);
