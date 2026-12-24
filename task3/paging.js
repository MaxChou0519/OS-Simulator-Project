/* 頁面置換演算法：FIFO、LRU、Clock（Second Chance）、OPT
 * 每個 frame 固定位置，置換時直接取代該位置的頁面。
 */
(function (root) {
  function simulate(refs, nFrames, algo) {
    const slots = Array.from({ length: nFrames }, () => ({ page: null, loaded: -1, used: -1, ref: 0 }));
    let hand = 0, hits = 0, faults = 0;
    const steps = [];

    refs.forEach((pg, t) => {
      let idx = slots.findIndex(s => s.page === pg);
      const hit = idx >= 0;
      let victim = null, reason;

      if (hit) {
        hits++;
        slots[idx].used = t;
        slots[idx].ref = 1;
        reason = `頁面 ${pg} 已在 Frame ${idx} → Page Hit` + (algo === 'CLOCK' ? '，reference bit 設為 1' : algo === 'LRU' ? '，更新為「最近使用」' : '');
      } else {
        faults++;
        const empty = slots.findIndex(s => s.page === null);
        if (empty >= 0) {
          idx = empty;
          reason = `頁面 ${pg} 不在記憶體 → Page Fault，放入空的 Frame ${idx}`;
          if (algo === 'CLOCK') hand = (idx + 1) % nFrames;
        } else {
          if (algo === 'FIFO') {
            idx = argmin(slots, s => s.loaded);
            reason = `Page Fault。Frame 中最早載入的是頁面 ${slots[idx].page}（第 ${slots[idx].loaded + 1} 次存取載入），FIFO 將它換出`;
          } else if (algo === 'LRU') {
            idx = argmin(slots, s => s.used);
            reason = `Page Fault。頁面 ${slots[idx].page} 最久沒被使用（上次在第 ${slots[idx].used + 1} 次存取），LRU 將它換出`;
          } else if (algo === 'CLOCK') {
            const cleared = [];
            while (slots[hand].ref === 1) {
              slots[hand].ref = 0;
              cleared.push(`頁 ${slots[hand].page}`);
              hand = (hand + 1) % nFrames;
            }
            idx = hand;
            hand = (hand + 1) % nFrames;
            reason = `Page Fault。指針` + (cleared.length ? `掃過 ${cleared.join('、')}（R=1 → 給第二次機會，清為 0），` : '') +
              `停在 Frame ${idx}（頁 ${slots[idx].page}，R=0），將它換出`;
          } else if (algo === 'OPT') {
            let best = -1, bestDist = -1;
            slots.forEach((s, k) => {
              const nxt = refs.indexOf(s.page, t + 1);
              const dist = nxt === -1 ? Infinity : nxt;
              if (dist > bestDist) { bestDist = dist; best = k; }
            });
            idx = best;
            reason = bestDist === Infinity
              ? `Page Fault。頁面 ${slots[idx].page} 之後不會再被存取，OPT 將它換出`
              : `Page Fault。頁面 ${slots[idx].page} 下一次使用最晚（第 ${bestDist + 1} 次存取），OPT 將它換出`;
          }
          victim = slots[idx].page;
        }
        slots[idx] = { page: pg, loaded: t, used: t, ref: 1 };
      }

      steps.push({
        t, page: pg, hit, frameIdx: idx, victim, reason, hand,
        frames: slots.map(s => s.page),
        refBits: slots.map(s => s.ref),
        hits, faults,
      });
    });
    return { steps, hits, faults };
  }

  function argmin(arr, key) {
    let best = 0;
    arr.forEach((x, i) => { if (key(x) < key(arr[best])) best = i; });
    return best;
  }

  const api = { simulate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Paging = api;
})(this);
