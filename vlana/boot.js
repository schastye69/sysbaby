/* Язык страницы — до первой отрисовки. ?lang=ru|et в адресе — выбор гостя;
   без него — эстонский (основатель 01.12.2026: «эстонский язык по умолчанию»). */
(function () {
  var d = document.documentElement, l = 'et';
  d.classList.add('js');
  try {
    var m = /[?&]lang=(ru|et)\b/i.exec(location.search);
    if (m) l = m[1].toLowerCase();
  } catch (e) { l = 'et'; }
  d.lang = l;
})();
