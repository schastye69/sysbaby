/* sys.baby — pricing single source.
 *
 * SHARED CONTRACT: consumed by the landing (the Order window: plan cards, the products on
 * their own, the buy-out strip, the comparison, the contract and the answers; the payback
 * calculator) and by the OS (payback widget, links registry). One global, attached to window
 * (or globalThis outside a browser): SB_PRICING.
 *
 *   .tiers          [{ id, amount, from?, group, credit?, creditMax?, display: { en, ru, ee, fi, ka } }]
 *                   one-off prices: the products on their own (group design / automation) and
 *                   the one-off twin of every plan (group "twin", amount = the plan's buyoutBase).
 *                   display strings are the VERBATIM per-locale price strings. Never re-format them.
 *   .WEEKS          46    working weeks per year
 *   .SHARE_LO       0.30  low fraction of the task a focused automation removes
 *   .SHARE_HI       0.50  high fraction
 *   .MAX_PAYBACK    18    months; above this the calculator refuses ("too small")
 *   .PRICE_LO       pricing.roiLo — low end of the payback band (a project of that size), from data
 *   .PRICE_HI       pricing.roiHi — high end; both are data, never re-typed here
 *   .priceOf(id,lang)   verbatim display string for a tier ("" if unknown id,
 *                       English if the language is unknown)
 *   .band(lang)     ROI price-band string = fmt(PRICE_LO) + U+2013 + fmt(PRICE_HI)
 *                   fmt: en "\u20AC" + comma grouping   -> \u20AC3,000\u2013\u20AC6,000
 *                        ru "\u20AC" + U+00A0 grouping  -> \u20AC3\u00A0000\u2013\u20AC6\u00A0000
 *                        ee digits + " \u20AC"          -> 3000 \u20AC\u20136000 \u20AC
 *
 *   .fullBand(lang) the PUBLISHED summary of prices = planFrom(lang) + " \u00B7 " + oneoffFrom(lang):
 *                   the cheapest monthly price and the cheapest one-off price. English:
 *                   "from \u20AC59\u00A0/ month \u00B7 from \u20AC690". Also exposed as the global
 *                   window.sbPricingBand(lang) so os/core/links.js never hardcodes it
 *                   (os-apps.md \u00A711 single-source-of-truth requirement).
 *
 *   .plans          [{ id, amount, hours, langs, buyoutBase, launchWeeks, from?, recommended?,
 *                   priority?, startMonths?, pages? }] the subscription plans. Change a price in
 *                   ONE place — pricing.plans in spec/data/landing-content.json — and regenerate.
 *   .planTermMonths minimum term in months, then month to month.
 *   .planPrice(id,lang) "\u20AC100\u00A0/ month" · "from \u20AC500\u00A0/ month".
 *   .levels        { default, list: [{ id, prices: { planId: [oneoff, monthly] }, langs? }] } the
 *                   founder's package levels (round 3, 07.12.2026: birth / grow / bloom); grow = .plans
 *                   and the twins (the generator refuses to build when they differ).
 *   .levelById(id)  one level of .levels.list (null if unknown).
 *   .planFrom(lang) the cheapest monthly price with the from-word — over the plans AND every level:
 *                   "from \u20AC39\u00A0/ month".
 *   .planShare(id)  the part of every payment that goes to the buy-out = amount x buyoutShare.
 *   .planBuyout(id, months, credit) buy-out any day = buyoutBase - min(credit, buyoutBase)
 *                   - planShare x months, never below zero (null if the plan has no buyoutBase).
 *                   Zero is the day the system is the client's.
 *   .ownMonth(id, credit) the first month the buy-out reaches zero (24 with no credit on every plan).
 *   .creditFor(tierId, planId, paid) what a product is credited at in that plan (credit: the whole price;
 *                   creditPlans: the whole price in those plans only; creditMax: up to that sum;
 *                   otherwise 0) — never more than the amount actually paid
 *                   (paid; when not given — the product's price), r10.
 *   .careAmount(id) half of the monthly price, rounded up — the payment after ownership and the
 *                   CARE price after a one-off purchase. .planCare(id,lang) — the same as a price.
 *   .planOneoff(id,lang) the plan's one-off twin. .planStart(id,lang) the system-sketch start
 *                   (startMonths x amount). .planHoursText(id,lang) "30 min" / "1 h".
 *   .oneoffFrom(lang) the cheapest one-off price (twins AND every level) with the from-word. .careFrom(level,lang) a CARE level's
 *                   "from" price (its cheapest plan's careAmount).
 *   .money(lang, v) the one money formatter (cents only when there are any).
 *
 * EVERYTHING BELOW IS GENERATED from the "pricing" block of the landing content
 * spec (landing-content.json) by tools/landing-build-data.js.
 * Do not edit amounts or display strings by hand.
 */
(function (root) {
  "use strict";

  var TIERS = [
    {
      "id": "opinion",
      "amount": 290,
      "group": "design",
      "credit": true,
      "display": {
        "en": "€290",
        "ru": "€290",
        "ee": "290 €",
        "fi": "290 €",
        "ka": "290 €"
      }
    },
    {
      "id": "move",
      "amount": 160,
      "from": true,
      "group": "move",
      "display": {
        "en": "from €160",
        "ru": "от €160",
        "ee": "alates 160 €",
        "fi": "alk. 160 €",
        "ka": "მინ. 160 €"
      }
    },
    {
      "id": "siteDesign",
      "amount": 490,
      "from": true,
      "group": "design",
      "creditMax": {
        "card": 158,
        "showcase": 356,
        "frontdesk": 876
      },
      "display": {
        "en": "from €490",
        "ru": "от €490",
        "ee": "alates 490 €",
        "fi": "alk. 490 €",
        "ka": "მინ. 490 €"
      },
      "perPage": 120,
      "creditShare": 0.2
    },
    {
      "id": "systemDesign",
      "amount": 2500,
      "from": true,
      "group": "design",
      "creditMax": {
        "office": 1780
      },
      "screens": 10,
      "perScreen": 250,
      "display": {
        "en": "from €2,500",
        "ru": "от €2\u00A0500",
        "ee": "alates 2500 €",
        "fi": "alk. 2\u00A0500 €",
        "ka": "მინ. 2\u00A0500 €"
      },
      "creditShare": 0.2
    },
    {
      "id": "brand",
      "amount": 1400,
      "from": true,
      "group": "design",
      "display": {
        "en": "from €1,400",
        "ru": "от €1\u00A0400",
        "ee": "alates 1400 €",
        "fi": "alk. 1\u00A0400 €",
        "ka": "მინ. 1\u00A0400 €"
      },
      "creditPlans": [
        "frontdesk",
        "office"
      ],
      "creditMinBase": {
        "frontdesk": 4380
      }
    },
    {
      "id": "process",
      "amount": 1680,
      "from": true,
      "group": "automation",
      "monthly": 140,
      "display": {
        "en": "from €1,680",
        "ru": "от €1\u00A0680",
        "ee": "alates 1680 €",
        "fi": "alk. 1\u00A0680 €",
        "ka": "მინ. 1\u00A0680 €"
      }
    },
    {
      "id": "card",
      "amount": 790,
      "group": "twin",
      "display": {
        "en": "€790",
        "ru": "€790",
        "ee": "790 €",
        "fi": "790 €",
        "ka": "790 €"
      }
    },
    {
      "id": "showcase",
      "amount": 1780,
      "group": "twin",
      "display": {
        "en": "€1,780",
        "ru": "€1\u00A0780",
        "ee": "1780 €",
        "fi": "1\u00A0780 €",
        "ka": "1\u00A0780 €"
      }
    },
    {
      "id": "frontdesk",
      "amount": 4380,
      "group": "twin",
      "display": {
        "en": "€4,380",
        "ru": "€4\u00A0380",
        "ee": "4380 €",
        "fi": "4\u00A0380 €",
        "ka": "4\u00A0380 €"
      }
    },
    {
      "id": "office",
      "amount": 8900,
      "from": true,
      "group": "twin",
      "display": {
        "en": "from €8,900",
        "ru": "от €8\u00A0900",
        "ee": "alates 8900 €",
        "fi": "alk. 8\u00A0900 €",
        "ka": "მინ. 8\u00A0900 €"
      }
    }
  ];

  /* Подписка Build (r8: Визитка — утверждена основателем; Витрина, Приёмная, Офис — рекомендация
     Совета). Генерируется из pricing.plans; суммы печатаются той же fmtAmount, что и разовые
     цены, — второго способа писать деньги нет. */
  var PLANS = [
    {
      "id": "card",
      "amount": 69,
      "hours": 0.5,
      "langs": 2,
      "buyoutBase": 790,
      "launchWeeks": "2–4",
      "pages": 1
    },
    {
      "id": "showcase",
      "amount": 149,
      "hours": 1,
      "langs": 2,
      "buyoutBase": 1780,
      "launchWeeks": "4–6"
    },
    {
      "id": "frontdesk",
      "amount": 365,
      "hours": 2,
      "langs": 3,
      "buyoutBase": 4380,
      "launchWeeks": "6–10",
      "recommended": true
    },
    {
      "id": "office",
      "amount": 745,
      "hours": 6,
      "langs": 4,
      "buyoutBase": 8900,
      "launchWeeks": null,
      "from": true,
      "priority": true,
      "startMonths": 2
    }
  ];
  var PLAN_UNIT = {
    "en": "/ month",
    "ru": "/ мес.",
    "ee": "/ kuus",
    "fi": "/ kk",
    "ka": "/ თვე"
  };
  var PLAN_FROM = {
    "en": "from",
    "ru": "от",
    "ee": "alates",
    "fi": "alk.",
    "ka": "მინ."
  };
  var CARE_LEVELS = [
    {
      "id": "care",
      "plans": [
        "card",
        "showcase",
        "frontdesk"
      ]
    },
    {
      "id": "pro",
      "plans": [
        "office"
      ]
    }
  ];
  var ADD_ONS = [
    {
      "id": "lang",
      "share": 0.1,
      "oneoff": {
        "card": 79,
        "showcase": 178,
        "frontdesk": 438,
        "office": 890
      },
      "monthly": {
        "card": 7,
        "showcase": 15,
        "frontdesk": 37,
        "office": 75
      }
    },
    {
      "id": "process",
      "ref": "process"
    },
    {
      "id": "seoStart",
      "oneoff": 490
    },
    {
      "id": "seoMonthly",
      "monthly": 290
    },
    {
      "id": "maps",
      "oneoff": 120
    },
    {
      "id": "mail",
      "oneoff": 80
    },
    {
      "id": "booking",
      "oneoff": 180
    },
    {
      "id": "move",
      "oneoff": 160
    },
    {
      "id": "hour",
      "ref": "extraHourRate"
    },
    {
      "id": "scope",
      "rule": "oneoff/12"
    }
  ];
  var THANKS = {
    "client": 100,
    "partnerMax": 500
  };   /* вознаграждение за рекомендацию (§12): клиенту — на счёт, партнёру — процент первого года, не больше потолка */
  var SHARE = 0.5;
  /* Уровни пакетов (таблица основателя, раунд 3, 07.12.2026): единственное место сумм уровней — pricing.levels. */
  var LEVELS = {
    "_comment": "Уровни пакетов — таблица основателя (раунд 3, 07.12.2026: «Рождение · Рост · Цветение»): prices[план] = [разовая цена (= buyoutBase уровня), месячная цена]. Выкуп честный на каждом уровне — 24 × половина месячной ≥ разовой; «Рост» (grow) = цены pricing.plans и разовые близнецы (генератор сверяет и не собирает при расхождении). langs — языки плана на уровне (нет — как в pricing.plans). Окно «Заказ» по умолчанию на default. Опубликованное «от» (SB_PRICING.planFrom / oneoffFrom, первый экран, fullBand) — самая низкая цена среди планов и всех уровней.",
    "default": "grow",
    "list": [
      {
        "id": "birth",
        "prices": {
          "card": [
            580,
            49
          ],
          "showcase": [
            1180,
            99
          ],
          "frontdesk": [
            2980,
            249
          ],
          "office": [
            5900,
            495
          ]
        },
        "langs": {
          "card": 1,
          "showcase": 1,
          "frontdesk": 2,
          "office": 3
        },
        "hours": {
          "card": 0.5,
          "showcase": 0.75,
          "frontdesk": 1.5,
          "office": 4
        }
      },
      {
        "id": "grow",
        "prices": {
          "card": [
            790,
            69
          ],
          "showcase": [
            1780,
            149
          ],
          "frontdesk": [
            4380,
            365
          ],
          "office": [
            8900,
            745
          ]
        },
        "hours": {
          "card": 0.5,
          "showcase": 1,
          "frontdesk": 2,
          "office": 6
        }
      },
      {
        "id": "bloom",
        "prices": {
          "card": [
            1090,
            95
          ],
          "showcase": [
            2580,
            215
          ],
          "frontdesk": [
            5980,
            499
          ],
          "office": [
            12900,
            1075
          ]
        },
        "langs": {
          "card": 3,
          "showcase": 3,
          "frontdesk": 4,
          "office": 5
        },
        "hours": {
          "card": 0.75,
          "showcase": 1.5,
          "frontdesk": 3,
          "office": 8
        }
      }
    ]
  };

  function groupDigits(n, sep) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  }

  function fmtAmount(lang, v) {
    if (lang === "ru") return "\u20AC" + groupDigits(v, "\u00A0");
    if (lang === "ee") return String(v) + " \u20AC";
    /* Финский: сумма как в эстонском, но тысячи разделяются неразрывным
       пробелом — «1 400 €». Финская типографская норма, не догадка. */
    if (lang === "fi") return groupDigits(v, "\u00A0") + " \u20AC";
    /* Грузинский (пятый язык, 07.12.2026): как финский — «1 400 €», знак после суммы, тысячи
       неразрывным пробелом; так в Грузии пишут и лари («100 ₾»). */
    if (lang === "ka") return groupDigits(v, "\u00A0") + " \u20AC";
    return "\u20AC" + groupDigits(v, ",");
  }

  var VAT_WORDS = {
    "en": {
      "label": "VAT",
      "none": "VAT not charged"
    },
    "ru": {
      "label": "НДС",
      "none": "НДС не начисляется"
    },
    "ee": {
      "label": "km",
      "none": "käibemaksu ei lisandu"
    },
    "fi": {
      "label": "ALV",
      "none": "arvonlisäveroa ei lisätä"
    },
    "ka": {
      "label": "დღგ",
      "none": "დღგ არ ერიცხება"
    }
  };

  /* Money with cents when there are any — the same shapes as fmtAmount. */
  function money2(lang, v) {
    var cents = Math.round(v * 100) % 100;
    if (!cents) return fmtAmount(lang, Math.round(v));
    var whole = Math.floor(Math.round(v * 100) / 100);
    var dec = (lang === "en" ? "." : ",") + (cents < 10 ? "0" : "") + cents;
    if (lang === "ru") return "\u20AC" + groupDigits(whole, "\u00A0") + dec;
    if (lang === "ee") return String(whole) + dec + " \u20AC";
    if (lang === "fi") return groupDigits(whole, "\u00A0") + dec + " \u20AC";
    if (lang === "ka") return groupDigits(whole, "\u00A0") + dec + " \u20AC";
    return "\u20AC" + groupDigits(whole, ",") + dec;
  }

  function planById(id) {
    for (var i = 0; i < PLANS.length; i++) {
      if (PLANS[i].id === id) return PLANS[i];
    }
    return null;
  }

  /* Самая низкая сумма уровней: k = 0 — разовая, k = 1 — месячная; lo — найденное до того. */
  function levelsLow(k, lo) {
    for (var i = 0; i < LEVELS.list.length; i++) {
      var pr = LEVELS.list[i].prices || {};
      for (var id in pr) if (pr.hasOwnProperty(id) && typeof pr[id][k] === "number" && (lo === null || pr[id][k] < lo)) lo = pr[id][k];
    }
    return lo;
  }

  function tierById(id) {
    for (var i = 0; i < TIERS.length; i++) {
      if (TIERS[i].id === id) return TIERS[i];
    }
    return null;
  }

  /* ОТКАТ: язык без своего слова «от» / единицы месяца — английское; все пять языков лендинга заведены, откат — только для чужого кода языка. */
  function fromWord(lang) { return PLAN_FROM[lang] || PLAN_FROM.en; }
  function unitOf(lang) { return PLAN_UNIT[lang] || PLAN_UNIT.en; }

  /* Половина месячной цены, вверх до евро: платёж после дня собственности и CARE после разовой
     покупки (Визитка: 59 × 0,5 = 29,5 → 30, слово основателя «забота от 30 € в месяц»). */
  function careAmount(id) {
    var p = planById(id);
    return p && p.amount != null ? Math.ceil(p.amount * (1 - SHARE)) : null;
  }
  function planShare(id) {
    var p = planById(id);
    return p && p.amount != null ? p.amount * SHARE : null;
  }
  /* Засчитанное: credit — вся цена продукта; creditMax — не больше суммы для этого плана; и никогда не больше
     уплаченного (paid; не передано — цена продукта «от»): r10. Для печати «до …» — creditUpTo. */
  function creditUpTo(tierId, planId) {
    var t = tierById(tierId);
    if (!t) return 0;
    if (t.credit === true) return t.amount;
    var pl = planById(planId);
    if (t.creditPlans) {   /* r10: целиком — только в этих планах; creditMinBase — начиная с уровня с такой разовой ценой */
      if (t.creditMinBase && t.creditMinBase[planId] && !(pl && pl.buyoutBase >= t.creditMinBase[planId])) return 0;
      return t.creditPlans.indexOf(planId) !== -1 ? t.amount : 0;
    }
    if (t.creditMax && t.creditMax[planId]) return t.creditShare && pl ? Math.round(pl.buyoutBase * t.creditShare) : t.creditMax[planId];   /* D-1932: доля разовой цены выбранного уровня */
    return 0;
  }
  function creditFor(tierId, planId, paid) {
    var t = tierById(tierId), cap = creditUpTo(tierId, planId);
    if (!t) return 0;
    return Math.min(cap, paid != null ? paid : t.amount);
  }

  var SB_PRICING = {
    tiers: TIERS,
    levels: LEVELS,
    levelById: function (id) {
      for (var i = 0; i < LEVELS.list.length; i++) if (LEVELS.list[i].id === id) return LEVELS.list[i];
      return null;
    },
    WEEKS: 46,
    SHARE_LO: 0.30,
    SHARE_HI: 0.50,
    MAX_PAYBACK: 18,
    PRICE_LO: 4380,
    PRICE_HI: 8900,
    tierById: tierById,
    priceOf: function (id, lang) {
      var tier = tierById(id);
      if (!tier) return "";
      /* ОТКАТ: перевода на этот язык нет — честно падаем на английский.
     Это объявленный договор перевода, а не подмена: неполный язык
     система показывает человеку отдельной меткой в полосе языков. */
      return tier.display[lang] || tier.display.en;
    },
    plans: PLANS,
    planTermMonths: 12,
    buyoutShare: SHARE,
    ownAfterMonths: 24,
    priceLockMonths: 24,
    capacityPerMonth: 2,
    capacityCardsPerMonth: 2,
    creditDays: 60,
    creditCap: "buyoutBase",
    careLevels: CARE_LEVELS,
    addOns: ADD_ONS,
    thanks: THANKS,
    careOtherFrom: 100,
    planById: planById,
    /* "€100 / month"; "from €500 / month" when the plan says from; "" without an amount. */
    planPrice: function (id, lang) {
      var p = planById(id);
      if (!p || p.amount == null) return "";
      var s = fmtAmount(lang, p.amount) + "\u00A0" + unitOf(lang);
      return p.from ? fromWord(lang) + " " + s : s;
    },
    planShare: planShare,
    creditFor: creditFor,
    creditUpTo: creditUpTo,
    /* BUY-OUT, ANY DAY: half of every payment goes to the buy-out (buyoutShare); credited sums
       come off first and never below zero (creditCap = buyoutBase). Zero = the day of ownership;
       no separate "months >= 24" rule — without credit the same zero falls on month 24. */
    planBuyout: function (id, months, credit) {
      var p = planById(id);
      if (!p || p.buyoutBase == null || p.amount == null) return null;
      var c = Math.min(Math.max(0, +credit || 0), p.buyoutBase);
      var v = p.buyoutBase - c - SHARE * p.amount * Math.max(0, Math.floor(+months || 0));
      return Math.max(0, Math.round(v * 100) / 100);
    },
    ownMonth: function (id, credit) {
      var p = planById(id);
      if (!p || p.buyoutBase == null || p.amount == null) return null;
      var c = Math.min(Math.max(0, +credit || 0), p.buyoutBase);
      return Math.ceil((p.buyoutBase - c) / (p.amount * SHARE));
    },
    careAmount: careAmount,
    planCare: function (id, lang) {
      var p = planById(id), v = careAmount(id);
      if (v == null) return "";
      var s = fmtAmount(lang, v) + "\u00A0" + unitOf(lang);
      return p.from ? fromWord(lang) + " " + s : s;
    },
    planOneoff: function (id, lang) { return SB_PRICING.priceOf(id, lang); },
    planStart: function (id, lang) {
      var p = planById(id);
      if (!p || !p.startMonths || p.amount == null) return "";
      var s = fmtAmount(lang, p.startMonths * p.amount);
      return p.from ? fromWord(lang) + " " + s : s;
    },
    planHoursText: function (id, lang) {
      var p = planById(id);
      if (!p || p.hours == null) return "";
      /* ka: «წთ» (წუთი) и «სთ» (საათი) — принятые грузинские сокращения минуты и часа */
      var hh = Math.floor(p.hours), mm = Math.round((p.hours - hh) * 60), out = [];
      if (hh) out.push(hh + (lang === "ru" ? " \u0447" : lang === "ka" ? " \u10E1\u10D7" : " h"));
      if (mm) out.push(mm + (lang === "ru" ? " \u043C\u0438\u043D" : lang === "ka" ? " \u10EC\u10D7" : " min"));
      return out.join(" ");
    },
    oneoffFrom: function (lang) {
      var lo = null;
      for (var i = 0; i < TIERS.length; i++) {
        if (TIERS[i].group === "twin" && (lo === null || TIERS[i].amount < lo)) lo = TIERS[i].amount;
      }
      /* опубликованное «от» — самый доступный уровень (таблица основателя) */
      lo = levelsLow(0, lo);
      return lo === null ? "" : fromWord(lang) + " " + fmtAmount(lang, lo);
    },
    careFrom: function (levelId, lang) {
      var lvl = null, lo = null;
      for (var i = 0; i < CARE_LEVELS.length; i++) if (CARE_LEVELS[i].id === levelId) lvl = CARE_LEVELS[i];
      if (!lvl) return "";
      for (var k = 0; k < lvl.plans.length; k++) {
        var v = careAmount(lvl.plans[k]);
        if (v != null && (lo === null || v < lo)) lo = v;
      }
      /* D-1932: «от …» — самый доступный уровень, как у planFrom и oneoffFrom */
      LEVELS.list.forEach(function (l) {
        lvl.plans.forEach(function (pid) {
          var v = l.prices[pid] ? Math.ceil(l.prices[pid][1] * (1 - SHARE)) : null;
          if (v !== null && (lo === null || v < lo)) lo = v;
        });
      });
      return lo === null ? "" : fromWord(lang) + " " + fmtAmount(lang, lo) + "\u00A0" + unitOf(lang);
    },
    buyout: {
      "exampleFrom": "frontdesk",
      "exampleMonths": 12
    },
    /* An hour beyond the plan's hours: subscription and CARE clients / everyone else. */
    extraHourRate: 80,
    extraHourRateNoCare: 100,
    /* VAT (founder 30.11.2026): the main number is WITHOUT VAT; next to it,
       quietly, the VAT amount and the total. vatMode "none" = not charged. */
    vatRate: 0.24,
    vatMode: "none",
    /* "+ VAT €23.76 = €122.76" for one amount; "+ VAT = €3,968 – €5,952" for
       a range; the "not charged" words when vatMode is "none". Locale decimals:
       en dot, ru/ee/fi/ka comma; cents only when there are any. */
    vatLine: function (lang, lo, hi) {
      /* ОТКАТ: язык без своей строки НДС — английская (все пять языков лендинга заведены). */
      var w = VAT_WORDS[lang] || VAT_WORDS.en;
      if (this.vatMode !== "add") return w.none;
      var r = this.vatRate;
      var tot = function (v) { return Math.round(v * (1 + r) * 100) / 100; };
      if (hi != null && hi !== lo) return "+ " + w.label + " = " + money2(lang, tot(lo)) + " \u2013 " + money2(lang, tot(hi));
      return "+ " + w.label + " " + money2(lang, Math.round(lo * r * 100) / 100) + " = " + money2(lang, tot(lo));
    },
    vatPercent: function (lang) {
      var p = Math.round(this.vatRate * 1000) / 10;
      var t = String(p).replace(".", lang === "en" ? "." : ",");
      return lang === "en" ? t + "%" : t + "\u00A0%";
    },
    /* Yearly prepayment — printed only when enabled with a number. */
    yearlyPrepay: {
      "enabled": true,
      "discountPercent": 10
    },
    /* The same money formatter as every printed price — never a second one; cents only when
       there are any (half of the Business card's payment is €29.50). */
    money: function (lang, v) { return Math.round(v * 100) % 100 ? money2(lang, v) : fmtAmount(lang, Math.round(v)); },
    /* The entry point of the subscription: the cheapest priced plan over every level. */
    planFrom: function (lang) {
      var lo = null;
      for (var i = 0; i < PLANS.length; i++) {
        if (PLANS[i].amount != null && (lo === null || PLANS[i].amount < lo)) lo = PLANS[i].amount;
      }
      lo = levelsLow(1, lo);
      if (lo === null) return "";
      return fromWord(lang) + " " + fmtAmount(lang, lo) + "\u00A0" + unitOf(lang);
    },
    band: function (lang) {
      return fmtAmount(lang, this.PRICE_LO) + "\u2013" + fmtAmount(lang, this.PRICE_HI);
    },
    /* The published summary — the cheapest monthly and the cheapest one-off price — that the
     * site's first screen prints and the OS links registry quotes. Derived, never re-typed. */
    fullBand: function (lang) {
      return SB_PRICING.planFrom(lang) + " \u00B7 " + SB_PRICING.oneoffFrom(lang);
    }
  };

  root.SB_PRICING = SB_PRICING;

  /* Shared helper so no consumer hardcodes the published band. Language comes
   * from the raw (never namespaced) i18n key, exactly like the widgets read it. */
  root.sbPricingBand = function (lang) {
    var code = lang;
    if (!code) {
      try { code = (root.localStorage && root.localStorage.getItem("sysbaby.i18n.lang")) || "en"; }
      catch (err) { code = "en"; }
    }
    return SB_PRICING.fullBand(code);
  };
})(typeof window !== "undefined" ? window : globalThis);
