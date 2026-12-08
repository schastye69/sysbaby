/* =====================================================================
   NATAŠA VLASSENKO — два языка: русский и эстонский (RU · ET).

   Язык выбирает boot.js (он ставит <html lang> до первой отрисовки):
     1. ?lang=ru | ?lang=et в адресе — выбор гостя;
     2. иначе — эстонский (язык по умолчанию).
   Выбор запоминается в адресе (?lang=…), а не в localStorage: сайт живёт
   в одном происхождении с sys.baby, и ворота гостевых сайтов не пускают
   JS клиента к общим хранилищам (граница класса B).

   Разметка помечена атрибутами:
     data-t="ключ"        → textContent
     data-t-html="ключ"   → innerHTML (только свои строки, с <br>)
     data-t-aria="ключ"   → aria-label
     data-t-label="ключ"  → data-label (подпись курсора)
     data-t-name="ключ"   → data-name (имя раздела: занавес, оглавление)
   ===================================================================== */
(() => {
'use strict';

const RU = {
  'meta.description': 'Nataša Vlassenko — частная парикмахерская в Йыхви. Одно кресло, один гость, один мастер. По предварительной записи.',
  'lang.group': 'Язык',
  'brand.home': 'Nataša Vlassenko — в начало',
  'brand.sub': 'Частная парикмахерская',
  'city': 'Йыхви',
  'nav.label': 'Разделы',
  'sec.0': 'Порог',
  'sec.1': 'Кабинет',
  'sec.2': 'Ремесло',
  'sec.3': 'Каким вы выйдете',
  'sec.4': 'Запись',
  'rail.1': '01 Кабинет',
  'rail.2': '02 Ремесло',
  'rail.3': '03 Каким вы выйдете',
  'rail.4': '04 Запись',
  'index.open': 'Открыть оглавление',
  'index.close': 'Закрыть оглавление',
  'index.title': 'Оглавление',
  'index.region': 'Йыхви, Ида-Вирумаа',
  'byAppointment': 'По предварительной записи',

  'hero.label': 'Nataša Vlassenko, частная парикмахерская',
  'hero.h': 'Одно кресло.<br>Один гость.<br>Один мастер.',
  'hero.p': 'Частная парикмахерская в Йыхви.<br>Без спешки и без очереди.',
  'hero.status': 'Статус',
  'hero.open': 'Запись открыта',
  'hero.today': 'Сегодня',
  'hero.next': 'Ближайший рабочий день',
  'hero.hint': 'Листайте, чтобы войти',

  'room.1a': 'Без ресепшена.',
  'room.1b': 'Без зала ожидания.',
  'room.2a': 'Пока вы здесь,',
  'room.2b': 'других гостей нет.',
  'room.sr': 'Одно кресло, зеркало и дневной свет. Без ресепшена и зала ожидания. Пока вы здесь, других гостей нет.',
  'room.hint': 'Листайте — линия рисует кабинет',

  'craft.head': 'Ремесло',
  'craft.h': 'Точность не шумит.',
  'craft.h1': 'Точность',
  'craft.h2': 'не шумит.',
  'craft.intro': 'Здесь не продают время отрезками по пятнадцать минут. Здесь дают внимание. Каждый визит начинается с сухих волос при дневном свете и заканчивается тогда, когда линия стала верной.',
  'step.1': 'Чтение',
  'step.1p': 'Сначала мы смотрим, как волосы ложатся сухими, влажными и в движении, и где они спорят с прошлой стрижкой. До этого ничего не решается.',
  'step.2': 'Сечение',
  'step.2p': 'Голову делят на зоны и стригут так, как чертят здание: план, фасад, деталь. Поэтому линия держится неделями, а не днями.',
  'step.3': 'Тишина',
  'step.3p': 'В кабинете только вы. Никакой музыки, которую вы не выбирали, и никого за спиной. Сеанс заканчивается, когда работа готова, а не когда пришёл следующий клиент.',
  'parting.label': 'Ремесло — не услуга. Это форма точности.',
  'parting.1a': 'Ремесло —',
  'parting.1b': 'не услуга.',
  'parting.2a': 'Это форма',
  'parting.2b': 'точности.',

  'looks.head': 'Каким вы выйдете',
  'looks.h1': 'Каким',
  'looks.h2': 'вы выйдете.',
  'looks.p': 'Вы выбираете не услугу, а то, как будете выглядеть, когда выйдете. Цена известна до того, как мастер возьмёт ножницы. Оплата на месте.',
  'looks.open': 'Открыть образ',

  'book.head': 'Запись',
  'book.h1': 'Забронируйте',
  'book.h2': 'тишину.',
  'book.p': 'Со вторника по субботу, один гость за раз. Запись — только по телефону: позвоните, и мастер подберёт вам время.',
  'book.q': 'Запись — по телефону',
  'book.call': 'Позвонить',
  'copy': 'Копировать',
  'map.q': 'Как нас найти',
  'map.hint': 'Маршрут — в одно касание',
  'map.aria': 'Карта: Kaare tn 11, Йыхви',
  'map.bus': 'автовокзал · 750 м',
  'map.hall': 'концертный дом · 600 м',
  'map.rail': 'ж/д вокзал · 850 м',
  'copy.done': 'Скопировано',
  'copy.sel': 'Выделено',
  'book.note': 'Часы — ориентир, а не граница: если вам удобнее другое время, мастер с радостью пойдёт навстречу. Просто позвоните.',

  'foot.1': 'В кабинете тихо,',
  'foot.2': 'пока вы не придёте.',
  'foot.addr': 'Адрес',
  'foot.hours': 'Часы работы',
  'foot.note': 'Время можно подобрать под вас — мастер идёт навстречу.',
  'foot.contact': 'Контакты',
  'foot.company': 'Реквизиты',
  'foot.reg': 'Рег. код',
  'foot.end': 'Здесь линия заканчивается. Запись открыта.',
  'foot.city': 'Йыхви',
  'foot.credit': 'Линию провёл sys.baby build',
  'foot.top': 'Вернуться к началу',
  'foot.topT': 'Наверх',

  'obj.close': 'Закрыть',
  'obj.reserve': 'Записаться',
  'obj.prev': '← Назад',
  'obj.next': 'Далее →',
  'obj.price': 'Цена',
  'obj.incl': 'Включено',

  'closed': 'Выходной',
  'onRequest': 'По запросу',
  'from': 'с',

  /* шаги онлайн-записи: на странице их сейчас нет (запись только по телефону),
     но код записи их знает — переведены, чтобы не всплыли по-русски в ET */
  'bk.busyDay': ', всё занято',
  'bk.busy': 'Занято',
  'bk.busyShort': ', занято',
  'bk.pickDay': 'Сначала выберите день',
  'bk.tlTouch': 'Коснитесь точки или протяните маркер по линии',
  'bk.tlMouse': 'Нажмите на точку или протяните маркер по линии',
  'bk.errName': 'Укажите имя, чтобы мастер знал, кого ждать.',
  'bk.errPhone': 'Укажите телефон с кодом страны, например +372 5123 4567.',
  'bk.errEmail': 'Проверьте адрес почты или оставьте поле пустым.',
  'bk.look': 'Образ',
  'bk.day': 'День',
  'bk.time': 'Время',
  'bk.guest': 'Гость',
  'bk.note': 'Комментарий',
  'bk.total': 'Итого',
  'bk.payOnSite': '· оплата на месте',
  'bk.hold': 'Удерживайте — линия дойдёт до конца и подтвердит запись',
  'bk.holdHint': 'Нажмите и держите секунду · с клавиатуры: Enter',
  'bk.holdFail': 'Не отправлено · удерживайте снова',
  'bk.sending': 'Отправка',
  'bk.netFail': 'Заявка не дошла. Проверьте соединение и удерживайте кнопку снова.',
  'bk.ref': 'Номер'
};

const ET = {
  'meta.description': 'Nataša Vlassenko — privaatne juuksurisalong Jõhvis. Üks tool, üks külaline, üks meister. Eelregistreerimisega.',
  'lang.group': 'Keel',
  'brand.home': 'Nataša Vlassenko — algusesse',
  'brand.sub': 'Privaatne juuksurisalong',
  'city': 'Jõhvi',
  'nav.label': 'Jaotised',
  'sec.0': 'Lävi',
  'sec.1': 'Kabinet',
  'sec.2': 'Meistritöö',
  'sec.3': 'Millisena lahkute',
  'sec.4': 'Broneerimine',
  'rail.1': '01 Kabinet',
  'rail.2': '02 Meistritöö',
  'rail.3': '03 Millisena lahkute',
  'rail.4': '04 Broneerimine',
  'index.open': 'Ava sisukord',
  'index.close': 'Sulge sisukord',
  'index.title': 'Sisukord',
  'index.region': 'Jõhvi, Ida-Virumaa',
  'byAppointment': 'Eelregistreerimisega',

  'hero.label': 'Nataša Vlassenko, privaatne juuksurisalong',
  'hero.h': 'Üks tool.<br>Üks külaline.<br>Üks meister.',
  'hero.p': 'Privaatne juuksurisalong Jõhvis.<br>Ilma kiirustamata ja järjekorrata.',
  'hero.status': 'Olek',
  'hero.open': 'Broneerimine avatud',
  'hero.today': 'Täna',
  'hero.next': 'Lähim tööpäev',
  'hero.hint': 'Kerige, et siseneda',

  'room.1a': 'Ilma administraatorita.',
  'room.1b': 'Ilma ooteruumita.',
  'room.2a': 'Kuni olete siin,',
  'room.2b': 'teisi külalisi ei ole.',
  'room.sr': 'Üks tool, peegel ja päevavalgus. Ilma administraatori ja ooteruumita. Kuni olete siin, teisi külalisi ei ole.',
  'room.hint': 'Kerige — joon joonistab kabineti',

  'craft.head': 'Meistritöö',
  'craft.h': 'Täpsus on vaikne.',
  'craft.h1': 'Täpsus',
  'craft.h2': 'on vaikne.',
  'craft.intro': 'Siin ei müüda aega veerandtunni kaupa. Siin antakse tähelepanu. Iga külastus algab kuivade juustega päevavalguses ja lõpeb siis, kui joon on õige.',
  'step.1': 'Lugemine',
  'step.1p': 'Kõigepealt vaatame, kuidas juuksed langevad kuivalt, märjalt ja liikumises ning kus nad eelmise lõikusega vaidlevad. Enne seda ei otsustata midagi.',
  'step.2': 'Lõige',
  'step.2p': 'Pea jagatakse tsoonideks ja lõigatakse nii, nagu joonestatakse hoonet: plaan, fassaad, detail. Seepärast püsib joon nädalaid, mitte päevi.',
  'step.3': 'Vaikus',
  'step.3p': 'Kabinetis olete ainult teie. Ei mingit muusikat, mida te ise ei valinud, ega kedagi selja taga. Seanss lõpeb siis, kui töö on valmis, mitte siis, kui järgmine klient saabub.',
  'parting.label': 'Meistritöö ei ole teenus. See on täpsuse vorm.',
  'parting.1a': 'Meistritöö',
  'parting.1b': 'ei ole teenus.',
  'parting.2a': 'See on',
  'parting.2b': 'täpsuse vorm.',

  'looks.head': 'Millisena lahkute',
  'looks.h1': 'Millisena',
  'looks.h2': 'te lahkute.',
  'looks.p': 'Te ei vali teenust, vaid seda, milline te välja näete, kui uksest väljute. Hind on teada enne, kui meister käärid kätte võtab. Tasumine kohapeal.',
  'looks.open': 'Vaata lähemalt',

  'book.head': 'Broneerimine',
  'book.h1': 'Broneerige',
  'book.h2': 'vaikus.',
  'book.p': 'Teisipäevast laupäevani, üks külaline korraga. Broneerimine ainult telefoni teel: helistage ja meister leiab teile sobiva aja.',
  'book.q': 'Broneerimine telefoni teel',
  'book.call': 'Helista',
  'copy': 'Kopeeri',
  'map.q': 'Kuidas meid leida',
  'map.hint': 'Teekond ühe puudutusega',
  'map.aria': 'Kaart: Kaare tn 11, Jõhvi',
  'map.bus': 'bussijaam · 750 m',
  'map.hall': 'kontserdimaja · 600 m',
  'map.rail': 'raudteejaam · 850 m',
  'copy.done': 'Kopeeritud',
  'copy.sel': 'Valitud',
  'book.note': 'Lahtiolekuajad on suunis, mitte piir: kui teile sobib mõni muu aeg, tuleb meister hea meelega vastu. Lihtsalt helistage.',

  'foot.1': 'Kabinetis on vaikne,',
  'foot.2': 'kuni te tulete.',
  'foot.addr': 'Aadress',
  'foot.hours': 'Lahtiolekuajad',
  'foot.note': 'Aja saab sobitada teie järgi — meister tuleb vastu.',
  'foot.contact': 'Kontakt',
  'foot.company': 'Rekvisiidid',
  'foot.reg': 'Registrikood',
  'foot.end': 'Siin joon lõpeb. Broneerimine on avatud.',
  'foot.city': 'Jõhvi',
  'foot.credit': 'Joone tõmbas sys.baby build',
  'foot.top': 'Tagasi algusesse',
  'foot.topT': 'Üles',

  'obj.close': 'Sulge',
  'obj.reserve': 'Broneeri',
  'obj.prev': '← Tagasi',
  'obj.next': 'Edasi →',
  'obj.price': 'Hind',
  'obj.incl': 'Sisaldab',

  'closed': 'Suletud',
  'onRequest': 'Kokkuleppel',
  'from': 'alates',

  'bk.busyDay': ', kõik ajad on täis',
  'bk.busy': 'Täis',
  'bk.busyShort': ', kinni',
  'bk.pickDay': 'Valige kõigepealt päev',
  'bk.tlTouch': 'Puudutage punkti või lohistage markerit mööda joont',
  'bk.tlMouse': 'Klõpsake punktil või lohistage markerit mööda joont',
  'bk.errName': 'Kirjutage oma nimi, et meister teaks, keda oodata.',
  'bk.errPhone': 'Kirjutage telefoninumber koos riigikoodiga, näiteks +372 5123 4567.',
  'bk.errEmail': 'Kontrollige e-posti aadressi või jätke väli tühjaks.',
  'bk.look': 'Teenus',
  'bk.day': 'Päev',
  'bk.time': 'Kellaaeg',
  'bk.guest': 'Külaline',
  'bk.note': 'Kommentaar',
  'bk.total': 'Kokku',
  'bk.payOnSite': '· tasumine kohapeal',
  'bk.hold': 'Hoidke all — joon jõuab lõpuni ja kinnitab broneeringu',
  'bk.holdHint': 'Vajutage ja hoidke sekund · klaviatuuril: Enter',
  'bk.holdFail': 'Ei saadetud · hoidke uuesti all',
  'bk.sending': 'Saatmine',
  'bk.netFail': 'Päring ei jõudnud kohale. Kontrollige ühendust ja hoidke nuppu uuesti all.',
  'bk.ref': 'Number'
};

/* Образы (услуги): имя, «каким вы выйдете», текст, что включено. Цены, длительность
   и картинки — в CONFIG в app.js, они от языка не зависят. */
const SERVICES = {
  ru: {
    men:   { name: 'Мужская стрижка', look: 'Чистый контур', text: 'Машинка и ножницы, ровный контур и форма, которая держится до следующего визита.', includes: ['Короткая консультация', 'Стрижка машинкой и ножницами', 'Окантовка и укладка'] },
    women: { name: 'Женская стрижка', look: 'Форма по вашим волосам', text: 'Стрижка, которую строят от того, как ваши волосы падают и растут. Итоговая цена зависит от длины и густоты.', includes: ['Консультация', 'Мытьё', 'Стрижка', 'Укладка'] },
    kids:  { name: 'Детская стрижка', look: 'Лёгкая форма', text: 'Спокойно и без спешки: аккуратная стрижка, в которой ребёнку удобно, а родителям — красиво.', includes: ['Знакомство', 'Стрижка', 'Укладка'] },
    color: { name: 'Окрашивание', look: 'Тональный цвет', text: 'Мягкий цвет, нанесённый тонкими слоями. Он отрастает так же тихо, как появился.', includes: ['Подбор тона', 'Окрашивание', 'Мытьё и уход', 'Укладка'] },
    perm:  { name: 'Завивка', look: 'Мягкая волна', text: 'Волна или локон — по вашим волосам и желанию. Форма, которая живёт сама и не просит укладки каждое утро.', includes: ['Консультация и подбор', 'Завивка', 'Уход', 'Укладка'] }
  },
  et: {
    men:   { name: 'Meeste juukselõikus', look: 'Puhas kontuur', text: 'Masin ja käärid, selge kontuur ja vorm, mis püsib järgmise külastuseni.', includes: ['Lühike konsultatsioon', 'Lõikus masina ja kääridega', 'Kontuuride viimistlus ja soeng'] },
    women: { name: 'Naiste juukselõikus', look: 'Vorm teie juuste järgi', text: 'Lõikus, mis lähtub sellest, kuidas teie juuksed langevad ja kasvavad. Lõplik hind sõltub juuste pikkusest ja tihedusest.', includes: ['Konsultatsioon', 'Pesu', 'Lõikus', 'Soeng'] },
    kids:  { name: 'Laste juukselõikus', look: 'Kerge vorm', text: 'Rahulikult ja kiirustamata: korralik lõikus, mis on lapsele mugav ja vanemate silmis ilus.', includes: ['Tutvumine', 'Lõikus', 'Soeng'] },
    color: { name: 'Juuste värvimine', look: 'Toonitud värv', text: 'Pehme värv, mis kantakse peale õhukeste kihtidena. See kasvab välja sama vaikselt, kui tuli.', includes: ['Tooni valik', 'Värvimine', 'Pesu ja hooldus', 'Soeng'] },
    perm:  { name: 'Püsilokk', look: 'Pehme laine', text: 'Laine või lokk — teie juuste ja soovi järgi. Vorm, mis elab oma elu ega nõua igal hommikul soengu tegemist.', includes: ['Konsultatsioon ja valik', 'Püsilokk', 'Hooldus', 'Soeng'] }
  }
};

/* Часы работы — те же, что в CONFIG.openAt / closeAt; меняется только подпись дней. */
const HOURS = {
  ru: [['Вт – Пт', '11:00 – 19:00'], ['Суббота', '10:00 – 16:00'], ['Вс – Пн', 'Выходной']],
  et: [['T – R', '11:00 – 19:00'], ['Laupäev', '10:00 – 16:00'], ['P – E', 'Suletud']]
};

const CAL = {
  ru: {
    dow: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
    dowLong: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
    mon: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
    monLong: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    glyphs: 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789/·—'
  },
  et: {
    dow: ['P', 'E', 'T', 'K', 'N', 'R', 'L'],
    dowLong: ['pühapäev', 'esmaspäev', 'teisipäev', 'kolmapäev', 'neljapäev', 'reede', 'laupäev'],
    mon: ['jaan', 'veebr', 'märts', 'apr', 'mai', 'juuni', 'juuli', 'aug', 'sept', 'okt', 'nov', 'dets'],
    monLong: ['jaanuar', 'veebruar', 'märts', 'aprill', 'mai', 'juuni', 'juuli', 'august', 'september', 'oktoober', 'november', 'detsember'],
    glyphs: 'ABDEGHIJKLMNOPRSTUVÕÄÖÜŠŽ0123456789/·—'
  }
};
const DICT = { ru: RU, et: ET };
const LANGS = ['ru', 'et'];
const pad = n => String(n).padStart(2, '0');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* Intl с эстонской локалью — для дат и денег в ET; без Intl — свои таблицы. */
let etLong = null, etMoney = null;
try { etLong = new Intl.DateTimeFormat('et-EE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { etLong = null; }
try { etMoney = new Intl.NumberFormat('et-EE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0 }); } catch (e) { etMoney = null; }

const root = document.documentElement;
const listeners = [];
const norm = l => (LANGS.includes(l) ? l : 'et');

const I18N = {
  langs: LANGS,
  get lang() { return norm(root.lang); },
  t(k) { const d = DICT[this.lang]; return k in d ? d[k] : (k in RU ? RU[k] : k); },
  cal() { return CAL[this.lang]; },
  services() { return SERVICES[this.lang]; },
  hours() { return HOURS[this.lang]; },
  /* «от 19 €» / «alates 19 €» */
  price(n, from) {
    if (this.lang === 'et') {
      let v = n + ' €';
      try { if (etMoney) v = etMoney.format(n).replace(/ /g, ' '); } catch (e) { /* свой формат */ }
      return (from ? 'alates ' : '') + v;
    }
    return (from ? 'от ' : '') + n + ' €';
  },
  /* «Вторник, 12 ноября 2026» / «Teisipäev, 12. november 2026» */
  longDate(d) {
    if (this.lang === 'et') {
      try { if (etLong) return cap(etLong.format(d)); } catch (e) { /* свои таблицы */ }
      const c = CAL.et; return cap(`${c.dowLong[d.getDay()]}, ${d.getDate()}. ${c.monLong[d.getMonth()]} ${d.getFullYear()}`);
    }
    const c = CAL.ru; return cap(`${c.dowLong[d.getDay()]}, ${d.getDate()} ${c.monLong[d.getMonth()]} ${d.getFullYear()}`);
  },
  /* «Вт 12.11 · с 11:00» / «T 12.11 · alates 11:00» */
  slot(d, time) { return `${this.cal().dow[d.getDay()]} ${pad(d.getDate())}.${pad(d.getMonth() + 1)} · ${this.t('from')} ${time}`; },

  /* Статичный текст страницы — по атрибутам data-t*. */
  apply(scope) {
    const r = scope || document;
    const each = (a, fn) => r.querySelectorAll('[' + a + ']').forEach(el => fn(el, this.t(el.getAttribute(a))));
    each('data-t', (el, v) => { el.textContent = v; });
    each('data-t-html', (el, v) => { el.innerHTML = v; });
    each('data-t-aria', (el, v) => { el.setAttribute('aria-label', v); });
    each('data-t-label', (el, v) => { el.dataset.label = v; });
    each('data-t-name', (el, v) => { el.dataset.name = v; });
    this.head();
    this.mark();
  },
  head() {
    const m = document.querySelector('meta[name="description"]');
    if (m) m.setAttribute('content', this.t('meta.description'));
  },
  mark() {
    document.querySelectorAll('[data-lang]').forEach(a => {
      const on = a.dataset.lang === this.lang;
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  },
  /* Смена языка на месте, без перезагрузки: адрес помнит выбор. */
  set(lang) {
    lang = norm(lang);
    try {
      const u = new URL(location.href);
      u.searchParams.set('lang', lang);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) { /* адрес не меняется — язык всё равно сменится */ }
    if (lang === this.lang) { this.mark(); return; }
    root.lang = lang;
    this.apply();
    listeners.forEach(fn => { try { fn(lang); } catch (err) { console.warn('[nv] i18n', err); } });
  },
  onChange(fn) { listeners.push(fn); }
};

/* meta description — сразу, пока <head> ещё читается */
I18N.head();

document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('[data-lang]');
  if (!a) return;
  e.preventDefault();
  I18N.set(a.dataset.lang);
});

window.NV_I18N = I18N;
})();
