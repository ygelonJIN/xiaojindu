(function () {
  'use strict';

  /* ==========================================================================
     1 · 主题与屏幕配置
     ========================================================================== */
  var SKINS = [
    ['default', '默认', 'SWISS'],
    ['blue',    '蓝',   'STICKER']
  ];

  /* 学生端 5 屏：首页 / 付款 / 取餐码 / 我的订单 / 玩法 */
  var SCREENS = [
    ['home',   '首页'],
    ['pay',    '付款'],
    ['code',   '取餐码'],
    ['find',   '我的订单'],
    ['play',   '玩法'],
    ['queue',  '摊主·队列'],
    ['verify', '摊主·核验'],
    ['reset',  '摊主·密码重置'],
    ['cash',   '摊主·现金'],
    ['manage', '摊主·管理'],
    ['recon',  '摊主·对账'],
    ['playadmin', '摊主·玩法']
  ];

  var TABLET_SCREENS = { queue: 1, verify: 1, reset: 1, cash: 1, manage: 1, recon: 1, playadmin: 1 };
  var FX_KEYS = ['awning', 'title', 'card', 'code', 'press', 'bg'];
  var STORAGE_KEY = 'xiaotan_proto_v47_state';
  var CLAIM_SECONDS = 10;   /* 选「自定义 or 随机」的窗口 */
  var CUSTOM_SECONDS = 30;  /* 点了自定义之后，输入并锁定的窗口 */

  /* 老客阶梯：按同一身份（people.id）累计「已付款」订单数给折扣 */
  var LOYAL_TIERS = [
    { min: 20, rate: 0.30, label: '7 折' },
    { min: 10, rate: 0.20, label: '8 折' },
    { min: 5,  rate: 0.10, label: '9 折' }
  ];
  /* 评价：整体三档（口味标签写在校验区里，摊主端按标签汇总） */
  var RV_RATINGS = { good: '好吃', ok: '一般', bad: '踩雷' };

  /* 签文只有一句话，直接贴在四位取餐码下面。
     必须定义在 loadStore() 之前：老数据缺 slip 时，启动阶段就会补签文。 */
  var SLIP_LINES = [
    '刚出锅的都在等你，今晚允许早点回宿舍躺平。',
    '吃饱才有力气赶作业，今天效率翻倍。',
    '风再大也要吃热乎的，今天心情 +100。',
    '不早不晚刚出锅，今天轮到你走好运。',
    '烦心事交给明天，今晚先把烤肠吃香。',
    '这一口热乎的，值得你多走两步来摊位。'
  ];

  /* ==========================================================================
     2 · 初始演示数据（店名暂定：小金肚）
     ========================================================================== */

  /* 品类：首页筛选的维度，摊主可改商品的品类归属。
     默认勾选只取「正餐 + 小吃 + 饮品」，甜品与盲盒默认不勾——
     首页首屏永远是"今天该吃什么"，不是把 20 样全摊给学生。 */
  var CATS = [
    { id: 'staple',  label: '主食' },
    { id: 'snack',   label: '小吃' },
    { id: 'drink',   label: '饮品' },
    { id: 'sweet',   label: '甜品' },
    { id: 'mystery', label: '盲盒' }
  ];
  var CAT_IDS = CATS.map(function (c) { return c.id; });
  var DEFAULT_CATS = ['staple', 'snack', 'drink'];

  /* 老数据没有 cat 字段，靠 id 反推一次；认不出来的一律算主食 */
  var CAT_OF = {
    manghe: 'mystery',
    kaochang: 'snack', guandong: 'snack', tudou: 'snack',
    chuntian: 'snack', youtiao: 'snack', xiangchang: 'snack',
    shouzhuab: 'staple', roujiamo: 'staple', jidanbing: 'staple',
    kaolengmian: 'staple', guilin: 'staple', jianbing: 'staple', chaomian: 'staple',
    suanmei: 'drink', doujiang: 'drink', naicha: 'drink',
    bingfen: 'sweet', tanghulu: 'sweet', shuiguo: 'sweet'
  };

  function catOfProduct(m) {
    if (m && CAT_IDS.indexOf(m.cat) >= 0) return m.cat;
    if (m && m.isMystery) return 'mystery';
    return (m && CAT_OF[m.id]) || 'staple';
  }

  function catLabel(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i].label;
    return '其他';
  }

  function normalizeCatIds(list) {
    var src = Array.isArray(list) ? list : [];
    return CAT_IDS.filter(function (id) { return src.indexOf(id) >= 0; });
  }

  function createDefaultStore() {
    var s = {
      shopName: '小金肚',
      shopHours: '校门口 · 16:30 – 19:00',
      shopOpen: true,
      notice: '今日有冰粉，卖完收摊。支持自选取餐时间与自定义 4 位取餐码。',
      orderSeq: 29,
      _v47: true,
      menu: [
        { id: 'manghe',    art: '盒', name: '今日小金肚盲盒', sub: '随机 2 样热卖', price: 9, tag: '盲盒', soldOut: false, isMystery: true,  daySold: 19 },
        { id: 'kaochang',  art: '烤', name: '烤肠',           sub: '现烤脆皮 · 椒盐 / 微辣',          price: 3, tag: '招牌', soldOut: false, isMystery: false, daySold: 26 },
        { id: 'guandong',  art: '煮', name: '关东煮',         sub: '萝卜 · 鱼丸 · 昆布按串选',        price: 2, tag: '',     soldOut: false, isMystery: false, daySold: 38 },
        { id: 'shouzhuab', art: '饼', name: '手抓饼',         sub: '原味 8 · 加蛋 10 · 加肠 12',      price: 8, tag: '招牌', soldOut: false, isMystery: false, daySold: 18 },
        { id: 'tudou',     art: '豆', name: '狼牙土豆',       sub: '糖醋麻辣 · 大份 8 小份 6',        price: 6, tag: '',     soldOut: false, isMystery: false, daySold: 15 },
        { id: 'roujiamo',  art: '馍', name: '肉夹馍',         sub: '老潼关酥饼 · 肥瘦自选',          price: 10, tag: '上新', soldOut: false, isMystery: false, daySold: 14 },
        { id: 'suanmei',   art: '汤', name: '酸梅汤',         sub: '桂花冰镇 · 500ml',                price: 5, tag: '',     soldOut: false, isMystery: false, daySold: 12 },
        { id: 'bingfen',   art: '冰', name: '红糖冰粉',       sub: '手搓冰粉 · 山楂糍粑',            price: 6, tag: '上新', soldOut: true,  isMystery: false, daySold: 20 },
        { id: 'jidanbing', art: '蛋', name: '鸡蛋灌饼',       sub: '现摊 · 加生菜加甜辣',            price: 7, tag: '',     soldOut: false, isMystery: false, daySold: 11 },
        { id: 'kaolengmian', art: '冷', name: '烤冷面',       sub: '酸甜 / 咸香 · 加蛋加肠',         price: 8, tag: '招牌', soldOut: false, isMystery: false, daySold: 22 },
        { id: 'guilin',    art: '粉', name: '桂林米粉',       sub: '卤水干捞 · 加酸豆角',            price: 9, tag: '',     soldOut: false, isMystery: false, daySold: 9 },
        { id: 'doujiang',  art: '浆', name: '现磨豆浆',       sub: '无糖 / 微糖 · 350ml',            price: 2, tag: '',     soldOut: false, isMystery: false, daySold: 31 },
        { id: 'chuntian',  art: '卷', name: '炸春卷',         sub: '三只一份 · 现炸',                price: 4, tag: '',     soldOut: false, isMystery: false, daySold: 7 },
        { id: 'tanghulu',  art: '糖', name: '冰糖葫芦',       sub: '山楂五颗 · 挂糖壳',              price: 5, tag: '上新', soldOut: false, isMystery: false, daySold: 6 },
        { id: 'jianbing',  art: '煎', name: '煎饼果子',       sub: '绿豆面 · 加薄脆加肠',            price: 9, tag: '招牌', soldOut: false, isMystery: false, daySold: 17 },
        { id: 'youtiao',   art: '条', name: '现炸油条',       sub: '两根一份 · 趁热',                price: 3, tag: '',     soldOut: false, isMystery: false, daySold: 12 },
        { id: 'chaomian',  art: '面', name: '铁板炒面',       sub: '加蛋加肠 · 微辣可调',            price: 10, tag: '',     soldOut: false, isMystery: false, daySold: 8 },
        { id: 'xiangchang',art: '香', name: '台湾香肠',       sub: '切花刀 · 现烤',                  price: 5, tag: '',     soldOut: false, isMystery: false, daySold: 13 },
        { id: 'naicha',    art: '茶', name: '珍珠奶茶',       sub: '中杯 · 三分糖',                  price: 7, tag: '上新', soldOut: false, isMystery: false, daySold: 25 },
        { id: 'shuiguo',   art: '果', name: '水果拼盒',       sub: '当季三样 · 冰镇',                price: 8, tag: '',     soldOut: false, isMystery: false, daySold: 4 }
      ],
      orders: [
        {
          id: 'ORD-27', seq: 27, code: '3742', isCustomCode: false, etaMode: 'custom',
          date: '11月27日', eta: '17:30', etaMin: 1050,
          status: 'pending_pickup', time: '16:39', total: 14,
          items: [
            { id: 'kaochang', name: '烤肠', qty: 2, price: 3 },
            { id: 'shouzhuab', name: '手抓饼', qty: 1, price: 8 }
          ],
          slip: '刚出锅的都在等你，今晚允许早点回宿舍躺平。'
        },
        {
          id: 'ORD-26', seq: 26, code: 'LOVE', isCustomCode: true, etaMode: 'now',
          date: '11月27日', eta: '16:44', etaMin: 1004,
          status: 'pending_pickup', time: '16:37', total: 14,
          items: [
            { id: 'manghe', name: '今日小金肚盲盒', qty: 1, price: 9, isMystery: true },
            { id: 'suanmei', name: '酸梅汤', qty: 1, price: 5 }
          ],
          slip: '今天这顿吃完，DDL 自动退散。'
        },
        {
          id: 'ORD-25', seq: 25, code: '8061', isCustomCode: false, etaMode: 'now',
          date: '11月27日', eta: '16:47', etaMin: 1007,
          status: 'pending_pickup', time: '16:35', total: 20,
          items: [
            { id: 'roujiamo', name: '肉夹馍', qty: 2, price: 10 }
          ],
          slip: '吃饱才有力气赶作业，今天效率翻倍。'
        },
        {
          id: 'ORD-28', seq: 28, code: '9157', isCustomCode: false, etaMode: 'custom',
          date: '11月27日', eta: '18:40', etaMin: 1120,
          status: 'pending_pickup', time: '16:52', total: 48,
          items: [
            { id: 'kaolengmian', name: '烤冷面', qty: 2, price: 8 },
            { id: 'kaochang', name: '烤肠', qty: 3, price: 3 },
            { id: 'guandong', name: '关东煮', qty: 4, price: 2 },
            { id: 'doujiang', name: '现磨豆浆', qty: 2, price: 2 },
            { id: 'chuntian', name: '炸春卷', qty: 1, price: 4 },
            { id: 'jidanbing', name: '鸡蛋灌饼', qty: 1, price: 7 },
            { id: 'tanghulu', name: '冰糖葫芦', qty: 1, price: 5 }
          ],
          slip: '这么多，是给整间宿舍带的吧。'
        },
        {
          id: 'ORD-24', seq: 24, code: '', etaMode: 'custom', date: '11月26日', eta: '18:10', etaMin: 1090,
          status: 'pending_pay', time: '16:33', total: 10,
          items: [{ id: 'guandong', name: '关东煮', qty: 5, price: 2 }]
        },
        {
          id: 'ORD-23', seq: 23, code: '4802', isCustomCode: false, etaMode: 'now',
          date: '11月25日', eta: '16:28', etaMin: 988,
          status: 'completed', time: '16:28', total: 11,
          items: [
            { id: 'kaochang', name: '烤肠', qty: 1, price: 3 },
            { id: 'shouzhuab', name: '手抓饼', qty: 1, price: 8 }
          ]
        },
        {
          id: 'ORD-22', seq: 22, code: '3617', isCustomCode: false, etaMode: 'now',
          date: '11月24日', eta: '16:21', etaMin: 981,
          status: 'completed', time: '16:21', total: 12,
          items: [{ id: 'bingfen', name: '红糖冰粉', qty: 2, price: 6 }]
        },
        {
          id: 'ORD-21', seq: 21, code: '7721', isCustomCode: false, etaMode: 'now',
          date: '11月23日', eta: '17:02', etaMin: 1022,
          status: 'completed', time: '17:02', total: 13,
          items: [
            { id: 'jianbing', name: '煎饼果子', qty: 1, price: 9 },
            { id: 'doujiang', name: '现磨豆浆', qty: 2, price: 2 }
          ],
          slip: '不早不晚刚出锅，今天轮到你走好运。'
        },
        {
          id: 'ORD-20', seq: 20, code: '1052', isCustomCode: false, etaMode: 'now',
          date: '11月22日', eta: '16:58', etaMin: 1018,
          status: 'completed', time: '16:58', total: 9,
          items: [
            { id: 'naicha', name: '珍珠奶茶', qty: 1, price: 7 },
            { id: 'doujiang', name: '现磨豆浆', qty: 1, price: 2 }
          ],
          slip: '烦心事交给明天，今晚先把烤肠吃香。'
        }
      ],
      cashLogs: [
        {
          id: 'CASH-02', time: '16:34', total: 11, summary: '烤肠×1 · 手抓饼×1',
          items: [
            { id: 'kaochang', name: '烤肠', qty: 1, price: 3 },
            { id: 'shouzhuab', name: '手抓饼', qty: 1, price: 8 }
          ]
        },
        {
          id: 'CASH-01', time: '16:25', total: 6, summary: '狼牙土豆×1',
          items: [{ id: 'tudou', name: '狼牙土豆', qty: 1, price: 6 }]
        }
      ],
      reconRecords: {
        'day:2026-11-27': {
          label: '今天（2026-11-27）', isLiveToday: true,
          supplyCost: 120, actualOnline: null, actualCash: null, mult: 1
        },
        'day:2026-11-26': {
          label: '昨天（2026-11-26）',
          onlineOrders: 52, cashOrders: 16, sysOnline: 486, sysCash: 142,
          supplyCost: 230, actualOnline: 486, actualCash: 142, mult: 1.15
        },
        'day:2026-11-25': {
          label: '前天（2026-11-25）',
          onlineOrders: 46, cashOrders: 12, sysOnline: 418, sysCash: 108,
          supplyCost: 200, actualOnline: 418, actualCash: 105, mult: 0.95
        },
        'day:2026-11-24': {
          label: '11月24日（周一）',
          onlineOrders: 61, cashOrders: 19, sysOnline: 564, sysCash: 168,
          supplyCost: 260, actualOnline: 564, actualCash: 168, mult: 1.3
        },
        'month:2026-11': {
          label: '2026年 11月（本月累计 22 天）',
          onlineOrders: 1042, cashOrders: 318, sysOnline: 9680, sysCash: 2740,
          supplyCost: 4350, actualOnline: 9680, actualCash: 2740, mult: 21
        },
        'month:2026-10': {
          label: '2026年 10月（出摊 25 天）',
          onlineOrders: 1180, cashOrders: 365, sysOnline: 11240, sysCash: 3120,
          supplyCost: 5100, actualOnline: 11240, actualCash: 3110, mult: 24
        },
        'month:2026-09': {
          label: '2026年 9月（开学季 26 天）',
          onlineOrders: 1320, cashOrders: 410, sysOnline: 12650, sysCash: 3580,
          supplyCost: 5600, actualOnline: 12650, actualCash: 3580, mult: 27
        },
        'year:2026': {
          label: '2026年 全年累计（1–11月）',
          onlineOrders: 9860, cashOrders: 3120, sysOnline: 94200, sysCash: 26800,
          supplyCost: 42600, actualOnline: 94200, actualCash: 26800, mult: 210
        },
        'year:2025': {
          label: '2025年 全年累计',
          onlineOrders: 8420, cashOrders: 2890, sysOnline: 79600, sysCash: 24500,
          supplyCost: 37800, actualOnline: 79600, actualCash: 24500, mult: 182
        }
      }
    };

    s.menu.forEach(function (m) { m.cat = catOfProduct(m); });

    /* 身份 = 名字 + 4 位密码。演示数据里给几份档案，订单挂到档案上（改名不挪单）。 */
    s.people = [
      { id: 'p-malaxiao', name: '麻辣小土豆',   pin: '1122', createdAt: '2026-11-20' },
      { id: 'p-kaochang', name: '多汁烤肠侠',   pin: '0520', createdAt: '2026-11-22' },
      { id: 'p-jipai',    name: '嘎嘣脆鸡排',   pin: '8888', createdAt: '2026-11-24' },
      { id: 'p-yuni',     name: '芋泥啵啵',     pin: '3742', createdAt: '2026-11-26' },
      { id: 'p-xinren',   name: '刚来的新同学', pin: '0000', createdAt: '2026-11-27' }
    ];
    s.retiredNames = [];
    s.dailySecret = '对老板说「小金肚不饿」，送一根脆皮肠';
    s.trials = [
      { id: 'tr-1', name: '芝士火鸡面烤冷面', desc: '双倍芝士拉丝 + 甜辣火鸡酱', count: 24, target: 30 },
      { id: 'tr-2', name: '芋泥波波红糖冰粉', desc: '手搓冰粉配厚芋泥与小圆子', count: 19, target: 30 },
      { id: 'tr-3', name: '咸蛋黄肉松手抓饼', desc: '流沙蛋黄酱 + 酥脆肉松', count: 14, target: 30 },
      { id: 'tr-4', name: '脆皮年糕串', desc: '外脆里糯，刷秘制甜辣蒜蓉酱', count: 11, target: 30 }
    ];
    s.reviews = [];
    s.lotteryNames = ['麻辣小土豆', '多汁烤肠侠', '芋泥啵啵'];
    s.wishes = [
      { id: 'w-1', author: '多汁烤肠侠', text: '下周能不能上热豆浆呀，晚上风大想喝热的', status: 'public', isMine: false },
      { id: 'w-2', author: '芋泥啵啵', text: '希望烤冷面可以加玉米粒和火腿双拼！', status: 'public', isMine: false },
      { id: 'w-3', author: '嘎嘣脆鸡排', text: '求多备一点红糖冰粉，每次七点去就卖完了', status: 'pending', isMine: false }
    ];
    /* 演示账号要能一次看全四种形态：待取、待付款、已取、以及一个 7 样的长单（会折成三行 + 省略号）。
       所以把这几单集中挂给「多汁烤肠侠」；第五位「刚来的新同学」故意留零单。 */
    var demoOwnerById = {
      'ORD-27': '多汁烤肠侠', 'ORD-28': '多汁烤肠侠',
      'ORD-24': '多汁烤肠侠', 'ORD-23': '多汁烤肠侠',
      'ORD-21': '多汁烤肠侠', 'ORD-20': '多汁烤肠侠'
    };
    var demoOwners = ['麻辣小土豆', '嘎嘣脆鸡排', '芋泥啵啵'];
    s.orders.forEach(function (o, i) {
      if (!o.personName) o.personName = demoOwnerById[o.id] || demoOwners[i % demoOwners.length];
    });
    ensureIdentityLinks(s);
    return s;
  }

  /* 任何来源的 eta 一律洗成 HH:MM：历史数据里可能还留着「30 分钟后取」「立即来取」 */
  function normalizeOrderEta(o) {
    var raw = String(o.eta || '');
    var m = raw.match(/(\d{1,2})\s*[:：]\s*(\d{2})/);
    if (m) {
      o.eta = (m[1].length < 2 ? '0' + m[1] : m[1]) + ':' + m[2];
    } else {
      o.eta = String(o.time || nowTimeStr()).slice(0, 5);
    }
    o.etaMin = clockToMinutes(o.eta);
    return o;
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultStore();
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.menu) || !parsed.reconRecords) {
        return createDefaultStore();
      }
      parsed.menu.forEach(function (m) {
        m.isMystery = !!m.isMystery;
        m.cat = catOfProduct(m);
      });
      if (!Array.isArray(parsed.people) || !parsed.people.length) {
        parsed.people = [
          { name: '麻辣小土豆',   pin: '1122', createdAt: '2026-11-20' },
          { name: '多汁烤肠侠',   pin: '0520', createdAt: '2026-11-22' },
          { name: '嘎嘣脆鸡排',   pin: '8888', createdAt: '2026-11-24' },
          { name: '芋泥啵啵',     pin: '3742', createdAt: '2026-11-26' },
          { name: '刚来的新同学', pin: '0000', createdAt: '2026-11-27' }
        ];
      }
      if (!Array.isArray(parsed.retiredNames)) parsed.retiredNames = [];
      if (!Array.isArray(parsed.reviews)) parsed.reviews = [];
      if (!Array.isArray(parsed.lotteryNames) || !parsed.lotteryNames.length) {
        parsed.lotteryNames = ['麻辣小土豆', '多汁烤肠侠', '芋泥啵啵'];
      }
      if (typeof parsed.dailySecret !== 'string') parsed.dailySecret = '对老板说「小金肚不饿」，送一根脆皮肠';
      if (!Array.isArray(parsed.trials)) {
        parsed.trials = [
          { id: 'tr-1', name: '芝士火鸡面烤冷面', desc: '双倍芝士拉丝 + 甜辣火鸡酱', count: 24, target: 30 },
          { id: 'tr-2', name: '芋泥波波红糖冰粉', desc: '手搓冰粉配厚芋泥与小圆子', count: 19, target: 30 },
          { id: 'tr-3', name: '咸蛋黄肉松手抓饼', desc: '流沙蛋黄酱 + 酥脆肉松', count: 14, target: 30 },
          { id: 'tr-4', name: '脆皮年糕串', desc: '外脆里糯，刷秘制甜辣蒜蓉酱', count: 11, target: 30 }
        ];
      }
      if (!Array.isArray(parsed.wishes)) {
        parsed.wishes = [
          { id: 'w-1', author: '多汁烤肠侠', text: '下周能不能上热豆浆呀，晚上风大想喝热的', status: 'public', isMine: false },
          { id: 'w-2', author: '芋泥啵啵', text: '希望烤冷面可以加玉米粒和火腿双拼！', status: 'public', isMine: false },
          { id: 'w-3', author: '嘎嘣脆鸡排', text: '求多备一点红糖冰粉，每次七点去就卖完了', status: 'pending', isMine: false }
        ];
      }
      (parsed.orders || []).forEach(function (o, i) {
        if (!o.slip) o.slip = rollOrderSlip(o.seq || 1);
        if (!o.etaMode) o.etaMode = 'now';
        o.isCustomCode = !!o.isCustomCode;
        if (!o.personName) {
          var byId = {
            'ORD-27': '多汁烤肠侠', 'ORD-28': '多汁烤肠侠',
            'ORD-24': '多汁烤肠侠', 'ORD-23': '多汁烤肠侠',
            'ORD-21': '多汁烤肠侠', 'ORD-20': '多汁烤肠侠'
          };
          var owners = ['麻辣小土豆', '嘎嘣脆鸡排', '芋泥啵啵'];
          o.personName = byId[o.id] || owners[i % owners.length];
        }
        if (!o.date) {
          var fallbackDates = { 'ORD-24': '11月26日', 'ORD-23': '11月25日', 'ORD-22': '11月24日' };
          o.date = fallbackDates[o.id] || '11月27日';
        }
        normalizeOrderEta(o);
      });
      ensureIdentityLinks(parsed);
      parsed._v47 = true;
      return parsed;
    } catch (e) {
      return createDefaultStore();
    }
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
    deviceMode: pick(q.get('device'), ['auto', 'phone', 'tablet'], 'auto'),
    demo: pick(q.get('demo'), ['small', 'full'], 'full'),
    /* 演示起点：挑三样就够，不把关东煮、手抓饼这类先塞进去 */
    cart: { manghe: 1, kaochang: 1 },
    cartExpanded: false,
    activeOrderId: 'ORD-27',
    freshCodeOrderId: null,
    justVerifiedId: null,
    queueFilter: 'all',
    queueQuery: '',
    verifyInput: '',
    etaMode: 'now',        // 'now' 立即取餐 | 'custom' 预约到具体时刻
    etaDay: 'today',       // 'today' | 'tomorrow'，只在 custom 下有值
    etaTime: '17:30',      // HH:MM
    reserveOpen: false,
    cashDraft: { kaochang: 2, shouzhuab: 1 },
    reconGran: 'day',
    reconKey: 'day:2026-11-27',
    /* 身份：名字 + 4 位密码。auth 是当前登录的名字，null 表示没登录 */
    auth: null,
    /* 称呼抽屉：mode = 'pay'（付款前填）| 'edit'（登录后改） */
    whoOpen: false,
    whoMode: 'pay',
    whoDraft: { name: '', pin: '' },
    whoPinShown: false,
    whoNewPin: '',
    whoPayNext: false,
    /* 商品详情抽屉：null 表示关着 */
    pdId: null,
    odId: null,
    payNote: '',
    wishTab: 'mine',
    trialVoted: {},
    customSizes: {
      phone:  { w: 392, h: 812 },
      tablet: { w: 1060, h: 790 }
    },
    whoMsg: '',
    /* 我的订单页的登录草稿 */
    findDraft: { name: '', pin: '' },
    findPinShown: false,
    findMsg: '',
    /* 摊主端密码重置 */
    resetQuery: '',
    resetTarget: null,
    resetNewPin: '',
    resetMsg: '',
    /* 评价抽屉：rvOrderId 为 null 时不展开 */
    rvOrderId: null,
    rvDraft: { rating: '', tags: [], text: '' },
    /* 请客抽签 */
    lotteryRolling: false,
    lotteryFlash: -1,
    lotteryPick: null
  };

  /* 取餐码「5 秒一次自定义」流程状态 */
  var claim = {
    active: false,
    phase: 'choice',
    orderId: null,
    limit: CLAIM_SECONDS,
    remaining: CLAIM_SECONDS,
    startedAt: 0,
    timer: null,
    draft: '',
    error: ''
  };

  var gal = {
    built: false,
    open: false,
    screen: 'home',
    frames: [],
    seq: 0,
    hinted: false
  };

  var root = document.documentElement;
  var phone = document.getElementById('phone');
  var tablet = document.getElementById('tablet');
  var stageEl = document.getElementById('stage');
  var gallery = document.getElementById('gallery');
  var galGrid = document.getElementById('galGrid');

  /* ==========================================================================
     4 · 7 维装饰位同步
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
     5 · 全页面通用滚动动态渐隐遮罩
     ========================================================================== */
  function updateOneScrollFade(el) {
    if (!el) return;
    if (getComputedStyle(el).overflowY === 'visible') {
      el.style.setProperty('--fade-top', '0px');
      el.style.setProperty('--fade-bot', '0px');
      return;
    }
    var st = el.scrollTop;
    var maxScroll = el.scrollHeight - el.clientHeight;
    el.style.setProperty('--fade-top', st > 5 ? '22px' : '0px');
    el.style.setProperty('--fade-bot', (maxScroll - st) > 6 ? '26px' : '0px');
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
    window.addEventListener('resize', function () {
      requestAnimationFrame(refreshAllScrollFades);
    }, { passive: true });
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
      b.setAttribute('aria-pressed', String(b.dataset.screenTo === state.screen));
    });
  }

  function resolvedDevice(id) {
    return state.deviceMode === 'auto'
      ? (TABLET_SCREENS[id] ? 'tablet' : 'phone')
      : state.deviceMode;
  }

  function syncDevicePills() {
    [].forEach.call(document.querySelectorAll('[data-device]'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.device === state.deviceMode));
    });
  }

  function setDeviceMode(mode) {
    state.deviceMode = mode;
    syncDevicePills();
    if (gal.open) {
      broadcastScreen(state.screen);
      updateUrl();
      return;
    }
    document.documentElement.dataset.device = resolvedDevice(state.screen);
    syncSizeInputs();
    fitStageFrame();
    requestAnimationFrame(refreshAllScrollFades);
    updateUrl();
  }

  function applyCustomSizes() {
    var p = state.customSizes.phone;
    var t = state.customSizes.tablet;
    root.style.setProperty('--sz-phone-w', p.w + 'px');
    root.style.setProperty('--sz-phone-h', p.h + 'px');
    root.style.setProperty('--sz-tablet-w', t.w + 'px');
    root.style.setProperty('--sz-tablet-h', t.h + 'px');
  }

  function syncSizeInputs() {
    var wEl = document.getElementById('sizeWInput');
    var hEl = document.getElementById('sizeHInput');
    if (!wEl || !hEl) return;
    var dev = resolvedDevice(state.screen);
    var sz = state.customSizes[dev];
    if (document.activeElement !== wEl) wEl.value = sz.w;
    if (document.activeElement !== hEl) hEl.value = sz.h;
  }

  function fitStageFrame() {
    if (!stageEl) return;
    if (document.body.classList.contains('bare') || gal.open) {
      stageEl.style.setProperty('--frame-scale', '1');
      return;
    }
    var dev = resolvedDevice(state.screen);
    var sz = state.customSizes[dev];
    var natW = dev === 'phone' ? (sz.w + 20) : sz.w;
    var natH = dev === 'phone' ? (sz.h + 20) : sz.h;
    var topbarEl = document.querySelector('.topbar');
    var topbarH = topbarEl ? topbarEl.offsetHeight : 0;
    var cs = getComputedStyle(stageEl);
    var padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    var padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var availW = Math.max(200, document.documentElement.clientWidth - padX);
    var availH = Math.max(200, document.documentElement.clientHeight - topbarH - padY);
    var scale = Math.max(0.25, Math.min(1, availW / natW, availH / natH));
    stageEl.style.setProperty('--frame-scale', scale.toFixed(4));
  }

  function setScreen(id) {
    if (gal.open) {
      state.screen = id;
      broadcastScreen(id);
      syncScreenPills();
      updateUrl();
      return;
    }

    state.screen = id;
    state.cartExpanded = false;
    state.pdId = null;
    state.odId = null;
    /* 面板挂在 .phone-body 上，不随 .sc 隐藏，切屏要手动收起 */
    state.reserveOpen = false;
    if (id !== 'verify') state.justVerifiedId = null;

    [].forEach.call(document.querySelectorAll('.sc'), function (sc) {
      if (sc.dataset.sc === id) sc.setAttribute('data-on', '');
      else sc.removeAttribute('data-on');
    });

    syncScreenPills();
    syncDevicePills();

    var isTablet = !!TABLET_SCREENS[id];
    phone.hidden = isTablet;
    tablet.hidden = !isTablet;
    document.documentElement.dataset.device = resolvedDevice(id);
    syncSizeInputs();
    fitStageFrame();
    /* 购物车三层只在首页出现 */
    phone.dataset.screen = id;

    /* 付款页仍归在首页 tab 下；取餐码有自己的 tab */
    [].forEach.call(document.querySelectorAll('.tab'), function (t) {
      var on = t.dataset.tab === id || (id === 'pay' && t.dataset.tab === 'home');
      t.setAttribute('aria-selected', String(on));
    });

    [].forEach.call(document.querySelectorAll('.owner-tab'), function (t) {
      t.setAttribute('aria-selected', String(t.dataset.ownerSc === id));
    });

    renderAll();

    requestAnimationFrame(refreshAllScrollFades);

    if (id === 'code') {
      replayCodeAnim();
    } else {
      state.freshCodeOrderId = null;
    }

    updateUrl();
  }

  function replayCodeAnim() {
    var spans = document.querySelectorAll('#heroCodeDigits span');
    [].forEach.call(spans, function (sp) {
      sp.style.animation = 'none';
      void sp.offsetWidth;
      sp.style.animation = '';
    });
  }

  function updateUrl() {
    if (q.get('bare')) return;
    try {
      history.replaceState(null, '', '?skin=' + state.skin + '&screen=' + state.screen +
        (state.deviceMode !== 'auto' ? '&device=' + state.deviceMode : '') +
        (state.demo === 'small' ? '&demo=small' : ''));
    } catch (e) {}
  }

  /* ==========================================================================
     7 · 辅助函数
     ========================================================================== */
  function nowTimeStr() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  /* 随机码只给纯数字；字母只可能来自学生自己定义 */
  var CODE_CHARS = '0123456789';

  function generateUniquePickupCode(excludeId) {
    var used = {};
    store.orders.forEach(function (o) {
      if (o.code && o.id !== excludeId) used[o.code] = true;
    });
    for (var attempt = 0; attempt < 400; attempt++) {
      var c = '';
      for (var i = 0; i < 4; i++) {
        c += CODE_CHARS.charAt(Math.floor(Math.random() * CODE_CHARS.length));
      }
      if (!used[c]) return c;
    }
    return 'A8C2';
  }

  function isCodeTaken(code, excludeId) {
    var up = String(code || '').toUpperCase();
    return store.orders.some(function (o) {
      return o.id !== excludeId && o.code && o.code.toUpperCase() === up;
    });
  }

  function isValidCodeShape(code) {
    return /^[0-9A-Z]{4}$/.test(String(code || '').toUpperCase());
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
      var tagCls = m.tag === '上新' ? ' new' : (m.isMystery || m.tag === '盲盒' ? ' mystery' : '');
      tagHtml = '<span class="rtag' + tagCls + '">' + m.tag + '</span>';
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

    return '<article class="rcard' + (m.isMystery ? ' is-mystery' : '') + (isOut ? ' is-out' : '') + (qty > 0 ? ' has-qty' : '') + '" data-card-scope="' + opAttrName + '" data-item-id="' + m.id + '">' +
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

  /* 商品不再自动置顶：首页与现金记账完全按摊主拖拽出来的 store.menu 顺序 */
  /* 演示数据两档：small = 只有 3 样（看"东西很少"时的版面），
     full = 全部 20 种（看长列表、购物车挤满的样子）。 */
  function getOrderedMenu() {
    var list = store.menu.slice();
    if (state.demo === 'small') return list.slice(0, 3);
    return list;
  }

  /* 首页只列出"勾选中"的品类；空勾选不算错误，给一个明确的回全部出口 */
  /* 首页不做品类筛选：只按摊主拖出来的顺序给全量菜单 */
  function visibleMenu() {
    return getOrderedMenu();
  }





  /* 演示起点：挑几样就够，别把整个菜单都点亮。
     关东煮、手抓饼这两样故意不选——它们留白，才看得出"没选"是什么样。 */
  var DEMO_CARTS = {
    small: { manghe: 1, kaochang: 1 },
    full: {
      manghe: 1, kaochang: 2, kaolengmian: 1,
      naicha: 1, suanmei: 1
    }
  };

  function demoCart(mode) {
    var preset = DEMO_CARTS[mode] || {};
    var next = {};
    Object.keys(preset).forEach(function (k) {
      var qty = preset[k];
      var exists = store.menu.some(function (m) { return m.id === k && !m.soldOut; });
      if (qty > 0 && exists) next[k] = qty;
    });
    return next;
  }

  function applyDemoData(mode) {
    state.demo = mode;
    state.cart = demoCart(mode);
    state.cartExpanded = false;
    renderAll();
    syncDemoPills();
    updateUrl();
  }

  function syncDemoPills() {
    [].forEach.call(document.querySelectorAll('[data-demo]'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.demo === state.demo));
    });
  }

  function getMysteryHintText(order) {
    if (!order || !Array.isArray(order.items)) return '';
    var mysteryTotal = 0;
    var mysteryCount = 0;
    order.items.forEach(function (it) {
      var m = store.menu.find(function (x) { return x.id === it.id; });
      if (it.isMystery || (m && m.isMystery)) {
        mysteryCount += it.qty;
        mysteryTotal += it.price * it.qty;
      }
    });
    if (mysteryCount === 0) return '';
    var picks = store.menu
      .filter(function (m) { return !m.soldOut && !m.isMystery; })
      .slice(0, 4)
      .map(function (m) { return m.name; });
    var pickTip = picks.length ? (' · 在售：' + picks.join('、')) : '';
    return '盲盒 ×' + mysteryCount + ' · 现场挑配' + pickTip;
  }

  function rollOrderSlip(seq) {
    return SLIP_LINES[Math.abs(seq) % SLIP_LINES.length];
  }

  function copyText(str) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(str).catch(function () { fallbackCopy(str); });
    }
    fallbackCopy(str);
    return Promise.resolve();
  }

  function fallbackCopy(str) {
    var ta = document.createElement('textarea');
    ta.value = str;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }

  /* ==========================================================================
     8 · 取餐时间（预点单）
     ========================================================================== */
  /* 付款页上给学生看的口径：立即到摊 / 具体时刻 */
  function etaLabel() {
    if (state.etaMode === 'custom') return state.etaTime;
    return '立即到摊';
  }

  /* 落到订单上的取餐时刻：永远是一个 HH:MM，方便排序也方便摊主看 */
  function etaClock() {
    if (state.etaMode === 'custom') return state.etaTime || '17:30';
    return nowTimeStr();
  }

  /* 队列排序用的分钟数：现在 → 当前时刻，15/30 分钟后 → 递加，指定时间 → 解析 HH:MM */
  function clockToMinutes(clock) {
    var parts = String(clock || '').split(':');
    var h = parseInt(parts[0], 10);
    var mi = parseInt(parts[1], 10);
    return (isNaN(h) ? 0 : h) * 60 + (isNaN(mi) ? 0 : mi);
  }

  function etaMinutes() {
    return clockToMinutes(etaClock());
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function minutesToClock(mins) {
    var m = ((mins % 1440) + 1440) % 1440;
    return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
  }

  /* -- 取餐时间：数据结构只有一个，两个入口共读共写 ---------------------------------
     state.etaMode = 'now' | 'custom'
     state.etaDay  = 'today' | 'tomorrow'（仅 custom 有意义）
     state.etaTime = 'HH:MM'（仅 custom 有意义）
     入口：首页标题行右侧 .reserve-trigger、付款页 .pay-eta-row。 */

  var RESERVE_LAST_HOUR = 21;   /* 收摊前最后一个可取餐小时 */

  /* 入口按钮的文案永远是「预约」——它是个动作，不是状态。
     选没选时间由左侧小圆点表示（is-scheduled 点亮强调色），
     具体时刻只在付款页那行摘要里出现。 */
  function reserveButtonLabel() {
    if (state.etaMode !== 'custom') return '预约';
    return '预约 ' + state.etaTime;
  }

  /* 付款页摘要：这里才需要具体时刻 */
  function pickupLabel() {
    if (state.etaMode !== 'custom') return '立即取餐';
    return (state.etaDay === 'tomorrow' ? '明天 ' : '今天 ') + state.etaTime;
  }

  /* 日期只有两天：今天、明天。滚轮上显示具体日期（11.28），不是"今天"两个字——
     三列并排时，"今天/明天"和"14/00"不是同一种信息，混在一起读不出是哪一天。 */
  function buildReserveDates() {
    var now = new Date();
    var out = [];
    if (now.getHours() <= RESERVE_LAST_HOUR) {
      out.push({ id: 'today', label: shortDate(now) });
    }
    out.push({ id: 'tomorrow', label: shortDate(new Date(now.getTime() + 86400000)) });
    return out;
  }

  function shortDate(d) {
    return (d.getMonth() + 1) + '.' + pad2(d.getDate());
  }

  /* 小时：今天从**当前小时**开始（现在 14:00 就能选到 14 点这一档），
     明天从 15 点开始；都截到 21 点。 */
  function buildReserveHours() {
    var now = new Date();
    var start = state.etaDay === 'today' ? now.getHours() : 15;
    var out = [];
    for (var h = start; h <= RESERVE_LAST_HOUR; h++) {
      out.push(pad2(h));
    }
    return out;
  }

  /* 分钟：00 / 05 / … / 55，5 分钟一档。 */
  function buildReserveMinutes() {
    var out = [];
    for (var m = 0; m < 60; m += 5) {
      out.push(pad2(m));
    }
    return out;
  }

  /* 选到「当前小时」时，分钟不能停在已经过去的档位上 */
  function clampEtaToNow() {
    if (state.etaDay !== 'today') return;
    var now = new Date();
    var hh = String(state.etaTime).slice(0, 2);
    if (Number(hh) !== now.getHours()) return;
    var mm = Number(String(state.etaTime).slice(3, 5));
    var nowMm = Math.ceil(now.getMinutes() / 5) * 5;
    if (mm < nowMm) state.etaTime = pad2(now.getHours()) + ':' + pad2(nowMm % 60);
  }

  /* 「预约」的默认值 = 当前整点（14:00 而不是 14:30）。
     这样三列的第一项就是当前值：日期=今天、小时=当前小时、分钟=00，
     打开时三列都不需要滚动，看到的第一行就是选中的那个。 */
  function nowRoundedTime() {
    var d = new Date();
    return pad2(d.getHours()) + ':00';
  }

  /* 选中的时刻如果在新的一天不可用，就回到第一个可选小时 */
  function normalizeEtaTime() {
    var hours = buildReserveHours();
    var hh = String(state.etaTime || '').slice(0, 2);
    if (hours.indexOf(hh) < 0) {
      state.etaTime = (hours[0] || '15') + ':00';
    }
  }

  /* 面板渲染：按钮文案、开合、两档模式、三列滚轮 */
  function renderReserveSheet() {
    var trigger = document.getElementById('reserveTrigger');
    if (trigger) {
      trigger.classList.toggle('is-scheduled', state.etaMode === 'custom');
      document.getElementById('reserveTriggerText').textContent = reserveButtonLabel();
    }
    /* 付款页那行摘要和按钮文案同源，一起刷 */
    var payVal = document.getElementById('payEtaValue');
    if (payVal) payVal.textContent = pickupLabel();

    var sheet = document.getElementById('reserveSheet');
    var backdrop = document.getElementById('reserveBackdrop');
    if (!sheet || !backdrop) return;

    sheet.classList.toggle('is-open', !!state.reserveOpen);
    backdrop.classList.toggle('is-open', !!state.reserveOpen);
    sheet.classList.toggle('is-expanded', state.etaMode === 'custom');

    var modes = document.getElementById('reserveModes');
    if (modes) {
      modes.innerHTML =
        '<button class="reserve-mode" type="button" data-reserve-mode="now" aria-pressed="' +
          (state.etaMode !== 'custom') + '">立即取餐</button>' +
        '<button class="reserve-mode" type="button" data-reserve-mode="custom" aria-pressed="' +
          (state.etaMode === 'custom') + '">预约取餐</button>';
    }

    var box = document.getElementById('reserveExpand');
    if (!box) return;
    box.hidden = state.etaMode !== 'custom';
    if (box.hidden) { box.innerHTML = ''; return; }

    var hh = String(state.etaTime || '').slice(0, 2);
    var mm = String(state.etaTime || '').slice(3, 5);

    box.innerHTML =
      '<div class="reserve-wheels">' +
        wheelHtml('day', buildReserveDates().map(function (d) {
          return { key: d.id, label: d.label };
        }), state.etaDay) +
        wheelHtml('hour', buildReserveHours().map(function (h) {
          return { key: h, label: h };
        }), hh) +
        wheelHtml('min', buildReserveMinutes().map(function (m) {
          return { key: m, label: m };
        }), mm) +
      '</div>';

    /* 两帧之后再定位：第一帧刚插入 DOM，clientHeight 可能还是 0，
       直接算会把"当前时间"顶在列表最上面而不是居中。 */
    setTimeout(function () {
        [].forEach.call(box.querySelectorAll('.reserve-wheel'), function (wheel) {
          var on = wheel.querySelector('[aria-selected="true"]');
          if (!on) { bindWheel(wheel); return; }
          /* 滚轮已在 CSS 里设了 position: relative，所以 offsetTop 就是
             该项在滚轮内容里的位置，直接算比 rect 差值少一次往返。 */
          wheel.scrollTop = Math.round(
            on.offsetTop - (wheel.clientHeight - on.offsetHeight) / 2
          );
          bindWheel(wheel);
        });
    }, 0);
  }

  var WHEEL_ITEM_H = 40;

  function wheelHtml(kind, items, current) {
    return '<div class="reserve-wheel" data-wheel="' + kind + '" tabindex="0" role="listbox">' +
      items.map(function (it) {
        return '<button class="reserve-wheel-item" type="button" role="option" aria-selected="' +
          (it.key === current) + '" data-wheel-pick="' + it.key + '">' + it.label + '</button>';
      }).join('') +
    '</div>';
  }

  /* 滚轮：滚动停稳再把最近的一项设为选中，不重建面板（重建会把滚动位置打回顶部） */
  function bindWheel(wheel) {
    if (wheel.dataset.bound) return;
    wheel.dataset.bound = '1';
    wheel.addEventListener('scroll', function () {
      clearTimeout(wheel._settle);
      wheel._settle = setTimeout(function () {
        var items = [].slice.call(wheel.querySelectorAll('.reserve-wheel-item'));
        var center = wheel.scrollTop + wheel.clientHeight / 2;
        var best = 0, bestD = Infinity;
        items.forEach(function (el, i) {
          var mid = el.offsetTop + el.offsetHeight / 2;
          var d = Math.abs(mid - center);
          if (d < bestD) { bestD = d; best = i; }
        });
        if (!items[best]) return;
        var key = items[best].dataset.wheelPick;
        var kind = wheel.dataset.wheel;
        if (kind === 'day' && state.etaDay !== key) { state.etaDay = key; normalizeEtaTime(); refreshWheels(); }
        else if (kind === 'hour') {
          var next = key + ':' + String(state.etaTime).slice(3, 5);
          if (state.etaTime !== next) { state.etaTime = next; refreshWheels(); }
        } else if (kind === 'min') {
          var nextM = String(state.etaTime).slice(0, 2) + ':' + key;
          if (state.etaTime !== nextM) { state.etaTime = nextM; refreshWheels(); }
        }
      }, 110);
    }, { passive: true });
  }

  /* 只翻选中态，不重排 DOM */
  function refreshWheels() {
    var box = document.getElementById('reserveExpand');
    if (!box) return;
    var hh = String(state.etaTime || '').slice(0, 2);
    var mm = String(state.etaTime || '').slice(3, 5);
    [].forEach.call(box.querySelectorAll('.reserve-wheel'), function (wheel) {
      var kind = wheel.dataset.wheel;
      var want = kind === 'day' ? state.etaDay : (kind === 'hour' ? hh : mm);
      [].forEach.call(wheel.querySelectorAll('.reserve-wheel-item'), function (el) {
        el.setAttribute('aria-selected', String(el.dataset.wheelPick === want));
      });
    });
    var val = document.getElementById('payEtaValue');
    if (val) val.textContent = pickupLabel();
  }

  /* ==========================================================================
     9 · 学生端渲染：首页 + 购物车抽屉 + 当前取餐码浮条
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
        items.push({ id: m.id, name: m.name, qty: qty, price: m.price, isMystery: !!m.isMystery });
      } else if (m.soldOut && state.cart[m.id]) {
        delete state.cart[m.id];
      }
    });
    return { totalQty: totalQty, totalPrice: totalPrice, items: items };
  }

  function getActiveStudentOrder() {
    var ord = store.orders.find(function (o) { return o.id === state.activeOrderId; });
    if (ord) return ord;
    return store.orders.find(function (o) { return !!o.code; }) || null;
  }

  function renderStudentHome() {
    document.getElementById('topBrandTitle').textContent = store.shopName;
    document.getElementById('studentShopName').textContent = store.shopName;
    document.getElementById('studentShopHours').textContent = store.shopHours;

    var badge = document.getElementById('studentShopBadge');
    badge.textContent = store.shopOpen ? '营业中' : '已收摊';
    badge.className = 'badge' + (store.shopOpen ? '' : ' is-closed');

    document.getElementById('studentNoticeBox').textContent = store.notice;

    var shownMenu = getOrderedMenu();
    document.getElementById('menuCountNote').textContent = store.shopOpen
      ? (shownMenu.length + ' 样')
      : '已打烊';

    /* 预约按钮的文案跟着 eta 状态走，别只在面板里更新 */
    renderReserveSheet();

    var feedScroll = document.getElementById('feedScroll');
    var closedHtml = '';
    if (!store.shopOpen) {
      var pendingCount = store.orders.filter(function (o) { return o.status === 'pending_pickup'; }).length;
      closedHtml =
        '<div class="closed-banner">' +
          '<div class="closed-banner-head">' +
            '<span class="closed-banner-title">今日已收摊 · 下次再约</span>' +
            '<span class="soldout-pill">已打烊</span>' +
          '</div>' +
          '<div class="closed-banner-sub">出摊时段：' + store.shopHours + '<br>' + store.notice + '</div>' +
          '<button class="ghost" type="button" data-jump="code" style="margin:0;width:100%">' +
            (pendingCount > 0 ? ('我有 ' + pendingCount + ' 单待取 · 查看取餐码 →') : '查看取餐码凭证') +
          '</button>' +
        '</div>';
    }

    feedScroll.innerHTML = closedHtml +
      shownMenu.map(function (m) {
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
      /* 收起态只有图标 + 角标 + 价格；商品明细在展开的抽屉里 */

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
        hint.classList.add('is-open');
        hint.querySelector('.chip-label').textContent = '收起';
        toggleBtn.setAttribute('aria-expanded', 'true');
      } else {
        sheet.classList.remove('is-open');
        backdrop.classList.remove('is-open');
        hint.classList.remove('is-open');
        hint.querySelector('.chip-label').textContent = '明细';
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
     10 · 学生端渲染：付款页
     ========================================================================== */
  function renderStudentPay() {
    var summary = getCartSummary();
    var quote = quoteFor(summary.totalPrice);
    document.getElementById('payCtaAmount').textContent = money(quote.payable);

    /* 付款页只读摘要，改时间要回去点它 —— 两处打开的是同一个面板 */
    var etaVal = document.getElementById('payEtaValue');
    if (etaVal) etaVal.textContent = pickupLabel();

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
      var discRow = quote.discount > 0
        ? '<div class="order-mini-discount"><span>老客 ' + quote.label + '</span><em>-¥' + quote.discount.toFixed(2) + '</em></div>'
        : '';
      /* 小计放最上面：它是唯一需要一眼确认的数字，压在 7 行商品下面没必要 */
      listBox.innerHTML = '<div class="order-mini-tot"><span>小计 <i>×' +
        summary.totalQty + '</i></span><em>' + summary.totalPrice.toFixed(2) + '</em></div>' + rows + discRow;
    }

    renderPayPerk(quote);
    renderReserveSheet();
  }

  /* 付款页的老客阶梯说明：未登录 / 还没到档 / 已享折扣三种文案 */
  function renderPayPerk(quote) {
    var box = document.getElementById('payPerk');
    if (!box) return;
    var html;
    if (!quote.person) {
      html = '<div class="pay-perk-head"><span>老客阶梯</span><b>未登录</b></div>' +
        '<p class="pay-perk-desc">填了称呼后按累计已付款单数享折扣：满 5 单 9 折 · 满 10 单 8 折 · 满 20 单 7 折。</p>';
    } else if (quote.rate === 0) {
      html = '<div class="pay-perk-head"><span>老客阶梯</span><b>还差 ' + quote.toNext + ' 单</b></div>' +
        '<p class="pay-perk-desc">' + escapeAttr(quote.person.name) + ' 已付款 ' + quote.count +
        ' 单；满 5 单 9 折、满 10 单 8 折、满 20 单 7 折。</p>';
    } else {
      html = '<div class="pay-perk-head"><span>老客 ' + quote.label + '</span><b>本单省 ¥' + quote.discount.toFixed(2) + '</b></div>' +
        '<p class="pay-perk-desc">已付款 ' + quote.count + ' 单' +
        (quote.nextMin === null ? '；已经是最高档' : '；再下 ' + quote.toNext + ' 单升 ' + tierLabel(quote.nextMin)) + '。</p>';
    }
    box.innerHTML = html;
  }

  /* ==========================================================================
     11 · 学生端渲染：取餐码页（5 秒一次自定义 + 永不划线鲜活凭证）
     ========================================================================== */
  function updateClaimProgress() {
    var secLeft = Math.max(0, Math.ceil(claim.remaining));
    var pct = Math.max(0, Math.min(1, claim.remaining / (claim.limit || CLAIM_SECONDS)));
    var fill = document.getElementById('claimBarFill');
    if (fill) fill.style.width = (pct * 100).toFixed(1) + '%';
    var txt = document.getElementById('claimCountdownTxt');
    if (txt) {
      txt.textContent = claim.phase === 'input'
        ? ('还剩 ' + secLeft + 's 可输入并锁定')
        : ('约 ' + secLeft + 's 后自动随机');
    }
    var secNum = document.getElementById('claimSecNum');
    if (secNum) secNum.textContent = String(secLeft);
  }

  function clearClaimTimer() {
    if (claim.timer) {
      clearInterval(claim.timer);
      claim.timer = null;
    }
  }

  function tickClaim() {
    var elapsed = (Date.now() - claim.startedAt) / 1000;
    claim.remaining = Math.max(0, claim.limit - elapsed);
    updateClaimProgress();
    if (claim.remaining <= 0) {
      var wasChoice = claim.phase === 'choice';
      finishClaim(null);
      toast(wasChoice ? '未操作 · 已自动随机出码' : '自定义超时 · 已自动随机出码');
    }
  }

  function startClaimWindow(limitSeconds) {
    clearClaimTimer();
    claim.limit = limitSeconds;
    claim.remaining = limitSeconds;
    claim.startedAt = Date.now();
    claim.timer = setInterval(tickClaim, 55);
    updateClaimProgress();
  }

  function startClaim(orderId) {
    claim.active = true;
    claim.phase = 'choice';
    claim.orderId = orderId;
    claim.draft = '';
    claim.error = '';
    startClaimWindow(CLAIM_SECONDS);
    renderStudentCode();
  }

  function finishClaim(customCode) {
    clearClaimTimer();
    var ord = store.orders.find(function (o) { return o.id === claim.orderId; });
    if (ord && customCode) {
      ord.code = customCode;
      ord.isCustomCode = true;
      if (!ord.slip) ord.slip = rollOrderSlip(ord.seq);
    }
    claim.active = false;
    claim.phase = 'choice';
    claim.orderId = null;
    saveStore();
    renderStudentCode();
    replayCodeAnim();
  }

  function buildClaimPanel() {
    var choicePanel = document.getElementById('claimChoicePanel');
    var inputPanel = document.getElementById('claimInputPanel');
    choicePanel.hidden = claim.phase !== 'choice';
    inputPanel.hidden = claim.phase !== 'input';
    updateClaimProgress();

    if (claim.phase === 'input') {
      var inp = document.getElementById('customCodeInput');
      if (inp && document.activeElement !== inp) inp.value = claim.draft;
      renderClaimFeedback();
    }
  }

  function renderClaimFeedback() {
    var fb = document.getElementById('customCodeFeedback');
    var lockBtn = document.getElementById('lockCustomCodeBtn');
    var v = String(claim.draft || '').toUpperCase();
    if (!v) {
      fb.className = 'claim-check-feedback';
      fb.textContent = '请输入 4 位数字或英文字母';
      lockBtn.disabled = true;
      return;
    }
    if (v.length < 4) {
      fb.className = 'claim-check-feedback';
      fb.textContent = '还差 ' + (4 - v.length) + ' 位（已输 ' + v.length + '/4）';
      lockBtn.disabled = true;
      return;
    }
    if (!isValidCodeShape(v)) {
      fb.className = 'claim-check-feedback is-err';
      fb.textContent = '只能用 0-9 与 A-Z，共 4 位';
      lockBtn.disabled = true;
      return;
    }
    if (isCodeTaken(v, claim.orderId)) {
      fb.className = 'claim-check-feedback is-err';
      fb.textContent = '「' + v + '」今天已经被人用了，换一个（不计次数）';
      lockBtn.disabled = true;
      return;
    }
    fb.className = 'claim-check-feedback is-ok';
    fb.textContent = '「' + v + '」可用 · 锁定后即成为最终取餐码';
    lockBtn.disabled = false;
  }

  function renderStudentCode() {
    var ord = getActiveStudentOrder();
    var claimBox = document.getElementById('codeClaimBox');
    var heroCard = document.getElementById('heroCodeCard');
    var showClaim = claim.active && ord && ord.id === claim.orderId;

    claimBox.hidden = !showClaim;
    heroCard.hidden = !!showClaim;
    if (showClaim) {
      buildClaimPanel();
      if (claim.phase === 'input') {
        var inp = document.getElementById('customCodeInput');
        if (inp) setTimeout(function () { inp.focus(); }, 40);
      }
    }

    var digitsBox = document.getElementById('heroCodeDigits');
    var slipBox = document.getElementById('heroCodeSlip');
    var metaBox = document.getElementById('heroCodeMeta');
    var itemsBox = document.getElementById('heroCodeItems');

    var actionsRow = document.getElementById('heroCodeActions');
    var etaBanner = document.getElementById('heroCodeEtaBanner');
    var originTag = document.getElementById('heroCodeOriginTag');

    if (!ord) {
      heroCard.classList.remove('is-fresh');
      digitsBox.innerHTML =
        '<span style="--i:0">-</span><span style="--i:1">-</span><span style="--i:2">-</span><span style="--i:3">-</span>';
      slipBox.textContent = '';
      slipBox.hidden = true;
      metaBox.textContent = '先去首页点单，付款后出 4 位取餐码';
      itemsBox.innerHTML = '';
      etaBanner.hidden = true;
      originTag.hidden = true;
      actionsRow.hidden = true;
      renderCodeDemoPills(null);
      return;
    }

    var isFresh = state.freshCodeOrderId === ord.id;
    heroCard.classList.toggle('is-fresh', isFresh);

    /* 与付款页 renderStudentPay 里同一段结构：合计在最前，明细一行一个 */
    var codeQty = ord.items.reduce(function (n, it) { return n + it.qty; }, 0);
    itemsBox.innerHTML =
      '<div class="order-mini-tot"><span>合计 <i>×' + codeQty + '</i></span><em>' +
        Number(ord.total).toFixed(2) + '</em></div>' +
      ord.items.map(function (it) {
        return '<div class="order-mini-row"><span>' + it.name + ' × ' + it.qty + '</span><em>' +
          (it.price * it.qty).toFixed(2) + '</em></div>';
      }).join('');

    if (ord.status === 'pending_pay' || !ord.code) {
      digitsBox.innerHTML =
        '<span style="--i:0">-</span><span style="--i:1">-</span><span style="--i:2">-</span><span style="--i:3">-</span>';
      slipBox.hidden = true;
      metaBox.textContent = '第 ' + ord.seq + ' 单 · 付款成功后出码';

      etaBanner.hidden = false;
      document.getElementById('heroCodeEtaText').textContent = ord.eta;
      originTag.hidden = true;
      actionsRow.hidden = true;
      renderCodeDemoPills(ord);
      return;
    }

    /* 取餐码页永远是鲜活的：不划线、不置灰，任何状态下都清晰可读 */
    digitsBox.innerHTML = ord.code.split('').map(function (c, i) {
      return '<span style="--i:' + i + '">' + c + '</span>';
    }).join('');

    /* 签文：四位数字下面就只有一句话，没有标签也没有标题 */
    var slipText = ord.slip || '';
    slipBox.hidden = !slipText;
    slipBox.textContent = slipText;

    metaBox.textContent = ord.time + ' 付款 · 第 ' + ord.seq + ' 单';

    /* 全页只有这一处取餐时间 */
    etaBanner.hidden = false;
    document.getElementById('heroCodeEtaText').textContent = ord.eta;

    originTag.hidden = false;
    originTag.textContent = ord.isCustomCode ? '自定义码' : '随机码';
    originTag.className = 'code-origin-tag' + (ord.isCustomCode ? ' is-custom' : '');

    actionsRow.hidden = false;
    document.getElementById('copyCodeBtn').dataset.code = ord.code;

    renderCodeDemoPills(ord);
    renderCodeTabBadge();
  }

  function renderCodeDemoPills(currentOrd) {
    var box = document.getElementById('studentCodeDemoPills');
    if (!box) return;
    var list = store.orders.filter(function (o) {
      return !!o.code && o.status === 'pending_pickup';
    });
    if (list.length === 0) {
      box.innerHTML = '<span style="font-size:var(--fs-1);color:var(--tx-3)">暂无待取订单</span>';
      return;
    }
    box.innerHTML = list.map(function (o) {
      var on = currentOrd && o.id === currentOrd.id;
      var tag = o.isCustomCode ? '自定义' : '预点单';
      return '<button class="pill" type="button" data-code-demo="' + o.id + '" aria-pressed="' +
        (on ? 'true' : 'false') + '">' + o.code + ' · ' + tag + '</button>';
    }).join('');
  }

  /* ==========================================================================
     12 · 摊主端渲染
     ========================================================================== */
  function getTodayLiveMetrics() {
    var confirmedOnline = store.orders.filter(function (o) {
      return o.status === 'pending_pickup' || o.status === 'completed';
    });
    var onlineRev = confirmedOnline.reduce(function (a, o) { return a + o.total; }, 0);
    var cashRev = store.cashLogs.reduce(function (a, c) { return a + c.total; }, 0);
    return {
      onlineOrders: confirmedOnline.length,
      cashOrders: store.cashLogs.length,
      totalOrders: confirmedOnline.length + store.cashLogs.length,
      onlineRev: onlineRev,
      cashRev: cashRev,
      totalRev: onlineRev + cashRev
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

  /* 队列按「取餐时间」升序：待取 → 待付款 → 已完成，同组内按 etaMin/下单时间 */
  function sortQueueOrders(list) {
    var rank = { pending_pickup: 0, pending_pay: 1, completed: 2 };
    return list.slice().sort(function (a, b) {
      var ra = rank[a.status] === undefined ? 3 : rank[a.status];
      var rb = rank[b.status] === undefined ? 3 : rank[b.status];
      if (ra !== rb) return ra - rb;
      var am = (a.etaMin === undefined || a.etaMin === null) ? 9999 : a.etaMin;
      var bm = (b.etaMin === undefined || b.etaMin === null) ? 9999 : b.etaMin;
      if (am !== bm) return am - bm;
      return String(a.time || '').localeCompare(String(b.time || ''));
    });
  }

  function renderOwnerQueue() {
    var key = String(state.queueQuery || '').trim();
    var upKey = key.toUpperCase();

    var list = sortQueueOrders(store.orders.filter(function (o) {
      if (state.queueFilter !== 'all' && o.status !== state.queueFilter) return false;
      if (!key) return true;
      return (o.personName || '').indexOf(key) >= 0 ||
        String(o.code || '').toUpperCase() === upKey ||
        String(o.code || '').toUpperCase().indexOf(upKey) === 0;
    }));

    var box = document.getElementById('ownerQueueList');
    if (list.length === 0) {
      box.innerHTML = '<div style="padding:var(--sp-6);color:var(--tx-3)">' +
        (key ? '没找到「' + escapeAttr(key) + '」' : '当前筛选下没有订单') + '</div>';
      return;
    }

    box.innerHTML = list.map(function (o) {
      var codeHtml = '';
      var subHtml = '';
      var actHtml = '';
      var etaHtml = o.eta ? ('<span class="qeta-pill">' + o.eta + '</span>') : '';

      /* 三种状态一律给同一种标签，别一个按钮一个裸文字 */
      if (o.status === 'pending_pay') {
        codeHtml = '<div class="qcode is-empty">待付</div>';
        subHtml = etaHtml + '<span class="qname">' + escapeAttr(o.personName || '') + '</span> · 第 ' +
          o.seq + ' 单 · ' + o.time + ' · ¥' + o.total;
        actHtml = '<span class="qstatus is-wait">待付款</span>';
      } else if (o.status === 'pending_pickup') {
        codeHtml = '<div class="qcode">' + o.code + '</div>';
        subHtml = etaHtml + '<span class="qname">' + escapeAttr(o.personName || '') + '</span> · 第 ' +
          o.seq + ' 单 · ' + o.time + ' · 已付 ¥' + o.total;
        actHtml = '<button class="qstatus is-go" type="button" data-q-act="pickup" data-id="' + o.id + '">已取</button>';
      } else {
        codeHtml = '<div class="qcode">' + o.code + '</div>';
        subHtml = etaHtml + '<span class="qname">' + escapeAttr(o.personName || '') + '</span> · 第 ' +
          o.seq + ' 单 · ' + o.time + ' · ¥' + o.total;
        actHtml = '<span class="qstatus is-done">已完成</span>';
      }

      /* 队列里盲盒就是一件普通商品，不再额外挂提示条；有口味备注则高亮一行 */
      var hintsHtml = o.note
        ? '<div class="qnote">备注：' + escapeAttr(o.note) + '</div>'
        : '';

      return '<div class="qrow' + (o.status === 'completed' ? ' is-done' : '') + '">' +
        codeHtml +
        '<div class="qitems">' +
          '<div class="qitems-main">' + o.items.map(function (i) { return i.name + ' ×' + i.qty; }).join(' · ') + '</div>' +
          '<div class="qitems-sub">' + subHtml + '</div>' +
          hintsHtml +
        '</div>' +
        '<div class="qact">' + actHtml + '</div>' +
      '</div>';
    }).join('');
  }

  function syncVerifyInputs() {
    var cells = document.querySelectorAll('#vin span');
    for (var i = 0; i < 4; i++) {
      cells[i].textContent = state.verifyInput[i] || '';
      cells[i].className = state.verifyInput[i] ? 'filled' : '';
    }
    var direct = document.getElementById('verifyDirectInput');
    if (direct && document.activeElement !== direct && direct.value !== state.verifyInput) {
      direct.value = state.verifyInput;
    }
    [].forEach.call(document.querySelectorAll('[data-vtpl]'), function (b) {
      b.setAttribute('aria-pressed', String((b.dataset.vtpl || '') === state.verifyInput));
    });
  }

  function buildStandbyPanel() {
    var pending = sortQueueOrders(store.orders.filter(function (o) {
      return o.status === 'pending_pickup' && !!o.code;
    }));

    var listHtml = pending.length === 0
      ? '<div style="font-size:var(--fs-2);color:var(--tx-3);padding:var(--sp-3) 0">当前没有待取订单</div>'
      : pending.map(function (o) {
          return '<button class="standby-order-btn" type="button" data-fill-code="' + o.code + '">' +
            '<span class="standby-code">' + o.code + '</span>' +
            '<span class="standby-meta">' +
              '<b>' + o.items.map(function (it) { return it.name + '×' + it.qty; }).join(' · ') + '</b>' +
              '<span>第 ' + o.seq + ' 单 · ' + o.time + ' 付款 · 已付 ¥' + o.total + '</span>' +
            '</span>' +
            '<span class="standby-eta">' + o.eta + '</span>' +
          '</button>';
        }).join('');

    return '<div class="verdict-standby">' +
      '<div class="standby-hero">' +
        '<div class="standby-copy">' +
          '<b>等待输入 4 位取餐码</b>' +
          '<span>左侧键盘输码，或在下面直接打名字 · 也可点右侧待取单直接调出</span>' +
        '</div>' +
      '</div>' +
      '<div class="standby-list-wrap">' +
        '<div class="sec-head" style="margin-block-start:0">' +
          '<h2>待取速查（可直接点选核验）</h2>' +
          '<span class="sec-note">' + pending.length + ' 单待取</span>' +
        '</div>' +
        '<div class="standby-list scroll-fade">' + listHtml + '</div>' +
      '</div>' +
    '</div>';
  }

  function renderOwnerVerify() {
    syncVerifyInputs();

    var card = document.getElementById('verdictCard');
    var raw = String(state.verifyInput || '').trim();
    var upper = raw.toUpperCase();
    /* 1–4 位纯数字/字母 → 取餐码；其他长度或带中文 → 按名字搜 */
    var codeShaped = /^[0-9A-Z]{1,4}$/.test(upper);
    var nameMode = !!raw && !codeShaped;
    var matched = null;

    if (nameMode) {
      var hits = store.orders.filter(function (o) {
        return (o.personName || '').indexOf(raw) >= 0;
      });

      if (hits.length === 1) {
        matched = hits[0];
      } else {
        card.className = 'verdict-card';
        card.innerHTML = hits.length
          ? '<div class="verdict-standby">' +
              '<div class="standby-copy"><b>「' + escapeAttr(raw) + '」命中 ' + hits.length + ' 单</b>' +
              '<span>点一条直接调出核验</span></div>' +
              hits.map(function (o) {
                return '<button class="standby-order-btn" type="button" data-fill-code="' + o.code + '">' +
                  '<span class="standby-code">' + o.code + '</span>' +
                  '<span class="standby-meta">' +
                    '<b>' + escapeAttr(o.personName || '') + ' · ' +
                      escapeAttr(o.items.map(function (it) { return it.name + '×' + it.qty; }).join(' · ')) + '</b>' +
                    '<span>' + escapeAttr(o.time || '') + ' · ¥' + Number(o.total || 0).toFixed(2) + '</span>' +
                  '</span>' +
                  '<span class="standby-eta">' + escapeAttr(o.eta || '') + '</span>' +
                '</button>';
              }).join('') +
            '</div>'
          : '<div class="verdict-empty">' +
              '<div class="verdict-empty-slots is-bad">' + escapeAttr(raw) + '</div>' +
              '<b>没有这个名字的单</b>' +
              '<span>名字要一字不差，也可以让学生直接报 4 位取餐码。</span>' +
            '</div>';
        requestAnimationFrame(refreshAllScrollFades);
        return;
      }
    } else if (upper.length < 4) {
      card.className = 'verdict-card';
      card.innerHTML = buildStandbyPanel();
      requestAnimationFrame(refreshAllScrollFades);
      return;
    } else {
      matched = store.orders.filter(function (o) {
        return o.code && o.code.toUpperCase() === upper;
      })[0] || null;

      if (!matched) {
        card.className = 'verdict-card bad is-matched';
        card.innerHTML =
          '<div class="verdict-empty">' +
            '<div class="verdict-empty-slots is-bad">' + upper + '</div>' +
            '<b>无此单 · 请核对取餐码</b>' +
            '<span>没有找到对应订单，请确认学生手机上的 4 位码是否看错（如 0/O、8/B、1/I）。</span>' +
          '</div>';
        return;
      }
    }

    var itemsRows = matched.items.map(function (it) {
      return '<div class="verdict-item-row">' +
        '<span>' + it.name + '</span>' +
        '<em>× ' + it.qty + '</em>' +
      '</div>';
    }).join('');

    /* 只保留盲盒挑配提示（彩蛋待定，先不渲染） */
    var mysteryHint = getMysteryHintText(matched);
    var verifyHintsHtml = '';
    if (mysteryHint) verifyHintsHtml += '<div class="hint-pill">' + mysteryHint + '</div>';

    var etaTag = '<span class="verdict-eta-tag">' + matched.eta + '</span>';

    if (matched.id === state.justVerifiedId) {
      card.className = 'verdict-card verified-ok is-matched';
      card.innerHTML =
        '<div>' +
          '<div class="verdict-top">' +
            '<span class="verdict-kicker is-ok">核验通过 · 第 ' + matched.seq + ' 单</span>' +
          '</div>' +
          '<div class="verdict-person is-ok">' + escapeAttr(matched.personName || '') + '</div>' +
          '<div class="verdict-meta-row">' + etaTag +
            '<span class="sec-note">' + matched.time + ' 下单 · 已付 ¥' + matched.total + '</span>' +
          '</div>' +
          '<div class="verdict-code-row">' +
            '<span class="verdict-order-code is-ok">' + matched.code + '</span>' +
          '</div>' +
          '<div class="verdict-stamp">✓ 核验成功 · 已给货</div>' +
          '<div class="verdict-items-list">' + itemsRows + '</div>' +
          (matched.note ? '<div class="verdict-note">备注：' + escapeAttr(matched.note) + '</div>' : '') +
          verifyHintsHtml +
        '</div>' +
        '<button class="ghost" type="button" data-verify-next style="margin:0;width:100%;padding:var(--sp-4);font-weight:var(--fw-b)">' +
          '清空继续核验下一单' +
        '</button>';
    } else if (matched.status === 'completed') {
      /* 已核验态：跟「核验成功」同一套排版语言（同尺寸的印章、同一块状态条），
         只是把整张单做成"已经撕下的存根"——码与商品划线、颜色退到次级。 */
      card.className = 'verdict-card is-spent is-matched';
      card.innerHTML =
        '<div>' +
          '<div class="verdict-top">' +
            '<span class="verdict-kicker is-spent">已取过 · 防重复给货</span>' +
            '<span class="sec-note">第 ' + matched.seq + ' 单</span>' +
          '</div>' +
          '<div class="verdict-person is-spent">' + escapeAttr(matched.personName || '') + '</div>' +
          '<div class="verdict-meta-row">' + etaTag +
            '<span class="sec-note">' + matched.time + ' 下单 · 共 ¥' + matched.total + '</span>' +
          '</div>' +
          '<div class="verdict-code-row is-spent">' +
            '<span class="verdict-order-code is-spent">' + matched.code + '</span>' +
          '</div>' +
          '<div class="verdict-items-list is-spent">' + itemsRows + '</div>' +
          '<div class="verdict-stamp is-spent">已 取</div>' +
        '</div>' +
        '<div class="verdict-status-bar is-spent">这单已经取过货了 · 取餐码作废，别再给一次</div>';
    } else {
      card.className = 'verdict-card ok is-matched';
      card.innerHTML =
        '<div>' +
          '<div class="verdict-top">' +
            '<span class="verdict-kicker">待取订单 · 第 ' + matched.seq + ' 单</span>' +
          '</div>' +
          '<div class="verdict-person">' + escapeAttr(matched.personName || '') + '</div>' +
          '<div class="verdict-meta-row">' + etaTag +
            '<span class="sec-note">' + matched.time + ' 下单 · 已付 ¥' + matched.total + '</span>' +
          '</div>' +
          '<div class="verdict-code-row">' +
            '<span class="verdict-order-code">' + matched.code + '</span>' +
          '</div>' +
          '<div class="verdict-items-list">' + itemsRows + '</div>' +
          (matched.note ? '<div class="verdict-note">备注：' + escapeAttr(matched.note) + '</div>' : '') +
          verifyHintsHtml +
        '</div>' +
        '<button class="cta" type="button" data-verify-confirm="' + matched.id + '" style="margin:0;width:100%;padding:var(--sp-5);font-size:var(--fs-6)">' +
          '确认给货 · 标记已取' +
        '</button>';
    }
  }

  function renderOwnerCash() {
    var grid = document.getElementById('cashItemGrid');
    grid.innerHTML = getOrderedMenu().map(function (m) {
      return buildProductCardHtml(m, state.cashDraft[m.id] || 0, 'data-cash-op', true);
    }).join('');

    var draftItems = [];
    var draftTotal = 0;
    var draftCount = 0;
    store.menu.forEach(function (m) {
      var qq = state.cashDraft[m.id] || 0;
      if (qq > 0 && !m.soldOut) {
        draftItems.push({ id: m.id, name: m.name, qty: qq, price: m.price });
        draftTotal += qq * m.price;
        draftCount += qq;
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
      return '<div class="menu-manage-row' + (m.isMystery ? ' is-mystery' : '') + '" data-menu-id="' + m.id + '">' +
        '<span class="drag-handle" data-drag-id="' + m.id + '" title="按住拖动排序">⋮⋮</span>' +
        '<div class="rart" style="width:38px;height:38px;font-size:var(--fs-4)">' + m.art + '</div>' +
        '<div class="mm-fields">' +
          '<input class="mm-name" type="text" data-edit-name="' + m.id + '" value="' + escapeAttr(m.name) + '" aria-label="商品名称">' +
          '<input class="mm-sub" type="text" data-edit-sub="' + m.id + '" value="' + escapeAttr(m.sub) + '" placeholder="描述（可留空）" aria-label="商品描述">' +
          '<div class="mm-tagrow">' +
            '<input class="tag-mini-input" type="text" placeholder="自定义标签" data-edit-tag="' + m.id + '" value="' + escapeAttr(m.tag || '') + '">' +
            (m.tag ? '<button class="mm-tag-clear" type="button" data-clear-tag="' + m.id + '">清空标签</button>' : '') +
            '<select class="tag-mini-input mm-cat" data-edit-cat="' + m.id + '" aria-label="品类">' +
              CATS.map(function (c) {
                return '<option value="' + c.id + '"' + (m.cat === c.id ? ' selected' : '') + '>' + c.label + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="mm-side">' +
          '<span class="mm-price-wrap"><span>¥</span>' +
            '<input class="price-mini-input" type="number" step="0.5" data-edit-price="' + m.id + '" value="' + m.price + '">' +
          '</span>' +
          '<button class="pill" type="button" data-toggle-out="' + m.id + '" aria-pressed="' + m.soldOut + '">' +
            (m.soldOut ? '已售罄' : '在售') +
          '</button>' +
          '<button class="mm-del" type="button" data-del-prod="' + m.id + '" title="删除这个商品">删除</button>' +
        '</div>' +
      '</div>';
    }).join('');

    renderOwnerFeedback();
  }

  /* 摊主端：把评价汇成「好评率 + 高频口味标签 + 最近几条」，用来调备货与口味 */
  function renderOwnerFeedback() {
    var listBox = document.getElementById('feedbackList');
    if (!listBox) return;
    var meta = document.getElementById('feedbackMeta');
    var summary = document.getElementById('feedbackSummary');
    var reviews = (store.reviews || []).slice();

    if (!reviews.length) {
      if (meta) meta.textContent = '还没有评价';
      if (summary) summary.innerHTML = '';
      listBox.innerHTML = '<div class="who-hint">学生取餐后，可在「我的订单」里评价这一单</div>';
      return;
    }

    var good = reviews.filter(function (r) { return r.rating === 'good'; }).length;
    var goodRate = Math.round(good / reviews.length * 100);
    var tagCount = {};
    reviews.forEach(function (r) {
      (r.tags || []).forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; });
    });
    var tags = Object.keys(tagCount).sort(function (a, b) { return tagCount[b] - tagCount[a]; });

    if (meta) meta.textContent = reviews.length + ' 条 · 好评率 ' + goodRate + '%';
    if (summary) {
      summary.innerHTML =
        '<div class="feedback-stat"><b>' + goodRate + '%</b><span>好评率</span></div>' +
        '<div class="feedback-stat"><b>' + reviews.length + '</b><span>评价条数</span></div>' +
        (tags.length
          ? '<div class="feedback-tags">' + tags.slice(0, 4).map(function (t) {
              return '<span class="feedback-tag">' + escapeAttr(t) + ' × ' + tagCount[t] + '</span>';
            }).join('') + '</div>'
          : '');
    }

    listBox.innerHTML = reviews.slice(0, 8).map(function (r) {
      return '<div class="feedback-row">' +
        '<div class="feedback-row-top">' +
          '<b>' + escapeAttr(RV_RATINGS[r.rating] || '—') + '</b>' +
          '<span>' + escapeAttr(r.personName || '') + ' · ' + escapeAttr(r.orderLabel || '') + '</span>' +
        '</div>' +
        (r.tags && r.tags.length
          ? '<div class="feedback-row-tags">' + r.tags.map(function (t) {
              return '<span class="feedback-tag">' + escapeAttr(t) + '</span>';
            }).join('') + '</div>'
          : '') +
        (r.text ? '<div class="feedback-row-text">' + escapeAttr(r.text) + '</div>' : '') +
      '</div>';
    }).join('');
  }

  function escapeAttr(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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

    if (rec.actualOnline === null || rec.actualOnline === undefined) rec.actualOnline = sysOnline;
    if (rec.actualCash === null || rec.actualCash === undefined) rec.actualCash = sysCash;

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

    document.getElementById('kpiNetProfit').textContent =
      (netProfit >= 0 ? '¥' : '-¥') + Math.abs(netProfit).toFixed(0);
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
      return { name: m.name, tag: m.tag, price: m.price, sold: soldCount, rev: soldCount * m.price };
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

  function renderCodeTabBadge() {
    var badge = document.getElementById('codeTabBadge');
    var ord = store.orders.find(function (o) {
      return !!o.code && o.status === 'pending_pickup';
    });
    if (ord) {
      badge.hidden = false;
      badge.textContent = ord.code;
    } else {
      badge.hidden = true;
    }
  }

  /* ==========================================================================
     11.5 · 身份：名字 + 4 位密码（订单挂人，不挂名字）
     ========================================================================== */
  var NAME_POOL = [
    '麻辣小土豆', '多汁烤肠侠', '嘎嘣脆鸡排', '芋泥啵啵', '火山年糕',
    '黄金脆骨', '冰粉不加糖', '烤冷面大王', '豆浆续命怪', '糖葫芦守护者',
    '夜宵战神', '加蛋加肠', '三块管饱', '酱香小丸子', '手抓饼侠'
  ];

  function findPerson(name) {
    var key = String(name || '').trim();
    if (!key) return null;
    return store.people.filter(function (p) { return p.name === key; })[0] || null;
  }

  /* ---------- 身份链接（people.id） / 老客阶梯 / 评价 ---------- */

  /* 老数据只有名字，没有 id：进店时补一次，订单跟着 id 走，改名也不丢历史 */
  function ensureIdentityLinks(s) {
    var used = {};
    (s.people || []).forEach(function (p) {
      if (!p.id || used[p.id]) {
        var nid = 'p-' + Math.random().toString(36).slice(2, 8);
        while (used[nid]) nid = 'p-' + Math.random().toString(36).slice(2, 8);
        p.id = nid;
      }
      used[p.id] = 1;
    });
    (s.orders || []).forEach(function (o) {
      if (o.personId) return;
      var owner = (s.people || []).filter(function (p) { return p.name === o.personName; })[0];
      if (owner) o.personId = owner.id;
    });
    return s;
  }

  function currentPerson() {
    return state.auth ? findPerson(state.auth) : null;
  }

  /* 有效下单 = 已付款（待取 + 已取）；待付款不算 */
  function validOrdersOf(person) {
    if (!person) return [];
    return store.orders.filter(function (o) {
      var samePerson = o.personId === person.id ||
        (!o.personId && o.personName === person.name);
      return samePerson && o.status !== 'pending_pay';
    });
  }

  function tierOf(count) {
    for (var i = 0; i < LOYAL_TIERS.length; i++) {
      if (count >= LOYAL_TIERS[i].min) {
        return {
          rate: LOYAL_TIERS[i].rate,
          label: LOYAL_TIERS[i].label,
          min: LOYAL_TIERS[i].min,
          nextMin: i > 0 ? LOYAL_TIERS[i - 1].min : null
        };
      }
    }
    return { rate: 0, label: '原价', min: 0, nextMin: LOYAL_TIERS[LOYAL_TIERS.length - 1].min };
  }

  function tierLabel(min) {
    for (var i = 0; i < LOYAL_TIERS.length; i++) if (LOYAL_TIERS[i].min === min) return LOYAL_TIERS[i].label;
    return '';
  }

  function rateLabel(rate) {
    if (rate === 0.3) return '7 折';
    if (rate === 0.2) return '8 折';
    if (rate === 0.1) return '9 折';
    return '原价';
  }

  /* 按当前登录身份，给一笔订单报价（subtotal 分为单位的小计） */
  function quoteFor(subtotal) {
    var person = currentPerson();
    var count = person ? validOrdersOf(person).length : 0;
    var tier = tierOf(count);
    var discount = Math.round(subtotal * tier.rate * 100) / 100;
    return {
      person: person,
      count: count,
      rate: tier.rate,
      label: tier.label,
      discount: discount,
      payable: Math.round((subtotal - discount) * 100) / 100,
      nextMin: tier.nextMin,
      toNext: tier.nextMin === null ? 0 : (tier.nextMin - count)
    };
  }

  /* 金额：整数不带小数，有角分才显示两位 */
  function money(n) {
    var v = Math.round(Number(n || 0) * 100) / 100;
    return v % 1 === 0 ? String(v) : v.toFixed(2);
  }

  function findReview(orderId) {
    return (store.reviews || []).filter(function (r) { return r.orderId === orderId; })[0] || null;
  }

  function upsertReview(rec) {
    store.reviews = (store.reviews || []).filter(function (r) { return r.orderId !== rec.orderId; });
    store.reviews.unshift(rec);
  }

  function suggestName() {
    var used = {};
    store.people.forEach(function (p) { used[p.name] = 1; });
    (store.retiredNames || []).forEach(function (n) { used[n] = 1; });
    var pool = NAME_POOL.filter(function (n) { return !used[n]; });
    if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
    var base = NAME_POOL[Math.floor(Math.random() * NAME_POOL.length)];
    var n = 2;
    while (used[base + '·' + n]) n++;
    return base + '·' + n;
  }

  function ordersOfPerson(name) {
    return store.orders.filter(function (o) { return o.personName === name; });
  }

  function personMeta(name) {
    var list = ordersOfPerson(name);
    return list.length ? '共 ' + list.length + ' 单' : '还没有单';
  }

  function personLastLine(name) {
    var last = ordersOfPerson(name)[0];
    if (!last) return '还没有单';
    return '最近一单 ' + (last.time || '') + ' · ¥' + Number(last.total || 0).toFixed(2);
  }

  /* 一次提交：名字不存在就建档，存在就核密码 */
  function submitIdentity(name, pin, opts) {
    name = String(name || '').trim();
    pin = String(pin || '').trim();
    opts = opts || {};

    if (!name) return { ok: false, msg: '先起个名字' };
    if (!/^\d{4}$/.test(pin)) return { ok: false, msg: '密码要 4 位数字' };

    var p = findPerson(name);

    if (!p) {
      if (!opts.allowCreate) return { ok: false, msg: '没有这个档案，名字要一字不差' };
      if ((store.retiredNames || []).indexOf(name) >= 0) {
        return { ok: false, msg: '这个名字已经停用了，换一个' };
      }
      p = { id: 'p-' + Math.random().toString(36).slice(2, 8), name: name, pin: pin, createdAt: 'today' };
      store.people.push(p);
      saveStore();
      return { ok: true, person: p, created: true };
    }

    if (p.pin !== pin) return { ok: false, msg: '名字或密码不对' };
    return { ok: true, person: p };
  }

  /* ---------- 订单详情抽屉 ---------- */
  function renderOrderSheet() {
    var sheet = document.getElementById('odSheet');
    var backdrop = document.getElementById('odBackdrop');
    if (!sheet || !backdrop) return;

    var open = !!state.odId;
    sheet.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    if (!open) return;

    var o = store.orders.filter(function (x) { return x.id === state.odId; })[0];
    if (!o) { state.odId = null; sheet.classList.remove('is-open'); backdrop.classList.remove('is-open'); return; }

    var done = o.status === 'completed';
    document.getElementById('odTitle').textContent = done ? '已取的订单' : '订单详情';

    var rows = (o.items || []).map(function (it) {
      return '<div class="od-row"><span>' + escapeAttr(it.name + ' × ' + it.qty) + '</span>' +
        '<em>¥' + (it.price * it.qty).toFixed(2) + '</em></div>';
    }).join('');

    var codeBlock = o.status === 'pending_pay'
      ? '<div class="od-code is-none">还没出码 · 付款后才有取餐码</div>'
      : '<div class="od-code">' + escapeAttr(o.code || '----') + '</div>';

    var datePrefix = o.date ? o.date + ' ' : '';
    document.getElementById('odBody').innerHTML =
      codeBlock +
      '<div class="od-meta">' +
        '<span>取餐时间 <b>' + escapeAttr(o.eta || '') + '</b></span>' +
        '<span>' + escapeAttr(datePrefix + (o.time || '')) + ' 下单</span>' +
      '</div>' +
      (o.note ? '<div class="verdict-note">备注：' + escapeAttr(o.note) + '</div>' : '') +
      '<div class="od-list">' + rows + '</div>' +
      (o.discount > 0
        ? '<div class="od-discount"><span>老客 ' + escapeAttr(rateLabel(Number(o.discountRate) || 0)) + '</span><em>-¥' + Number(o.discount).toFixed(2) + '</em></div>'
        : '') +
      '<div class="od-total"><span>合计</span><b>¥' + Number(o.total || 0).toFixed(2) + '</b></div>' +
      (done ? '<div class="od-stamp">✓ 已取货</div>' : '');
  }

  function openOrderSheet(id) {
    state.odId = id;
    renderOrderSheet();
  }

  function closeOrderSheet() {
    state.odId = null;
    renderOrderSheet();
  }

  /* ---------- 已取订单：快捷评价 / 口味反馈 ---------- */
  function renderReviewSheet() {
    var sheet = document.getElementById('rvSheet');
    var backdrop = document.getElementById('rvBackdrop');
    if (!sheet || !backdrop) return;
    var open = !!state.rvOrderId;
    sheet.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    if (!open) return;

    var o = store.orders.filter(function (x) { return x.id === state.rvOrderId; })[0];
    if (!o) {
      state.rvOrderId = null;
      sheet.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      return;
    }

    document.getElementById('rvOrder').innerHTML =
      '<b>' + escapeAttr((o.date ? o.date + ' ' : '') + (o.eta || o.time || '')) + '</b>' +
      '<span>' + escapeAttr((o.items || []).map(function (it) {
        return it.name + ' × ' + it.qty;
      }).join(' · ')) + '</span>';

    [].forEach.call(document.querySelectorAll('[data-rv-rating]'), function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.rvRating === state.rvDraft.rating));
    });
    [].forEach.call(document.querySelectorAll('[data-rv-tag]'), function (btn) {
      btn.setAttribute('aria-pressed', String(state.rvDraft.tags.indexOf(btn.dataset.rvTag) >= 0));
    });
    var text = document.getElementById('rvText');
    if (text && document.activeElement !== text) text.value = state.rvDraft.text || '';
  }

  function openReview(orderId) {
    var rv = findReview(orderId);
    state.rvOrderId = orderId;
    state.rvDraft = rv
      ? { rating: rv.rating, tags: (rv.tags || []).slice(), text: rv.text || '' }
      : { rating: '', tags: [], text: '' };
    renderReviewSheet();
  }

  function submitReview() {
    var o = store.orders.filter(function (x) { return x.id === state.rvOrderId; })[0];
    if (!o) { state.rvOrderId = null; renderReviewSheet(); return; }
    var d = state.rvDraft;
    if (!d.rating) { toast('先选一个整体评价'); return; }
    upsertReview({
      orderId: o.id,
      personId: o.personId || (findPerson(o.personName) || {}).id || null,
      personName: o.personName || '',
      orderLabel: (o.date ? o.date + ' ' : '') + (o.eta || o.time || ''),
      rating: d.rating,
      tags: d.tags.slice(),
      text: String(d.text || '').trim().slice(0, 40),
      at: new Date().toISOString()
    });
    saveStore();
    state.rvOrderId = null;
    renderReviewSheet();
    renderStudentFind();
    renderOwnerManage();
    toast('已提交 · 摊主能看到这条反馈');
  }

  /* ---------- 商品详情抽屉 ---------- */
  function renderProductSheet() {
    var sheet = document.getElementById('pdSheet');
    var backdrop = document.getElementById('pdBackdrop');
    if (!sheet || !backdrop) return;

    var open = !!state.pdId;
    sheet.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    if (!open) return;

    var m = store.menu.filter(function (x) { return x.id === state.pdId; })[0];
    if (!m) { state.pdId = null; sheet.classList.remove('is-open'); backdrop.classList.remove('is-open'); return; }

    var qty = state.cart[m.id] || 0;
    document.getElementById('pdTitle').textContent = m.name;

    var tagHtml = m.tag
      ? '<span class="rtag' + (m.tag === '上新' ? ' new' : (m.isMystery ? ' mystery' : '')) + '">' + m.tag + '</span>'
      : '';

    /* 缩略图位：现在是艺术字，后期换成图片时把这里换成 <img> 即可 */
    var art = '<div class="pd-art">' + m.art + '</div>';

    var ctl = (m.soldOut || !store.shopOpen)
      ? '<span class="soldout-pill">' + (store.shopOpen ? '售罄' : '已收摊') + '</span>'
      : '<div class="stepper pd-stepper">' +
          '<button class="step-btn minus" type="button" data-cart-op="minus" data-id="' + m.id + '" aria-label="减少">−</button>' +
          '<span class="step-qty">' + qty + '</span>' +
          '<button class="step-btn plus" type="button" data-cart-op="plus" data-id="' + m.id + '" aria-label="增加">+</button>' +
        '</div>';

    document.getElementById('pdBody').innerHTML =
      art +
      '<div class="pd-head">' +
        '<div class="pd-name">' + m.name + tagHtml + '</div>' +
        '<div class="pd-sub">' + (m.soldOut ? '今日售完' : m.sub) + '</div>' +
      '</div>' +
      '<div class="pd-buy">' +
        '<span class="price pd-price"><small>¥</small>' + m.price + '</span>' +
        ctl +
      '</div>';
  }

  function openProductSheet(id) {
    state.pdId = id;
    state.cartExpanded = false;
    renderStudentHome();
    renderProductSheet();
    renderOrderSheet();
  }

  function closeProductSheet() {
    state.pdId = null;
    renderProductSheet();
    renderOrderSheet();
  }

  /* ---------- 付款页的「称呼」行 ---------- */
  function renderPayWhoRow() {
    var el = document.getElementById('payWhoValue');
    if (!el) return;
    if (state.auth) {
      el.textContent = state.auth;
      el.removeAttribute('data-empty');
    } else {
      el.textContent = '未填写';
      el.setAttribute('data-empty', '1');
    }
  }

  /* ---------- 称呼抽屉（付款前填 / 登录后改） ---------- */
  function renderWhoSheet() {
    var sheet = document.getElementById('whoSheet');
    var backdrop = document.getElementById('whoBackdrop');
    if (!sheet || !backdrop) return;

    sheet.classList.toggle('is-open', !!state.whoOpen);
    backdrop.classList.toggle('is-open', !!state.whoOpen);

    document.getElementById('whoSheetTitle').textContent =
      state.whoMode === 'edit' ? '改名字 / 密码' : '我的名字';

    var nameEl = document.getElementById('whoNameInput');
    if (document.activeElement !== nameEl && nameEl.value !== state.whoDraft.name) {
      nameEl.value = state.whoDraft.name;
    }

    var pinEl = document.getElementById('whoPinInput');
    if (document.activeElement !== pinEl && pinEl.value !== state.whoDraft.pin) {
      pinEl.value = state.whoDraft.pin;
    }
    pinEl.type = state.whoPinShown ? 'text' : 'password';
    document.getElementById('whoPinShow').textContent = state.whoPinShown ? '隐藏' : '显示';

    var isEdit = state.whoMode === 'edit';
    document.getElementById('whoNewPinField').hidden = !isEdit;
    if (isEdit) {
      var np = document.getElementById('whoNewPinInput');
      if (document.activeElement !== np) np.value = state.whoNewPin || '';
    }

    document.getElementById('whoHint').textContent = isEdit
      ? '改名后历史订单还在。新密码留空就是只改名。'
      : '名字和密码会记住，下次不用再填。忘了密码到摊位找摊主。';

    var msg = document.getElementById('whoMsg');
    msg.textContent = state.whoMsg || '';
    msg.classList.toggle('is-ok', !!state.whoMsgOk);
  }

  function openWhoSheet(mode) {
    state.whoMode = mode || 'pay';
    state.whoOpen = true;
    state.whoMsg = '';
    state.whoPinShown = false;
    state.whoNewPin = '';
    /* 改档要重新输当前密码，所以这里从不预填 —— 预填就等于没校验 */
    state.whoDraft = state.auth
      ? { name: state.auth, pin: '' }
      : { name: state.findDraft.name || '', pin: state.findDraft.pin || '' };
    renderWhoSheet();
  }

  function closeWhoSheet() {
    state.whoOpen = false;
    state.whoMsg = '';
    renderWhoSheet();
  }

  /* ---------- 我的订单 ---------- */
  function renderStudentFind() {
    var loginBox = document.getElementById('findLoginBox');
    var bar = document.getElementById('findProfileBar');
    var list = document.getElementById('findList');
    if (!loginBox || !bar || !list) return;

    var authed = !!state.auth;
    loginBox.hidden = authed;
    bar.hidden = !authed;
    document.getElementById('findStats').hidden = !authed;

    var nameEl = document.getElementById('findNameInput');
    if (document.activeElement !== nameEl && nameEl.value !== state.findDraft.name) {
      nameEl.value = state.findDraft.name;
    }
    var pinEl = document.getElementById('findPinInput');
    if (document.activeElement !== pinEl && pinEl.value !== state.findDraft.pin) {
      pinEl.value = state.findDraft.pin;
    }
    pinEl.type = state.findPinShown ? 'text' : 'password';
    document.getElementById('findPinShow').textContent = state.findPinShown ? '隐藏' : '显示';

    var msg = document.getElementById('findMsg');
    msg.textContent = state.findMsg || '';

    if (!authed) {
      list.innerHTML = '';
      return;
    }

    var orders = ordersOfPerson(state.auth);
    var me = currentPerson();
    var validCount = me ? validOrdersOf(me).length : 0;
    var myTier = tierOf(validCount);
    document.getElementById('findProfileName').textContent = state.auth;
    document.getElementById('findProfileMeta').textContent =
      '共 ' + orders.length + ' 单 · 有效 ' + validCount + ' 单' +
      (myTier.rate > 0
        ? ' · 老客 ' + myTier.label
        : ' · 还差 ' + (myTier.nextMin - validCount) + ' 单享 9 折');

    /* 三个小统计：给这一页撑起点内容，也顺手回答了「我到底点了几次」 */
    var pendingCount = orders.filter(function (o) { return o.status === 'pending_pickup'; }).length;
    var spent = orders.reduce(function (acc, o) { return acc + Number(o.total || 0); }, 0);
    document.getElementById('findStats').innerHTML =
      '<div class="find-stat is-primary is-accent surface surface--flat">' +
        '<b>' + orders.length + '</b>' +
        '<span>总共下单</span>' +
      '</div>' +
      '<div class="find-stat surface surface--flat"><b>' + pendingCount + '</b><span>待取</span></div>' +
      '<div class="find-stat surface surface--flat"><b>¥' + spent.toFixed(0) + '</b><span>一共花了</span></div>';

    if (!orders.length) {
      list.innerHTML = '<div class="find-empty">这个名字还没有单。<br>回首页点一份？</div>';
      return;
    }

    var MAX_LINES = 3;

    list.innerHTML = orders.map(function (o) {
      var done = o.status === 'completed';
      var tag = done
        ? '<span class="find-tag is-done">已取</span>'
        : (o.status === 'pending_pay'
          ? '<span class="find-tag is-wait">待付款</span>'
          : '<span class="find-tag is-live">待取</span>');

      /* 商品每样一行，最多三行；第 4 样起折成省略号，点开详情看全 */
      var items = (o.items || []);
      var lines = items.slice(0, MAX_LINES).map(function (it) {
        return '<span class="find-order-item">' + escapeAttr(it.name + ' × ' + it.qty) + '</span>';
      });
      if (items.length > MAX_LINES) {
        lines[MAX_LINES - 1] = '<span class="find-order-item is-more">' +
          escapeAttr(items[MAX_LINES - 1].name + ' × ' + items[MAX_LINES - 1].qty) + ' …' + '</span>';
      }

      var codeHtml = o.status === 'pending_pay'
        ? '<span class="find-order-code is-none">未出码</span>'
        : '<span class="find-order-code"><small>取餐码</small>' + escapeAttr(o.code || '----') + '</span>';

      /* 时间只出现一次：用取餐时间当主时间（下单时间放进详情） */
      var card = '<button class="find-order surface' + (done ? ' is-done' : '') + '" type="button" ' +
          'data-order-open="' + o.id + '">' +
        '<div class="find-order-top">' +
          '<span class="find-order-time">' + escapeAttr((o.date ? o.date + ' ' : '') + (o.eta || o.time || '')) + '</span>' +
          '<span class="find-order-amount">¥' + Number(o.total || 0).toFixed(2) + '</span>' +
        '</div>' +
        '<div class="find-order-items">' + lines.join('') + '</div>' +
        '<div class="find-order-foot">' + codeHtml + tag + '</div>' +
      '</button>';
      /* 已取的单才评价；评价入口放在卡外，避免 <button> 里套 <button> */
      if (!done) return card;
      var rv = findReview(o.id);
      return '<div class="find-order-block">' + card +
        '<div class="find-order-acts">' +
          '<button class="mini-btn find-review-btn' + (rv ? ' is-done' : '') + '" type="button" data-review-open="' + o.id + '">' +
            (rv ? '已评价 · ' + escapeAttr(RV_RATINGS[rv.rating] || '') : '评价这一单') +
          '</button>' +
          (rv && rv.tags && rv.tags.length
            ? '<span class="find-review-tags">' + escapeAttr(rv.tags.join(' · ')) + '</span>'
            : '') +
        '</div>' +
      '</div>';
    }).join('');
  }

  /* ---------- 摊主端：密码重置 ---------- */
  function resetMatches(raw) {
    var key = String(raw || '').trim();
    if (!key) return [];
    var up = key.toUpperCase();
    return store.people.filter(function (p) {
      if (p.name.indexOf(key) >= 0) return true;
      return ordersOfPerson(p.name).some(function (o) {
        return String(o.code || '').toUpperCase() === up;
      });
    });
  }

  function renderResetList() {
    var box = document.getElementById('resetCandidateList');
    if (!box) return;

    var raw = String(state.resetQuery || '').trim();
    var people = raw ? resetMatches(raw) : store.people.slice(-8).reverse();

    if (!people.length) {
      box.innerHTML = '<div class="who-hint" style="padding:var(--sp-4)">' +
        '没找到。名字要一字不差，或者让学生报取餐码。</div>';
      return;
    }

    box.innerHTML = people.map(function (p) {
      var on = p.name === state.resetTarget ? ' is-on' : '';
      return '<button class="reset-row' + on + '" type="button" data-reset-pick="' +
        escapeAttr(p.name) + '">' +
        '<b>' + escapeAttr(p.name) + '</b>' +
        '<small>' + escapeAttr(personMeta(p.name)) + '</small>' +
      '</button>';
    }).join('');
  }

  function renderResetPanel() {
    var panel = document.getElementById('resetPanel');
    if (!panel) return;

    var target = state.resetTarget ? findPerson(state.resetTarget) : null;
    if (!target) {
      panel.className = 'verdict-card reset-panel';
      panel.innerHTML =
        '<div class="reset-empty">' +
          '<b>左边先找一个学生</b>' +
          '<span>输名字，或者让学生报取餐码——从码也能找到人。</span>' +
        '</div>';
      return;
    }

    panel.className = 'verdict-card reset-panel';

    /* 时间与金额只出现一次：左边列表给「共 N 单」，这里给最近那一单，不再重复列 */
    panel.innerHTML =
      '<div class="reset-head">' +
        '<b class="reset-name">' + escapeAttr(target.name) + '</b>' +
        '<span class="who-hint">' + escapeAttr(personLastLine(target.name)) + '</span>' +
      '</div>' +
      '<div class="reset-pin-block">' +
        '<label for="resetPinInput">给他设一个新的 4 位密码</label>' +
        '<input class="text-input pin-input" id="resetPinInput" type="text" inputmode="numeric" ' +
          'maxlength="4" placeholder="新的 4 位密码" autocomplete="off" value="' +
          escapeAttr(state.resetNewPin) + '">' +
        '<div class="reset-acts">' +
          '<button class="mini-btn" type="button" data-reset-rand="1">随机一个</button>' +
          '<button class="cta" type="button" data-reset-save="1">保存新密码</button>' +
        '</div>' +
        '<div class="who-msg" id="resetMsg">' + escapeAttr(state.resetMsg || '') + '</div>' +
      '</div>' +
      '<button class="ghost reset-view-btn" type="button" data-reset-view="1">以此人身份查看订单</button>';
  }

  function renderOwnerReset() {
    var input = document.getElementById('resetSearchInput');
    if (!input) return;
    if (document.activeElement !== input && input.value !== state.resetQuery) {
      input.value = state.resetQuery;
    }
    renderResetList();
    renderResetPanel();
  }

  /* ---------- 今天谁请客：纯前端抽签 ---------- */
  function renderLottery() {
    var chips = document.getElementById('lotteryChips');
    if (!chips) return;
    var names = store.lotteryNames || [];
    chips.innerHTML = names.length
      ? names.map(function (n, i) {
          var cls = 'lottery-chip';
          if (state.lotteryRolling && state.lotteryFlash === i) cls += ' is-flash';
          if (!state.lotteryRolling && state.lotteryPick === n) cls += ' is-pick';
          return '<span class="' + cls + '">' + escapeAttr(n) +
            '<button class="lottery-del" type="button" data-lottery-remove="' + i + '" aria-label="移除 ' + escapeAttr(n) + '">×</button></span>';
        }).join('')
      : '<span class="who-hint">还没有人，先把一起来的人加上</span>';

    var btn = document.getElementById('lotteryDrawBtn');
    if (btn) {
      btn.disabled = names.length < 2 || state.lotteryRolling;
      btn.textContent = state.lotteryRolling ? '抽签中…' : '抽一个请客';
    }
    var res = document.getElementById('lotteryResult');
    if (res) {
      if (state.lotteryRolling) res.innerHTML = '<span class="lottery-rolling">转起来了……</span>';
      else if (state.lotteryPick) res.innerHTML = '今晚 <b>' + escapeAttr(state.lotteryPick) + '</b> 请客';
      else res.innerHTML = '<span class="lottery-idle">点「抽一个请客」，随机决定谁买单</span>';
    }
  }

  function drawLottery() {
    var names = store.lotteryNames || [];
    if (names.length < 2) { toast('至少加两个人再抽'); return; }
    if (state.lotteryRolling) return;
    state.lotteryRolling = true;
    state.lotteryPick = null;
    var ticks = 0;
    var timer = setInterval(function () {
      ticks++;
      state.lotteryFlash = Math.floor(Math.random() * names.length);
      if (ticks >= 16) {
        clearInterval(timer);
        state.lotteryRolling = false;
        state.lotteryFlash = -1;
        state.lotteryPick = names[Math.floor(Math.random() * names.length)];
        renderPlay();
        toast('🍽 今晚 ' + state.lotteryPick + ' 请客');
        return;
      }
      renderPlay();
    }, 75);
  }

  function addLotteryName() {
    var input = document.getElementById('lotteryNameInput');
    var name = String((input && input.value) || '').trim().slice(0, 12);
    if (!name) { toast('先填一个名字'); return; }
    store.lotteryNames = store.lotteryNames || [];
    if (store.lotteryNames.indexOf(name) >= 0) { toast('这个名字已经在名单里了'); return; }
    store.lotteryNames.push(name);
    if (input) input.value = '';
    saveStore();
    renderPlay();
  }

  function removeLotteryName(idx) {
    var names = store.lotteryNames || [];
    if (idx < 0 || idx >= names.length) return;
    names.splice(idx, 1);
    store.lotteryNames = names;
    if (state.lotteryPick && names.indexOf(state.lotteryPick) < 0) state.lotteryPick = null;
    saveStore();
    renderPlay();
  }

  function renderPlay() {
    var rail = document.getElementById('playTrialRail');
    var counter = document.getElementById('playTrialCounter');
    if (rail) {
      var trials = store.trials || [];
      if (counter) {
        counter.textContent = trials.length ? ('共 ' + trials.length + ' 个 · 左右滑动') : '暂无备选';
      }
      if (!trials.length) {
        rail.innerHTML = '<div class="who-hint" style="padding:var(--sp-3) var(--pad)">摊主暂未发起新品投票</div>';
      } else {
        rail.innerHTML = trials.map(function (t, idx) {
          var voted = !!state.trialVoted[t.id];
          return '<div class="trial-card surface">' +
            '<div class="trial-top">' +
              '<div class="trial-head">' +
                '<div class="trial-name">' + escapeAttr(t.name) + '</div>' +
                '<span class="trial-idx">' + (idx + 1) + ' / ' + trials.length + '</span>' +
              '</div>' +
              '<div class="trial-desc">' + escapeAttr(t.desc) + '</div>' +
            '</div>' +
            '<div class="trial-foot">' +
              '<div class="trial-meta"><span>当前票数</span><span><b>' + t.count + '</b> 人想吃</span></div>' +
              '<button class="mini-btn trial-btn" type="button" data-trial-vote="' + t.id + '" aria-pressed="' + voted + '">' +
                (voted ? '已想吃 ✓' : '想吃 +1') +
              '</button>' +
            '</div>' +
          '</div>';
        }).join('');
      }
    }

    [].forEach.call(document.querySelectorAll('[data-wish-tab]'), function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.wishTab === state.wishTab));
    });

    var wishList = document.getElementById('playWishList');
    if (wishList) {
      if (state.wishTab === 'mine') {
        var mine = (store.wishes || []).filter(function (w) { return !!w.isMine; });
        wishList.innerHTML = mine.length
          ? mine.map(function (w) {
              var isPub = w.status === 'public' || w.status === 'planned';
              var badge = isPub ? '<span class="rtag">已上墙</span>' : '<span class="rtag">未上墙</span>';
              return '<div class="wish-row">' +
                '<div class="wish-main">' +
                  '<div class="wish-text">' + escapeAttr(w.text) + '</div>' +
                  '<div class="wish-author">' + escapeAttr(w.author || '我') + '</div>' +
                '</div>' +
                badge +
              '</div>';
            }).join('')
          : '<div class="who-hint">还没有提交过许愿</div>';
      } else {
        var pubWishes = (store.wishes || []).filter(function (w) {
          return w.status === 'public' || w.status === 'planned';
        });
        wishList.innerHTML = pubWishes.length
          ? pubWishes.map(function (w) {
              return '<div class="wish-row">' +
                '<div class="wish-main">' +
                  '<div class="wish-text">' + escapeAttr(w.text) + '</div>' +
                  '<div class="wish-author">' + escapeAttr(w.author || '匿名同学') + '</div>' +
                '</div>' +
              '</div>';
            }).join('')
          : '<div class="who-hint">还没有上墙的心愿</div>';
      }
    }

    var secretInput = document.getElementById('inputDailySecret');
    if (secretInput && document.activeElement !== secretInput && secretInput.value !== (store.dailySecret || '')) {
      secretInput.value = store.dailySecret || '';
    }

    var ownerWishList = document.getElementById('ownerWishList');
    if (ownerWishList) {
      var allWishes = store.wishes || [];
      ownerWishList.innerHTML = allWishes.length
        ? allWishes.map(function (w) {
            var isPub = w.status === 'public' || w.status === 'planned';
            return '<div class="wish-row">' +
              '<div class="wish-main">' +
                '<div class="wish-text">' + escapeAttr(w.text) + '</div>' +
                '<div class="wish-author">' + escapeAttr(w.author || '匿名') + '</div>' +
              '</div>' +
              '<div class="owner-wish-acts">' +
                '<button class="mini-btn' + (isPub ? ' go' : '') + '" type="button" data-wish-op="toggle" data-id="' + w.id + '">' +
                  (isPub ? '已上墙' : '未上墙') +
                '</button>' +
              '</div>' +
            '</div>';
          }).join('')
        : '<div class="who-hint">暂无学生许愿</div>';
    }

    var ownerTrialList = document.getElementById('ownerTrialList');
    if (ownerTrialList) {
      var list = store.trials || [];
      ownerTrialList.innerHTML = list.length
        ? list.map(function (t, idx) {
            return '<div class="wish-row">' +
              '<div class="wish-main">' +
                '<div class="wish-text">' + (idx + 1) + '. ' + escapeAttr(t.name) + '</div>' +
                '<div class="wish-author">' + t.count + ' 人想吃 · ' + escapeAttr(t.desc || '') + '</div>' +
              '</div>' +
              '<button class="mini-btn" type="button" data-trial-del="' + t.id + '">删除</button>' +
            '</div>';
          }).join('')
        : '<div class="who-hint">暂无投票项</div>';
    }

    renderLottery();
  }

  function renderAll() {
    renderStudentHome();
    renderStudentPay();
    renderPayWhoRow();
    renderProductSheet();
    renderOrderSheet();
    renderStudentCode();
    renderStudentFind();
    renderPlay();
    renderWhoSheet();
    renderCodeTabBadge();
    renderOwnerHeader();
    renderOwnerQueue();
    renderOwnerVerify();
    renderOwnerReset();
    renderOwnerCash();
    renderOwnerManage();
    renderOwnerRecon();
  }

  /* ==========================================================================
     13 · 事件绑定
     ========================================================================== */
  document.addEventListener('click', function (e) {
    /* 1. 学生首页购物车加减 */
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

    /* 1.5 首页商品卡：点卡片本身（不是加减号）打开详情抽屉 */
    var cardHit = e.target.closest('[data-card-scope="data-cart-op"]');
    if (cardHit && !e.target.closest('.stepper')) {
      state.cartExpanded = false;
      openProductSheet(cardHit.dataset.itemId);
      return;
    }

    /* 2. 摊主现金记账加减 */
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

    /* 3. 点击商品卡片空白处 +1 */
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

    /* 4. 取餐时间面板：开关、两档模式、日期/小时/分钟、确定 */
    if (e.target.closest('#reserveTrigger') || e.target.closest('#payEtaRow')) {
      state.reserveOpen = true;
      renderReserveSheet();
      return;
    }
    if (e.target.closest('#reserveClose') || e.target.closest('#reserveBackdrop')) {
      state.reserveOpen = false;
      renderReserveSheet();
      return;
    }

    var modeBtn = e.target.closest('[data-reserve-mode]');
    if (modeBtn) {
      if (modeBtn.dataset.reserveMode === 'custom') {
        /* 首次切到预约：默认就停在"现在"，让用户自己往上拨 */
        var wasNow = state.etaMode !== 'custom';
        state.etaMode = 'custom';
        state.etaDay = buildReserveDates()[0].id;
        if (wasNow) state.etaTime = nowRoundedTime();
        normalizeEtaTime();
      } else {
        state.etaMode = 'now';
      }
      renderReserveSheet();
      return;
    }

    /* 点某一项：直接把它滚到中间，滚轮和点击两条路都能选 */
    var pickEl = e.target.closest('[data-wheel-pick]');
    if (pickEl) {
      var wheel = pickEl.closest('.reserve-wheel');
      var kind = wheel.dataset.wheel;
      var key = pickEl.dataset.wheelPick;
      if (kind === 'day') { state.etaDay = key; normalizeEtaTime(); }
      else if (kind === 'hour') state.etaTime = key + ':' + String(state.etaTime).slice(3, 5);
      else state.etaTime = String(state.etaTime).slice(0, 2) + ':' + key;
      if (kind === 'hour') clampEtaToNow();
      wheel.scrollTop = pickEl.offsetTop - wheel.clientHeight / 2 + pickEl.offsetHeight / 2;
      refreshWheels();
      return;
    }

    /* 确定：收起面板，回点单界面；按钮上就显示最终选择 */
    if (e.target.closest('#reserveConfirm')) {
      /* 只收面板 + 更新按钮文案，**不要**调 renderStudentHome：
         那会重建 feedScroll，把商品列表的滚动位置打回顶部。 */
      state.reserveOpen = false;
      renderReserveSheet();
      updateUrl();
      return;
    }

    /* 5. 页面跳转 */
    var jump = e.target.closest('[data-jump]');
    if (jump) {
      e.preventDefault();
      setScreen(jump.dataset.jump);
      return;
    }

    /* 6. 学生底部 Tab */
    var tab = e.target.closest('.tab');
    if (tab) {
      setScreen(tab.dataset.tab);
      return;
    }

    /* 7. 摊主顶部导航 */
    var ownerTab = e.target.closest('[data-owner-sc]');
    if (ownerTab) {
      setScreen(ownerTab.dataset.ownerSc);
      return;
    }

    /* 8. 取餐码页：示例单切换 */
    var demo = e.target.closest('[data-code-demo]');
    if (demo) {
      finishClaimIfActive();
      state.activeOrderId = demo.dataset.codeDemo;
      renderStudentCode();
      replayCodeAnim();
      return;
    }

    /* 9. 队列筛选 */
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

    /* 10. 队列点「已取」 */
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

    /* 11. 核验模板一键预览 */
    var tpl = e.target.closest('[data-vtpl]');
    if (tpl) {
      state.verifyInput = (tpl.dataset.vtpl || '').toUpperCase();
      state.justVerifiedId = null;
      renderOwnerVerify();
      return;
    }

    /* 12. 右侧待取单直接点选填入 */
    var fillBtn = e.target.closest('[data-fill-code]');
    if (fillBtn) {
      state.verifyInput = fillBtn.dataset.fillCode;
      state.justVerifiedId = null;
      renderOwnerVerify();
      return;
    }

    /* 13. 核验页清空 */
    var clrBtn = e.target.closest('#clearVerifyInputBtn');
    if (clrBtn) {
      state.verifyInput = '';
      state.justVerifiedId = null;
      renderOwnerVerify();
      return;
    }

    /* 14. 核验页确认给货 / 清空继续 */
    var vNext = e.target.closest('[data-verify-next]');
    if (vNext) {
      state.verifyInput = '';
      state.justVerifiedId = null;
      renderOwnerVerify();
      return;
    }

    var vConfirm = e.target.closest('[data-verify-confirm]');
    if (vConfirm) {
      var vOrd = store.orders.find(function (o) { return o.id === vConfirm.dataset.verifyConfirm; });
      if (vOrd && vOrd.status === 'pending_pickup') {
        vOrd.status = 'completed';
        state.justVerifiedId = vOrd.id;
        saveStore();
        renderAll();
        toast('✓ 已核验给货：' + vOrd.code);
      }
      return;
    }

    /* 15.2 商品管理：快捷设标签 & 盲盒置顶开关 */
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

    /* 15.5 商品管理：清空标签 */
    var clearTag = e.target.closest('[data-clear-tag]');
    if (clearTag) {
      var ctProd = store.menu.find(function (m) { return m.id === clearTag.dataset.clearTag; });
      if (ctProd) {
        ctProd.tag = '';
        saveStore();
        renderAll();
        toast(ctProd.name + ' 已清空标签');
      }
      return;
    }

    /* 15.6 商品管理：删除商品 */
    var delBtn = e.target.closest('[data-del-prod]');
    if (delBtn) {
      var delId = delBtn.dataset.delProd;
      var delProd = store.menu.find(function (m) { return m.id === delId; });
      if (delProd) {
        store.menu = store.menu.filter(function (m) { return m.id !== delId; });
        delete state.cart[delId];
        delete state.cashDraft[delId];
        saveStore();
        renderAll();
        toast('已删除商品：' + delProd.name);
      }
      return;
    }

    /* 16. 商品管理：切换售罄/在售 */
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

    /* 17. 对账：切换粒度 */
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

    /* 18. 对账：点击具体日期/月份/年份快捷胶囊 */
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

  /* ---------- 学生付款确认：出码 + 启动 5 秒自定义倒计时 ---------- */
  document.getElementById('confirmPayBtn').addEventListener('click', function () {
    var summary = getCartSummary();
    if (summary.totalQty <= 0) {
      setScreen('home');
      return;
    }

    /* 下单必须先有身份：名字 + 4 位密码。没填就先开抽屉，填完自动接着付。 */
    if (!state.auth) {
      openWhoSheet('pay');
      state.whoMsg = '先填名字和 4 位密码，取餐码和订单都挂在这上面';
      state.whoPayNext = true;
      renderWhoSheet();
      return;
    }

    var seq = store.orderSeq++;
    var newCode = generateUniquePickupCode();
    var quote = quoteFor(summary.totalPrice);
    recordSoldItems(summary.items);

    var live = ensureReconRecord('day:2026-11-27');
    live.actualOnline = null;

    var newOrder = {
      id: 'ORD-' + seq,
      seq: seq,
      code: newCode,
      isCustomCode: false,
      eta: etaClock(),
      etaMode: state.etaMode,
      /* 只有在预约时才记日期；立即取餐没有"哪天"这回事 */
      etaDay: state.etaMode === 'custom' ? state.etaDay : 'today',
      etaMin: etaMinutes(),
      status: 'pending_pickup',
      date: (new Date().getMonth() + 1) + '月' + new Date().getDate() + '日',
      time: nowTimeStr(),
      total: quote.payable,
      subtotal: summary.totalPrice,
      discount: quote.discount,
      discountRate: quote.rate,
      personId: quote.person ? quote.person.id : null,
      items: summary.items,
      note: String(state.payNote || '').trim().slice(0, 40),
      personName: state.auth,
      slip: rollOrderSlip(seq)
    };

    store.orders.unshift(newOrder);
    state.cart = {};
    state.payNote = '';
    var noteEl = document.getElementById('payNoteInput');
    if (noteEl) noteEl.value = '';
    state.activeOrderId = newOrder.id;
    state.freshCodeOrderId = newOrder.id;
    /* 下一单默认回到"立即取餐"，不然会悄悄继承上一单的预约时刻 */
    state.etaMode = 'now';
    state.etaDay = 'today';
    saveStore();
    if (quote.discount > 0) toast('老客 ' + quote.label + ' · 本单省 ¥' + money(quote.discount));

    startClaim(newOrder.id);

    if (typeof document.startViewTransition === 'function') {
      document.startViewTransition(function () { setScreen('code'); });
    } else {
      setScreen('code');
    }
  });

  /* ---------- 取餐码：5 秒自定义流程 ---------- */
  function finishClaimIfActive() {
    if (!claim.active) return;
    clearClaimTimer();
    claim.active = false;
    claim.phase = 'choice';
    claim.orderId = null;
  }

  document.getElementById('startCustomCodeBtn').addEventListener('click', function () {
    claim.phase = 'input';
    startClaimWindow(CUSTOM_SECONDS);
    renderStudentCode();
  });

  document.getElementById('instantRandomCodeBtn').addEventListener('click', function () {
    finishClaim(null);
    toast('已使用随机取餐码');
  });

  document.getElementById('fallbackRandomCodeBtn').addEventListener('click', function () {
    finishClaim(null);
    toast('已使用随机取餐码');
  });

  document.getElementById('fillSampleCustomBtn').addEventListener('click', function () {
    var pool = ['0520', 'LOVE', '8888', 'ZJX1', 'KOBE', '0618', 'YYDS', '7788', 'ABCD', 'XOXO'];
    var cand = '';
    for (var i = 0; i < pool.length; i++) {
      var c = pool[(Date.now() + i) % pool.length];
      if (!isCodeTaken(c, claim.orderId)) { cand = c; break; }
    }
    if (!cand) cand = generateUniquePickupCode(claim.orderId);
    claim.draft = cand;
    document.getElementById('customCodeInput').value = cand;
    renderClaimFeedback();
  });

  document.getElementById('customCodeInput').addEventListener('input', function (e) {
    var v = String(e.target.value || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 4);
    e.target.value = v;
    claim.draft = v;
    renderClaimFeedback();
  });

  document.getElementById('lockCustomCodeBtn').addEventListener('click', function () {
    var v = String(claim.draft || '').toUpperCase();
    if (!isValidCodeShape(v)) {
      claim.error = 'bad-shape';
      renderClaimFeedback();
      return;
    }
    if (isCodeTaken(v, claim.orderId)) {
      claim.error = 'taken';
      renderClaimFeedback();
      return;
    }
    finishClaim(v);
    toast('取餐码已锁定：' + v);
  });

  document.getElementById('copyCodeBtn').addEventListener('click', function (e) {
    var code = e.currentTarget.dataset.code;
    if (!code) {
      var ord = getActiveStudentOrder();
      code = ord && ord.code;
    }
    if (!code) return;
    copyText(code).then(function () { toast('已复制取餐码：' + code); });
  });

  document.getElementById('retriggerCustomFlowBtn').addEventListener('click', function () {
    var ord = getActiveStudentOrder();
    if (!ord) {
      toast('请先在首页下单');
      return;
    }
    ord.code = generateUniquePickupCode(ord.id);
    ord.isCustomCode = false;
    if (!ord.slip) ord.slip = rollOrderSlip(ord.seq);
    state.freshCodeOrderId = ord.id;
    saveStore();
    startClaim(ord.id);
    toast('已重新开始自定义出码');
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
      var qq = state.cashDraft[m.id] || 0;
      if (qq > 0 && !m.soldOut) {
        items.push({ id: m.id, name: m.name, qty: qq, price: m.price });
        total += qq * m.price;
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
    var live = ensureReconRecord('day:2026-11-27');
    live.actualCash = null;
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

    var nameIn = e.target.closest('[data-edit-name]');
    if (nameIn) {
      var nProd = store.menu.find(function (m) { return m.id === nameIn.dataset.editName; });
      var nv = nameIn.value.trim();
      if (nProd && nv && nv !== nProd.name) {
        nProd.name = nv;
        saveStore();
        renderAll();
        toast('名称已改为：' + nv);
      } else if (nProd && !nv) {
        nameIn.value = nProd.name;
      }
      return;
    }

    var subIn = e.target.closest('[data-edit-sub]');
    if (subIn) {
      var sProd = store.menu.find(function (m) { return m.id === subIn.dataset.editSub; });
      if (sProd) {
        sProd.sub = subIn.value.trim();
        saveStore();
        renderAll();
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

    var catIn = e.target.closest('[data-edit-cat]');
    if (catIn) {
      var cProd = store.menu.find(function (m) { return m.id === catIn.dataset.editCat; });
      var cv = catIn.value;
      if (cProd && CAT_IDS.indexOf(cv) >= 0 && cProd.cat !== cv) {
        cProd.cat = cv;
        /* 盲盒的身份跟着品类走：选「盲盒」就是盲盒商品，选别的就退出盲盒外观 */
        cProd.isMystery = (cv === 'mystery');
        saveStore();
        renderAll();
        toast(cProd.name + ' 已归到：' + catLabel(cv));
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

  /* 添加一行：普通商品与盲盒共用同一套填写框，盲盒按钮点了就直接加成盲盒商品 */
  function collectNewProductInputs() {
    var nameIn = document.getElementById('newProdName');
    var subIn = document.getElementById('newProdSub');
    var priceIn = document.getElementById('newProdPrice');
    var tagIn = document.getElementById('newProdTag');
    var catIn = document.getElementById('newProdCat');
    return {
      nameIn: nameIn, subIn: subIn, priceIn: priceIn, tagIn: tagIn, catIn: catIn,
      name: nameIn.value.trim(),
      sub: subIn.value.trim(),
      price: parseFloat(priceIn.value),
      tag: tagIn.value.trim(),
      cat: catIn && CAT_IDS.indexOf(catIn.value) >= 0 ? catIn.value : 'staple'
    };
  }

  function clearNewProductInputs(v) {
    v.nameIn.value = '';
    v.subIn.value = '';
    v.priceIn.value = '';
    v.tagIn.value = '';
  }

  document.getElementById('addNewProdBtn').addEventListener('click', function () {
    var v = collectNewProductInputs();
    if (!v.name || !(v.price > 0)) {
      toast('请填写商品名称与价格');
      return;
    }
    store.menu.unshift({
      id: 'prod_' + Date.now(),
      art: v.name.charAt(0),
      name: v.name,
      sub: v.sub || '现做热卖',
      price: v.price,
      tag: v.tag,
      cat: v.cat,
      soldOut: false,
      isMystery: false,
      daySold: 0
    });
    clearNewProductInputs(v);
    saveStore();
    renderAll();
    toast('已添加商品：' + v.name);
  });

  document.getElementById('addMysteryBtn').addEventListener('click', function () {
    var v = collectNewProductInputs();
    var name = v.name || '今日小金肚盲盒';
    var price = (v.price > 0) ? v.price : 9;
    store.menu.unshift({
      id: 'prod_' + Date.now(),
      art: '盒',
      name: name,
      sub: v.sub || '随机 2 样热卖',
      price: price,
      tag: v.tag || '盲盒',
      cat: 'mystery',
      soldOut: false,
      isMystery: true,
      daySold: 0
    });
    clearNewProductInputs(v);
    saveStore();
    renderAll();
    toast('已添加盲盒商品：' + name);
  });

  /* 时刻带打开时，把已选中的那档滚到中间 */
  function menuRowEls() {
    return [].slice.call(document.querySelectorAll('#menuManageList .menu-manage-row'));
  }

  /* FLIP：先量位置 → 改 DOM → 反向位移 → 下一帧归零，其他条目被"挤开"而不是瞬移 */
  function flipMove(container, mutate) {
    var before = [];
    [].slice.call(container.children).forEach(function (el) {
      before.push({ el: el, top: el.getBoundingClientRect().top });
    });
    mutate();
    before.forEach(function (item) {
      if (!item.el.isConnected) return;
      var dy = item.top - item.el.getBoundingClientRect().top;
      if (!dy) return;
      item.el.style.transition = 'none';
      item.el.style.transform = 'translateY(' + dy + 'px)';
      requestAnimationFrame(function () {
        item.el.style.transition = 'transform 190ms var(--e-2)';
        item.el.style.transform = '';
      });
    });
  }

  document.addEventListener('pointerdown', function (e) {
    var h = e.target && e.target.closest ? e.target.closest('.drag-handle') : null;
    if (!h) return;
    var row = h.closest('.menu-manage-row');
    if (!row) return;
    e.preventDefault();

    var rect = row.getBoundingClientRect();
    var ghost = row.cloneNode(true);
    ghost.classList.add('mm-ghost');
    ghost.style.left = rect.left + 'px';
    ghost.style.top = rect.top + 'px';
    ghost.style.width = rect.width + 'px';
    ghost.style.height = rect.height + 'px';
    document.body.appendChild(ghost);

    drag = { row: row, ghost: ghost, list: row.parentNode, startY: e.clientY };
    row.classList.add('is-dragging');
    document.body.classList.add('is-dragging-item');
    try { h.setPointerCapture(e.pointerId); } catch (err) {}
  });

  document.addEventListener('pointermove', function (e) {
    if (!drag) return;
    e.preventDefault();
    drag.ghost.style.transform = 'translateY(' + (e.clientY - drag.startY) + 'px)';

    /* 用 offsetTop 而不是 getBoundingClientRect：FLIP 过渡期间元素带 transform，
       读到的 rect 是"半路"位置，会让插入点算错。offsetTop 不受 transform 影响。 */
    var ghostBox = drag.ghost.getBoundingClientRect();
    var listTop = drag.list.getBoundingClientRect().top;
    var ghostCenter = ghostBox.top + ghostBox.height / 2 - listTop + drag.list.scrollTop;
    var listBase = drag.list.offsetTop;
    var others = menuRowEls().filter(function (r) { return r !== drag.row; });
    var target = null;
    for (var i = 0; i < others.length; i++) {
      var mid = others[i].offsetTop - listBase + others[i].offsetHeight / 2;
      if (ghostCenter < mid) { target = others[i]; break; }
    }
    if (target === drag.row.nextElementSibling) return;
    if (!target && drag.row === drag.list.lastElementChild) return;
    flipMove(drag.list, function () {
      if (target) drag.list.insertBefore(drag.row, target);
      else drag.list.appendChild(drag.row);
    });
  });

  function endMenuDrag() {
    if (!drag) return;
    var row = drag.row;
    var movedId = row.dataset.menuId;
    if (drag.ghost && drag.ghost.parentNode) drag.ghost.parentNode.removeChild(drag.ghost);
    row.classList.remove('is-dragging');
    document.body.classList.remove('is-dragging-item');

    var ids = menuRowEls().map(function (r) { return r.dataset.menuId; });
    var next = [];
    ids.forEach(function (id) {
      var m = store.menu.find(function (x) { return x.id === id; });
      if (m) next.push(m);
    });
    var moved = store.menu.find(function (x) { return x.id === movedId; });
    if (next.length === store.menu.length) {
      store.menu = next;
      saveStore();
    }
    drag = null;
    renderAll();
    requestAnimationFrame(refreshAllScrollFades);
    if (moved) toast(moved.name + ' 已移到第 ' + (ids.indexOf(movedId) + 1) + ' 位');
  }

  document.addEventListener('pointerup', endMenuDrag);
  document.addEventListener('pointercancel', endMenuDrag);

  /* ---------- 核验键盘（数字大键盘） ---------- */
  document.getElementById('kp').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    state.justVerifiedId = null;
    var k = b.dataset.k;
    if (k === 'del') state.verifyInput = state.verifyInput.slice(0, -1);
    else if (k === 'clr') state.verifyInput = '';
    else if (state.verifyInput.length < 4) state.verifyInput += k.toUpperCase();
    renderOwnerVerify();
  });

  /* ---------- 核验页：直接用系统键盘输入任意字母/数字 ---------- */
  document.getElementById('verifyDirectInput').addEventListener('input', function (e) {
    var v = String(e.target.value || '').slice(0, 12);
    /* 1–4 位字母数字按取餐码走大写；更长的或中文按名字原样保留 */
    if (/^[0-9A-Za-z]{0,4}$/.test(v)) v = v.toUpperCase();
    e.target.value = v;
    state.verifyInput = v;
    state.justVerifiedId = null;
    renderOwnerVerify();
  });

  document.addEventListener('keydown', function (e) {
    if (state.screen !== 'verify') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    var k = e.key.toUpperCase();
    if (/^[0-9A-Z]$/.test(k)) {
      state.justVerifiedId = null;
      if (state.verifyInput.length < 4) state.verifyInput += k;
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      state.justVerifiedId = null;
      state.verifyInput = state.verifyInput.slice(0, -1);
    } else if (e.key === 'Escape') {
      state.justVerifiedId = null;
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

  /* ---------- 重置演示数据（顶部工具栏） ---------- */
  document.getElementById('resetDemoBtn').addEventListener('click', function () {
    clearClaimTimer();
    claim.active = false;
    claim.phase = 'choice';
    claim.orderId = null;
    claim.draft = '';
    store = createDefaultStore();
    state.cart = { kaochang: 1, shouzhuab: 1 };
    state.cartExpanded = false;
    state.activeOrderId = 'ORD-27';
    state.freshCodeOrderId = null;
    state.justVerifiedId = null;
    state.verifyInput = '';
    state.etaMode = 'now';
    state.etaTime = '17:30';
    saveStore();
    renderAll();
    toast('已恢复默认演示数据');
  });

  /* ==========================================================================
     14 · 画廊对比模式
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

  function broadcastScreen(screen) {
    gal.screen = screen;

    var mode = resolvedDevice(screen);
    if (gallery.dataset.galMode !== mode) gallery.dataset.galMode = mode;

    gal.seq += 1;
    var seq = gal.seq;
    var frames = gal.frames;

    frames.forEach(function (f) {
      f.acked = 0;
      pushScreenTo(f.el, screen, seq);
    });

    setTimeout(function () {
      if (seq !== gal.seq) return;
      frames.forEach(function (f) {
        if (f.acked === seq) return;
        var want = galUrl(f.skin, screen);
        if (f.el.getAttribute('src') === want) return;
        f.el.src = want;
      });
    }, 260);
  }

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
    stageEl.hidden = true;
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
    stageEl.hidden = false;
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
     15 · 启动
     ========================================================================== */
  if (q.get('bare')) {
    document.body.classList.add('bare');

    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d || d.type !== 'tan-screen') return;

      var target = pick(String(d.screen), SCREEN_IDS, null);

      try {
        window.parent.postMessage({ type: 'tan-screen-ack', seq: d.seq, screen: d.screen }, '*');
      } catch (err) {}

      if (!target) return;
      if (target === state.screen) return;
      setScreen(target);
    });
  }

  [].forEach.call(document.querySelectorAll('[data-demo]'), function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.demo === state.demo) return;
      applyDemoData(b.dataset.demo);
    });
  });
  syncDemoPills();

  [].forEach.call(document.querySelectorAll('[data-device]'), function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.device === state.deviceMode) return;
      setDeviceMode(b.dataset.device);
    });
  });
  syncDevicePills();
  state.cart = demoCart(state.demo);

  /* 新增商品的品类下拉：选项与 CATS 同源，默认落到主食 */
  var newProdCatSel = document.getElementById('newProdCat');
  if (newProdCatSel) {
    newProdCatSel.innerHTML = CATS.map(function (c) {
      return '<option value="' + c.id + '">' + c.label + '</option>';
    }).join('');
    newProdCatSel.value = 'staple';
  }

  /* ==========================================================================
     15.5 · 身份事件：称呼抽屉 / 我的订单 / 密码重置 / 队列搜索
     ========================================================================== */
  var AUTH_KEY = 'xiaotan_proto_auth';

  function persistAuth() {
    try {
      if (state.auth) localStorage.setItem(AUTH_KEY, state.auth);
      else localStorage.removeItem(AUTH_KEY);
    } catch (e) {}
  }

  document.getElementById('payWhoRow').addEventListener('click', function () {
    openWhoSheet(state.auth ? 'edit' : 'pay');
  });

  document.getElementById('odClose').addEventListener('click', closeOrderSheet);
  document.getElementById('odBackdrop').addEventListener('click', closeOrderSheet);

  document.getElementById('findList').addEventListener('click', function (e) {
    var row = e.target.closest('[data-order-open]');
    if (!row) return;
    openOrderSheet(row.dataset.orderOpen);
  });

  document.getElementById('pdClose').addEventListener('click', closeProductSheet);
  document.getElementById('pdDone').addEventListener('click', closeProductSheet);
  document.getElementById('pdBackdrop').addEventListener('click', closeProductSheet);

  document.getElementById('whoClose').addEventListener('click', closeWhoSheet);
  document.getElementById('whoBackdrop').addEventListener('click', closeWhoSheet);

  document.getElementById('whoNameDice').addEventListener('click', function () {
    state.whoDraft.name = suggestName();
    document.getElementById('whoNameInput').value = state.whoDraft.name;
    state.whoMsg = '';
    renderWhoSheet();
  });

  document.getElementById('whoPinShow').addEventListener('click', function () {
    state.whoPinShown = !state.whoPinShown;
    renderWhoSheet();
  });

  document.getElementById('whoNameInput').addEventListener('input', function (e) {
    state.whoDraft.name = e.target.value;
  });

  document.getElementById('whoPinInput').addEventListener('input', function (e) {
    var v = String(e.target.value || '').replace(/\D/g, '').slice(0, 4);
    e.target.value = v;
    state.whoDraft.pin = v;
  });

  document.getElementById('whoNewPinInput').addEventListener('input', function (e) {
    var v = String(e.target.value || '').replace(/\D/g, '').slice(0, 4);
    e.target.value = v;
    state.whoNewPin = v;
  });

  document.getElementById('whoConfirm').addEventListener('click', function () {
    var name = String(state.whoDraft.name || '').trim();
    var pin = String(state.whoDraft.pin || '');
    var isEdit = state.whoMode === 'edit';
    var oldName = state.auth;

    if (!name) { state.whoMsg = '先起个名字'; renderWhoSheet(); return; }
    if (!/^\d{4}$/.test(pin)) { state.whoMsg = '密码要 4 位数字'; renderWhoSheet(); return; }

    if (isEdit) {
      var cur = findPerson(oldName);
      if (!cur) {
        state.whoMsg = '登录状态丢了，回「我的订单」重新登录';
        renderWhoSheet();
        return;
      }
      /* 当前密码要对上，才允许改名或改密码 */
      if (cur.pin !== pin) {
        state.whoMsg = '当前密码不对';
        renderWhoSheet();
        return;
      }
      var newPin = String(state.whoNewPin || '');
      if (newPin && !/^\d{4}$/.test(newPin)) {
        state.whoMsg = '新密码也要 4 位数字';
        renderWhoSheet();
        return;
      }
      if (name === oldName && !newPin) {
        state.whoMsg = '名字和密码都没改';
        renderWhoSheet();
        return;
      }
      if (name !== oldName) {
        if (findPerson(name)) {
          state.whoMsg = '这个名字已经有人用了';
          renderWhoSheet();
          return;
        }
        /* 旧名字进停用表：不释放、也不可用；订单跟着人走，不挪单 */
        store.retiredNames.push(oldName);
        cur.name = name;
        store.orders.forEach(function (o) {
          if (o.personName === oldName) o.personName = name;
        });
        (store.reviews || []).forEach(function (r) {
          if (r.personName === oldName) r.personName = name;
        });
      }
      if (newPin) cur.pin = newPin;
      saveStore();
      state.auth = cur.name;
      state.findDraft = { name: cur.name, pin: cur.pin };
      persistAuth();
      closeWhoSheet();
      toast('已更新 · ' + cur.name);
      renderAll();
      return;
    }

    var res = submitIdentity(name, pin, { allowCreate: true });
    if (!res.ok) {
      state.whoMsg = res.msg;
      renderWhoSheet();
      return;
    }
    state.auth = res.person.name;
    state.findDraft = { name: res.person.name, pin: pin };
    persistAuth();
    closeWhoSheet();
    toast(res.created ? '记下了 · ' + res.person.name : '欢迎回来 · ' + res.person.name);
    renderAll();

    if (state.whoPayNext) {
      state.whoPayNext = false;
      document.getElementById('confirmPayBtn').click();
    }
  });

  /* ---------- 我的订单 ---------- */
  document.getElementById('findNameDice').addEventListener('click', function () {
    state.findDraft.name = suggestName();
    document.getElementById('findNameInput').value = state.findDraft.name;
    state.findMsg = '';
    renderStudentFind();
  });

  document.getElementById('findPinShow').addEventListener('click', function () {
    state.findPinShown = !state.findPinShown;
    renderStudentFind();
  });

  document.getElementById('findNameInput').addEventListener('input', function (e) {
    state.findDraft.name = e.target.value;
  });

  document.getElementById('findPinInput').addEventListener('input', function (e) {
    var v = String(e.target.value || '').replace(/\D/g, '').slice(0, 4);
    e.target.value = v;
    state.findDraft.pin = v;
  });

  document.getElementById('findLoginBtn').addEventListener('click', function () {
    var res = submitIdentity(state.findDraft.name, state.findDraft.pin, { allowCreate: false });
    if (!res.ok) {
      state.findMsg = res.msg;
      renderStudentFind();
      return;
    }
    state.auth = res.person.name;
    state.findDraft = { name: res.person.name, pin: res.person.pin };
    persistAuth();
    toast('登录成功 · ' + res.person.name);
    renderAll();
  });

  document.getElementById('findLogoutBtn').addEventListener('click', function () {
    state.auth = null;
    persistAuth();
    state.findMsg = '';
    renderAll();
  });

  document.getElementById('findEditBtn').addEventListener('click', function () {
    openWhoSheet('edit');
  });

  /* ---------- 设备宽高手动调节 & 窗口自适应缩放 ---------- */
  function handleSizeChange() {
    var wEl = document.getElementById('sizeWInput');
    var hEl = document.getElementById('sizeHInput');
    if (!wEl || !hEl) return;
    var dev = resolvedDevice(state.screen);
    var w = Math.max(280, Math.min(1600, Number(wEl.value) || state.customSizes[dev].w));
    var h = Math.max(360, Math.min(1400, Number(hEl.value) || state.customSizes[dev].h));
    state.customSizes[dev] = { w: w, h: h };
    applyCustomSizes();
    fitStageFrame();
    requestAnimationFrame(refreshAllScrollFades);
  }
  var sizeWEl = document.getElementById('sizeWInput');
  var sizeHEl = document.getElementById('sizeHInput');
  if (sizeWEl) sizeWEl.addEventListener('change', handleSizeChange);
  if (sizeHEl) sizeHEl.addEventListener('change', handleSizeChange);
  var sizeResetEl = document.getElementById('sizeResetBtn');
  if (sizeResetEl) {
    sizeResetEl.addEventListener('click', function () {
      var dev = resolvedDevice(state.screen);
      state.customSizes[dev] = dev === 'phone' ? { w: 392, h: 812 } : { w: 1060, h: 790 };
      applyCustomSizes();
      syncSizeInputs();
      fitStageFrame();
      requestAnimationFrame(refreshAllScrollFades);
    });
  }
  window.addEventListener('resize', fitStageFrame);

  /* ---------- 今天谁请客 / 订单评价：点选交互 ---------- */
  document.addEventListener('click', function (e) {
    var lrm = e.target.closest('[data-lottery-remove]');
    if (lrm) { removeLotteryName(Number(lrm.dataset.lotteryRemove)); return; }

    var rvo = e.target.closest('[data-review-open]');
    if (rvo) { openReview(rvo.dataset.reviewOpen); return; }

    var rvr = e.target.closest('[data-rv-rating]');
    if (rvr) { state.rvDraft.rating = rvr.dataset.rvRating; renderReviewSheet(); return; }

    var rvt = e.target.closest('[data-rv-tag]');
    if (rvt) {
      var tag = rvt.dataset.rvTag;
      var at = state.rvDraft.tags.indexOf(tag);
      if (at >= 0) state.rvDraft.tags.splice(at, 1);
      else state.rvDraft.tags.push(tag);
      renderReviewSheet();
      return;
    }
  });

  var lotteryAddEl = document.getElementById('lotteryAddBtn');
  if (lotteryAddEl) lotteryAddEl.addEventListener('click', addLotteryName);
  var lotteryInputEl = document.getElementById('lotteryNameInput');
  if (lotteryInputEl) {
    lotteryInputEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); addLotteryName(); }
    });
  }
  var lotteryDrawEl = document.getElementById('lotteryDrawBtn');
  if (lotteryDrawEl) lotteryDrawEl.addEventListener('click', drawLottery);
  var lotteryClearEl = document.getElementById('lotteryClearBtn');
  if (lotteryClearEl) {
    lotteryClearEl.addEventListener('click', function () {
      if (!(store.lotteryNames || []).length) return;
      store.lotteryNames = [];
      state.lotteryPick = null;
      saveStore();
      renderPlay();
      toast('名单已清空');
    });
  }

  var rvCloseEl = document.getElementById('rvClose');
  if (rvCloseEl) rvCloseEl.addEventListener('click', function () { state.rvOrderId = null; renderReviewSheet(); });
  var rvBackdropEl = document.getElementById('rvBackdrop');
  if (rvBackdropEl) rvBackdropEl.addEventListener('click', function () { state.rvOrderId = null; renderReviewSheet(); });
  var rvSubmitEl = document.getElementById('rvSubmit');
  if (rvSubmitEl) rvSubmitEl.addEventListener('click', submitReview);
  var rvTextEl = document.getElementById('rvText');
  if (rvTextEl) {
    rvTextEl.addEventListener('input', function (e) {
      state.rvDraft.text = String(e.target.value || '').slice(0, 40);
    });
  }

  /* ---------- 付款备注 & 玩法互动 ---------- */
  var payNoteEl = document.getElementById('payNoteInput');
  if (payNoteEl) {
    payNoteEl.addEventListener('input', function (e) {
      state.payNote = String(e.target.value || '').slice(0, 40);
    });
  }

  var dailySecretEl = document.getElementById('inputDailySecret');
  if (dailySecretEl) {
    dailySecretEl.addEventListener('input', function (e) {
      store.dailySecret = String(e.target.value || '').slice(0, 30);
      saveStore();
    });
  }

  document.addEventListener('click', function (e) {
    var tv = e.target.closest('[data-trial-vote]');
    if (tv) {
      var tid = tv.dataset.trialVote;
      var tItem = (store.trials || []).find(function (t) { return t.id === tid; });
      if (!tItem) return;
      if (state.trialVoted[tid]) {
        delete state.trialVoted[tid];
        tItem.count = Math.max(0, (tItem.count || 1) - 1);
      } else {
        state.trialVoted[tid] = true;
        tItem.count = (tItem.count || 0) + 1;
      }
      saveStore();
      renderPlay();
      return;
    }

    var wtab = e.target.closest('[data-wish-tab]');
    if (wtab) {
      state.wishTab = wtab.dataset.wishTab || 'mine';
      renderPlay();
      return;
    }

    var wop = e.target.closest('[data-wish-op]');
    if (wop) {
      var wid = wop.dataset.id;
      var wItem = (store.wishes || []).find(function (w) { return w.id === wid; });
      if (!wItem) return;
      wItem.status = (wItem.status === 'public' || wItem.status === 'planned') ? 'pending' : 'public';
      saveStore();
      renderPlay();
      return;
    }

    var tdel = e.target.closest('[data-trial-del]');
    if (tdel) {
      var delId = tdel.dataset.trialDel;
      store.trials = (store.trials || []).filter(function (t) { return t.id !== delId; });
      saveStore();
      renderPlay();
    }
  });

  var addTrialEl = document.getElementById('addTrialBtn');
  if (addTrialEl) {
    addTrialEl.addEventListener('click', function () {
      var nameInput = document.getElementById('newTrialName');
      var descInput = document.getElementById('newTrialDesc');
      var name = String((nameInput && nameInput.value) || '').trim().slice(0, 20);
      var desc = String((descInput && descInput.value) || '').trim().slice(0, 30);
      if (!name) {
        toast('先填写备选新品名称');
        return;
      }
      store.trials = store.trials || [];
      store.trials.push({
        id: 'tr-' + Date.now(),
        name: name,
        desc: desc || '备选新品，想吃就投一票',
        count: 0
      });
      if (nameInput) nameInput.value = '';
      if (descInput) descInput.value = '';
      saveStore();
      toast('已添加到新品投票');
      renderPlay();
    });
  }

  var wishSubmitEl = document.getElementById('wishSubmitBtn');
  if (wishSubmitEl) {
    wishSubmitEl.addEventListener('click', function () {
      var input = document.getElementById('wishInput');
      var text = String((input && input.value) || '').trim().slice(0, 40);
      if (!text) {
        toast('先写一句心愿再点许愿');
        return;
      }
      store.wishes = store.wishes || [];
      store.wishes.unshift({
        id: 'w-' + Date.now(),
        author: state.auth || '匿名同学',
        text: text,
        status: 'pending',
        isMine: true
      });
      if (input) input.value = '';
      saveStore();
      toast('许愿已提交 · 等待老板审核上墙');
      renderPlay();
    });
  }

  /* ---------- 摊主端：队列搜索 ---------- */
  document.getElementById('ownerQueueSearch').addEventListener('input', function (e) {
    state.queueQuery = e.target.value;
    renderOwnerQueue();
  });

  /* ---------- 摊主端：密码重置 ---------- */
  document.getElementById('resetSearchInput').addEventListener('input', function (e) {
    state.resetQuery = e.target.value;
    renderResetList();
  });

  document.getElementById('resetClearBtn').addEventListener('click', function () {
    state.resetQuery = '';
    state.resetTarget = null;
    state.resetNewPin = '';
    state.resetMsg = '';
    renderOwnerReset();
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'resetPinInput') {
      var v = String(e.target.value || '').replace(/\D/g, '').slice(0, 4);
      e.target.value = v;
      state.resetNewPin = v;
    }
  });

  document.addEventListener('click', function (e) {
    var pickBtn = e.target.closest('[data-reset-pick]');
    if (pickBtn) {
      state.resetTarget = pickBtn.dataset.resetPick;
      state.resetNewPin = '';
      state.resetMsg = '';
      renderOwnerReset();
      return;
    }

    var randBtn = e.target.closest('[data-reset-rand]');
    if (randBtn) {
      state.resetNewPin = String(Math.floor(1000 + Math.random() * 9000));
      renderResetPanel();
      return;
    }

    var saveBtn = e.target.closest('[data-reset-save]');
    if (saveBtn) {
      var target = findPerson(state.resetTarget);
      if (!target) return;
      var pin = String(state.resetNewPin || '');
      if (!/^\d{4}$/.test(pin)) {
        state.resetMsg = '要 4 位数字';
        renderResetPanel();
        return;
      }
      target.pin = pin;
      saveStore();
      state.resetMsg = '已设为 ' + pin + ' · 当面念给学生';
      renderResetPanel();
      toast('密码已重设 · ' + pin);
      return;
    }

    var viewBtn = e.target.closest('[data-reset-view]');
    if (viewBtn && state.resetTarget) {
      state.auth = state.resetTarget;
      persistAuth();
      setScreen('find');
      return;
    }
  });

  /* 启动时恢复本机登录态（换浏览器就没了 —— 这正是要能重建的东西） */
  try {
    var savedAuth = localStorage.getItem(AUTH_KEY);
    if (savedAuth && findPerson(savedAuth)) {
      state.auth = savedAuth;
      state.findDraft = { name: savedAuth, pin: '' };
    }
  } catch (e) {}

  root.dataset.skin = state.skin;
  syncFx();
  bindAllScrollFades();
  renderReserveSheet();
  setScreen(state.screen);
})();
