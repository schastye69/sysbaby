// Все числа, от которых зависит баланс и ощущение движения.
export const DT = 1 / 60;

export const RULES = {
  gardeners: 8,
  dawn: 350,          // секунд до рассвета без единой лампы
  lampBoost: 0.15,    // насколько каждая горящая лампа ускоряет рассвет
  grace: 7,           // столько цветок просыпается в начале
  podTime: [26, 15],  // сколько держится кокон в первый и второй раз; третий раз - сразу выбыл
  podFree: 3.6,
  campRadius: 9,      // пока цветок стоит рядом с коконом, сон не наступает
  lampLight: 8,
  lampSmash: 1.1,
  lampBurn: 62,       // лампа выгорает и гаснет сама
  lampCool: 16,
  lampAura: 8,
  fed: 0.03,          // каждый уснувший садовник ускоряет цветок
  valveTurn: 0.45,
  steamTime: 9,
  valveCool: 28,
  jarRespawn: 55,
  saltTime: 7,
  saltRadius: 2.5,
};

export const GARDENER = {
  r: 0.38, step: 0.38,
  sneak: 2.7, run: 6.7, sprint: 9.0,
  accel: 62, airAccel: 24, friction: 52,
  gravity: 21, jump: 7.6, coyote: 0.1, buffer: 0.13,
  stamina: 100, drain: 15, regen: 17, regenDelay: 0.7, jumpCost: 5,
  rollSpeed: 13.5, rollTime: 0.5, rollCost: 20, rollCd: 0.3, iframes: 0.36,
};

export const MONSTER = {
  r: 0.8, step: 1.3,
  roam: 7.2, chase: 9.1, rampMax: 1.6, ramp: 0.16,
  rush: 1.32, rushFrom: 10,   // издалека несётся быстрее, вблизи скорости почти равны
  accel: 38, gravity: 21,
  wind: 0.2, lungeSpeed: 18.5, lungeTime: 0.38, lungeCd: 1.9, recover: 0.5,
  reach: 1.45, eat: 1.0, stun: 1.7, stunImmune: 10,
  senseCd: 14, senseTime: 2.6, senseRadius: 32,
};

export const DIFF = {
  easy:   { name: 'Спокойная', react: 0.75, hear: 0.65, speed: 0.96, cd: 1.25, aim: 0.45, search: 3 },
  normal: { name: 'Обычная',   react: 0.38, hear: 1.0,  speed: 1.0,  cd: 1.0,  aim: 0.7,  search: 5 },
  hard:   { name: 'Морозная',  react: 0.16, hear: 1.25, speed: 1.04, cd: 0.85, aim: 1.0,  search: 8 },
};

// Садовники названы по травам. Цвет - плащ, второй - лента на шляпе.
export const CREW = [
  { name: 'Тимьян',  coat: 0xe0a12c, band: 0x2c5a4c },
  { name: 'Осока',   coat: 0x2f8f83, band: 0xf0d9a0 },
  { name: 'Лютик',   coat: 0xd9573a, band: 0xf3e2b8 },
  { name: 'Пырей',   coat: 0x5f8f3a, band: 0xe7b04a },
  { name: 'Донник',  coat: 0x4a72b8, band: 0xf0e3c4 },
  { name: 'Мята',    coat: 0x7ec4a4, band: 0x24443c },
  { name: 'Чабрец',  coat: 0xb9854f, band: 0x3a2a22 },
  { name: 'Ясменник', coat: 0xd8d2c0, band: 0xa8452f },
];
