// Все числа, от которых зависит баланс и ощущение движения.
export const DT = 1 / 60;

export const RULES = {
  gardeners: 8,
  dawn: 390,          // секунд до рассвета без единой лампы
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
  jarRespawn: 75,
  saltTime: 7,
  saltRadius: 2.5,
  arc: 1.1, lead: 0.4, ease: 0.09, push: 0.14, pushHand: 0.24,   // режиссёр: форма плана ночи, сила отклика, пределы замедления и ускорения чудовища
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
  // Живой игрок целится пальцем и видит всё с опозданием, поэтому бросок ему помогает:
  // buffer - нажатие чуть раньше срока не пропадает, cone и range - кого хватает прицел, home - доводка в полёте, рад/с,
  // roam - шаг без погони, rush и rushFrom - рывок к далёкой жертве: ночь должна уходить на охоту, а не на ходьбу,
  // reach - запас когтей, leap - предел скорости прыжка, м/с: прыжок рассчитан так, чтобы догнать убегающего, pull - доворот взгляда за жертвой, рад/с
  hand: { buffer: 0.45, cone: 0.5, range: 9, home: 3.4, reach: 0.35, leap: 26, pull: 1.5, roam: 8.6, rush: 1.5, rushFrom: 7,
    // голод: сколько секунд без удара, пока он растёт, и что даёт: скорость, доводка, когти, доворот взгляда, усталость беглецов. Чует ближайшего с mark
    hunger: { from: 7, full: 18, speed: 0.13, home: 0.9, reach: 0.4, pull: 1.4, mark: 0.3, tire: 0.9 } },
};

// Режимы. «Рассвет»: лампы приближают утро, пойманных держат коконы, их можно спасти.
// «Выживание»: коконов нет, чудовище убивает. Первый удар ранит, второй смертелен, рана затягивается у горящей лампы.
export const MODES = {
  dawn: { name: 'Рассвет' },
  kill: { name: 'Выживание', time: 270, heal: 8, jars: 5, tire: 0.3, healRadius: 6, lampBurn: 45, limp: 0.82, woundImm: 1.3, woundBoost: 1.5, woundEat: 0.8, last: 75, speed: 1.02, rage: 0.012, fury: 0.05, still: 14, bleed: 45, senseCd: 11, cd: 0.8, frenzy: 7, haste: 1.1, frenzyCd: 0.45 },
};

export const DIFF = {
  easy:   { name: 'Спокойная', react: 0.5, hear: 0.85, speed: 1.02, cd: 1.08, aim: 0.6, search: 4, crew: [0.1, 0.25], night: [1.35, 1.05], paw: [1.06, 0.75, 0.5, 1.5, 1.3, 1.7], goal: [[1.2, 1.3], [0.55, 1.3]] },
  normal: { name: 'Обычная',   react: 0.38, hear: 1.0,  speed: 1.03, cd: 1.0,  aim: 0.7,  search: 5, crew: [0.5, 0.38], night: [1.22, 0.92], paw: [0.98, 1, 0.8, 1.1, 1, 1], goal: [[1.15, 1.3], [1.05, 1.15]] },
  hard:   { name: 'Морозная',  react: 0.16, hear: 1.25, speed: 1.12, cd: 0.78, aim: 1.0,  search: 8, crew: [0.7, 0.3], night: [1.02, 0.75], paw: [0.94, 1.15, 1.1, 0.9, 0.7, 0.8], goal: [[1.0, 1.15], [2.6, 1.15]] },
};
// crew - ловкость садовников [от, разброс], когда за чудовище играет человек: иначе сложность для него ничего бы не меняла
// night - длина ночи для чудовища-игрока: [рассвет, выживание]. Чем морознее, тем меньше у него времени
// paw - чудовище в руках человека: [скорость, пауза между бросками, пауза слуха, сколько держится стойкость к соли, сила голода, помощь прицела]
// goal - какую долю людей чудовище «должно» одолеть к утру: [[рассвет: бот, игрок], [выживание: бот, игрок]]
// Средний живой игрок за чудовище: замечает чуть позже бота, целится с помощью прицела
export const PILOT = { react: 0.5, hear: 0.75, speed: 1, cd: 1, aim: 0.7, search: 4 };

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
