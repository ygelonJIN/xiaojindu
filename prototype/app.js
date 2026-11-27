(function () {
  'use strict';

  /* ==========================================================================
     1 · 主题与屏幕配置
     ========================================================================== */
  var SKINS = [
    ['default', '默认', 'SWISS'],
    ['pink',    '粉',   'CANDY'],
    ['blue',    '蓝',   'STICKER']
  ];

  var SCREENS = [
    ['home',   '首页'],
    ['pay',    '付款'],
    ['code',   '取餐码'],
    ['play',   '玩法'],
    ['mine',   '我的'],
    ['queue',  '摊主·队列'],
    ['verify', '摊主·核验'],
    ['cash',   '摊主·现金'],
    ['manage', '摊主·管理'],
    ['recon',  '摊主·对账']
  ];

  var TABLET_SCREENS = { queue: 1, verify: 1, cash: 1, manage: 1, recon: 1 };
  var FX_KEYS = ['awning', 'title', 'card', 'code', 'badge', 'divider', 'press', 'bg'];
  var STORAGE_KEY = 'xiaotan_proto_v44_state';

  /* ==========================================================================
     2 · 初始演示数据（店名暂定：小金肚）
     ========================================================================== */
  function createDefaultStore() {
    return {
      shopName: '小金肚',
      shopHours: '校门口 · 16:30 – 19:00',
      shopOpen: true,
      notice: '今日有冰粉，卖完收摊。付款后出 4 位码，到摊直接报码。',
      orderSeq: 28,
      menu: [
        { id: 'kaochang',  art: '烤', name: '烤肠',     sub: '现烤脆皮 · 椒盐 / 微辣',     price: 3,  tag: '招牌', soldOut: false, daySold: 26 },
        { id: 'guandong',  art: '煮', name: '关东煮',   sub: '萝卜 · 鱼丸 · 昆布按串选',   price: 2,  tag: '',     soldOut: false, daySold: 38 },
        { id: 'shouzhuab', art: '饼', name: '手抓饼',   sub: '原味 8 · 加蛋 10 · 加肠 12', price: 8,  tag: '招牌', soldOut: false, daySold: 18 },
        { id: 'tudou',     art: '豆', name: '狼牙土豆', sub: '糖醋麻辣 · 大份 8 小份 6',   price: 6,  tag: '',     soldOut: false, daySold: 15 },
        { id: 'roujiamo',  art: '馍', name: '肉夹馍',   sub: '老潼关酥饼 · 肥瘦自选',     price: 10, tag: '上新', soldOut: false, daySold: 14 },
        { id: 'suanmei',   art: '汤', name: '酸梅汤',   sub: '桂花冰镇 · 500ml',           price: 5,  tag: '',     soldOut: false, daySold: 12 },
        { id: 'bingfen',   art: '冰', name: '红糖冰粉', sub: '手搓冰粉 · 山楂糍粑',       price: 6,  tag: '上新', soldOut: true,  daySold: 20 }
      ],
      orders: [
        {
          id: 'ORD-27',
          seq: 27,
          code: 'A2B7',
          status: 'pending_pickup',
          time: '16:39',
          total: 14,
          items: [
            { id: 'kaochang', name: '烤肠', qty: 2, price: 3 },
            { id: 'shouzhuab', name: '手抓饼', qty: 1, price: 8 }
          ]
        },
        {
          id: 'ORD-26',
          seq: 26,
          code: '8C3D',
          status: 'pending_pickup',
          time: '16:37',
          total: 11,
          items: [
            { id: 'tudou', name: '狼牙土豆', qty: 1, price: 6 },
            { id: 'suanmei', name: '酸梅汤', qty: 1, price: 5 }
          ]
        },
        {
          id: 'ORD-25',
          seq: 25,
          code: '5D1A',
          status: 'pending_pickup',
          time: '16:35',
          total: 20,
          items: [
            { id: 'roujiamo', name: '肉夹馍', qty: 2, price: 10 }
          ]
        },
        {
          id: 'ORD-24',
          seq: 24,
          code: '',
          status: 'pending_pay',
          time: '16:33',
          total: 10,
          items: [
            { id: 'guandong', name: '关东煮', qty: 5, price: 2 }
          ]
        },
        {
          id: 'ORD-23',
          seq: 23,
          code: '9B4C',
          status: 'completed',
          time: '16:28',
          total: 11,
          items: [
            { id: 'kaochang', name: '烤肠', qty: 1, price: 3 },
            { id: 'shouzhuab', name: '手抓饼', qty: 1, price: 8 }
          ]
        },
        {
          id: 'ORD-22',
          seq: 22,
          code: '3A6D',
          status: 'completed',
          time: '16:21',
          total: 12,
          items: [
            { id: 'bingfen', name: '红糖冰粉', qty: 2, price: 6 }
          ]
        }
      ],
      cashLogs: [
        {
          id: 'CASH-02',
          time: '16:34',
          total: 11,
          summary: '烤肠×1 · 手抓饼×1',
          items: [
            { id: 'kaochang', name: '烤肠', qty: 1, price: 3 },
            { id: 'shouzhuab', name: '手抓饼', qty: 1, price: 8 }
          ]
        },
        {
          id: 'CASH-01',
          time: '16:25',
          total: 6,
          summary: '狼牙土豆×1',
          items: [
            { id: 'tudou', name: '狼牙土豆', qty: 1, price: 6 }
          ]
        }
      ],
      reconRecords: {
        'day:2026-11-27': {
          label: '今天（2026-11-27）',
          isLiveToday: true,
          supplyCost: 120,
          actualOnline: null,
          actualCash: null,
          mult: 1
        },
        'day:2026-11-26': {
          label: '昨天（2026-11-26）',
          onlineOrders: 52,
          cashOrders: 16,
          sysOnline: 486,
          sysCash: 142,
          supplyCost: 230,
          actualOnline: 486,
          actualCash: 142,
          mult: 1.15
        },
        'day:2026-11-25': {
          label: '前天（2026-11-25）',
          onlineOrders: 46,
          cashOrders: 12,
          sysOnline: 418,
          sysCash: 108,
          supplyCost: 200,
          actualOnline: 418,
          actualCash: 105,
          mult: 0.95
        },
        'day:2026-11-24': {
          label: '11月24日（周一）',
          onlineOrders: 61,
          cashOrders: 19,
          sysOnline: 564,
          sysCash: 168,
          supplyCost: 260,
          actualOnline: 564,
          actualCash: 168,
          mult: 1.3
        },
        'month:2026-11': {
          label: '2026年 11月（本月累计 22 天）',
          onlineOrders: 1042,
          cashOrders: 318,
          sysOnline: 9680,
          sysCash: 2740,
          supplyCost: 4350,
          actualOnline: 9680,
          actualCash: 2740,
          mult: 21
        },
        'month:2026-10': {
          label: '2026年 10月（出摊 25 天）',
          onlineOrders: 1180,
          cashOrders: 365,
          sysOnline: 11240,
          sysCash: 3120,
          supplyCost: 5100,
          actualOnline: 11240,
          actualCash: 3110,
          mult: 24
        },
        'month:2026-09': {
          label: '2026年 9月（开学季 26 天）',
          onlineOrders: 1320,
          cashOrders: 410,
          sysOnline: 12650,
          sysCash: 3580,
          supplyCost: 5600,
          actualOnline: 12650,
          actualCash: 3580,
          mult: 27
        },
        'year:2026': {
          label: '2026年 全年累计（1–11月）',
          onlineOrders: 9860,
          cashOrders: 3120,
          sysOnline: 94200,
          sysCash: 26800,
          supplyCost: 42600,
          actualOnline: 94200,
          actualCash: 26800,
          mult: 210
        },
        'year:2025': {
          label: '2025年 全年累计',
          onlineOrders: 8420,
          cashOrders: 2890,
          sysOnline: 79600,
          sysCash: 24500,
          supplyCost: 37800,
          actualOnline: 79600,
          actualCash: 24500,
          mult: 182
        }
      }
    };
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.menu) && parsed.reconRecords) return parsed;
      }
    } catch (e) {}
    return createDefaultStore();
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  var store = loadStore();

  /* ==========================================================================
     3 · 会话状态
     ========================================================================== */
  var q = new URLSearchParams(location.search);
  var SKIN_IDS = SKINS.map(function (s) { return s[0]; });
  var SCREEN_IDS = SCREENS.map(function (s) { return s[0]; });

  function pick(val, list, fb) {
    return list.indexOf(val) >= 0 ? val : fb;
  }

  var state = {
    skin: pick(q.get('skin'), SKIN_IDS, 'default'),
    screen: pick(q.get('screen'), SCREEN_IDS, 'home'),
    cart: { kaochang: 1, shouzhuab: 1 },
    cartExpanded: false,
    activeOrderId: 'ORD-27',
    queueFilter: 'all',
    verifyInput: 'A2B7',
    cashDraft: { kaochang: 2, shouzhuab: 1 },
    reconGran: 'day',
    reconKey: 'day:2026-11-27'
  };

  /* 画廊对比模式的会话状态。
     open 为真时:外层舞台不切屏、外层主题冻结,所有屏幕切换只广播给三个预览。 */
  var gal = {
    built: false,
    open: false,
    screen: 'home',      // 对比模式下三个预览共同显示的屏
    frames: [],          // [{ skin, el, acked }]
    seq: 0,              // 广播序号,用来核对 ack
    hinted: false
  };

  var root = document.documentElement;
  var phone = document.getElementById('phone');
  var tablet = document.getElementById('tablet');
  var stage = document.getElementById('stage');
  var gallery = document.getElementById('gallery');
  var galGrid = document.getElementById('galGrid');

  /* ==========================================================================
     4 · 8 维装饰位同步
     ========================================================================== */
  function syncFx() {
    var cs = getComputedStyle(root);
    FX_KEYS.forEach(function (k) {
      var v = (cs.getPropertyValue('--fx-' + k) || '').trim() || 'none';
      if (root.getAttribute('data-fx-' + k) !== v) {
        root.setAttribute('data-fx-' + k, v);
      }
    });
  }

  /* ==========================================================================
     5 · 全页面通用滚动动态渐隐遮罩（任何 .scroll-fade 容器全部自动生效）
     ========================================================================== */
  function updateOneScrollFade(el) {
    if (!el) return;
    var st = el.scrollTop;
    var maxScroll = el.scrollHeight - el.clientHeight;
    var topFade = st > 5 ? '22px' : '0px';
    var botFade = (maxScroll - st) > 6 ? '26px' : '0px';
    el.style.setProperty('--fade-top', topFade);
    el.style.setProperty('--fade-bot', botFade);
  }

  function refreshAllScrollFades() {
    [].forEach.call(document.querySelectorAll('.scroll-fade'), function (el) {
      updateOneScrollFade(el);
    });
  }

  function bindAllScrollFades() {
    [].forEach.call(document.querySelectorAll('.scroll-fade'), function (el) {
      el.addEventListener('scroll', function () {
        updateOneScrollFade(el);
      }, { passive: true });
    });
  }

  /* ==========================================================================
     6 · 顶部工具栏
     ========================================================================== */
  var skinsBox = document.getElementById('skins');
  SKINS.forEach(function (s) {
    var b = document.createElement('button');
    b.className = 'pill';
    b.type = 'button';
    b.textContent = s[1];
    b.dataset.skinTo = s[0];
    b.setAttribute('aria-pressed', String(s[0] === state.skin));
    b.addEventListener('click', function () { setSkin(s[0]); });
    skinsBox.appendChild(b);
  });

  var screensBox = document.getElementById('screens');
  SCREENS.forEach(function (s) {
    var b = document.createElement('button');
    b.className = 'pill';
    b.type = 'button';
    b.textContent = s[1];
    b.dataset.screenTo = s[0];
    b.setAttribute('aria-pressed', String(s[0] === state.screen));
    b.addEventListener('click', function () { setScreen(s[0]); });
    screensBox.appendChild(b);
  });

  function syncSkinPills() {
    [].forEach.call(skinsBox.querySelectorAll('.pill'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.skinTo === state.skin));
      b.disabled = gal.open;
    });
  }

  function setSkin(id) {
    if (gal.open) {
      toast('对比模式下主题冻结 · 点任一主题卡片即切换');
      return;
    }
    state.skin = id;
    root.dataset.skin = id;
    syncFx();
    syncSkinPills();
    updateUrl();
  }

  function syncScreenPills() {
    [].forEach.call(screensBox.querySelectorAll('.pill'), function (b) {
      var sid = b.dataset.screenTo;
      b.setAttribute('aria-pressed', String(sid === state.screen));
    });
  }

  function setScreen(id) {
    // 对比模式:外层舞台不动,只把屏幕同步给三个预览
    if (gal.open) {
      state.screen = id;
      broadcastScreen(id);
      syncScreenPills();
      updateUrl();
      return;
    }

    state.screen = id;
    state.cartExpanded = false;

    [].forEach.call(document.querySelectorAll('.sc'), function (sc) {
      if (sc.dataset.sc === id) sc.setAttribute('data-on', '');
      else sc.removeAttribute('data-on');
    });

    syncScreenPills();

    var isTablet = !!TABLET_SCREENS[id];
    phone.hidden = isTablet;
    tablet.hidden = !isTablet;

    [].forEach.call(document.querySelectorAll('.tab'), function (t) {
      var on = t.dataset.tab === id ||
               ((id === 'pay' || id === 'code') && t.dataset.tab === 'home');
      t.setAttribute('aria-selected', String(on));
    });

    [].forEach.call(document.querySelectorAll('.owner-tab'), function (t) {
      t.setAttribute('aria-selected', String(t.dataset.ownerSc === id));
    });

    renderAll();

    requestAnimationFrame(refreshAllScrollFades);

    if (id === 'code') {
      var spans = document.querySelectorAll('#heroCodeDigits span');
      [].forEach.call(spans, function (sp) {
        sp.style.animation = 'none';
        void sp.offsetWidth;
        sp.style.animation = '';
      });
    }

    updateUrl();
  }

  function updateUrl() {
    if (q.get('bare')) return;
    try {
      history.replaceState(null, '', '?skin=' + state.skin + '&screen=' + state.screen);
    } catch (e) {}
  }

  /* ==========================================================================
     7 · 辅助函数
     ========================================================================== */
  function nowTimeStr() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function generateUniquePickupCode() {
    var chars = '1234567890ABCD';
    var used = {};
    store.orders.forEach(function (o) {
      if (o.code) used[o.code] = true;
    });
    for (var attempt = 0; attempt < 200; attempt++) {
      var c = '';
      for (var i = 0; i < 4; i++) {
        c += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      if (!used[c]) return c;
    }
    return 'A8C2';
  }

  function toast(msg) {
    var old = document.querySelector('.flash-toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'flash-toast';
    el.textContent = msg;
    el.style.cssText =
      'position:fixed;left:50%;bottom:84px;translate:-50% 0;' +
      'padding:8px 16px;font-size:12.5px;font-weight:600;border-radius:var(--r-btn);' +
      'background:var(--sf-inv);color:var(--tx-inv);box-shadow:var(--sh-float);' +
      'z-index:999;pointer-events:none;animation:sc-in .2s var(--e-1) both';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 1700);
  }

  function buildProductCardHtml(m, qty, opAttrName, shopOpen) {
    var isOut = m.soldOut || !shopOpen;
    var tagHtml = '';
    if (m.tag) {
      var isNew = m.tag === '上新';
      tagHtml = '<span class="rtag' + (isNew ? ' new' : '') + '">' + m.tag + '</span>';
    }

    var actionHtml = '';
    if (!shopOpen) {
      actionHtml = '<span class="soldout-pill">已收摊</span>';
    } else if (m.soldOut) {
      actionHtml = '<span class="soldout-pill">售罄</span>';
    } else if (qty > 0) {
      actionHtml =
        '<div class="stepper">' +
          '<button class="step-btn minus" type="button" ' + opAttrName + '="minus" data-id="' + m.id + '" aria-label="减少">−</button>' +
          '<span class="step-qty">' + qty + '</span>' +
          '<button class="step-btn plus" type="button" ' + opAttrName + '="plus" data-id="' + m.id + '" aria-label="增加">+</button>' +
        '</div>';
    } else {
      actionHtml =
        '<div class="stepper">' +
          '<button class="step-btn plus" type="button" ' + opAttrName + '="plus" data-id="' + m.id + '" aria-label="加入">+</button>' +
        '</div>';
    }

    return '<article class="rcard' + (isOut ? ' is-out' : '') + (qty > 0 ? ' has-qty' : '') + '" data-card-scope="' + opAttrName + '" data-item-id="' + m.id + '">' +
      '<div class="rart">' + m.art + '</div>' +
      '<div class="rmeta">' +
        '<div class="rname-row"><span class="rname">' + m.name + '</span>' + tagHtml + '</div>' +
        '<div class="rsub">' + (m.soldOut ? '今日售完' : m.sub) + '</div>' +
      '</div>' +
      '<div class="rside">' +
        '<span class="price"><small>¥</small>' + m.price + '</span>' +
        actionHtml +
      '</div>' +
    '</article>';
  }

  /* ==========================================================================
     8 · 学生端渲染：首页 + 可点击展开的购物车抽屉
     ========================================================================== */
  function getCartSummary() {
    var totalQty = 0;
    var totalPrice = 0;
    var items = [];
    store.menu.forEach(function (m) {
      var qty = state.cart[m.id] || 0;
      if (qty > 0 && !m.soldOut) {
        totalQty += qty;
        totalPrice += qty * m.price;
        items.push({ id: m.id, name: m.name, qty: qty, price: m.price });
      } else if (m.soldOut && state.cart[m.id]) {
        delete state.cart[m.id];
      }
    });
    return { totalQty: totalQty, totalPrice: totalPrice, items: items };
  }

  function renderStudentHome() {
    document.getElementById('topBrandTitle').textContent = store.shopName;
    document.getElementById('studentShopName').textContent = store.shopName;
    document.getElementById('studentShopHours').textContent = store.shopHours;

    var badge = document.getElementById('studentShopBadge');
    badge.textContent = store.shopOpen ? '营业中' : '已收摊';
    badge.className = 'badge' + (store.shopOpen ? '' : ' is-closed');

    document.getElementById('studentNoticeBox').textContent = store.notice;
    document.getElementById('menuCountNote').textContent = '今天 ' + store.menu.length + ' 样';

    var feedScroll = document.getElementById('feedScroll');
    feedScroll.innerHTML = store.menu.map(function (m) {
      return buildProductCardHtml(m, state.cart[m.id] || 0, 'data-cart-op', store.shopOpen);
    }).join('');

    var summary = getCartSummary();
    var dock = document.getElementById('cartDock');
    var sheet = document.getElementById('cartSheet');
    var backdrop = document.getElementById('cartBackdrop');
    var hint = document.getElementById('cartExpandHint');
    var toggleBtn = document.getElementById('cartToggleBtn');

    if (summary.totalQty > 0 && store.shopOpen) {
      dock.classList.add('is-open');
      document.getElementById('cartTotalQty').textContent = String(summary.totalQty);
      document.getElementById('cartTotalPrice').textContent = String(summary.totalPrice);
      document.getElementById('cartPreviewText').textContent =
        summary.items.map(function (it) { return it.name + '×' + it.qty; }).join(' · ');

      var sheetList = document.getElementById('cartSheetList');
      sheetList.innerHTML = summary.items.map(function (it) {
        return '<div class="cart-sheet-row">' +
          '<span>' + it.name + '</span>' +
          '<div style="display:flex;align-items:center;gap:var(--sp-2)">' +
            '<em>¥' + (it.price * it.qty) + '</em>' +
            '<div class="stepper">' +
              '<button class="step-btn minus" type="button" data-cart-op="minus" data-id="' + it.id + '">−</button>' +
              '<span class="step-qty">' + it.qty + '</span>' +
              '<button class="step-btn plus" type="button" data-cart-op="plus" data-id="' + it.id + '">+</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');

      if (state.cartExpanded) {
        sheet.classList.add('is-open');
        backdrop.classList.add('is-open');
        hint.textContent = '▼ 点击收起';
        toggleBtn.setAttribute('aria-expanded', 'true');
      } else {
        sheet.classList.remove('is-open');
        backdrop.classList.remove('is-open');
        hint.textContent = '▲ 点击展开';
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    } else {
      state.cartExpanded = false;
      dock.classList.remove('is-open');
      sheet.classList.remove('is-open');
      backdrop.classList.remove('is-open');
    }

    requestAnimationFrame(refreshAllScrollFades);
  }

  /* ==========================================================================
     9 · 学生端渲染：付款页 & 取餐码页 & 我的页
     ========================================================================== */
  function renderStudentPay() {
    var summary = getCartSummary();
    document.getElementById('payAmountNum').textContent = String(summary.totalPrice);

    var listBox = document.getElementById('payOrderList');
    if (summary.items.length === 0) {
      listBox.innerHTML = '<div style="color:var(--tx-3)">未选择商品，请返回首页点选</div>';
    } else {
      var rows = summary.items.map(function (it) {
        return '<div class="order-mini-row">' +
          '<span>' + it.name + ' × ' + it.qty + '</span>' +
          '<em>' + (it.price * it.qty).toFixed(2) + '</em>' +
        '</div>';
      }).join('');
      rows += '<div class="order-mini-tot"><span>合计</span><em>' + summary.totalPrice.toFixed(2) + '</em></div>';
      listBox.innerHTML = rows;
    }
  }

  function renderStudentCode() {
    var ord = store.orders.find(function (o) { return o.id === state.activeOrderId; }) ||
              store.orders.find(function (o) { return o.code; }) ||
              store.orders[0];
    if (!ord) return;

    var digitsBox = document.getElementById('heroCodeDigits');
    var statusLabel = document.getElementById('heroCodeStatus');
    var metaBox = document.getElementById('heroCodeMeta');
    var itemsBox = document.getElementById('heroCodeItems');

    if (ord.status === 'pending_pay' || !ord.code) {
      statusLabel.textContent = '待付款';
      digitsBox.innerHTML =
        '<span style="--i:0">-</span><span style="--i:1">-</span><span style="--i:2">-</span><span style="--i:3">-</span>';
      metaBox.innerHTML = '第 <b>' + ord.seq + '</b> 单 · 付款成功后生成取餐码';
    } else {
      statusLabel.textContent = ord.status === 'completed' ? '已完成' : '待取';
      digitsBox.innerHTML = ord.code.split('').map(function (c, i) {
        return '<span style="--i:' + i + '">' + c + '</span>';
      }).join('');
      metaBox.innerHTML = (ord.status === 'completed' ? '已取餐' : '待取') +
        ' · 第 <b>' + ord.seq + '</b> 单 · ' + ord.time + ' 付款';
    }

    itemsBox.textContent = ord.items.map(function (it) {
      return it.name + ' × ' + it.qty;
    }).join(' · ');
  }

  function buildOrderRcardHtml(o) {
    var isDone = o.status === 'completed';
    var title = o.items.map(function (i) { return i.name + ' ×' + i.qty; }).join(' · ');
    var badgeTxt = isDone ? '已完成' : (o.status === 'pending_pickup' ? '亮码取餐' : '待付款');
    return '<article class="rcard' + (isDone ? ' is-done' : '') + '" data-open-order="' + o.id + '">' +
      '<div class="rart code-art">' + (o.code || '待付') + '</div>' +
      '<div class="rmeta">' +
        '<div class="rname-row"><span class="rname">' + title + '</span></div>' +
        '<div class="rsub">第 ' + o.seq + ' 单 · ' + o.time + ' 下单</div>' +
      '</div>' +
      '<div class="rside">' +
        '<span class="price"><small>¥</small>' + o.total + '</span>' +
        '<span class="soldout-pill">' + badgeTxt + '</span>' +
      '</div>' +
    '</article>';
  }

  function renderStudentMine() {
    var pending = store.orders.filter(function (o) {
      return o.status === 'pending_pickup' || o.status === 'pending_pay';
    });
    var done = store.orders.filter(function (o) {
      return o.status === 'completed';
    });

    document.getElementById('minePendingCount').textContent = pending.length + ' 单';
    document.getElementById('mineDoneCount').textContent = done.length + ' 单';

    var tabBadge = document.getElementById('mineTabBadge');
    var pickupCount = store.orders.filter(function (o) { return o.status === 'pending_pickup'; }).length;
    if (pickupCount > 0) {
      tabBadge.hidden = false;
      tabBadge.textContent = String(pickupCount);
    } else {
      tabBadge.hidden = true;
    }

    var pBox = document.getElementById('minePendingList');
    pBox.innerHTML = pending.length === 0
      ? '<div style="font-size:var(--fs-2);color:var(--tx-3)">暂无待取订单</div>'
      : pending.map(buildOrderRcardHtml).join('');

    var dBox = document.getElementById('mineDoneList');
    dBox.innerHTML = done.length === 0
      ? '<div style="font-size:var(--fs-2);color:var(--tx-3)">暂无已完成订单</div>'
      : done.map(buildOrderRcardHtml).join('');
  }

  /* ==========================================================================
     10 · 摊主端渲染
     ========================================================================== */
  function getTodayLiveMetrics() {
    var confirmedOnline = store.orders.filter(function (o) {
      return o.status === 'pending_pickup' || o.status === 'completed';
    });
    var onlineRev = confirmedOnline.reduce(function (a, o) { return a + o.total; }, 0);
    var cashRev = store.cashLogs.reduce(function (a, c) { return a + c.total; }, 0);
    var totalOrders = confirmedOnline.length + store.cashLogs.length;
    var totalRev = onlineRev + cashRev;
    return {
      onlineOrders: confirmedOnline.length,
      cashOrders: store.cashLogs.length,
      totalOrders: totalOrders,
      onlineRev: onlineRev,
      cashRev: cashRev,
      totalRev: totalRev
    };
  }

  function renderOwnerHeader() {
    var m = getTodayLiveMetrics();
    document.getElementById('ownerBrandName').textContent = store.shopName;
    var badge = document.getElementById('ownerStatusBadge');
    badge.textContent = store.shopOpen ? '营业中' : '已收摊';
    badge.className = 'badge' + (store.shopOpen ? '' : ' is-closed');

    var waitCount = store.orders.filter(function (o) {
      return o.status === 'pending_pickup';
    }).length;
    document.getElementById('navQueueCount').textContent = waitCount > 0 ? ('(' + waitCount + ')') : '';
    document.getElementById('ownerMiniOrders').textContent = String(m.totalOrders);
    document.getElementById('ownerMiniRev').textContent = '¥' + m.totalRev;
  }

  function renderOwnerQueue() {
    var list = store.orders.filter(function (o) {
      if (state.queueFilter === 'all') return true;
      return o.status === state.queueFilter;
    });

    var box = document.getElementById('ownerQueueList');
    if (list.length === 0) {
      box.innerHTML = '<div style="padding:var(--sp-6);color:var(--tx-3)">当前筛选下没有订单</div>';
      return;
    }

    box.innerHTML = list.map(function (o) {
      var codeHtml = '';
      var subHtml = '';
      var actHtml = '';

      if (o.status === 'pending_pay') {
        codeHtml = '<div class="qcode wait-tag">待付款</div>';
        subHtml = '第 ' + o.seq + ' 单 · ' + o.time + ' · ¥' + o.total + ' 等待付款中';
        actHtml = '<span class="sec-note">待付款</span>';
      } else if (o.status === 'pending_pickup') {
        codeHtml = '<div class="qcode">' + o.code + '</div>';
        subHtml = '第 ' + o.seq + ' 单 · ' + o.time + ' · 线上已付 ¥' + o.total;
        actHtml = '<button class="mini-btn go" type="button" data-q-act="pickup" data-id="' + o.id + '">已取</button>';
      } else {
        codeHtml = '<div class="qcode">' + o.code + '</div>';
        subHtml = '第 ' + o.seq + ' 单 · ' + o.time + ' · ¥' + o.total + ' · 已完成';
        actHtml = '<span class="sec-note">已完成</span>';
      }

      return '<div class="qrow' + (o.status === 'completed' ? ' is-done' : '') + '">' +
        codeHtml +
        '<div class="qitems">' +
          '<div class="qitems-main">' + o.items.map(function (i) { return i.name + ' ×' + i.qty; }).join(' · ') + '</div>' +
          '<div class="qitems-sub">' + subHtml + '</div>' +
        '</div>' +
        '<div class="qact">' + actHtml + '</div>' +
      '</div>';
    }).join('');
  }

  function renderOwnerVerify() {
    var cells = document.querySelectorAll('#vin span');
    for (var i = 0; i < 4; i++) {
      cells[i].textContent = state.verifyInput[i] || '';
      cells[i].className = state.verifyInput[i] ? 'filled' : '';
    }

    var card = document.getElementById('verdictCard');

    if (state.verifyInput.length < 4) {
      card.className = 'verdict-card';
      card.innerHTML =
        '<div class="verdict-empty">' +
          '<b>等待输入 4 位取餐码</b>' +
          '<span>在左侧键盘输入学生报出的 4 位取餐码（如 A2B7），此处立即调出该笔订单的商品明细。</span>' +
        '</div>';
      return;
    }

    var matched = store.orders.find(function (o) {
      return o.code && o.code.toUpperCase() === state.verifyInput.toUpperCase();
    });

    if (!matched) {
      card.className = 'verdict-card bad';
      card.innerHTML =
        '<div class="verdict-empty">' +
          '<b style="color:var(--dg);font-size:var(--fs-9)">无此单 · ' + state.verifyInput + '</b>' +
          '<span>没有找到对应的订单，请核对学生手机上的 4 位取餐码。</span>' +
        '</div>';
      return;
    }

    var itemsRows = matched.items.map(function (it) {
      return '<div class="verdict-item-row">' +
        '<span>' + it.name + '</span>' +
        '<em>× ' + it.qty + '</em>' +
      '</div>';
    }).join('');

    if (matched.status === 'completed') {
      card.className = 'verdict-card bad';
      card.innerHTML =
        '<div>' +
          '<div class="sec-note">该码已核验过 · 一码一取防重复取货</div>' +
          '<div class="verdict-order-code" style="color:var(--tx-3);text-decoration:line-through;margin-block-start:var(--sp-2)">' + matched.code + '</div>' +
          '<div class="verdict-items-list" style="opacity:.6">' + itemsRows + '</div>' +
          '<div style="font-size:var(--fs-3);color:var(--tx-3)">第 ' + matched.seq + ' 单 · ' + matched.time + ' 下单 · 共 ¥' + matched.total + '</div>' +
        '</div>' +
        '<div style="padding:var(--sp-4);background:var(--dg-soft);color:var(--dg);border-radius:var(--r-1);font-weight:var(--fw-b);text-align:center">' +
          '× 此订单已完成取货，取餐码已失效' +
        '</div>';
    } else {
      card.className = 'verdict-card ok';
      card.innerHTML =
        '<div>' +
          '<div style="display:flex;align-items:baseline;justify-content:space-between">' +
            '<span class="sec-note">待取订单 · 第 ' + matched.seq + ' 单</span>' +
            '<span class="sec-note">' + matched.time + ' 下单 · 已付 ¥' + matched.total + '</span>' +
          '</div>' +
          '<div class="verdict-order-code" style="margin-block-start:var(--sp-2)">' + matched.code + '</div>' +
          '<div class="verdict-items-list">' + itemsRows + '</div>' +
        '</div>' +
        '<button class="cta" type="button" data-verify-confirm="' + matched.id + '" style="margin:0;width:100%;padding:var(--sp-5);font-size:var(--fs-6)">' +
          '确认给货 · 标记已取' +
        '</button>';
    }
  }

  function renderOwnerCash() {
    var grid = document.getElementById('cashItemGrid');
    grid.innerHTML = store.menu.map(function (m) {
      return buildProductCardHtml(m, state.cashDraft[m.id] || 0, 'data-cash-op', true);
    }).join('');

    var draftItems = [];
    var draftTotal = 0;
    var draftCount = 0;
    store.menu.forEach(function (m) {
      var q = state.cashDraft[m.id] || 0;
      if (q > 0 && !m.soldOut) {
        draftItems.push({ id: m.id, name: m.name, qty: q, price: m.price });
        draftTotal += q * m.price;
        draftCount += q;
      }
    });

    document.getElementById('cashDraftCountNote').textContent = '共 ' + draftCount + ' 件';

    var draftBox = document.getElementById('cashDraftList');
    if (draftItems.length === 0) {
      draftBox.innerHTML =
        '<div style="margin:auto;text-align:center;color:var(--tx-3);font-size:var(--fs-4)">' +
          '点左侧商品「+」号加入本笔现金单' +
        '</div>';
    } else {
      draftBox.innerHTML = draftItems.map(function (it) {
        return '<div class="cash-draft-row">' +
          '<span>' + it.name + ' × ' + it.qty + '</span>' +
          '<div style="display:flex;align-items:center;gap:var(--sp-3)">' +
            '<em>¥' + (it.price * it.qty) + '</em>' +
            '<div class="stepper">' +
              '<button class="step-btn minus" type="button" data-cash-op="minus" data-id="' + it.id + '">−</button>' +
              '<span class="step-qty">' + it.qty + '</span>' +
              '<button class="step-btn plus" type="button" data-cash-op="plus" data-id="' + it.id + '">+</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    document.getElementById('cashDraftTotal').textContent = String(draftTotal);
  }

  function renderOwnerManage() {
    var inName = document.getElementById('inputShopName');
    var inHours = document.getElementById('inputShopHours');
    var inNotice = document.getElementById('inputShopNotice');
    if (document.activeElement !== inName) inName.value = store.shopName;
    if (document.activeElement !== inHours) inHours.value = store.shopHours;
    if (document.activeElement !== inNotice) inNotice.value = store.notice;

    var openBtn = document.getElementById('toggleOpenBtn');
    openBtn.textContent = store.shopOpen ? '营业中（点此收摊）' : '已收摊（点此开摊）';
    openBtn.className = 'mini-btn' + (store.shopOpen ? ' go' : '');

    var listBox = document.getElementById('menuManageList');
    listBox.innerHTML = store.menu.map(function (m) {
      return '<div class="menu-manage-row">' +
        '<div class="rart" style="width:38px;height:38px;font-size:var(--fs-4)">' + m.art + '</div>' +
        '<div style="min-width:0">' +
          '<div style="font-weight:var(--fw-b);font-size:var(--fs-3)">' + m.name +
            (m.tag ? (' <span class="rtag' + (m.tag === '上新' ? ' new' : '') + '">' + m.tag + '</span>') : '') +
          '</div>' +
          '<div style="font-size:var(--fs-1);color:var(--tx-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + m.sub + '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:var(--sp-2);flex-wrap:wrap;justify-content:flex-end">' +
          '<span style="font-size:var(--fs-1);color:var(--tx-3)">¥</span>' +
          '<input class="price-mini-input" type="number" step="0.5" data-edit-price="' + m.id + '" value="' + m.price + '">' +
          '<input class="tag-mini-input" type="text" placeholder="自定义标签" data-edit-tag="' + m.id + '" value="' + (m.tag || '') + '">' +
          '<button class="pill" type="button" data-set-tag="招牌" data-id="' + m.id + '" aria-pressed="' + (m.tag === '招牌') + '">招牌</button>' +
          '<button class="pill" type="button" data-set-tag="上新" data-id="' + m.id + '" aria-pressed="' + (m.tag === '上新') + '">上新</button>' +
          (m.tag ? '<button class="pill" type="button" data-set-tag="" data-id="' + m.id + '">取消标签</button>' : '') +
          '<button class="pill" type="button" data-toggle-out="' + m.id + '" aria-pressed="' + m.soldOut + '">' +
            (m.soldOut ? '已售罄' : '在售') +
          '</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function ensureReconRecord(key) {
    if (!store.reconRecords[key]) {
      var parts = key.split(':');
      var gran = parts[0];
      var val = parts[1];
      var mult = gran === 'year' ? 190 : (gran === 'month' ? 20 : 1);
      store.reconRecords[key] = {
        label: val,
        onlineOrders: Math.round(48 * mult),
        cashOrders: Math.round(14 * mult),
        sysOnline: Math.round(450 * mult),
        sysCash: Math.round(125 * mult),
        supplyCost: Math.round(210 * mult),
        actualOnline: Math.round(450 * mult),
        actualCash: Math.round(125 * mult),
        mult: mult
      };
    }
    return store.reconRecords[key];
  }

  function renderReconDateControls() {
    var box = document.getElementById('reconDateControls');
    if (state.reconGran === 'day') {
      var curDate = state.reconKey.replace('day:', '');
      box.innerHTML =
        '<button class="pill" type="button" data-pick-key="day:2026-11-27" aria-pressed="' + (curDate === '2026-11-27') + '">今天 (11-27)</button>' +
        '<button class="pill" type="button" data-pick-key="day:2026-11-26" aria-pressed="' + (curDate === '2026-11-26') + '">昨天 (11-26)</button>' +
        '<button class="pill" type="button" data-pick-key="day:2026-11-25" aria-pressed="' + (curDate === '2026-11-25') + '">前天 (11-25)</button>' +
        '<input class="recon-select" id="reconDateInput" type="date" value="' + curDate + '">';
    } else if (state.reconGran === 'month') {
      var curMonth = state.reconKey.replace('month:', '');
      box.innerHTML =
        '<button class="pill" type="button" data-pick-key="month:2026-11" aria-pressed="' + (curMonth === '2026-11') + '">11月 (本月)</button>' +
        '<button class="pill" type="button" data-pick-key="month:2026-10" aria-pressed="' + (curMonth === '2026-10') + '">10月</button>' +
        '<button class="pill" type="button" data-pick-key="month:2026-09" aria-pressed="' + (curMonth === '2026-09') + '">9月</button>' +
        '<input class="recon-select" id="reconMonthInput" type="month" value="' + curMonth + '">';
    } else {
      var curYear = state.reconKey.replace('year:', '');
      box.innerHTML =
        '<button class="pill" type="button" data-pick-key="year:2026" aria-pressed="' + (curYear === '2026') + '">2026年</button>' +
        '<button class="pill" type="button" data-pick-key="year:2025" aria-pressed="' + (curYear === '2025') + '">2025年</button>';
    }
  }

  function renderOwnerRecon() {
    renderReconDateControls();

    var rec = ensureReconRecord(state.reconKey);
    var liveM = getTodayLiveMetrics();

    var onlineOrders = rec.isLiveToday ? liveM.onlineOrders : rec.onlineOrders;
    var cashOrders = rec.isLiveToday ? liveM.cashOrders : rec.cashOrders;
    var totalOrders = onlineOrders + cashOrders;

    var sysOnline = rec.isLiveToday ? liveM.onlineRev : rec.sysOnline;
    var sysCash = rec.isLiveToday ? liveM.cashRev : rec.sysCash;
    var sysTotal = sysOnline + sysCash;

    if (rec.actualOnline === null) rec.actualOnline = sysOnline;
    if (rec.actualCash === null) rec.actualCash = sysCash;

    var inCost = document.getElementById('inputSupplyCost');
    var inPlat = document.getElementById('inputPlatformActual');
    var inCash = document.getElementById('inputCashActual');

    if (document.activeElement !== inCost) inCost.value = String(rec.supplyCost);
    if (document.activeElement !== inPlat) inPlat.value = String(rec.actualOnline);
    if (document.activeElement !== inCash) inCash.value = String(rec.actualCash);

    var costVal = parseFloat(inCost.value) || 0;
    var platVal = parseFloat(inPlat.value) || 0;
    var cashVal = parseFloat(inCash.value) || 0;
    var actualTotal = platVal + cashVal;
    var netProfit = actualTotal - costVal;
    var marginPct = actualTotal > 0 ? Math.round((netProfit / actualTotal) * 100) : 0;
    var avgTicket = totalOrders > 0 ? (actualTotal / totalOrders) : 0;

    document.getElementById('reconFormTitle').textContent = rec.label + ' · 收支与进货录入';
    document.getElementById('salesRankTitle').textContent = rec.label + ' · 各商品销售情况';

    document.getElementById('kpiTotalOrders').textContent = totalOrders + ' 单';
    document.getElementById('kpiOrderSplit').textContent =
      '线上 ' + onlineOrders + ' 单 · 现金 ' + cashOrders + ' 单';

    document.getElementById('kpiTotalRev').textContent = '¥' + actualTotal;
    document.getElementById('kpiRevSplit').textContent =
      '线上实收 ¥' + platVal + ' · 现金实收 ¥' + cashVal;

    document.getElementById('kpiTotalCost').textContent = '¥' + costVal;
    document.getElementById('kpiAvgTicket').textContent = '平均客单价 ¥' + avgTicket.toFixed(1);

    document.getElementById('kpiNetProfit').textContent = (netProfit >= 0 ? '¥' : '-¥') + Math.abs(netProfit).toFixed(0);
    document.getElementById('kpiMarginNote').textContent =
      '收入 ¥' + actualTotal + ' − 进货 ¥' + costVal + '（毛利率 ' + marginPct + '%）';

    document.getElementById('reconExpectedTotal').textContent = '¥' + sysTotal.toFixed(2);
    document.getElementById('reconActualTotal').textContent = '¥' + actualTotal.toFixed(2);

    var diff = actualTotal - sysTotal;
    var diffBanner = document.getElementById('reconDiffBanner');
    var diffVal = document.getElementById('reconDiffValue');

    if (Math.abs(diff) < 0.01) {
      diffBanner.style.background = 'var(--ok-soft)';
      diffBanner.style.color = 'var(--ok)';
      diffVal.textContent = '¥0.00 · 账实一致';
    } else if (diff > 0) {
      diffBanner.style.background = 'var(--wn-soft)';
      diffBanner.style.color = 'var(--wn)';
      diffVal.textContent = '+¥' + diff.toFixed(2) + ' · 实收多于记账';
    } else {
      diffBanner.style.background = 'var(--dg-soft)';
      diffBanner.style.color = 'var(--dg)';
      diffVal.textContent = '-¥' + Math.abs(diff).toFixed(2) + ' · 实收少于记账';
    }

    var mult = rec.mult || 1;
    var ranked = store.menu.map(function (m) {
      var soldCount = Math.round(m.daySold * mult);
      return {
        name: m.name,
        tag: m.tag,
        price: m.price,
        sold: soldCount,
        rev: soldCount * m.price
      };
    }).sort(function (a, b) { return b.rev - a.rev; });

    var top = ranked[0];
    document.getElementById('topSellerNote').textContent =
      top ? ('卖得最好：' + top.name + '（' + top.sold + ' 份 / ¥' + top.rev + '）') : '—';

    var maxRev = Math.max(1, top ? top.rev : 1);
    document.getElementById('salesRankList').innerHTML = ranked.map(function (it, idx) {
      var w = Math.round((it.rev / maxRev) * 100);
      return '<div class="rank-row">' +
        '<b style="font-family:var(--ff-n);color:var(--tx-3)">' + (idx + 1) + '</b>' +
        '<div>' +
          '<div style="display:flex;justify-content:space-between;align-items:baseline">' +
            '<b>' + it.name + (it.tag ? (' <span class="rtag' + (it.tag === '上新' ? ' new' : '') + '">' + it.tag + '</span>') : '') + '</b>' +
            '<span class="sec-note">' + it.sold + ' 份 × ¥' + it.price + '</span>' +
          '</div>' +
          '<div class="rank-bar-wrap"><div class="rank-bar-fill" style="width:' + w + '%"></div></div>' +
        '</div>' +
        '<b style="font-family:var(--ff-n)">¥' + it.rev + '</b>' +
      '</div>';
    }).join('');
  }

  function renderAll() {
    renderStudentHome();
    renderStudentPay();
    renderStudentCode();
    renderStudentMine();
    renderOwnerHeader();
    renderOwnerQueue();
    renderOwnerVerify();
    renderOwnerCash();
    renderOwnerManage();
    renderOwnerRecon();
  }

  /* ==========================================================================
     11 · 事件绑定
     ========================================================================== */
  document.addEventListener('click', function (e) {
    // 1. 学生首页购物车加减
    var cartBtn = e.target.closest('[data-cart-op]');
    if (cartBtn) {
      e.stopPropagation();
      var id = cartBtn.dataset.id;
      var op = cartBtn.dataset.cartOp;
      var item = store.menu.find(function (m) { return m.id === id; });
      if (!item || !store.shopOpen || item.soldOut) return;
      var cur = state.cart[id] || 0;
      if (op === 'plus') state.cart[id] = cur + 1;
      else if (op === 'minus') {
        if (cur <= 1) delete state.cart[id];
        else state.cart[id] = cur - 1;
      }
      renderStudentHome();
      return;
    }

    // 2. 摊主现金记账加减
    var cashBtn = e.target.closest('[data-cash-op]');
    if (cashBtn) {
      e.stopPropagation();
      var cid = cashBtn.dataset.id;
      var cop = cashBtn.dataset.cashOp;
      var cItem = store.menu.find(function (m) { return m.id === cid; });
      if (!cItem || cItem.soldOut) return;
      var cCur = state.cashDraft[cid] || 0;
      if (cop === 'plus') state.cashDraft[cid] = cCur + 1;
      else if (cop === 'minus') {
        if (cCur <= 1) delete state.cashDraft[cid];
        else state.cashDraft[cid] = cCur - 1;
      }
      renderOwnerCash();
      return;
    }

    // 3. 点击商品卡片空白处 +1
    var rcard = e.target.closest('.rcard[data-card-scope]');
    if (rcard && !e.target.closest('.stepper')) {
      var scope = rcard.dataset.cardScope;
      var itemId = rcard.dataset.itemId;
      var mItem = store.menu.find(function (m) { return m.id === itemId; });
      if (!mItem || mItem.soldOut) return;
      if (scope === 'data-cart-op') {
        if (!store.shopOpen) return;
        state.cart[itemId] = (state.cart[itemId] || 0) + 1;
        renderStudentHome();
      } else if (scope === 'data-cash-op') {
        state.cashDraft[itemId] = (state.cashDraft[itemId] || 0) + 1;
        renderOwnerCash();
      }
      return;
    }

    // 4. 页面跳转
    var jump = e.target.closest('[data-jump]');
    if (jump) {
      e.preventDefault();
      setScreen(jump.dataset.jump);
      return;
    }

    // 5. 学生底部 Tab
    var tab = e.target.closest('.tab');
    if (tab) {
      setScreen(tab.dataset.tab);
      return;
    }

    // 6. 摊主顶部导航
    var ownerTab = e.target.closest('[data-owner-sc]');
    if (ownerTab) {
      setScreen(ownerTab.dataset.ownerSc);
      return;
    }

    // 7. 我的订单点击查看取餐码
    var openOrd = e.target.closest('[data-open-order]');
    if (openOrd) {
      state.activeOrderId = openOrd.dataset.openOrder;
      setScreen('code');
      return;
    }

    // 8. 队列筛选
    var qf = e.target.closest('[data-qfilter]');
    if (qf) {
      state.queueFilter = qf.dataset.qfilter;
      [].forEach.call(document.querySelectorAll('[data-qfilter]'), function (b) {
        b.setAttribute('aria-pressed', String(b === qf));
      });
      renderOwnerQueue();
      requestAnimationFrame(refreshAllScrollFades);
      return;
    }

    // 9. 队列点「已取」
    var qAct = e.target.closest('[data-q-act="pickup"]');
    if (qAct) {
      var targetOrd = store.orders.find(function (o) { return o.id === qAct.dataset.id; });
      if (targetOrd) {
        targetOrd.status = 'completed';
        saveStore();
        renderAll();
        toast('已核验取餐：' + targetOrd.code);
      }
      return;
    }

    // 10. 核验页确认给货
    var vConfirm = e.target.closest('[data-verify-confirm]');
    if (vConfirm) {
      var vOrd = store.orders.find(function (o) { return o.id === vConfirm.dataset.verifyConfirm; });
      if (vOrd && vOrd.status === 'pending_pickup') {
        vOrd.status = 'completed';
        saveStore();
        renderAll();
        toast('✓ 已核验给货：' + vOrd.code);
      }
      return;
    }

    // 11. 商品管理：快捷设标签
    var setTagBtn = e.target.closest('[data-set-tag]');
    if (setTagBtn) {
      var prod = store.menu.find(function (m) { return m.id === setTagBtn.dataset.id; });
      if (prod) {
        var nextTag = setTagBtn.dataset.setTag;
        prod.tag = (prod.tag === nextTag) ? '' : nextTag;
        saveStore();
        renderAll();
        toast(prod.name + (prod.tag ? (' 标签已设为：' + prod.tag) : ' 已取消标签'));
      }
      return;
    }

    // 12. 商品管理：切换售罄/在售
    var toggleOut = e.target.closest('[data-toggle-out]');
    if (toggleOut) {
      var pOut = store.menu.find(function (m) { return m.id === toggleOut.dataset.toggleOut; });
      if (pOut) {
        pOut.soldOut = !pOut.soldOut;
        saveStore();
        renderAll();
        toast(pOut.name + ' 已设为：' + (pOut.soldOut ? '今日售罄' : '在售'));
      }
      return;
    }

    // 13. 对账：切换粒度
    var granBtn = e.target.closest('[data-gran]');
    if (granBtn) {
      var g = granBtn.dataset.gran;
      state.reconGran = g;
      if (g === 'day') state.reconKey = 'day:2026-11-27';
      else if (g === 'month') state.reconKey = 'month:2026-11';
      else state.reconKey = 'year:2026';

      [].forEach.call(document.querySelectorAll('[data-gran]'), function (b) {
        b.setAttribute('aria-pressed', String(b === granBtn));
      });
      renderOwnerRecon();
      return;
    }

    // 14. 对账：点击具体日期/月份/年份快捷胶囊
    var pickKeyBtn = e.target.closest('[data-pick-key]');
    if (pickKeyBtn) {
      state.reconKey = pickKeyBtn.dataset.pickKey;
      renderOwnerRecon();
      return;
    }
  });

  function recordSoldItems(items) {
    items.forEach(function (it) {
      var m = store.menu.find(function (x) { return x.id === it.id; });
      if (m) m.daySold += it.qty;
    });
  }

  /* ---------- 首页底部购物车：点击展开 / 收起抽屉 ---------- */
  document.getElementById('cartToggleBtn').addEventListener('click', function () {
    state.cartExpanded = !state.cartExpanded;
    renderStudentHome();
  });

  document.getElementById('cartBackdrop').addEventListener('click', function () {
    state.cartExpanded = false;
    renderStudentHome();
  });

  document.getElementById('cartClearBtn').addEventListener('click', function () {
    state.cart = {};
    state.cartExpanded = false;
    renderStudentHome();
  });

  document.getElementById('cartCheckoutBtn').addEventListener('click', function () {
    if (getCartSummary().totalQty <= 0) return;
    state.cartExpanded = false;
    setScreen('pay');
  });

  /* ---------- 队列底部大刷新按钮 ---------- */
  document.getElementById('queueRefreshBtn').addEventListener('click', function () {
    document.getElementById('queueSyncTime').textContent = '最新同步：' + nowTimeStr();
    renderOwnerQueue();
    toast('✓ 队列已实时刷新同步');
  });

  /* ---------- 学生付款确认 ---------- */
  document.getElementById('confirmPayBtn').addEventListener('click', function () {
    var summary = getCartSummary();
    if (summary.totalQty <= 0) {
      setScreen('home');
      return;
    }
    var seq = store.orderSeq++;
    var newCode = generateUniquePickupCode();
    recordSoldItems(summary.items);
    store.reconRecords['day:2026-11-27'].actualOnline = null;

    var newOrder = {
      id: 'ORD-' + seq,
      seq: seq,
      code: newCode,
      status: 'pending_pickup',
      time: nowTimeStr(),
      total: summary.totalPrice,
      items: summary.items
    };

    store.orders.unshift(newOrder);
    state.cart = {};
    state.activeOrderId = newOrder.id;
    saveStore();
    setScreen('code');
  });

  /* ---------- 现金快速记账提交 ---------- */
  document.getElementById('cashClearDraftBtn').addEventListener('click', function () {
    state.cashDraft = {};
    renderOwnerCash();
  });

  document.getElementById('cashSubmitBtn').addEventListener('click', function () {
    var items = [];
    var total = 0;
    store.menu.forEach(function (m) {
      var q = state.cashDraft[m.id] || 0;
      if (q > 0 && !m.soldOut) {
        items.push({ id: m.id, name: m.name, qty: q, price: m.price });
        total += q * m.price;
      }
    });
    if (items.length === 0) {
      toast('请先点选商品');
      return;
    }
    recordSoldItems(items);
    store.cashLogs.unshift({
      id: 'CASH-' + Date.now(),
      time: nowTimeStr(),
      total: total,
      summary: items.map(function (i) { return i.name + '×' + i.qty; }).join(' · '),
      items: items
    });
    state.cashDraft = {};
    store.reconRecords['day:2026-11-27'].actualCash = null;
    saveStore();
    renderAll();
    toast('✓ 现金记一单完成（¥' + total + '，已计入今日现金收入）');
  });

  /* ---------- 商家设置与商品自定义标签/改价/上新 ---------- */
  document.getElementById('inputShopName').addEventListener('input', function (e) {
    store.shopName = e.target.value.trim() || '小金肚';
    saveStore();
    renderAll();
  });

  document.getElementById('inputShopHours').addEventListener('input', function (e) {
    store.shopHours = e.target.value.trim() || '校门口 · 16:30 – 19:00';
    saveStore();
    renderAll();
  });

  document.getElementById('inputShopNotice').addEventListener('input', function (e) {
    store.notice = e.target.value.trim() || '今日营业中';
    saveStore();
    renderAll();
  });

  document.getElementById('toggleOpenBtn').addEventListener('click', function () {
    store.shopOpen = !store.shopOpen;
    saveStore();
    renderAll();
    toast(store.shopOpen ? '已开摊营业' : '已切换为收摊状态');
  });

  document.addEventListener('change', function (e) {
    var priceIn = e.target.closest('[data-edit-price]');
    if (priceIn) {
      var prod = store.menu.find(function (m) { return m.id === priceIn.dataset.editPrice; });
      var val = parseFloat(priceIn.value);
      if (prod && val > 0) {
        prod.price = val;
        saveStore();
        renderAll();
        toast(prod.name + ' 价格已更新为 ¥' + val);
      }
      return;
    }

    var tagIn = e.target.closest('[data-edit-tag]');
    if (tagIn) {
      var tProd = store.menu.find(function (m) { return m.id === tagIn.dataset.editTag; });
      if (tProd) {
        tProd.tag = tagIn.value.trim();
        saveStore();
        renderAll();
        toast(tProd.name + (tProd.tag ? (' 标签已设为：' + tProd.tag) : ' 已取消标签'));
      }
      return;
    }

    if (e.target.id === 'reconDateInput' && e.target.value) {
      state.reconKey = 'day:' + e.target.value;
      renderOwnerRecon();
      return;
    }
    if (e.target.id === 'reconMonthInput' && e.target.value) {
      state.reconKey = 'month:' + e.target.value;
      renderOwnerRecon();
      return;
    }
  });

  document.getElementById('addNewProdBtn').addEventListener('click', function () {
    var nameIn = document.getElementById('newProdName');
    var subIn = document.getElementById('newProdSub');
    var priceIn = document.getElementById('newProdPrice');
    var tagIn = document.getElementById('newProdTag');
    var name = nameIn.value.trim();
    var sub = subIn.value.trim() || '现做热卖';
    var price = parseFloat(priceIn.value);
    var customTag = tagIn.value.trim();
    if (!name || !(price > 0)) {
      toast('请填写新商品名称与价格');
      return;
    }
    store.menu.unshift({
      id: 'prod_' + Date.now(),
      art: name.charAt(0),
      name: name,
      sub: sub,
      price: price,
      tag: customTag,
      soldOut: false,
      daySold: 0
    });
    nameIn.value = '';
    subIn.value = '';
    priceIn.value = '';
    tagIn.value = '';
    saveStore();
    renderAll();
    toast('已添加商品：' + name);
  });

  /* ---------- 核验键盘 ---------- */
  document.getElementById('kp').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var k = b.dataset.k;
    if (k === 'del') state.verifyInput = state.verifyInput.slice(0, -1);
    else if (k === 'clr') state.verifyInput = '';
    else if (state.verifyInput.length < 4) state.verifyInput += k;
    renderOwnerVerify();
  });

  document.addEventListener('keydown', function (e) {
    if (state.screen !== 'verify') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    var k = e.key.toUpperCase();
    if (/^[0-9A-D]$/.test(k)) {
      if (state.verifyInput.length < 4) state.verifyInput += k;
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      state.verifyInput = state.verifyInput.slice(0, -1);
    } else if (e.key === 'Escape') {
      state.verifyInput = '';
    } else return;
    renderOwnerVerify();
  });

  /* ---------- 对账输入实时联动 ---------- */
  document.getElementById('inputSupplyCost').addEventListener('input', function (e) {
    var rec = ensureReconRecord(state.reconKey);
    rec.supplyCost = parseFloat(e.target.value) || 0;
    saveStore();
    renderOwnerRecon();
  });

  document.getElementById('inputPlatformActual').addEventListener('input', function (e) {
    var rec = ensureReconRecord(state.reconKey);
    rec.actualOnline = parseFloat(e.target.value) || 0;
    saveStore();
    renderOwnerRecon();
  });

  document.getElementById('inputCashActual').addEventListener('input', function (e) {
    var rec = ensureReconRecord(state.reconKey);
    rec.actualCash = parseFloat(e.target.value) || 0;
    saveStore();
    renderOwnerRecon();
  });

  /* ---------- 重置演示数据 ---------- */
  document.getElementById('resetDemoBtn').addEventListener('click', function () {
    store = createDefaultStore();
    state.cart = { kaochang: 1, shouzhuab: 1 };
    state.cartExpanded = false;
    state.activeOrderId = 'ORD-27';
    state.verifyInput = 'A2B7';
    saveStore();
    renderAll();
    toast('已恢复默认演示数据');
  });

  /* ==========================================================================
     12 · 画廊对比模式
     ========================================================================== */
  function galUrl(skin, screen) {
    return location.pathname +
      '?skin=' + encodeURIComponent(skin) +
      '&screen=' + encodeURIComponent(screen) +
      '&bare=1';
  }

  function buildGallery() {
    if (gal.built) return;
    gal.built = true;

    SKINS.forEach(function (s) {
      // 画面里不放任何覆盖物:预览就是手机页面本身,一像素都不盖
      var box = document.createElement('div');
      box.className = 'gbox';
      box.dataset.galSkin = s[0];
      box.title = s[1] + ' · ' + s[2];
      box.setAttribute('aria-label', '切换到' + s[1] + '主题');
      box.setAttribute('role', 'button');
      box.tabIndex = 0;

      var f = document.createElement('iframe');
      f.loading = 'lazy';
      f.setAttribute('title', s[1] + '主题预览');
      f.src = galUrl(s[0], state.screen);
      box.appendChild(f);

      // 点哪个主题,就用哪个主题回到单页
      box.addEventListener('click', function () { exitGallery(s[0]); });
      box.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          exitGallery(s[0]);
        }
      });

      galGrid.appendChild(box);
      gal.frames.push({ skin: s[0], el: f, acked: 0 });
    });
  }

  function pushScreenTo(frameEl, screen, seq) {
    try {
      if (frameEl.contentWindow) {
        frameEl.contentWindow.postMessage({ type: 'tan-screen', screen: screen, seq: seq }, '*');
      }
    } catch (e) {}
  }

  /**
   * 对比模式:把当前屏同步给三个预览,外层一概不动。
   *
   * 走 postMessage 而不是改 src,是为了不重载、不白闪。
   * 但 file:// 下 iframe 是跨源的,消息可能送不进还没挂好监听文档,
   * 所以每个预览必须回 ack;260ms 没回的直接退回改 src 重载,保证一定切得动。
   */
  function broadcastScreen(screen) {
    gal.screen = screen;

    // 学生端是手机,摊主端是平板;预览尺寸跟着屏走
    var mode = TABLET_SCREENS[screen] ? 'tablet' : 'phone';
    if (gallery.dataset.galMode !== mode) gallery.dataset.galMode = mode;

    gal.seq += 1;
    var seq = gal.seq;
    var frames = gal.frames;

    frames.forEach(function (f) {
      f.acked = 0;
      pushScreenTo(f.el, screen, seq);
    });

    setTimeout(function () {
      if (seq !== gal.seq) return;           // 已经又切过一次,这一轮作废
      frames.forEach(function (f) {
        if (f.acked === seq) return;
        var want = galUrl(f.skin, screen);
        if (f.el.getAttribute('src') === want) return;   // 本来就是这个屏,不必重载
        f.el.src = want;                     // 兜底:重载一定能到
      });
    }, 260);
  }

  // 预览收到切屏指令后回 ack;用它判断 postMessage 是否真的送达
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || d.type !== 'tan-screen-ack') return;
    gal.frames.forEach(function (f) {
      if (f.el.contentWindow === e.source) f.acked = d.seq;
    });
  });

  var bSingle = document.getElementById('modeSingle');
  var bGallery = document.getElementById('modeGallery');

  function enterGallery() {
    if (gal.open) return;
    buildGallery();
    gal.open = true;
    document.body.classList.add('in-gallery');

    gallery.setAttribute('data-on', '');
    stage.hidden = true;
    bSingle.setAttribute('aria-pressed', 'false');
    bGallery.setAttribute('aria-pressed', 'true');

    broadcastScreen(state.screen);
    syncSkinPills();
    syncScreenPills();
    updateUrl();

    if (!gal.hinted) {
      gal.hinted = true;
      setTimeout(function () {
        toast('对比模式 · 主题已冻结，点任一卡片切换');
      }, 120);
    }
  }

  function exitGallery(skin) {
    if (!gal.open) return;
    gal.open = false;
    document.body.classList.remove('in-gallery');

    gallery.removeAttribute('data-on');
    stage.hidden = false;
    bSingle.setAttribute('aria-pressed', 'true');
    bGallery.setAttribute('aria-pressed', 'false');

    syncSkinPills();
    syncScreenPills();

    if (skin && skin !== state.skin) setSkin(skin);
    setScreen(state.screen);
  }

  bSingle.addEventListener('click', function () { exitGallery(); });
  bGallery.addEventListener('click', enterGallery);

  /* ==========================================================================
     13 · 启动
     ========================================================================== */
  if (q.get('bare')) {
    document.body.classList.add('bare');

    // 对比模式的预览由外层驱动:外层点「屏幕」,这里跟着切
    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d || d.type !== 'tan-screen') return;

      var target = pick(String(d.screen), SCREEN_IDS, null);

      // 先回执,外层靠它判断这条消息有没有真的送到
      try {
        window.parent.postMessage({ type: 'tan-screen-ack', seq: d.seq, screen: d.screen }, '*');
      } catch (err) {}

      if (!target) return;
      if (target === state.screen) return;
      setScreen(target);
    });
  }

  root.dataset.skin = state.skin;
  syncFx();
  bindAllScrollFades();
  setScreen(state.screen);
})();
