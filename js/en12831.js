/* en12831.js — калькулятор помещения по EN 12831-1:2017, раздел 7 (упрощённый метод).
   Формулы 50, 51, 53 — по официальному фрагменту BS EN 12831-1:2017 стр. 48–51 (normsplash, образец BSI).
   ΔU_TB по умолчанию — значения из лекции ЧВУТ (R. Vavřička, 2023), вторичный источник.
   fx для соседнего помещения: (θint − θa)/(θint − θe) — лекция ЧВУТ, слайд 24. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var root = $('encalc'); if (!root) return;
  var tb = $('enrows');
  var EX = [ // пример ЧВУТ, слайды 22–23: стена 54 м², окно 9 м², кровля 36 м²
    ['Наружная стена', 54, 0.20, 'e', ''], ['Окно', 9, 0.80, 'e', ''], ['Кровля', 36, 0.18, 'e', '']];
  function num(v) { v = String(v).replace(',', '.').trim(); return v === '' ? NaN : +v; }
  function f2(x, d) { return isFinite(x) ? x.toFixed(d).replace('.', ',') : '—'; }
  function row(r) {
    r = r || ['', '', '', 'e', ''];
    var tr = document.createElement('tr');
    tr.innerHTML = '<td><input class="en-n" value="' + r[0] + '" placeholder="Стена С"></td>' +
      '<td><input class="en-a" inputmode="decimal" value="' + (r[1] === '' ? '' : String(r[1]).replace('.', ',')) + '"></td>' +
      '<td><input class="en-u" inputmode="decimal" value="' + (r[2] === '' ? '' : String(r[2]).replace('.', ',')) + '"></td>' +
      '<td><select class="en-k"><option value="e">наружу, fx = 1</option><option value="a">соседнее, по tа</option><option value="f">fx вручную</option></select></td>' +
      '<td><input class="en-x" inputmode="decimal" value="' + r[4] + '" placeholder="tа или fx"></td>' +
      '<td class="en-o">—</td><td><button type="button" class="en-del" aria-label="Удалить строку">×</button></td>';
    tr.querySelector('.en-k').value = r[3];
    tb.appendChild(tr);
  }
  function calc() {
    var ti = num($('en-ti').value), te = num($('en-te').value), dU = num($('en-tb').value),
      V = num($('en-v').value), n = num($('en-n').value), hu = num($('en-hu').value);
    if (!isFinite(hu)) hu = 0;
    var dT = ti - te, HT = 0, msg = [];
    [].forEach.call(tb.rows, function (tr) {
      var A = num(tr.querySelector('.en-a').value), U = num(tr.querySelector('.en-u').value),
        k = tr.querySelector('.en-k').value, x = num(tr.querySelector('.en-x').value), fx = 1, o = tr.querySelector('.en-o'), skip = '';
      if (k === 'a') {
        fx = isFinite(x) && dT > 0 ? (ti - x) / dT : NaN;
        if (isFinite(x) && Math.abs(ti - x) <= 4) skip = 'Δt ≤ 4 K — не учитывается (п. 7.3.2)';
      } else if (k === 'f') fx = x;
      if (!isFinite(A) || !isFinite(U)) { o.textContent = '—'; return; }
      if (skip) { o.textContent = skip; return; }
      var dUk = isFinite(dU) ? dU : 0;   // ф. 51: (U_k + ΔU_TB)·fx,k — ко всем учитываемым ограждениям
      var h = A * (U + dUk) * fx;
      if (isFinite(h)) { HT += h; o.textContent = f2(h, 2) + ' Вт/К · fx ' + f2(fx, 2) + ' · ' + f2(h * dT, 0) + ' Вт'; }
      else o.textContent = 'нет fx';
    });
    var FT = HT * dT, FV = V * n * 0.34 * dT, FH = FT + FV + hu;
    $('en-res').innerHTML = isFinite(dT) && dT > 0 ?
      '<b>Φ<sub>T,i</sub> = ' + f2(FT, 0) + ' Вт</b> (H<sub>T</sub> = ' + f2(HT, 2) + ' Вт/К) · ' +
      '<b>Φ<sub>V,i</sub> = ' + (isFinite(FV) ? f2(FV, 0) : '—') + ' Вт</b> · ' +
      '<b>Φ<sub>HL,i</sub> = ' + (isFinite(FH) ? f2(FH, 0) : '—') + ' Вт</b>' +
      (isFinite(FH) && FH > 0 ? '<br>Доли: трансмиссия ' + f2(FT / FH * 100, 0) + ' %, вентиляция ' + f2(FV / FH * 100, 0) + ' %' + (hu ? ', натоп ' + f2(hu / FH * 100, 0) + ' %' : '') : '')
      : 'Задай θ<sub>int</sub> больше θ<sub>e</sub>.';
  }
  root.addEventListener('input', calc); root.addEventListener('change', calc);
  root.addEventListener('click', function (e) {
    if (e.target.classList.contains('en-del')) { e.target.closest('tr').remove(); calc(); }
    if (e.target.id === 'en-add') { row(); calc(); }
    if (e.target.id === 'en-ex') { tb.innerHTML = ''; EX.forEach(row); $('en-tb').value = '0,05'; $('en-v').value = '108'; $('en-n').value = '0,5'; $('en-ti').value = '20'; $('en-te').value = '-15'; $('en-hu').value = ''; calc(); }
  });
  EX.forEach(row); calc();
  window.EN12831 = { calc: calc };
})();
