/* ============================================================
 * 猫猫召唤 · 游戏引擎（纯逻辑，浏览器 + Node 双兼容 UMD）
 * 卡池 / 概率 / 保底 / 经济 / 签到 / 商店 / 存档
 * ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CatGachaEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- 卡池：34 只猫 ----------
  // art 为空时 UI 回退用 emoji
  var R = { N: 'N', R: 'R', SR: 'SR', SSR: 'SSR', UR: 'UR' };

  var CATS = [
    // ---- N 普通 (12) ----
    { id: 'orange_tabby', name: '橘猫·小胖',    rarity: 'N',   emoji: '🐱', art: 'cats/orange_tabby.jpg', quote: '十橘九胖，它是那个例外——最胖。' },
    { id: 'calico',       name: '三花·阿花',    rarity: 'N',   emoji: '🐱', art: 'cats/calico.jpg',       quote: '三色拼盘，花纹像打翻的调色盘。' },
    { id: 'black',        name: '黑猫·小墨',    rarity: 'N',   emoji: '🐈‍⬛', art: 'cats/black.jpg',        quote: '深夜隐身，只剩一双眼睛。' },
    { id: 'white',        name: '白猫·雪球',    rarity: 'N',   emoji: '🐱', art: 'cats/white.jpg',        quote: '白得像团雪，掉毛像下雪。' },
    { id: 'tabby_gray',   name: '狸花·大侠',    rarity: 'N',   emoji: '🐱', art: 'cats/tabby_gray.jpg',   quote: '行走江湖，侠肝义胆。' },
    { id: 'cow',          name: '奶牛猫·阿牛',  rarity: 'N',   emoji: '🐱', art: 'cats/cow.jpg',          quote: '黑白配，跑起来像斑马线。' },
    { id: 'tortie',       name: '玳瑁·毛毛',    rarity: 'N',   emoji: '🐱', art: 'cats/tortie.jpg',       quote: '配色随机，性格更随机。' },
    { id: 'cream',        name: '奶油·奶茶',    rarity: 'N',   emoji: '🐱', art: 'cats/cream.jpg',        quote: '色号奶茶，糖分超标。' },
    { id: 'gray',         name: '灰猫·小灰',    rarity: 'N',   emoji: '🐱', art: 'cats/gray.jpg',         quote: '存在感低调，呼噜声不低调。' },
    { id: 'brown',        name: '棕猫·咖啡',    rarity: 'N',   emoji: '🐱', art: 'cats/brown.jpg',        quote: '每天睡 20 小时，另外 4 小时想睡。' },
    { id: 'silver',       name: '银灰·雾雾',    rarity: 'N',   emoji: '🐱', art: 'cats/silver.jpg',       quote: '毛色像清晨的雾。' },
    { id: 'socks',        name: '白手套·袜袜',  rarity: 'N',   emoji: '🐱', art: 'cats/socks.jpg',        quote: '天生穿袜，从不脱鞋。' },
    // ---- R 稀有 (10) ----
    { id: 'ragdoll',      name: '布偶·云朵',    rarity: 'R',   emoji: '🐈', art: 'cats/ragdoll.jpg',      quote: '温柔似云，掉毛似雪。' },
    { id: 'british',      name: '英短·圆圆',    rarity: 'R',   emoji: '🐈', art: 'cats/british.jpg',      quote: '脸圆得像满月。' },
    { id: 'siamese',      name: '暹罗·挖煤工',  rarity: 'R',   emoji: '🐈', art: 'cats/siamese.jpg',      quote: '脸黑心不黑，嗓门特别大。' },
    { id: 'amshorthair',  name: '美短·星星',    rarity: 'R',   emoji: '🐈', art: 'cats/amshorthair.jpg',  quote: '条纹像星空。' },
    { id: 'garfield',     name: '加菲·扁扁',    rarity: 'R',   emoji: '🐈', art: 'cats/garfield.jpg',     quote: '脸扁但心不扁。' },
    { id: 'persian',      name: '波斯·团团',    rarity: 'R',   emoji: '🐈', art: 'cats/persian.jpg',      quote: '毛比棉花糖还软。' },
    { id: 'maine',        name: '缅因·巨巨',    rarity: 'R',   emoji: '🐈', art: 'cats/maine.jpg',        quote: '猫中巨人，温柔巨物。' },
    { id: 'sphynx',       name: '无毛·斯芬克斯', rarity: 'R',  emoji: '🐈', art: 'cats/sphynx.jpg',       quote: '无毛但保暖内衣不少。' },
    { id: 'curl',         name: '卷耳·卷卷',    rarity: 'R',   emoji: '🐈', art: 'cats/curl.jpg',         quote: '耳朵卷成小羊角。' },
    { id: 'munchkin',     name: '矮脚·短短',    rarity: 'R',   emoji: '🐈', art: 'cats/munchkin.jpg',     quote: '腿短但跑得快（自称）。' },
    // ---- SR 超稀有 (6) ----
    { id: 'golden_shade', name: '金渐层·金条',  rarity: 'SR',  emoji: '🐈‍⬛', art: 'cats/golden_shade.jpg', quote: '行走的金条，只吃最贵的罐头。' },
    { id: 'silver_shade', name: '银渐层·银锭',  rarity: 'SR',  emoji: '🐈‍⬛', art: 'cats/silver_shade.jpg', quote: '移动的银锭，掉毛如撒钱。' },
    { id: 'devon',        name: '德文卷毛·泡面', rarity: 'SR',  emoji: '🐈', art: 'cats/devon.jpg',        quote: '卷毛像泡面，性格更卷。' },
    { id: 'oriental',     name: '东方短毛·精灵', rarity: 'SR', emoji: '🐈', art: 'cats/oriental.jpg',     quote: '大耳精灵，耳朵听八方。' },
    { id: 'norwegian',    name: '挪威森林·松果', rarity: 'SR',  emoji: '🐈', art: 'cats/norwegian.jpg',    quote: '森林之王，最爱羽绒被。' },
    { id: 'russian_blue', name: '俄蓝·蓝宝石',  rarity: 'SR',  emoji: '🐈', art: 'cats/russian_blue.jpg',  quote: '灰蓝色的宝石，价格不菲。' },
    // ---- SSR 传说 (4) ----
    { id: 'bengal',       name: '豹猫·猎影',    rarity: 'SSR', emoji: '🐆', art: 'cats/bengal.jpg',       quote: '家养小猎豹，盯上了你的逗猫棒。' },
    { id: 'savannah',     name: '萨凡纳·草原之王', rarity: 'SSR', emoji: '🐆', art: 'cats/savannah.jpg', quote: '草原血统，家里称王。' },
    { id: 'lucky_tail',   name: '麒麟尾·福禄',  rarity: 'SSR', emoji: '🐈', art: 'cats/lucky_tail.jpg',   quote: '尾巴打结，福气不打折。' },
    { id: 'maneki',       name: '招财猫·财神爷', rarity: 'SSR', emoji: '🐱', art: 'cats/maneki.jpg',       quote: '招手之间，财源滚滚。' },
    // ---- UR 神话 (2) ----
    { id: 'ninetail',     name: '九尾猫·玉藻前', rarity: 'UR', emoji: '🦊', art: 'cats/ninetail.jpg',     quote: '九条尾巴九条命，签约需三思。' },
    { id: 'bastet',       name: '猫神·巴斯泰托', rarity: 'UR', emoji: '😼', art: 'cats/bastet.jpg',        quote: '埃及猫神本神，请勿直视。' },
  ];

  var CAT_BY_ID = {};
  CATS.forEach(function (c) { CAT_BY_ID[c.id] = c; });

  // ---------- 概率与保底 ----------
  var RATES = { N: 0.40, R: 0.35, SR: 0.18, SSR: 0.065, UR: 0.005 };
  var PITY = { SR: 10, SSR: 90, UR: 200 };
  var DECOMPOSE = { N: 1, R: 5, SR: 20, SSR: 100, UR: 500 };
  var COSTS = { singleFood: 160, tenFood: 1600, singleTicket: 1, tenTicket: 10 };

  // ---------- 资源与奖励 ----------
  var SIGNIN_REWARDS = [
    { food: 200 }, { tickets: 1 }, { food: 300 }, { tickets: 1 },
    { food: 400, yarn: 20 }, { tickets: 2 }, { food: 1000, tickets: 3 },
  ];
  var MILESTONES = [
    { at: 5, food: 300 },
    { at: 10, tickets: 2 },
    { at: 20, food: 500, yarn: 100 },
    { at: 34, tickets: 10, title: '猫之守护者' },
  ];
  var SHOP = {
    pickR: { yarn: 60, rarity: 'R' },
    pickSR: { yarn: 200, rarity: 'SR' },
    ticket: { yarn: 50 },
    food500: { yarn: 30, food: 500 },
  };
  var PET = { cooldownMs: 800, min: 1, max: 3 };

  // ---------- 限时商店（每 5 分钟刷免费随机礼包） ----------
  var DEAL_WINDOW_MS = 5 * 60 * 1000;
  // give 字段为 [min, max] 的随机区间，数量在窗口刷新时用窗口种子确定
  var DEAL_POOL = [
    { id: 'g_food1', icon: '🍣', label: '猫粮补给', give: { food: [80, 300] } },
    { id: 'g_food2', icon: '🍣', label: '猫粮大礼包', give: { food: [300, 800] } },
    { id: 'g_tick1', icon: '🎫', label: '召唤券', give: { tickets: [1, 2] } },
    { id: 'g_tick2', icon: '🎫', label: '召唤券礼包', give: { tickets: [2, 4] } },
    { id: 'g_yarn1', icon: '🧶', label: '毛线球', give: { yarn: [5, 25] } },
    { id: 'g_yarn2', icon: '🧶', label: '毛线球礼包', give: { yarn: [20, 60] } },
    { id: 'g_mix1', icon: '🎁', label: '神秘小礼包', give: { food: [100, 300], yarn: [5, 15] } },
    { id: 'g_mix2', icon: '🎁', label: '神秘大礼包', give: { food: [200, 500], tickets: [1, 2], yarn: [10, 30] } },
  ];
  var DEAL_COUNT = 4;
  var DEAL_REFRESH = { freePerDay: 3 };   // 手动刷新每日免费次数

  function shopWindow(now) {
    return Math.floor((now || Date.now()) / DEAL_WINDOW_MS);
  }

  function refreshShop(state, now) {
    now = now || Date.now();
    var win = shopWindow(now);
    if (!state.shop) state.shop = { window: -1, deals: [], gifts: {}, bought: {}, manual: { date: '', used: 0 } };
    if (state.shop.window !== win) {
      var rng = mulberry32(win * 7919 + 13);
      var pool = DEAL_POOL.slice();
      for (var i = pool.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
      }
      state.shop.window = win;
      state.shop.deals = pool.slice(0, DEAL_COUNT).map(function (d) { return d.id; });
      state.shop.gifts = {};
      state.shop.deals.forEach(function (id) {
        var deal = DEAL_POOL.find(function (d) { return d.id === id; });
        var gift = {};
        Object.keys(deal.give).forEach(function (k) {
          var r = deal.give[k];
          gift[k] = r[0] + Math.floor(rng() * (r[1] - r[0] + 1));
        });
        state.shop.gifts[id] = gift;
      });
      state.shop.bought = {};
    }
    return { msLeft: DEAL_WINDOW_MS - (now % DEAL_WINDOW_MS), window: win };
  }

  // 免费领取礼包（每个窗口每个礼包限领一次）
  function collectDeal(state, dealId, now) {
    now = now || Date.now();
    refreshShop(state, now);
    var deal = DEAL_POOL.find(function (d) { return d.id === dealId; });
    if (!deal || state.shop.deals.indexOf(dealId) === -1 || state.shop.bought[dealId]) {
      return { ok: false, reason: 'invalid' };
    }
    var gift = state.shop.gifts[dealId] || {};
    state.food += gift.food || 0;
    state.tickets += gift.tickets || 0;
    state.yarn += gift.yarn || 0;
    state.shop.bought[dealId] = true;
    return { ok: true, deal: deal, gift: gift };
  }

  // 手动刷新（不限次数）
  function forceRefreshShop(state, now) {
    now = now || Date.now();
    state.shop.window = shopWindow(now) - 1; // 使 refreshShop 重新生成
    refreshShop(state, now);
    return { ok: true };
  }

  // ---------- 猫粮工坊（挂机收益） ----------
  var WORKSHOP = { capMs: 8 * 3600 * 1000, rates: { N: 5, R: 8, SR: 14, SSR: 25, UR: 45 } };

  function workshopRate(state) {
    var order = { UR: 5, SSR: 4, SR: 3, R: 2, N: 1 };
    var top = Object.keys(state.owned)
      .map(function (id) { return CAT_BY_ID[id]; })
      .filter(Boolean)
      .sort(function (a, b) { return order[b.rarity] - order[a.rarity]; })
      .slice(0, 5);
    return top.reduce(function (s, c) { return s + WORKSHOP.rates[c.rarity]; }, 0);
  }

  function workshopStash(state, now) {
    now = now || Date.now();
    if (!state.workshop) state.workshop = { last: now };
    var rate = workshopRate(state);
    if (rate <= 0) return { amount: 0, rate: rate, msLeft: 0 };
    var elapsed = Math.min(now - state.workshop.last, WORKSHOP.capMs);
    if (elapsed < 0) elapsed = 0;
    var amount = Math.floor(rate * elapsed / 3600000);
    return { amount: amount, rate: rate, msLeft: Math.max(0, WORKSHOP.capMs - elapsed) };
  }

  function collectWorkshop(state, now) {
    now = now || Date.now();
    var s = workshopStash(state, now);
    if (s.amount > 0) {
      state.food += s.amount;
      state.workshop.last = now;
    }
    return s;
  }

  // ---------- 每日任务 ----------
  var DAILY_TASKS = [
    { id: 'signin', desc: '完成每日签到', target: 1, reward: { food: 100 } },
    { id: 'pull', desc: '完成 1 次召唤', target: 1, reward: { tickets: 1 } },
    { id: 'pet', desc: '撸猫 10 次', target: 10, reward: { food: 150, yarn: 10 } },
  ];

  function bumpTasks(state, kind, now) {
    now = now || new Date();
    var today = todayStr(now);
    if (!state.tasks || state.tasks.date !== today) {
      state.tasks = { date: today, pulls: 0, pets: 0, claimed: {} };
    }
    if (kind === 'pull') state.tasks.pulls += 1;
    if (kind === 'pet') state.tasks.pets += 1;
  }

  function taskProgress(state, taskId, now) {
    var today = todayStr(now || new Date());
    if (!state.tasks || state.tasks.date !== today) return 0;
    if (taskId === 'signin') return signinClaimedToday(state, now) ? 1 : 0;
    if (taskId === 'pull') return state.tasks.pulls;
    if (taskId === 'pet') return state.tasks.pets;
    return 0;
  }

  function claimTask(state, taskId, now) {
    var task = DAILY_TASKS.find(function (t) { return t.id === taskId; });
    if (!task) return { ok: false, reason: 'invalid' };
    if (state.tasks && state.tasks.claimed[taskId]) return { ok: false, reason: 'claimed' };
    if (taskProgress(state, taskId, now) < task.target) return { ok: false, reason: 'progress' };
    state.tasks.claimed[taskId] = true;
    state.food += task.reward.food || 0;
    state.tickets += task.reward.tickets || 0;
    state.yarn += task.reward.yarn || 0;
    return { ok: true, task: task };
  }

  var SAVE_KEY = 'cat-gacha-save-v1';
  var SAVE_BAK = 'cat-gacha-save-bak';

  // ---------- 成就系统 ----------
  var ACHIEVEMENTS = [
    { id: 'first_pull', name: '初出茅庐', desc: '完成首次召唤', check: function (s) { return s.totalPulls >= 1; }, reward: { food: 100 } },
    { id: 'own_5', name: '猫奴入门', desc: '图鉴收集 5 只猫', check: function (s) { return ownedCount(s) >= 5; }, reward: { food: 200 } },
    { id: 'own_15', name: '小有收藏', desc: '图鉴收集 15 只猫', check: function (s) { return ownedCount(s) >= 15; }, reward: { tickets: 1 } },
    { id: 'own_25', name: '猫海战术', desc: '图鉴收集 25 只猫', check: function (s) { return ownedCount(s) >= 25; }, reward: { food: 500, yarn: 50 } },
    { id: 'pull_100', name: '抽卡狂魔', desc: '累计召唤 100 次', check: function (s) { return s.totalPulls >= 100; }, reward: { tickets: 2 } },
    { id: 'pull_500', name: '千抽大佬', desc: '累计召唤 500 次', check: function (s) { return s.totalPulls >= 500; }, reward: { tickets: 5, yarn: 200 } },
    { id: 'own_ur', name: '神话见证', desc: '拥有任意一只 UR 猫', check: function (s) { return CATS.some(function (c) { return c.rarity === 'UR' && s.owned[c.id]; }); }, reward: { tickets: 3 } },
    { id: 'own_ssr_all', name: '传说猎手', desc: '集齐全部 4 只 SSR 猫', check: function (s) { return CATS.filter(function (c) { return c.rarity === 'SSR'; }).every(function (c) { return s.owned[c.id]; }); }, reward: { tickets: 5, yarn: 200 } },
    { id: 'own_all', name: '猫之图鉴', desc: '集齐全部 34 只猫', check: function (s) { return ownedCount(s) >= 34; }, reward: { tickets: 10 } },
    { id: 'yarn_1000', name: '毛线大亨', desc: '累计分解获得 1000 毛线球', check: function (s) { return (s.stats && s.stats.yarnEarned || 0) >= 1000; }, reward: { yarn: 200 } },
  ];

  function pendingAchievements(state) {
    var claimed = state.achievementsClaimed || [];
    return ACHIEVEMENTS.filter(function (a) {
      return claimed.indexOf(a.id) === -1 && a.check(state);
    });
  }

  function claimAchievement(state, id) {
    var a = ACHIEVEMENTS.find(function (x) { return x.id === id; });
    if (!a) return { ok: false, reason: 'invalid' };
    state.achievementsClaimed = state.achievementsClaimed || [];
    if (state.achievementsClaimed.indexOf(id) !== -1) return { ok: false, reason: 'claimed' };
    if (!a.check(state)) return { ok: false, reason: 'progress' };
    state.achievementsClaimed.push(id);
    state.food += a.reward.food || 0;
    state.tickets += a.reward.tickets || 0;
    state.yarn += a.reward.yarn || 0;
    return { ok: true, achievement: a };
  }

  // ---------- 逗猫棒小游戏 ----------
  var MINIGAME = { dailyPlays: 3, durationSec: 20, rewardPerHit: 1, maxHits: 60 };

  function minigamePlaysLeft(state, now) {
    now = now || new Date();
    var today = todayStr(now);
    if (!state.minigame || state.minigame.date !== today) {
      state.minigame = { date: today, plays: 0 };
    }
    return Math.max(0, MINIGAME.dailyPlays - state.minigame.plays);
  }

  function startMinigame(state, now) {
    now = now || new Date();
    if (minigamePlaysLeft(state, now) <= 0) return { ok: false, reason: 'limit' };
    state.minigame.plays += 1;
    return { ok: true, playsLeft: minigamePlaysLeft(state, now) };
  }

  function settleMinigame(state, hits) {
    var h = Math.max(0, Math.min(Math.floor(hits), MINIGAME.maxHits));
    var gain = h * MINIGAME.rewardPerHit;
    if (gain > 0) state.food += gain;
    return { hits: h, gain: gain };
  }

  // ---------- 工具 ----------
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function todayStr(d) {
    d = d || new Date();
    if (typeof d === 'number') d = new Date(d);
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function initialState() {
    return {
      version: 1,
      food: 800,
      tickets: 5,
      yarn: 0,
      owned: {},              // catId -> 拥有数量(首只) 实际记录首次获得时间
      ownedAt: {},            // catId -> 首次获得时间戳
      pity: { srSince: 0, ssrSince: 0, urSince: 0 },
      totalPulls: 0,
      signin: { lastDate: '', cycleDay: 1, claimed: {} },
      milestonesClaimed: [],  // 已领取的里程碑 at 值
      pullLog: [],            // 最近 50 条 {id, rarity, time, dup}
      title: '',
      shop: { window: -1, deals: [], gifts: {}, bought: {}, manual: { date: '', used: 0 } },
      workshop: { last: Date.now() },
      tasks: { date: '', pulls: 0, pets: 0, claimed: {} },
      stats: { yarnEarned: 0 },
      achievementsClaimed: [],
      minigame: { date: '', plays: 0 },
    };
  }

  // ---------- 抽卡核心 ----------
  // 返回 { cat, rarity, isNew, dup }
  function rollOnce(state, rng) {
    rng = rng || Math.random;
    var rarity;
    if (state.pity.urSince >= PITY.UR - 1) rarity = 'UR';
    else if (state.pity.ssrSince >= PITY.SSR - 1) rarity = 'SSR';
    else if (state.pity.srSince >= PITY.SR - 1) rarity = 'SR';
    else {
      var r = rng();
      if (r < RATES.UR) rarity = 'UR';
      else if (r < RATES.UR + RATES.SSR) rarity = 'SSR';
      else if (r < RATES.UR + RATES.SSR + RATES.SR) rarity = 'SR';
      else if (r < RATES.UR + RATES.SSR + RATES.SR + RATES.R) rarity = 'R';
      else rarity = 'N';
    }
    var pool = CATS.filter(function (c) { return c.rarity === rarity; });
    var cat = pool[Math.floor(rng() * pool.length)];

    // 更新保底计数
    state.pity.srSince += 1;
    state.pity.ssrSince += 1;
    state.pity.urSince += 1;
    if (rarity === 'SR' || rarity === 'SSR' || rarity === 'UR') state.pity.srSince = 0;
    if (rarity === 'SSR' || rarity === 'UR') state.pity.ssrSince = 0;
    if (rarity === 'UR') state.pity.urSince = 0;

    state.totalPulls += 1;
    var isNew = !state.owned[cat.id];
    if (isNew) {
      state.owned[cat.id] = 1;
      state.ownedAt[cat.id] = Date.now();
    } else {
      state.owned[cat.id] += 1;
      state.yarn += DECOMPOSE[rarity];  // 重复分解为毛线球
      state.stats.yarnEarned = (state.stats.yarnEarned || 0) + DECOMPOSE[rarity];
    }
    state.pullLog.unshift({ id: cat.id, rarity: rarity, time: Date.now(), dup: !isNew });
    if (state.pullLog.length > 50) state.pullLog.length = 50;
    return { cat: cat, rarity: rarity, isNew: isNew, dup: !isNew };
  }

  // 十连：返回 10 个结果；必然含 SR+（由保底自然保证，这里再兜底校验）
  function rollTen(state, rng) {
    rng = rng || Math.random;
    var results = [];
    for (var i = 0; i < 10; i++) results.push(rollOnce(state, rng));
    if (!results.some(function (x) { return x.rarity === 'SR' || x.rarity === 'SSR' || x.rarity === 'UR'; })) {
      // 理论不可达：保底兜底，把最后一个结果强制改为随机 SR
      var pool = CATS.filter(function (c) { return c.rarity === 'SR'; });
      var cat = pool[Math.floor(rng() * pool.length)];
      var last = results[9];
      if (!last.isNew) state.yarn -= DECOMPOSE[last.rarity]; // 撤销重复分解
      if (last.isNew) { delete state.owned[last.cat.id]; delete state.ownedAt[last.cat.id]; }
      state.owned[cat.id] = (state.owned[cat.id] || 0) + 1;
      if (!state.ownedAt[cat.id]) state.ownedAt[cat.id] = Date.now();
      last.cat = cat; last.rarity = 'SR'; last.isNew = state.owned[cat.id] === 1; last.dup = !last.isNew;
      if (last.dup) state.yarn += DECOMPOSE.SR;
      state.pullLog[0] = { id: cat.id, rarity: 'SR', time: Date.now(), dup: last.dup };
      state.pity.srSince = 0;
    }
    return results;
  }

  function canAfford(state, type) {
    if (type === 'single') return state.tickets >= 1 || state.food >= COSTS.singleFood;
    if (type === 'ten') return state.tickets + Math.floor(state.food / COSTS.singleFood) >= 10;
    return false;
  }

  // 扣费（优先用券，十连支持券+猫粮混合支付）
  function payFor(state, type) {
    if (type === 'single') {
      if (state.tickets >= 1) state.tickets -= 1;
      else if (state.food >= COSTS.singleFood) state.food -= COSTS.singleFood;
      else return false;
    } else {
      var need = 10;
      var tUse = Math.min(state.tickets, need);
      var foodCost = (need - tUse) * COSTS.singleFood;
      if (tUse + Math.floor(state.food / COSTS.singleFood) < need) return false;
      if (state.food < foodCost) return false;
      state.tickets -= tUse;
      state.food -= foodCost;
    }
    return true;
  }

  // ---------- 签到 ----------
  function trySignIn(state, now) {
    now = now || new Date();
    var today = todayStr(now);
    if (state.signin.lastDate === today) return null;
    var nextDay = state.signin.lastDate === '' ? 1 : ((state.signin.cycleDay % 7) + 1);
    state.signin.lastDate = today;
    state.signin.cycleDay = nextDay;
    var reward = SIGNIN_REWARDS[nextDay - 1];
    state.food += reward.food || 0;
    state.tickets += reward.tickets || 0;
    state.yarn += reward.yarn || 0;
    return { day: nextDay, reward: reward };
  }

  function signinClaimedToday(state, now) {
    return state.signin.lastDate === todayStr(now || new Date());
  }

  // ---------- 图鉴里程碑 ----------
  function ownedCount(state) {
    return Object.keys(state.owned).length;
  }

  function pendingMilestones(state) {
    var count = ownedCount(state);
    return MILESTONES.filter(function (m) {
      return count >= m.at && state.milestonesClaimed.indexOf(m.at) === -1;
    });
  }

  function claimMilestone(state, at) {
    var m = MILESTONES.find(function (x) { return x.at === at; });
    if (!m) return null;
    if (ownedCount(state) < m.at) return null;
    if (state.milestonesClaimed.indexOf(at) !== -1) return null;
    state.milestonesClaimed.push(at);
    state.food += m.food || 0;
    state.tickets += m.tickets || 0;
    state.yarn += m.yarn || 0;
    if (m.title) state.title = m.title;
    return m;
  }

  // ---------- 商店 ----------
  function shopPick(state, rarity) {
    var item = rarity === 'R' ? SHOP.pickR : SHOP.pickSR;
    if (state.yarn < item.yarn) return { ok: false, reason: 'yarn' };
    var unowned = CATS.filter(function (c) { return c.rarity === rarity && !state.owned[c.id]; });
    if (!unowned.length) return { ok: false, reason: 'full' };
    return { ok: true, item: item, unowned: unowned };
  }

  function shopBuyPick(state, rarity, catId) {
    var item = rarity === 'R' ? SHOP.pickR : SHOP.pickSR;
    if (state.yarn < item.yarn) return { ok: false, reason: 'yarn' };
    var cat = CAT_BY_ID[catId];
    if (!cat || cat.rarity !== rarity || state.owned[catId]) return { ok: false, reason: 'invalid' };
    state.yarn -= item.yarn;
    state.owned[catId] = 1;
    state.ownedAt[catId] = Date.now();
    return { ok: true, cat: cat };
  }

  function shopBuy(state, key) {
    var item = SHOP[key];
    if (!item) return { ok: false, reason: 'invalid' };
    if (state.yarn < item.yarn) return { ok: false, reason: 'yarn' };
    state.yarn -= item.yarn;
    if (key === 'ticket') state.tickets += 1;
    if (key === 'food500') state.food += item.food;
    return { ok: true, item: item };
  }

  // ---------- 撸猫 ----------
  function tryPet(state, lastPetTs, now) {
    now = now || Date.now();
    if (now - lastPetTs < PET.cooldownMs) return null;
    var gain = PET.min + Math.floor(Math.random() * (PET.max - PET.min + 1));
    state.food += gain;
    return { gain: gain, ts: now };
  }

  // ---------- 存档 ----------
  function serialize(state) {
    return JSON.stringify(state);
  }

  // 校验并规范化读入的存档（容错）
  function normalize(raw) {
    var fresh = initialState();
    if (!raw || typeof raw !== 'object') return fresh;
    var s = raw;
    fresh.food = clampInt(s.food, 0, 1e9, 800);
    fresh.tickets = clampInt(s.tickets, 0, 1e5, 5);
    fresh.yarn = clampInt(s.yarn, 0, 1e9, 0);
    fresh.owned = (s.owned && typeof s.owned === 'object') ? s.owned : {};
    fresh.ownedAt = (s.ownedAt && typeof s.ownedAt === 'object') ? s.ownedAt : {};
    if (s.pity && typeof s.pity === 'object') {
      fresh.pity.srSince = clampInt(s.pity.srSince, 0, PITY.SR, 0);
      fresh.pity.ssrSince = clampInt(s.pity.ssrSince, 0, PITY.SSR, 0);
      fresh.pity.urSince = clampInt(s.pity.urSince, 0, PITY.UR, 0);
    }
    fresh.totalPulls = clampInt(s.totalPulls, 0, 1e8, 0);
    if (s.signin && typeof s.signin === 'object') {
      fresh.signin.lastDate = typeof s.signin.lastDate === 'string' ? s.signin.lastDate : '';
      fresh.signin.cycleDay = clampInt(s.signin.cycleDay, 1, 7, 1);
    }
    fresh.milestonesClaimed = Array.isArray(s.milestonesClaimed)
      ? s.milestonesClaimed.filter(function (x) { return typeof x === 'number'; })
      : [];
    fresh.pullLog = Array.isArray(s.pullLog) ? s.pullLog.slice(0, 50) : [];
    fresh.title = typeof s.title === 'string' ? s.title : '';
    fresh.shop = (s.shop && typeof s.shop === 'object')
      ? { window: clampInt(s.shop.window, -1, 1e12, -1),
          deals: Array.isArray(s.shop.deals) ? s.shop.deals.slice(0, DEAL_COUNT) : [],
          gifts: (s.shop.gifts && typeof s.shop.gifts === 'object') ? s.shop.gifts : {},
          bought: (s.shop.bought && typeof s.shop.bought === 'object') ? s.shop.bought : {},
          manual: (s.shop.manual && typeof s.shop.manual === 'object')
            ? { date: typeof s.shop.manual.date === 'string' ? s.shop.manual.date : '',
                used: clampInt(s.shop.manual.used, 0, DEAL_REFRESH.freePerDay, 0) }
            : { date: '', used: 0 } }
      : { window: -1, deals: [], gifts: {}, bought: {}, manual: { date: '', used: 0 } };
    fresh.workshop = (s.workshop && typeof s.workshop === 'object')
      ? { last: clampInt(s.workshop.last, 0, 9e15, Date.now()) }
      : { last: Date.now() };
    fresh.tasks = (s.tasks && typeof s.tasks === 'object')
      ? { date: typeof s.tasks.date === 'string' ? s.tasks.date : '',
          pulls: clampInt(s.tasks.pulls, 0, 1e6, 0),
          pets: clampInt(s.tasks.pets, 0, 1e6, 0),
          claimed: (s.tasks.claimed && typeof s.tasks.claimed === 'object') ? s.tasks.claimed : {} }
      : { date: '', pulls: 0, pets: 0, claimed: {} };
    fresh.stats = (s.stats && typeof s.stats === 'object')
      ? { yarnEarned: clampInt(s.stats.yarnEarned, 0, 1e12, 0) }
      : { yarnEarned: 0 };
    fresh.achievementsClaimed = Array.isArray(s.achievementsClaimed)
      ? s.achievementsClaimed.filter(function (x) { return typeof x === 'string'; })
      : [];
    fresh.minigame = (s.minigame && typeof s.minigame === 'object')
      ? { date: typeof s.minigame.date === 'string' ? s.minigame.date : '',
          plays: clampInt(s.minigame.plays, 0, MINIGAME.dailyPlays, 0) }
      : { date: '', plays: 0 };
    return fresh;
  }

  function clampInt(v, lo, hi, dflt) {
    v = Number(v);
    if (!isFinite(v)) return dflt;
    return Math.max(lo, Math.min(hi, Math.floor(v)));
  }

  // 浏览器存储适配层：默认用 localStorage，可注入 mock 用于测试
  function makeStorage(store) {
    return {
      get: function (k) {
        try { var v = store.getItem(k); return v === null ? null : JSON.parse(v); }
        catch (e) { return '__CORRUPT__'; }
      },
      set: function (k, obj) {
        try { store.setItem(k, JSON.stringify(obj)); return true; }
        catch (e) { return false; }
      },
      remove: function (k) { try { store.removeItem(k); } catch (e) {} },
      available: (function () {
        try { var t = '__t__' + Date.now(); store.setItem(t, '1'); store.removeItem(t); return true; }
        catch (e) { return false; }
      })(),
    };
  }

  function loadSave(store) {
    var st = makeStorage(store);
    if (!st.available) return { state: initialState(), storageOk: false };
    var raw = st.get(SAVE_KEY);
    if (raw === '__CORRUPT__' || raw === null) {
      // 损坏或首次：备份原内容后开新档
      if (raw === '__CORRUPT__') {
        try { st.set(SAVE_BAK, { raw: store.getItem(SAVE_KEY), at: Date.now() }); } catch (e) {}
      }
      return { state: initialState(), storageOk: true, fresh: true };
    }
    return { state: normalize(raw), storageOk: true };
  }

  function persist(store, state) {
    var st = makeStorage(store);
    if (!st.available) return false;
    return st.set(SAVE_KEY, state);
  }

  return {
    RARITIES: ['N', 'R', 'SR', 'SSR', 'UR'],
    CATS: CATS,
    CAT_BY_ID: CAT_BY_ID,
    RATES: RATES,
    PITY: PITY,
    DECOMPOSE: DECOMPOSE,
    COSTS: COSTS,
    SIGNIN_REWARDS: SIGNIN_REWARDS,
    MILESTONES: MILESTONES,
    SHOP: SHOP,
    PET: PET,
    DEAL_WINDOW_MS: DEAL_WINDOW_MS,
    DEAL_POOL: DEAL_POOL,
    DEAL_REFRESH: DEAL_REFRESH,
    WORKSHOP: WORKSHOP,
    DAILY_TASKS: DAILY_TASKS,
    refreshShop: refreshShop,
    collectDeal: collectDeal,
    forceRefreshShop: forceRefreshShop,
    workshopRate: workshopRate,
    workshopStash: workshopStash,
    collectWorkshop: collectWorkshop,
    bumpTasks: bumpTasks,
    taskProgress: taskProgress,
    claimTask: claimTask,
    ACHIEVEMENTS: ACHIEVEMENTS,
    pendingAchievements: pendingAchievements,
    claimAchievement: claimAchievement,
    MINIGAME: MINIGAME,
    minigamePlaysLeft: minigamePlaysLeft,
    startMinigame: startMinigame,
    settleMinigame: settleMinigame,
    SAVE_KEY: SAVE_KEY,
    SAVE_BAK: SAVE_BAK,
    initialState: initialState,
    rollOnce: rollOnce,
    rollTen: rollTen,
    canAfford: canAfford,
    payFor: payFor,
    trySignIn: trySignIn,
    signinClaimedToday: signinClaimedToday,
    ownedCount: ownedCount,
    pendingMilestones: pendingMilestones,
    claimMilestone: claimMilestone,
    shopPick: shopPick,
    shopBuyPick: shopBuyPick,
    shopBuy: shopBuy,
    tryPet: tryPet,
    normalize: normalize,
    loadSave: loadSave,
    persist: persist,
    makeStorage: makeStorage,
    mulberry32: mulberry32,
    todayStr: todayStr,
  };
});
