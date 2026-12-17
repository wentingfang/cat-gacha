/* ============================================================
 * 猫猫召唤 · UI 层
 * ============================================================ */
(function () {
  'use strict';
  const E = window.CatGachaEngine;
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ---------- 存档（移动端兼容：localStorage 不可用时降级内存） ----------
  let storageOk = true;
  function memoryStore() {
    const mem = {};
    return {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null),
      setItem: (k, v) => { mem[k] = String(v); },
      removeItem: (k) => { delete mem[k]; },
    };
  }
  let store = null;
  try {
    store = window.localStorage;
    store.setItem('__catgacha_probe__', '1');
    store.removeItem('__catgacha_probe__');
  } catch (e) {
    store = memoryStore();
    storageOk = false;
  }
  let load;
  let state;
  try {
    load = E.loadSave(store);
    state = load.state;
    if (load.storageOk === false) storageOk = false;
  } catch (e2) {
    store = memoryStore();
    storageOk = false;
    load = E.loadSave(store);
    state = load.state;
  }

  let busy = false;          // 抽卡动画锁
  let lastPetTs = 0;
  const artCache = {};       // id -> 'img' | 'emoji'

  // 分享版支持内嵌图片：window.CAT_ART_OVERRIDE = { catId: 'data:...' }
  function artSrc(cat) {
    if (window.CAT_ART_OVERRIDE && window.CAT_ART_OVERRIDE[cat.id]) {
      return window.CAT_ART_OVERRIDE[cat.id];
    }
    return cat.art;
  }

  // ---------- 音效（WebAudio 合成，零资源文件） ----------
  const SFX = (function () {
    let ctx = null;
    let enabled = true;
    try { enabled = localStorage.getItem('cat-gacha-sound') !== '0'; } catch (e) {}
    function ensure() {
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
        }
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
        return ctx;
      } catch (e) { ctx = null; return null; }
    }
    function tone(freq, dur, type, vol, delay) {
      try {
        const c = ensure();
        if (!c || !enabled) return;
        const t0 = c.currentTime + (delay || 0);
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t0); o.stop(t0 + dur + 0.05);
      } catch (e) { /* 音效失败不影响游戏 */ }
    }
    return {
      get enabled() { return enabled; },
      setEnabled(v) {
        enabled = v;
        try { localStorage.setItem('cat-gacha-sound', v ? '1' : '0'); } catch (e) {}
      },
      click() { tone(700, 0.06, 'triangle', 0.08); },
      coin() { tone(880, 0.07, 'triangle', 0.1); tone(1320, 0.09, 'triangle', 0.1, 0.06); },
      pet() { tone(500, 0.1, 'sine', 0.1); tone(750, 0.12, 'sine', 0.09, 0.08); },
      newCat() { tone(660, 0.09, 'triangle', 0.1); tone(990, 0.14, 'triangle', 0.1, 0.08); },
      claim() { tone(784, 0.08, 'triangle', 0.1); tone(1046, 0.12, 'triangle', 0.1, 0.07); tone(1318, 0.16, 'triangle', 0.1, 0.14); },
      reveal(rarity) {
        const tiers = { N: [440], R: [587], SR: [659, 830], SSR: [587, 740, 880], UR: [523, 659, 784, 1046, 1318] };
        const notes = tiers[rarity] || [440];
        notes.forEach((f, i) => tone(f, 0.14, 'triangle', 0.12, i * 0.07));
      },
    };
  })();

  // ---------- 工具 ----------
  function artHtml2(cat) {
    const cached = artCache[cat.id];
    if (cached === 'emoji') return `<span class="em">${cat.emoji}</span>`;
    if (cached === 'img') return `<img src="${artSrc(cat)}" data-artid="${cat.id}" alt="${cat.name}" loading="lazy">`;
    return `<img src="${artSrc(cat)}" data-artid="${cat.id}" alt="${cat.name}" loading="lazy" onerror="window.__catArtFail('${cat.id}')">`;
  }
  window.__catArtFail = function (id) {
    artCache[id] = 'emoji';
    $$(`img[data-artid="${id}"]`).forEach((img) => {
      const cat = E.CAT_BY_ID[id];
      const span = document.createElement('span');
      span.className = 'em';
      span.textContent = cat.emoji;
      img.replaceWith(span);
    });
  };

  function toast(msg, cls) {
    const el = document.createElement('div');
    el.className = 'toast' + (cls ? ' ' + cls : '');
    el.textContent = msg;
    $('.toasts').appendChild(el);
    setTimeout(() => el.remove(), 2400);
  }

  function save() {
    if (!storageOk) return;
    E.persist(store, state);
  }

  function fmtTime(ts) {
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function rarityColor(r) {
    return { N: '#b9b0c8', R: '#8fc9ff', SR: '#c9a2ff', SSR: '#ffcf6b', UR: '#ff9ac7' }[r];
  }

  // ---------- 资源栏 ----------
  function renderResources() {
    $('#res-food').textContent = state.food.toLocaleString();
    $('#res-ticket').textContent = state.tickets;
    $('#res-yarn').textContent = state.yarn;
  }
  function bump(sel) {
    const el = $(sel);
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }

  // ---------- 抽卡台 ----------
  function renderPity() {
    const { srSince, ssrSince, urSince } = state.pity;
    const w = (v, max) => Math.min(100, (v / max) * 100);
    $('#p-sr .fill').style.width = w(srSince, E.PITY.SR) + '%';
    $('#p-ssr .fill').style.width = w(ssrSince, E.PITY.SSR) + '%';
    $('#p-ur .fill').style.width = w(urSince, E.PITY.UR) + '%';
    $('#p-sr-n').textContent = `${srSince} / ${E.PITY.SR}`;
    $('#p-ssr-n').textContent = `${ssrSince} / ${E.PITY.SSR}`;
    $('#p-ur-n').textContent = `${urSince} / ${E.PITY.UR}`;
  }

  function highestOwned() {
    const order = { UR: 5, SSR: 4, SR: 3, R: 2, N: 1 };
    let best = null;
    for (const id in state.owned) {
      const c = E.CAT_BY_ID[id];
      if (!c) continue;
      if (!best || order[c.rarity] > order[best.rarity]) best = c;
    }
    return best || E.CAT_BY_ID.ragdoll;
  }

  function renderSummon() {
    renderPity();
    $('#btn-single').disabled = busy || !E.canAfford(state, 'single');
    $('#btn-ten').disabled = busy || !E.canAfford(state, 'ten');
    const mascot = Object.keys(state.ownedAt).length ? highestOwned() : E.CAT_BY_ID.ragdoll;
    const gate = $('#gate-cat');
    if (artCache[mascot.id] === 'emoji') {
      gate.innerHTML = `<span style="font-size:96px">${mascot.emoji}</span>`;
    } else {
      gate.innerHTML = `<img src="${artSrc(mascot)}" alt="" onerror="this.outerHTML='<span style=&quot;font-size:96px&quot;>${mascot.emoji}</span>'">`;
    }
  }

  function doSummon(type) {
    if (busy) return;
    if (!E.canAfford(state, type)) {
      toast('猫粮或召唤券不够啦，去撸猫/签到赚一点吧', 'warn');
      return;
    }
    if (!E.payFor(state, type)) return;
    busy = true;
    E.bumpTasks(state, 'pull');
    SFX.click();
    renderSummon();
    renderResources();

    const results = type === 'ten' ? E.rollTen(state) : [E.rollOnce(state)];
    const box = $('#result-box');
    box.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'result-grid';
    box.appendChild(grid);

    results.forEach((r, i) => {
      const card = document.createElement('div');
      card.className = 'rcard ' + r.rarity.toLowerCase();
      card.style.animationDelay = (i * 0.22) + 's';
      setTimeout(() => {
        SFX.reveal(r.rarity);
        if (r.isNew) setTimeout(() => SFX.newCat(), 250);
      }, i * 220 + 120);
      const inner = artCache[r.cat.id] === 'emoji'
        ? `<div class="artbox"><span class="emoji-fallback">${r.cat.emoji}</span></div>`
        : `<div class="artbox"><img src="${artSrc(r.cat)}" alt="${r.cat.name}" onerror="this.outerHTML='<span class=&quot;emoji-fallback&quot;>${r.cat.emoji}</span>'"></div>`;
      const mark = r.isNew
        ? `<div class="cnew">NEW！</div>`
        : `<div class="cdup">分解 🧶+${E.DECOMPOSE[r.rarity]}</div>`;
      card.innerHTML = `
        <div class="tag">${r.rarity}</div>
        ${inner}
        <div class="cname">${r.cat.name}</div>
        ${mark}`;
      grid.appendChild(card);
    });

    renderPity();
    renderResources();
    renderAlbum();
    renderDen();
    renderLog();

    save();

    const srPlus = results.filter(r => ['SR', 'SSR', 'UR'].includes(r.rarity));
    setTimeout(() => {
      busy = false;
      renderSummon();
      if (srPlus.length) {
        const best = srPlus.sort((a, b) =>
          ['SR', 'SSR', 'UR'].indexOf(b.rarity) - ['SR', 'SSR', 'UR'].indexOf(a.rarity))[0];
        if (best.rarity === 'UR') toast(`🌈 神话降临！${best.cat.name}！`, 'gold');
        else if (best.rarity === 'SSR') toast(`✨ 传说登场！${best.cat.name}！`, 'gold');
      }
      const newCount = results.filter(r => r.isNew).length;
      if (newCount) toast(`🆕 图鉴 +${newCount} 只新猫！`);
    }, results.length * 220 + 300);
  }

  // ---------- 图鉴 ----------
  function renderAlbum() {
    const ownedCount = E.ownedCount(state);
    $('#alb-prog').innerHTML = `${ownedCount} / ${E.CATS.length} <span>· 收集度 ${Math.round(ownedCount / E.CATS.length * 100)}%</span>`;
    $('#alb-title').textContent = state.title || '';
    const grid = $('#alb-grid');
    grid.innerHTML = E.CATS.map((cat) => {
      const owned = !!state.owned[cat.id];
      return `<div class="cell ${owned ? 'owned' : 'miss'}" data-id="${cat.id}">
        <span class="dot ${cat.rarity.toLowerCase()}"></span>
        <div class="artbox">${artHtml2(cat)}</div>
        <div class="t">${cat.rarity}</div>${cat.name}
      </div>`;
    }).join('');
    grid.querySelectorAll('.cell').forEach((el) => {
      el.addEventListener('click', () => openCatModal(el.dataset.id));
    });
    const pend = E.pendingMilestones(state);
    const chip = $('#alb-milestone');
    if (pend.length) {
      chip.style.display = '';
      chip.textContent = `🎁 里程碑奖励 ×${pend.length}`;
    } else {
      chip.style.display = 'none';
    }
  }

  function claimMilestones() {
    const pend = E.pendingMilestones(state);
    if (!pend.length) return;
    let msg = [];
    pend.forEach((m) => {
      const r = E.claimMilestone(state, m.at);
      if (r) {
        const parts = [];
        if (r.food) parts.push(`🍣${r.food}`);
        if (r.tickets) parts.push(`🎫${r.tickets}`);
        if (r.yarn) parts.push(`🧶${r.yarn}`);
        if (r.title) parts.push(`称号「${r.title}」`);
        msg.push(`图鉴${r.at}只：${parts.join(' + ')}`);
      }
    });
    toast(msg.join('；'), 'gold');
    SFX.claim();
    renderResources();
    renderAlbum();
    save();
  }

  function openCatModal(id) {
    const cat = E.CAT_BY_ID[id];
    const owned = !!state.owned[id];
    const modal = $('#modal');
    const inner = artCache[id] === 'emoji'
      ? `<div class="em">${cat.emoji}</div>`
      : `<img src="${artSrc(cat)}" alt="${cat.name}" onerror="this.outerHTML='<div class=&quot;em&quot;>${cat.emoji}</div>'">`;
    modal.innerHTML = `
      <button class="close">✕</button>
      <h3>${owned ? cat.emoji : '❔'} ${cat.name} <span class="tag" style="display:inline-block;font-size:11px;color:#fff;background:${rarityColor(cat.rarity)};border:2px solid #fff;border-radius:999px;padding:1px 9px">${cat.rarity}</span></h3>
      <div class="big-art">${inner}</div>
      <div class="quote">“${cat.quote}”</div>
      ${owned
        ? `<div class="quote">已拥有 ×${state.owned[id]} · 首次获得 ${fmtTime(state.ownedAt[id] || 0)}</div>`
        : `<div class="quote">尚未拥有，继续召唤吧！</div>`}
    `;
    modal.querySelector('.close').addEventListener('click', () => $('#overlay').classList.remove('show'));
    $('#overlay').classList.add('show');
  }

  // ---------- 成就 ----------
  function renderAchievements() {
    const list = $('#ach-list');
    if (!list) return;
    const claimed = state.achievementsClaimed || [];
    list.innerHTML = E.ACHIEVEMENTS.map((a) => {
      const done = claimed.indexOf(a.id) !== -1;
      const ready = !done && a.check(state);
      const rewards = [];
      if (a.reward.food) rewards.push(`🍣${a.reward.food}`);
      if (a.reward.tickets) rewards.push(`🎫${a.reward.tickets}`);
      if (a.reward.yarn) rewards.push(`🧶${a.reward.yarn}`);
      const icons = { first_pull: '✨', own_5: '🐾', own_15: '🐾', own_25: '🐾', pull_100: '🎰',
        pull_500: '🎰', own_ur: '🌈', own_ssr_all: '💫', own_all: '👑', yarn_1000: '🧶' };
      return `<div class="ach ${ready ? '' : (done ? '' : 'locked')}">
        <div class="aicon">${icons[a.id] || '🏆'}</div>
        <div class="ainfo"><div class="aname">${a.name}</div><div class="adesc">${a.desc}</div></div>
        <div class="arew">${rewards.join(' + ')}</div>
        ${done ? '<div class="adone">已领取 ✅</div>'
          : `<button class="btn ${ready ? 'mint' : 'ghost'} claim-ach" data-id="${a.id}" ${ready ? '' : 'disabled'}>领取</button>`}
      </div>`;
    }).join('');
    list.querySelectorAll('.claim-ach').forEach((b) => {
      b.addEventListener('click', () => {
        const r = E.claimAchievement(state, b.dataset.id);
        if (r.ok) {
          toast(`🏆 成就达成：${r.achievement.name}！`, 'gold');
          SFX.claim();
          renderResources();
          renderAchievements();
          save();
        }
      });
    });
  }

  // ---------- 商店 ----------
  function renderShop() {
    $('#shop-grid').innerHTML = `
      <div class="item"><span class="e">🐈</span><div class="n">自选 R 猫</div><button class="btn gold pick-r">🧶 60</button></div>
      <div class="item"><span class="e">🐈‍⬛</span><div class="n">自选 SR 猫</div><button class="btn gold pick-sr">🧶 200</button></div>
      <div class="item"><span class="e">🎫</span><div class="n">召唤券</div><button class="btn gold buy-ticket">🧶 50</button></div>
      <div class="item"><span class="e">🍣</span><div class="n">猫粮 ×500</div><button class="btn gold buy-food">🧶 30</button></div>
    `;
    $('#shop-grid').querySelector('.pick-r').addEventListener('click', () => openPick('R'));
    $('#shop-grid').querySelector('.pick-sr').addEventListener('click', () => openPick('SR'));
    $('#shop-grid').querySelector('.buy-ticket').addEventListener('click', () => buyItem('ticket'));
    $('#shop-grid').querySelector('.buy-food').addEventListener('click', () => buyItem('food500'));
  }

  function buyItem(key) {
    const r = E.shopBuy(state, key);
    if (!r.ok) { toast('毛线球不够啦', 'warn'); return; }
    if (key === 'ticket') toast('🎫 召唤券 +1');
    else toast('🍣 猫粮 +500');
    renderResources();
    save();
  }

  function openPick(rarity) {
    const r = E.shopPick(state, rarity);
    const modal = $('#modal');
    if (!r.ok) {
      toast(r.reason === 'yarn' ? '毛线球不够啦' : `图鉴里的 ${rarity} 猫已集齐`, 'warn');
      return;
    }
    modal.innerHTML = `
      <button class="close">✕</button>
      <h3>自选 ${rarity} 猫 <span class="tiny" style="font-size:12px;color:#b39a8c">消耗 🧶 ${r.item.yarn}</span></h3>
      <div class="pick-grid">
        ${r.unowned.map((c) => `<div class="pick" data-id="${c.id}">
          ${artCache[c.id] === 'emoji'
            ? `<span class="em">${c.emoji}</span>`
            : `<img src="${artSrc(c)}" alt="${c.name}" onerror="this.outerHTML='<span class=&quot;em&quot;>${c.emoji}</span>'">`}
          <div class="pn">${c.name}</div>
        </div>`).join('')}
      </div>
    `;
    modal.querySelector('.close').addEventListener('click', () => $('#overlay').classList.remove('show'));
    modal.querySelectorAll('.pick').forEach((el) => {
      el.addEventListener('click', () => {
        const res = E.shopBuyPick(state, rarity, el.dataset.id);
        if (res.ok) {
          toast(`🎉 抱走了 ${res.cat.name}！`, 'gold');
          renderResources();
          renderAlbum();
          renderDen();
          $('#overlay').classList.remove('show');
          save();
        }
      });
    });
    $('#overlay').classList.add('show');
  }

  // ---------- 限时商店（免费随机礼包） ----------
  let dealTimer = null;
  let lastDealKey = '';

  function renderDeals(force) {
    const info = E.refreshShop(state);
    const key = info.window + '|' + state.shop.deals.join(',') + '|' + JSON.stringify(state.shop.bought);
    const sec = Math.floor(info.msLeft / 1000);
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    $('#deal-countdown').textContent = `${mm}:${ss}`;
    $('#btn-deal-refresh').textContent = '立即刷新';
    if (force || key !== lastDealKey) {
      lastDealKey = key;
      const grid = $('#deal-grid');
      grid.innerHTML = state.shop.deals.map((id) => {
        const d = E.DEAL_POOL.find((x) => x.id === id);
        const gift = state.shop.gifts[id] || {};
        const sold = !!state.shop.bought[id];
        const parts = [];
        if (gift.food) parts.push(`🍣${gift.food}`);
        if (gift.tickets) parts.push(`🎫${gift.tickets}`);
        if (gift.yarn) parts.push(`🧶${gift.yarn}`);
        return `<div class="deal ${sold ? 'sold' : ''}">
          ${sold ? '<span class="dribbon">已领取</span>' : '<span class="dribbon">免费</span>'}
          <div style="font-size:26px">${d.icon}</div>
          <div class="dn">${d.label}</div>
          <button class="btn gold collect-deal" data-id="${d.id}" ${sold ? 'disabled' : ''} style="padding:6px 14px;font-size:13px">领取</button>
          <span class="dnote">${parts.join(' + ')}</span>
        </div>`;
      }).join('');
      grid.querySelectorAll('.collect-deal').forEach((b) => {
        b.addEventListener('click', () => {
          const r = E.collectDeal(state, b.dataset.id);
          if (!r.ok) { toast('这个礼包已经领过啦', 'warn'); return; }
          const parts = [];
          if (r.gift.food) parts.push(`🍣${r.gift.food}`);
          if (r.gift.tickets) parts.push(`🎫${r.gift.tickets}`);
          if (r.gift.yarn) parts.push(`🧶${r.gift.yarn}`);
          toast(`🎁 ${r.deal.label}：${parts.join(' + ')}`, 'gold');
          SFX.coin();
          renderResources();
          renderDeals(true);
          save();
        });
      });
    }
  }

  // ---------- 猫窝 ----------
  function renderDen() {
    const order = { UR: 5, SSR: 4, SR: 3, R: 2, N: 1 };
    const owned = Object.keys(state.owned)
      .map((id) => E.CAT_BY_ID[id])
      .filter(Boolean)
      .sort((a, b) => order[b.rarity] - order[a.rarity] || a.id.localeCompare(b.id))
      .slice(0, 5);
    const den = $('#den-cats');
    if (!owned.length) {
      den.innerHTML = '<div class="empty">还没有猫猫哦，先去召唤吧 ✨</div>';
      return;
    }
    den.innerHTML = owned.map((c) => `
      <div class="cat" data-id="${c.id}" title="${c.name} (${c.rarity})">
        ${artCache[c.id] === 'emoji'
          ? `<span style="font-size:44px">${c.emoji}</span>`
          : `<img src="${artSrc(c)}" alt="${c.name}" onerror="this.outerHTML='<span style=&quot;font-size:44px&quot;>${c.emoji}</span>'">`}
      </div>`).join('');
    den.querySelectorAll('.cat').forEach((el) => {
      el.addEventListener('click', () => {
        const r = E.tryPet(state, lastPetTs);
        if (!r) { toast('猫咪还在享受，稍等一下～', 'warn'); return; }
        lastPetTs = r.ts;
        E.bumpTasks(state, 'pet');
        updateDailyBadge();
        SFX.pet();
        const gain = document.createElement('div');
        gain.className = 'gain';
        gain.textContent = `+${r.gain} 🍣`;
        el.appendChild(gain);
        setTimeout(() => gain.remove(), 900);
        renderResources();
        bump('#res-food');
        save();
      });
    });
  }

  // ---------- 猫粮工坊 ----------
  function renderWorkshop() {
    const box = $('#workshop-box');
    const s = E.workshopStash(state);
    if (s.rate <= 0) {
      box.innerHTML = `<div class="wicon">🏭</div><div class="winfo"><div class="wempty">还没有猫猫上班哦，先去召唤吧 ✨（猫窝前 5 只猫参与产粮，稀有度越高产得越快）</div></div>`;
      return;
    }
    const capH = Math.round(E.WORKSHOP.capMs / 3600000);
    const pct = Math.min(100, 100 - (s.msLeft / E.WORKSHOP.capMs) * 100);
    box.innerHTML = `
      <div class="wicon">🍚</div>
      <div class="winfo">
        <div class="wline">攒了 <b>${s.amount}</b> 🍣 · 产率 <b>${s.rate}</b>/小时</div>
        <div class="wbar"><div class="wfill" style="width:${pct}%"></div></div>
        <div class="wline" style="margin-top:6px;font-size:12px">满仓上限 ${capH} 小时</div>
      </div>
      <button class="btn mint" id="btn-collect" ${s.amount > 0 ? '' : 'disabled'} style="padding:12px 24px">一键收菜</button>`;
    const btn = $('#btn-collect');
    if (btn) btn.addEventListener('click', () => {
      const c = E.collectWorkshop(state);
      if (c.amount > 0) {
        toast(`🍚 工坊收获 ${c.amount} 猫粮！`, 'gold');
        SFX.coin();
        renderResources();
        renderWorkshop();
        save();
      }
    });
  }

  // ---------- 逗猫棒小游戏 ----------
  let gameActive = false;
  let gameTimers = [];

  function renderMinigameEntry() {
    const left = E.minigamePlaysLeft(state);
    $('#minigame-entry').innerHTML = `
      <div class="mleft">今日剩余次数：<b>${left}</b> / ${E.MINIGAME.dailyPlays} · 20 秒内疯狂点猫猫</div>
      <button class="btn gold" id="btn-minigame" ${left <= 0 ? 'disabled' : ''} style="padding:12px 26px">开始挑战 🎣</button>`;
    const btn = $('#btn-minigame');
    if (btn) btn.addEventListener('click', startMinigame);
  }

  function gameCats() {
    const order = { UR: 5, SSR: 4, SR: 3, R: 2, N: 1 };
    return Object.keys(state.owned).map((id) => E.CAT_BY_ID[id]).filter(Boolean)
      .sort((a, b) => order[b.rarity] - order[a.rarity]).slice(0, 5);
  }

  function startMinigame() {
    const r = E.startMinigame(state);
    if (!r.ok) { toast('今日次数用完啦，明天再来～', 'warn'); return; }
    gameActive = true;
    let score = 0;
    let left = E.MINIGAME.durationSec;
    const cats = gameCats();
    const area = $('#game-area');
    area.innerHTML = '';
    $('#game-score').textContent = '0';
    $('#game-timer').textContent = left + 's';
    $('#game-overlay').classList.add('show');

    const spawn = () => {
      if (!gameActive) return;
      const aw = area.clientWidth, ah = area.clientHeight;
      const size = 96;
      const x = 20 + Math.random() * Math.max(1, aw - size - 40);
      const y = 20 + Math.random() * Math.max(1, ah - size - 40);
      const cat = document.createElement('div');
      cat.className = 'game-cat';
      cat.style.left = x + 'px';
      cat.style.top = y + 'px';
      const use = cats[Math.floor(Math.random() * Math.max(1, cats.length))];
      if (use && artCache[use.id] !== 'emoji') {
        cat.innerHTML = `<img src="${artSrc(use)}" alt="" onerror="this.outerHTML='<span>${use.emoji}</span>'">`;
      } else {
        cat.innerHTML = `<span>${use ? use.emoji : '🐱'}</span>`;
      }
      cat.addEventListener('click', () => {
        if (!gameActive) return;
        score++;
        SFX.pet();
        $('#game-score').textContent = String(score);
        const f = document.createElement('div');
        f.className = 'game-float';
        f.style.left = cat.style.left;
        f.style.top = cat.style.top;
        f.textContent = '+1 🍣';
        area.appendChild(f);
        setTimeout(() => f.remove(), 800);
        cat.remove();
        spawn();
      });
      area.appendChild(cat);
      setTimeout(() => { if (gameActive && cat.parentNode) { cat.remove(); spawn(); } }, 2200);
    };

    const tick = () => {
      left--;
      $('#game-timer').textContent = left + 's';
      if (left <= 0) endMinigame(score);
    };

    gameTimers = [setInterval(spawn, 700), setInterval(tick, 1000)];
    spawn();

    function endMinigame(s) {
      gameActive = false;
      gameTimers.forEach(clearInterval);
      gameTimers = [];
      const res = E.settleMinigame(state, s);
      $('#game-overlay').classList.remove('show');
      toast(`🎣 命中 ${res.hits} 次，猫粮 +${res.gain}！`, 'gold');
      renderResources();
      renderMinigameEntry();
      save();
    }
  }

  // ---------- 签到 ----------
  function renderSignin() {
    const todayIdx = E.signinClaimedToday(state) ? -1 : (state.signin.lastDate === '' ? 1 : (state.signin.cycleDay % 7) + 1);
    const box = $('#signin-days');
    box.innerHTML = E.SIGNIN_REWARDS.map((r, i) => {
      const day = i + 1;
      const isDone = (state.signin.lastDate !== '') && (day < todayIdx || todayIdx === -1);
      const isToday = day === todayIdx;
      const label = r.food ? `🍣${r.food}` : r.tickets ? `🎫${r.tickets}` : `🧶${r.yarn}`;
      return `<div class="day ${isDone ? 'done' : ''} ${isToday ? 'today' : ''}"><b>${label}</b>第${day}天</div>`;
    }).join('');
    const btn = $('#btn-signin');
    if (E.signinClaimedToday(state)) {
      btn.disabled = true;
      btn.textContent = '今日已签到 ✅';
    } else {
      btn.disabled = false;
      btn.textContent = '签到领取 🎁';
    }
  }

  function doSignin() {
    if (E.signinClaimedToday(state)) return;
    const r = E.trySignIn(state);
    if (!r) return;
    const parts = [];
    if (r.reward.food) parts.push(`🍣${r.reward.food}`);
    if (r.reward.tickets) parts.push(`🎫${r.reward.tickets}`);
    if (r.reward.yarn) parts.push(`🧶${r.reward.yarn}`);
    toast(`第${r.day}天签到：${parts.join(' + ')}`, 'gold');
    SFX.claim();
    renderResources();
    renderSignin();
    updateDailyBadge();
    save();
  }

  // ---------- 每日任务 ----------
  function updateDailyBadge() {
    const need = !E.signinClaimedToday(state)
      || E.DAILY_TASKS.some((t) => {
        const done = !!state.tasks.claimed[t.id];
        return !done && E.taskProgress(state, t.id) >= t.target;
      });
    $('#nav-daily').style.display = need ? '' : 'none';
  }

  function renderTasks() {
    const list = $('#task-list');
    list.innerHTML = E.DAILY_TASKS.map((t) => {
      const prog = Math.min(E.taskProgress(state, t.id), t.target);
      const claimed = !!state.tasks.claimed[t.id];
      const ready = !claimed && prog >= t.target;
      const rewards = [];
      if (t.reward.food) rewards.push(`🍣${t.reward.food}`);
      if (t.reward.tickets) rewards.push(`🎫${t.reward.tickets}`);
      if (t.reward.yarn) rewards.push(`🧶${t.reward.yarn}`);
      return `<div class="task">
        <div class="ticon">${t.id === 'signin' ? '🗓️' : t.id === 'pull' ? '✨' : '🖐️'}</div>
        <div class="tinfo">
          <div class="tname">${t.desc}</div>
          <div class="tprog">进度 <b>${prog}</b> / ${t.target}</div>
        </div>
        <div class="tbar"><div class="tfill" style="width:${(prog / t.target) * 100}%"></div></div>
        <div class="trew">${rewards.join(' + ')}</div>
        ${claimed
          ? '<div class="tdone">已领取 ✅</div>'
          : `<button class="btn ${ready ? 'mint' : 'ghost'} claim-task" data-id="${t.id}" ${ready ? '' : 'disabled'}>领取</button>`}
      </div>`;
    }).join('');
    list.querySelectorAll('.claim-task').forEach((b) => {
      b.addEventListener('click', () => {
        const r = E.claimTask(state, b.dataset.id);
        if (r.ok) {
          toast(`📋 任务完成：${r.task.reward.food ? '🍣' + r.task.reward.food : ''}${r.task.reward.tickets ? ' 🎫' + r.task.reward.tickets : ''}${r.task.reward.yarn ? ' 🧶' + r.task.reward.yarn : ''}`, 'gold');
          SFX.claim();
          renderResources();
          renderTasks();
          updateDailyBadge();
          save();
        }
      });
    });
  }

  // ---------- 记录（按等级分类） ----------
  let logFilter = 'all';

  function renderLog() {
    const list = $('#log-list');
    const counts = { all: state.pullLog.length, N: 0, R: 0, SR: 0, SSR: 0, UR: 0 };
    state.pullLog.forEach((l) => { counts[l.rarity]++; });
    const names = { N: '普通', R: '稀有', SR: '超稀有', SSR: '传说', UR: '神话' };
    const chips = ['all', 'N', 'R', 'SR', 'SSR', 'UR'].map((r) => {
      const label = r === 'all' ? '全部' : r;
      return `<button class="log-chip ${logFilter === r ? 'on' : ''}" data-f="${r}">${label}${r === 'all' ? '' : '·' + names[r]} <b>${counts[r]}</b></button>`;
    }).join('');
    list.innerHTML = `<div class="log-chips">${chips}</div><div class="log-items" id="log-items"></div>`;
    list.querySelectorAll('.log-chip').forEach((c) => {
      c.addEventListener('click', () => {
        logFilter = c.dataset.f;
        renderLog();
      });
    });
    const items = $('#log-items');
    const shown = logFilter === 'all' ? state.pullLog : state.pullLog.filter((l) => l.rarity === logFilter);
    if (!shown.length) {
      items.innerHTML = '<div class="empty" style="color:#d4c0b3;padding:20px 0;text-align:center">该等级还没有记录</div>';
      return;
    }
    items.innerHTML = shown.map((l) => {
      const cat = E.CAT_BY_ID[l.id];
      return `<div class="log-item">
        <span class="rar ${l.rarity}">${l.rarity}</span>
        ${artCache[l.id] === 'emoji'
          ? `<span class="em">${cat.emoji}</span>`
          : `<img src="${artSrc(cat)}" alt="" onerror="this.outerHTML='<span class=&quot;em&quot;>${cat.emoji}</span>'">`}
        <span class="nm">${cat.name}</span>
        <span class="mark ${l.dup ? '' : 'new'}">${l.dup ? `分解 🧶+${E.DECOMPOSE[l.rarity]}` : 'NEW'}</span>
        <span class="mark">${fmtTime(l.time)}</span>
      </div>`;
    }).join('');
  }

  // ---------- 设置 ----------
  function renderSettings() {
    $('#set-stats').innerHTML = `
      <div class="row"><div><div class="lab">总抽数</div></div><div>${state.totalPulls}</div></div>
      <div class="row"><div><div class="lab">图鉴收集</div></div><div>${E.ownedCount(state)} / ${E.CATS.length}</div></div>
      <div class="row"><div><div class="lab">称号</div></div><div>${state.title || '暂无'}</div></div>
      <div class="row"><div><div class="lab">音效</div><div class="sub">抽卡/领奖/撸猫等提示音（合成音效，无文件加载）</div></div>
        <button class="btn ${SFX.enabled ? 'mint' : 'ghost'}" id="btn-sound">${SFX.enabled ? '🔊 音效已开启' : '🔇 音效已关闭'}</button></div>
      <div class="row"><div><div class="lab">存档状态</div><div class="sub">${storageOk ? '已启用本地存档' : '⚠ 浏览器不支持本地存储，进度不会保留'}</div></div></div>
      <div class="row"><div><div class="lab">重置存档</div><div class="sub">清空所有进度重新开始（不可恢复）</div></div>
        <button class="btn danger" id="btn-reset">重置存档</button></div>
    `;
    $('#btn-sound').addEventListener('click', () => {
      SFX.setEnabled(!SFX.enabled);
      if (SFX.enabled) SFX.click();
      renderSettings();
    });
    let confirmCount = 0;
    $('#btn-reset').addEventListener('click', () => {
      confirmCount++;
      if (confirmCount === 1) {
        $('#btn-reset').textContent = '再点一次确认！';
        setTimeout(() => { confirmCount = 0; $('#btn-reset').textContent = '重置存档'; }, 3000);
      } else {
        store.removeItem(E.SAVE_KEY);
        location.reload();
      }
    });
  }

  // ---------- 标签页 ----------
  function switchTab(name) {
    $$('nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
    $$('.tab-page').forEach((p) => p.classList.toggle('on', p.id === 'page-' + name));
    if (name === 'summon') renderSummon();
    if (name === 'album') { renderAlbum(); renderAchievements(); }
    if (name === 'shop') { renderShop(); renderDeals(); }
    if (name === 'den') { renderDen(); renderWorkshop(); renderMinigameEntry(); }
    if (name === 'signin') { renderSignin(); renderTasks(); }
    if (name === 'log') renderLog();
    if (name === 'settings') renderSettings();
  }

  // ---------- 错误兜底（手机上出问题能看见提示，方便反馈） ----------
  function showFatal(msg) {
    try {
      if (document.getElementById('fatal-banner')) return;
      const b = document.createElement('div');
      b.id = 'fatal-banner';
      b.className = 'banner';
      b.style.cssText = 'background:#fff2f2;color:#b04a4a;border-bottom:2px solid #ffc9c9;z-index:999;';
      b.textContent = '⚠️ ' + msg;
      document.body.appendChild(b);
    } catch (e) {}
  }
  window.addEventListener('error', function (ev) {
    showFatal('脚本出错：' + (ev.message || '未知') + '（可截图发给开发者）');
  });

  // ---------- 启动 ----------
  function boot() {
    try { bootMain(); } catch (e) { showFatal('启动出错：' + (e && e.message ? e.message : e)); }
  }

  function bootMain() {
    const deco = $('#deco');
    const items = ['💗', '✨', '🐾', '🧶', '⭐', '💮', '🍀', '💖'];
    deco.innerHTML = items.map((it, i) => {
      const size = 14 + Math.random() * 12;
      const dur = 6 + Math.random() * 6;
      const delay = Math.random() * 6;
      return `<i style="left:${(Math.random() * 98).toFixed(1)}%;top:${(Math.random() * 96).toFixed(1)}%;font-size:${size.toFixed(0)}px;animation-duration:${dur.toFixed(1)}s;animation-delay:${delay.toFixed(1)}s">${it}</i>`;
    }).join('');

    if (!storageOk) {
      const b = document.createElement('div');
      b.className = 'banner';
      b.textContent = '⚠️ 当前环境不支持本地存储，游戏进度将不会被保存';
      document.body.prepend(b);
    }

    $('#btn-single').addEventListener('click', () => doSummon('single'));
    $('#btn-ten').addEventListener('click', () => doSummon('ten'));
    $('#btn-signin').addEventListener('click', doSignin);
    $('#alb-milestone').addEventListener('click', claimMilestones);
    $('#btn-deal-refresh').addEventListener('click', () => {
      E.forceRefreshShop(state);
      toast('⏰ 已换一批新礼包！', 'gold');
      SFX.click();
      renderResources();
      renderDeals(true);
      save();
    });
    $('#overlay').addEventListener('click', (e) => {
      if (e.target.id === 'overlay') e.target.classList.remove('show');
    });
    $$('nav button').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));

    dealTimer = setInterval(() => {
      if ($('#page-shop').classList.contains('on')) renderDeals();
      if (Date.now() % 30000 < 1000) updateDailyBadge();
    }, 1000);

    updateDailyBadge();

    renderResources();
    renderSummon();
    renderAlbum();
    renderShop();
    renderDen();
    renderSignin();
    renderLog();

    const hashTab = location.hash.replace('#', '');
    switchTab(['summon', 'album', 'shop', 'den', 'signin', 'log', 'settings'].includes(hashTab) ? hashTab : 'summon');

    if (!E.signinClaimedToday(state)) {
      setTimeout(() => toast('📅 今日签到还没领哦', 'gold'), 800);
    }

    if (location.hash === '#autotest') {
      setTimeout(() => {
        try {
          doSummon('ten');
          window.__autotestRan = true;
        } catch (e) {
          window.__autotestError = String(e);
        }
      }, 400);
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
