/* 1.40.0: подпор в лестничную клетку Н2, разделённую рассечкой на 2 зоны. Ядро зоны — supStair (kvm_sup.js).
   МР ВНИИПО п. 4.1.1: нижняя зона — (23)–(32) или (33), (34); вышележащая — «в аналогичной последовательности без учёта выброса
   воздуха через наружный выход нижнего этажа этой зоны». Вентилятор (93), (94): hs — высота зоны, h0s — до верхней части зоны.
   СП 7.13130 п. 7.16 (ред. Изм. № 3): воздух — только в зону, сообщающуюся с коридором (помещением) с очагом пожара; исключение —
   клетки, где зоны имеют выходы в многосветные пространства (здесь — подача в обе зоны сразу).
   Второй способ — распределённая подача без рассечки (way = 'dist'): СП 7 п. 7.16 и МР п. 4.1.1 её допускают, но порядка расчёта не дают.
   Принято: последовательность (26)–(32) снизу вверх; ниже нижней точки по маршам идёт весь расход, выше — за вычетом нижней подачи.
   Нижняя подача — разность Gsa − Gsm/q (наружный выход минус дверь этажа пожара), точка — самый верхний этаж, при котором перепад ВЕЗДЕ ≤ 150 Па
   (схема деления — практика проектировщиков, форум АВОК, тема 129008). Если разности мало, нижняя подача увеличивается до наименьшей
   достаточной. Совет форума «самый верхний этаж, где Pлк < 150» без этой проверки у высоких зданий даёт превышение выше точки. */
function st2Def() {
  var p = kvDefStair();
  p.kind = 'stair2'; p.name = 'Лестничная клетка Н2, 2 зоны'; p.system = 'ПД1'; p.systemUp = 'ПД2'; p.N = 35; p.K = 0; p.way = 'cut'; p.sys = 'two'; p.light = false; p.mF = 0; p.Gn = 0; p.h0 = 0; p.h0up = 0;
  p.duct = { a: 1000, b: 700, rect: true, len: 45, eps: 0.1, xi: 3 }; p.ductUp = { a: 1000, b: 800, rect: true, len: 6, eps: 0.1, xi: 2 };
  return p;
}
function st2Clone(p, x) { var q = {}, k; for (k in p) q[k] = p[k]; q.kind = 'stair'; q.part = 'og'; for (k in x) q[k] = x[k]; return q; }
/* исходные данные зоны: нижняя — этажи 1…K, верхняя — K+1…N (zs — нижний этаж зоны) */
function st2Zone(p, K, up, Gfan) {
  return supStair(st2Clone(p, up ? { zs: K + 1, h0: p.h0up, net: p.netUp, duct: p.ductUp || p.duct, Gfan: Gfan } : { N: K, Gfan: Gfan }));
}
function st2Calc(p) {
  var o = { err: [], warn: [], p: p }, N = Math.round(p.N), K = Math.round(p.K) || 0, k, a, b, m;
  if (!(N >= 5 && N <= 200)) { o.err.push('Для 2 зон задай от 5 до 200 надземных этажей.'); return o; }
  if (K && (K < 2 || K > N - 2)) { o.err.push('Рассечка — над этажом от 2 до ' + (N - 2) + ' (в каждой зоне не меньше 2 этажей) или 0 — подобрать.'); return o; }
  p = o.p = st2Clone(p, { N: N });
  if (p.way === 'dist') return st2Dist(p, o, N);
  /* перебор: где допустима рассечка и где перепады меньше всего */
  var best = 0, bm = Infinity, okK = [];
  for (k = 2; k <= N - 2; k++) {
    a = st2Zone(p, k, false); b = st2Zone(p, k, true); m = Math.max(a.dpmax, b.dpmax);
    if (m <= 150) okK.push(k);
    if (m < bm) { bm = m; best = k; }
  }
  o.auto = !K; o.K = K = K || best; o.okK = okK;
  o.one = supStair(st2Clone(p, {})); o.dpOne = o.one.dpmax;
  a = st2Zone(p, K, false); b = st2Zone(p, K, true);
  o.single = p.sys === 'one'; o.both = !!p.light;
  if (o.single && o.both) { m = a.Gs + b.Gs; a = st2Zone(p, K, false, m); b = st2Zone(p, K, true, m); }
  o.low = a; o.up = b; o.rows = a.rows.concat(b.rows); o.roa = a.roa; o.ros = a.ros; o.ror = a.ror;
  o.err = o.err.concat(a.err.map(function (x) { return 'Нижняя зона: ' + x; }), b.err.map(function (x) { return 'Верхняя зона: ' + x; }));
  o.Lv = o.single && o.both ? a.Lv + b.Lv : Math.max(a.Lv, b.Lv); o.Psv = Math.max(a.Psv, b.Psv); o.PsvW = Math.max(a.PsvW, b.PsvW);
  o.dpmax = Math.max(a.dpmax, b.dpmax);
  if (o.dpOne <= 150) o.warn.push('Без рассечки перепад на дверях до ' + rf(o.dpOne, 0) + ' Па — не больше 150 Па: по этому условию делить клетку не требуется.');
  if (o.dpmax > 150) o.warn.push('Перепад в ' + (a.dpmax > 150 && b.dpmax > 150 ? 'обеих зонах' : a.dpmax > 150 ? 'нижней зоне' : 'верхней зоне') + ' до ' + rf(o.dpmax, 0) + ' Па — больше 150 Па. ' + (okK.length ? 'Рассечка допустима над этажами ' + kmsRange(okK) + '.' : '2 зон не хватает: нужны 3 зоны или распределённая подача (СП 7 п. 7.16).'));
  if (p.floorTamb) o.warn.push('Поэтажные выходы через тамбур-шлюзы: расход открытой двери (25) исключён (МР п. 4.1.2). В верхней зоне остаются только утечки через закрытые двери и окна; тамбур-шлюзы — своей системой.');
  if (o.single) o.warn.push(o.both ? 'Одна система на обе зоны сразу: потери каждой трассы посчитаны на суммарный расход — в запас.' : 'Одна система: вентилятор должен обеспечить оба режима; утечка через закрытый клапан неработающей зоны не учтена — прибавь по паспорту клапана.');
  return o;
}
/* ---------- способ 2: одна клетка без рассечки, подача в 2 точки одновременно ---------- */
function st2Dist(p, o, N) {
  var one = supStair(st2Clone(p, {})), first = one.rows[0].i, lim = 0, d0 = Math.max(one.Gsa - one.GsF, 0), m = Math.round(p.mF) || 0, Gn = p.Gn > 0 ? +p.Gn : 0, r, k;
  var run = function (mm, g, Gf) { return supStair(st2Clone(p, { mid: { m: mm, G: g }, h0: p.h0up, net: p.netUp, duct: p.ductUp || p.duct, Gfan: Gf })); };
  o.dist = true; o.both = true; o.single = p.sys === 'one'; o.one = one; o.dpOne = one.dpmax; o.d0 = d0; o.okK = [];
  if (m && (m <= first || m >= N)) { o.err.push('Нижняя точка подачи — на этаже от ' + (first + 1) + ' до ' + (N - 1) + ' или 0 — подобрать.'); return o; }
  one.rows.forEach(function (x) { if (x.i > first && x.i < N && x.dPd <= 150) lim = x.i; });
  if (one.dpmax <= 150) lim = Math.max(first + 1, Math.round(N / 2)); /* превышения нет — точка посередине, с предупреждением */
  if (!lim) lim = first + 1;
  o.lim = lim; o.auto = !m; o.autoG = !Gn;
  /* наименьшая нижняя подача на этаже mm, при которой перепад нигде не больше 150 Па (NaN — не получается) */
  var minG = function (mm) {
    var q = run(mm, 0), x = 0, y = q.Gm * 0.98, c, j; if (q.dpmax <= 150) return 0; if (run(mm, y).dpmax > 150) return NaN;
    for (j = 0; j < 16; j++) { c = (x + y) / 2; if (run(mm, c).dpmax > 150) x = c; else y = c; } return y;
  };
  if (Gn) { if (!m) { m = first + 1; for (k = lim; k > first; k--) { r = run(k, Gn); if (!r.err.length && r.dpmax <= 150) { m = k; break; } } } }
  else {
    /* разность расходов d0 — если с ней проходит; иначе самый верхний этаж, где подача близка к наименьшей из возможных */
    var from = m || lim, to = m || first + 1, all = [], gm = Infinity;
    if (d0 > 0) for (k = from; k >= to; k--) if (run(k, d0).dpmax <= 150) { m = k; Gn = d0; break; }
    if (!Gn) {
      for (k = from; k >= to; k--) { var x = minG(k); if (isFinite(x)) { all.push([k, x]); gm = Math.min(gm, x); } }
      for (k = 0; k < all.length; k++) if (all[k][1] <= gm * 1.15) { m = all[k][0]; Gn = Math.max(all[k][1], d0); break; }
      if (!Gn) { m = m || to; r = run(m, 0); Gn = r.dpmax > 150 ? r.Gm * 0.9 : one.Gs0 / 2; }
    }
  }
  r = run(m, Gn);
  if (r.err.length && r.Gm < Gn) { o.err.push('Нижняя подача ' + rf(Gn, 2) + ' кг/с больше расхода в клетке на ' + m + '-м этаже (' + rf(r.Gm, 2) + ' кг/с).'); return o; }
  if (o.single) r = run(m, Gn, r.Gs + Gn);
  var hm = m <= 1 ? 0 : p.h1 + (m - 2) * p.hf, w = { err: [] }, d = supNet(o.single ? r.Gs + Gn : Gn, r.roa, r.ta, p, w), g = SUP_G;
  var low = { Gs: Gn, Lv: 3600 * Gn / r.roa, Ps: r.Pm, hsN: hm, duct: d, net: w.net, dpmax: r.dpmax, err: w.err };
  low.PsvW = r.Pm + g * hm * (r.roa - r.ros) + g * p.h0 * (r.roa - r.ror) + d.P; low.Psv = 1.2 * low.PsvW / r.roa;
  o.K = m; o.low = low; o.up = r; o.rows = r.rows; o.roa = r.roa; o.ros = r.ros; o.ror = r.ror; o.dpmax = r.dpmax; o.Gsum = r.Gs + Gn;
  o.err = o.err.concat(r.err, w.err); o.Lv = o.single ? low.Lv + r.Lv : Math.max(low.Lv, r.Lv); o.Psv = Math.max(low.Psv, r.Psv); o.PsvW = Math.max(low.PsvW, r.PsvW);
  if (o.dpOne <= 150) o.warn.push('При подаче только сверху перепад до ' + rf(o.dpOne, 0) + ' Па — не больше 150 Па: вторая точка подачи по этому условию не требуется.');
  if (o.dpmax > 150) o.warn.push('Перепад до ' + rf(o.dpmax, 0) + ' Па — больше 150 Па: ' + (o.auto && o.autoG ? '2 точек подачи не хватает — нужна рассечка.' : 'опусти нижнюю точку, увеличь нижнюю подачу или раздели клетку рассечкой.'));
  if (r.Gs - r.leakUp < r.GsF - 1e-6) o.warn.push('Сверху, без утечек верхних этажей, остаётся ' + rf(r.Gs - r.leakUp, 2) + ' кг/с — меньше расхода открытой двери этажа пожара ' + rf(r.GsF, 2) + ' кг/с: при пожаре вверху недостающий воздух пойдёт снизу по маршам. Проверь этот режим или сделай рассечку.');
  if (p.floorTamb) o.warn.push('Поэтажные выходы через тамбур-шлюзы: расход открытой двери (25) исключён (МР п. 4.1.2).');
  o.tip = [(o.warn[o.warn.length] = 'СП 7.13130 п. 7.16 и МР п. 4.1.1 допускают распределённую подачу, но порядка её расчёта не дают: расход разделён по принятой в практике схеме. Согласуй способ с экспертизой до выпуска проекта. Рассечка — вариант с прописанным в МР порядком.')];
  if (o.single) o.warn.push('Одна система на обе точки: потери каждой трассы посчитаны на суммарный расход — в запас; расходы по точкам выставляются при наладке.');
  return o;
}
function st2Fl(o, up) { return up ? (o.K + 1) + '–' + Math.round(o.p.N) : '1–' + o.K; }
function st2When(o, up) { return o.both ? 'на любом этаже 1–' + Math.round(o.p.N) : 'на этажах ' + st2Fl(o, up); }
function st2G(p, z, up) { /* из чего складывается расход зоны */
  var open = 'дверь этажа пожара ' + rf(z.GsF, 2) + ' кг/с';
  return (up ? open + ' (наружного выхода в зоне нет)' : 'большее из 2: ' + open + ' или наружный выход ' + rf(z.Gsa, 2) + ' кг/с → ' + rf(z.Gs0, 2) + ' кг/с') + '; утечки через закрытые двери' + (p.windows ? ' и окна' : '') + ' ' + rf(z.Gs - z.Gs0, 2) + ' кг/с; всего ' + rf(z.Gs, 2) + ' кг/с';
}
/* ---------- карточки результата ---------- */
function st2DistCards(p, o) {
  var h = vnC('Вверх клетки', rf(o.up.Lv, 0) + ' м³/ч', 'Работает при пожаре на любом этаже. ' + rf(o.up.Gs, 2) + ' кг/с: дверь этажа пожара и утечки этажей.', 'final') +
    vnC('В нижнюю часть, на ' + o.K + '-м этаже', rf(o.low.Lv, 0) + ' м³/ч', 'Одновременно с верхней. ' + rf(o.low.Gs, 2) + ' кг/с' + (o.autoG ? (o.low.Gs > o.d0 + 1e-6 ? ': увеличено до перепада 150 Па; разность расходов — ' + rf(o.d0, 2) + ' кг/с.' : ' = наружный выход ' + rf(o.up.Gsa, 2) + ' − дверь этажа пожара ' + rf(o.up.GsF, 2) + '.') : ' — задано.'), 'final');
  if (o.single) h += vnC('Вентилятор ' + esc(p.system || ''), rf(o.Lv, 0) + ' м³/ч · ' + rf(o.Psv, 0) + ' Па', 'Сумма двух точек; давление приведено к 1,2 кг/м³ (94).', 'final');
  else h += vnC('Вентилятор нижней подачи ' + esc(p.system || ''), rf(o.low.Lv, 0) + ' м³/ч · ' + rf(o.low.Psv, 0) + ' Па', 'Давление приведено к 1,2 кг/м³ (94); рабочее ' + rf(o.low.PsvW, 0) + ' Па.', 'final') +
    vnC('Вентилятор верхней подачи ' + esc(p.systemUp || ''), rf(o.up.Lv, 0) + ' м³/ч · ' + rf(o.up.Psv, 0) + ' Па', 'Давление приведено к 1,2 кг/м³ (94); рабочее ' + rf(o.up.PsvW, 0) + ' Па.', 'final');
  return h + vnC('Перепад на дверях', 'до ' + rf(o.dpmax, 0) + ' Па', 'При подаче всего расхода сверху было бы ' + rf(o.dpOne, 0) + ' Па: лишний воздух для открытой наружной двери терял бы давление на всех маршах. Предел — 150 Па.', o.dpmax > 150.05 ? 'warn' : '');
}
function st2Cards(p, o) {
  if (o.dist) return st2DistCards(p, o);
  var h = '', z = function (r, up) {
    return vnC((up ? 'Верхняя' : 'Нижняя') + ' зона, этажи ' + st2Fl(o, up), rf(r.Lv, 0) + ' м³/ч', 'Подаётся при пожаре ' + st2When(o, up) + '. ' + (o.both ? 'Верхняя и нижняя зоны — одновременно.' : 'В ' + (up ? 'нижнюю' : 'верхнюю') + ' зону в это время — 0 м³/ч.') + ' Расход: ' + st2G(p, r, up) + '.', 'final');
  };
  h += z(o.low, false) + z(o.up, true);
  if (o.single) h += vnC('Вентилятор ' + esc(p.system || ''), rf(o.Lv, 0) + ' м³/ч · ' + rf(o.Psv, 0) + ' Па', (o.both ? 'Сумма расходов обеих зон' : 'Большее по 2 режимам: нижняя зона ' + rf(o.low.Lv, 0) + ' м³/ч · ' + rf(o.low.Psv, 0) + ' Па, верхняя ' + rf(o.up.Lv, 0) + ' м³/ч · ' + rf(o.up.Psv, 0) + ' Па') + '; давление приведено к 1,2 кг/м³ (94).', 'final');
  else h += vnC('Вентилятор нижней зоны ' + esc(p.system || ''), rf(o.low.Lv, 0) + ' м³/ч · ' + rf(o.low.Psv, 0) + ' Па', 'Давление приведено к 1,2 кг/м³ (94); рабочее ' + rf(o.low.PsvW, 0) + ' Па.', 'final') +
    vnC('Вентилятор верхней зоны ' + esc(p.systemUp || ''), rf(o.up.Lv, 0) + ' м³/ч · ' + rf(o.up.Psv, 0) + ' Па', 'Давление приведено к 1,2 кг/м³ (94); рабочее ' + rf(o.up.PsvW, 0) + ' Па.', 'final');
  h += vnC('Рассечка', 'над ' + o.K + '-м этажом', (o.auto ? 'Подобрано по наименьшему перепаду. ' : '') + (o.okK.length ? 'Допустимо над этажами ' + kmsRange(o.okK) + '. ' : '') + 'Перепад на дверях: внизу до ' + rf(o.low.dpmax, 0) + ' Па, вверху до ' + rf(o.up.dpmax, 0) + ' Па; без рассечки было бы ' + rf(o.dpOne, 0) + ' Па. Предел — 150 Па.', o.dpmax > 150 ? 'warn' : '');
  if (o.dpOne > 150) { var d = st2Calc(st2Clone(p, { way: 'dist', K: 0, mF: 0, Gn: 0 })); if (isFinite(d.Lv)) h += vnC('Другой способ — без рассечки', rf(d.up.Lv, 0) + ' + ' + rf(d.low.Lv, 0) + ' м³/ч', 'Вверх и на ' + d.K + '-м этаже одновременно; перепад до ' + rf(d.dpmax, 0) + ' Па. Включается полем «Способ».'); }
  return h;
}
/* ---------- отчёт ---------- */
function st2InRows(p, o) {
  return [['Условия', '', [p.windows ? 'окна на каждом этаже' : 'без окон', p.outerExit ? 'обособленный наружный выход' : 'без наружного выхода', p.noFloor1 ? 'с 1-м этажом не сообщается' : 'с 1-м этажом — одинарная дверь', p.floorTamb ? 'поэтажно — через тамбур-шлюзы' : 'поэтажно — одинарные двери'].join('; '), ''],
    ['Подача', '', o.dist ? (o.single ? 'одна система на 2 точки' : '2 системы, работают одновременно') : o.single ? 'одна система через вертикальный коллектор' : 'отдельная система на каждую зону', ''],
    ['Этажей; высота 1-го / вышележащих', 'N', o.p.N + '; ' + rf(p.h1, 2) + ' / ' + rf(p.hf, 2), 'м']].concat(repAirRows(p.air)).concat([['Удаляется дыма с этажа пожара; лестничных клеток', 'Gsm; p', rf(p.Gsm, 2) + '; ' + p.p, 'кг/с'],
    ['Проекция маршей и площадок; КМС клетки', 'Fs; ξs', rf(p.Fs, 1) + '; ' + rf(p.xis, 0), 'м²'],
    ['Наружный выход: дверь, высота, дверей, ξd, ξr', '', rf(p.Fda, 2) + ' м², ' + rf(p.hda, 2) + ' м, ' + p.nd + ', ' + rf(p.xid, 2) + ', ' + rf(p.xir, 2), ''], ['Двери на этажах: площадь, высота', 'Fd, hd', rf(p.Fd, 2) + ' м², ' + rf(p.hd, 2) + ' м', '']]).concat(p.windows ? [['Окно на этаже; воздухопроницаемость', 'Fw', rf(p.Fw, 2) + ' м²; ' + rf(p.winVal, 2), '']] : []).concat([
    ['Избыточное давление', 'P+', rf(p.Pplus, 0), 'Па'], ['Воздухозабор ниже места подачи: нижней / верхней', 'h0s', rf(p.h0, 1) + ' / ' + rf(p.h0up, 1), 'м']]);
}
function st2FanRep(z, h0, o, name) {
  return (z.net ? kmsRep(z.net, 'Сеть от воздухозабора до ' + name) : '') + repF('Подача (93)', 'L<sub>v</sub> = 3600·G<sub>s</sub>/ρ<sub>a</sub>', '3600 · ' + rf(z.Gs, 3) + ' / ' + rf(o.roa, 3), rf(z.Lv, 0) + ' м³/ч') +
    repF('Статическое давление', 'P<sub>раб</sub> = P<sub>s</sub> + g·h<sub>s</sub>·(ρ<sub>a</sub> − ρ<sub>s</sub>) + g·h<sub>0s</sub>·(ρ<sub>a</sub> − ρ<sub>r</sub>) + P<sub>вв</sub>', rf(z.Ps, 2) + ' + 9,81 · ' + rf(z.hsN, 2) + ' · ' + rf(o.roa - o.ros, 3) + ' + 9,81 · ' + rf(h0, 1) + ' · ' + rf(o.roa - o.ror, 3) + ' + ' + rf(z.duct.P, 2), rf(z.PsvW, 0) + ' Па') + repPsv(z, o.roa, 'ρ<sub>a</sub>', '94');
}
function repStair2Dist(p, o) {
  var n = 0, z = o.up, zs = p.noFloor1 ? 2 : 1, h = repHead('Расчёт распределённой подачи воздуха в лестничную клетку (2 точки, без рассечки)', { name: p.name, system: o.single ? p.system : [p.system, p.systemUp].filter(Boolean).join(', ') }, REP_M);
  h += repSum([['Вверх клетки', rf(z.Lv, 0) + ' м³/ч', 'давление ' + rf(z.Psv, 0) + ' Па'], ['В нижнюю часть, на ' + o.K + '-м этаже', rf(o.low.Lv, 0) + ' м³/ч', 'давление ' + rf(o.low.Psv, 0) + ' Па'], ['Всего', rf(z.Lv + o.low.Lv, 0) + ' м³/ч', 'одновременно, при пожаре на любом этаже'], ['Перепад на дверях', 'до ' + rf(o.dpmax, 0) + ' Па', 'при подаче только сверху — до ' + rf(o.dpOne, 0) + ' Па']]);
  h += repSec(++n, 'Обоснование') + '<p class="rep-p">При подаче всего расхода сверху перепад на закрытых дверях достигает ' + rf(o.dpOne, 0) + ' Па при пределе 150 Па (СП 7.13130, п. 7.16). Расход открытой наружной двери проходит сверху вниз все марши, поэтому потери давления складываются с 20 Па внизу. Воздух подан в 2 точки: выше ' + o.K + '-го этажа по маршам идёт меньший расход. При распределённой подаче и перепаде не больше 150 Па рассечка не требуется (СП 7.13130, п. 7.16).</p>' +
    '<p class="rep-p">МР допускают распределённую подачу (п. 4.1.1), но порядка её расчёта не приводят. Здесь применены зависимости (26)–(32) с расходом по участкам клетки: ниже нижней точки — полный, выше — за вычетом нижней подачи.</p>';
  h += repSec(++n, 'Исходные данные') + repIn(st2InRows(p, o));
  h += repSec(++n, 'Расход и давление по этажам');
  h += repF('Плотности', 'ρ = 353/T; t<sub>s</sub> = (t<sub>a</sub> + t<sub>r</sub>)/2', 'ρ<sub>a</sub> = ' + rf(o.roa, 3) + '; ρ<sub>r</sub> = ' + rf(o.ror, 3) + '; ρ<sub>s</sub> = ' + rf(o.ros, 3), 'кг/м³') + repF('Ветровое давление', 'P<sub>w</sub> = 0,25·(K<sub>ww</sub> − K<sub>w0</sub>)·ρ<sub>a</sub>·v<sub>a</sub>²', '', rf(z.Pw, 2) + ' Па') +
    repF('Давление у открытой двери ' + zs + '-го этажа ' + (zs === 2 ? '(23)' : '(33)'), zs === 1 ? 'P<sub>s</sub> = P<sup>+</sup> + P<sub>w</sub> − 0,5·g·h<sub>d</sub>·(ρ<sub>s</sub> − ρ<sub>r</sub>)' : 'P<sub>s</sub> = P<sup>+</sup> + P<sub>w</sub> − g·(h<sub>2</sub> + 0,5h<sub>d</sub>)·(ρ<sub>s</sub> − ρ<sub>r</sub>)', '', rf(z.P1, 2) + ' Па') +
    repF('Расход в открытой двери этажа пожара (25)', 'G<sub>s(F)</sub> = G<sub>sm</sub>/q', rf(p.Gsm, 2) + ' / ' + z.q, rf(z.GsF, 3) + ' кг/с') + repF('Расход через наружный выход ' + (zs === 2 ? '(24)' : '(34)'), 'G<sub>sa</sub>', '', rf(z.Gsa, 3) + ' кг/с → принято большее ' + rf(z.Gs0, 3) + ' кг/с') +
    repF('Нижняя подача на ' + o.K + '-м этаже', o.autoG ? (o.low.Gs > o.d0 + 1e-6 ? 'наименьшая, при которой ΔP<sub>d</sub> ≤ 150 Па' : 'G<sub>н</sub> = G<sub>sa</sub> − G<sub>s(F)</sub>') : 'задана', o.autoG && o.low.Gs <= o.d0 + 1e-6 ? rf(z.Gsa, 3) + ' − ' + rf(z.GsF, 3) : '', rf(o.low.Gs, 3) + ' кг/с') +
    repF('Верхняя подача', 'G<sub>в</sub> = ΣG − G<sub>н</sub>', rf(o.Gsum, 3) + ' − ' + rf(o.low.Gs, 3), rf(z.Gs, 3) + ' кг/с');
  h += repT(['Этаж', 'h, м', 'P<sub>s</sub>, Па', 'ΔP<sub>d</sub>, Па', 'v<sub>s</sub> выше, м/с', 'ΔP<sub>s</sub>, Па', 'ΔG<sub>sd</sub>, кг/с', 'ΔG<sub>sw</sub>, кг/с', 'G<sub>s</sub> ниже, кг/с', 'Подача, кг/с'], z.rows.slice().reverse().map(function (r) {
    return [r.i, rf(r.h, 2), rf(r.P, 2), rf(r.dPd, 2), rf(r.v, 3), rf(r.dPs, 2), rf(r.dG, 4), rf(r.dGw || 0, 4), rf(r.G, 3), r.Gin ? rf(r.Gin, 3) : r.i === o.p.N ? rf(z.Gs, 3) : '—']; }));
  h += repSec(++n, 'Вентилятор нижней подачи') + st2FanRep(o.low, p.h0, o, 'нижней точки подачи') + repSec(++n, 'Вентилятор верхней подачи') + st2FanRep(z, p.h0up, o, 'верха клетки');
  if (o.single) h += repSec(++n, 'Общий вентилятор ' + esc(p.system || '')) + repF('Подача', 'сумма двух точек', '', rf(o.Lv, 0) + ' м³/ч') + repF('Давление', 'большее из 2 трасс', '', rf(o.Psv, 0) + ' Па');
  return repSup('<div class="rep">' + h + repNote(o) + '</div>');
}
function repStair2(p, o) {
  if (o.dist) return repStair2Dist(p, o);
  var n = 0, h = repHead('Расчёт подпора воздуха в лестничную клетку, разделённую на 2 зоны', { name: p.name, system: o.single ? p.system : [p.system, p.systemUp].filter(Boolean).join(', ') }, REP_M);
  h += repSum([['Нижняя зона, этажи ' + st2Fl(o, false), rf(o.low.Lv, 0) + ' м³/ч', 'давление ' + rf(o.low.Psv, 0) + ' Па'], ['Верхняя зона, этажи ' + st2Fl(o, true), rf(o.up.Lv, 0) + ' м³/ч', 'давление ' + rf(o.up.Psv, 0) + ' Па'],
    ['Рассечка', 'над ' + o.K + '-м этажом', 'без неё — до ' + rf(o.dpOne, 0) + ' Па'], ['Перепад на дверях', 'до ' + rf(o.dpmax, 0) + ' Па', o.dpmax > 150 ? 'больше 150 Па' : 'не больше 150 Па']]);
  h += repSec(++n, 'Когда и в какую зону подаётся воздух');
  h += repT(['Пожар', 'Нижняя зона, м³/ч', 'Верхняя зона, м³/ч', 'Работает'], o.both ? [['На любом этаже', rf(o.low.Lv, 0), rf(o.up.Lv, 0), o.single ? esc(p.system || 'система') : esc(p.system || '') + ' и ' + esc(p.systemUp || '')]] :
    [['Этажи ' + st2Fl(o, false), rf(o.low.Lv, 0), '0', esc(p.system || 'система нижней зоны')], ['Этажи ' + st2Fl(o, true), '0', rf(o.up.Lv, 0), esc((o.single ? p.system : p.systemUp) || 'система верхней зоны')]]);
  h += '<p class="rep-p">' + (o.both ? 'Зоны имеют выходы в многосветные пространства — исключение СП 7.13130, п. 7.16: воздух принят в обе зоны одновременно.' : 'СП 7.13130, п. 7.16: воздух подают только в зону, сообщающуюся с коридором (помещением) с очагом пожара.') +
    ' Рассечка — сплошная противопожарная перегородка 1-го типа с обособленными выходами на её уровне через примыкающее помещение или коридор этажа.</p>';
  h += repSec(++n, 'Исходные данные');
  h += repIn(st2InRows(p, o));
  h += repF('Плотности', 'ρ = 353/T; t<sub>s</sub> = (t<sub>a</sub> + t<sub>r</sub>)/2', 'ρ<sub>a</sub> = ' + rf(o.roa, 3) + '; ρ<sub>r</sub> = ' + rf(o.ror, 3) + '; ρ<sub>s</sub> = ' + rf(o.ros, 3), 'кг/м³') +
    repF('Ветровое давление', 'P<sub>w</sub> = 0,25·(K<sub>ww</sub> − K<sub>w0</sub>)·ρ<sub>a</sub>·v<sub>a</sub>²', '', rf(o.low.Pw, 2) + ' Па') + repF('Сопротивление закрытых дверей', p.Sd > 0 ? 'S<sub>d</sub> — по паспорту' : 'S<sub>d</sub> = ' + (p.gasProof ? '60000' : '5300') + '/ρ<sub>s</sub>', '', rf(o.low.Sd, 1) + ' м³/кг');
  [false, true].forEach(function (up) {
    var z = up ? o.up : o.low, q = z.p, zs = up ? o.K + 1 : p.noFloor1 ? 2 : 1;
    h += repSec(++n, (up ? 'Верхняя' : 'Нижняя') + ' зона, этажи ' + st2Fl(o, up));
    h += repF('Давление у открытой двери ' + zs + '-го этажа ' + (up ? '(23), отметка нижнего этажа зоны' : p.noFloor1 ? '(23)' : '(33)'), zs === 1 ? 'P<sub>s</sub> = P<sup>+</sup> + P<sub>w</sub> − 0,5·g·h<sub>d</sub>·(ρ<sub>s</sub> − ρ<sub>r</sub>)' : 'P<sub>s</sub> = P<sup>+</sup> + P<sub>w</sub> − g·(h<sub>' + zs + '</sub> + 0,5h<sub>d</sub>)·(ρ<sub>s</sub> − ρ<sub>r</sub>)', '', rf(z.P1, 2) + ' Па');
    h += p.floorTamb ? '<p class="rep-p">Поэтажные выходы — через тамбур-шлюзы: (25) исключается (МР п. 4.1.2).</p>' : repF('Расход в открытой двери этажа пожара (25)', 'G<sub>s(F)</sub> = G<sub>sm</sub>/q, q = max(p − 1; 1)', rf(p.Gsm, 2) + ' / ' + z.q, rf(z.GsF, 3) + ' кг/с');
    h += up ? '<p class="rep-p">Выброс через наружный выход в верхней зоне не учитывается (МР п. 4.1.1).</p>' :
      repF('Расход через наружный выход ' + (p.noFloor1 ? '(24)' : '(34)'), 'G<sub>sa</sub> = {2ρ<sub>s</sub>·[…] / [(nξ<sub>d</sub> + ξ<sub>r</sub> + 1)/F<sub>da</sub>²' + (p.noFloor1 ? ' + 60z/F<sub>s</sub>², z = ' + rf(p.zUG || 1, 2) : '') + ']}<sup>1/2</sup>', '', rf(z.Gsa, 3) + ' кг/с');
    h += repF('Принято на нижнем этаже зоны' + (up ? '' : ' — большее'), 'G', '', rf(z.Gs0, 3) + ' кг/с');
    h += repT(['Этаж', 'h, м', 'P<sub>s</sub>, Па', 'ΔP<sub>d</sub>, Па', 'v<sub>s</sub>, м/с', 'ΔP<sub>s</sub>, Па', 'ΔG<sub>sd</sub>, кг/с', 'ΔG<sub>sw</sub>, кг/с', 'G<sub>s</sub>, кг/с'], z.rows.slice().reverse().map(function (r) {
      return [r.i, rf(r.h, 2), rf(r.P, 2), rf(r.dPd, 2), rf(r.v, 3), rf(r.dPs, 2), rf(r.dG, 4), rf(r.dGw || 0, 4), rf(r.G, 3)]; }));
    h += st2FanRep(z, q.h0, o, (up ? 'верхней' : 'нижней') + ' зоны');
  });
  if (o.single) h += repSec(++n, 'Вентилятор ' + esc(p.system || '')) + repF('Подача', o.both ? 'сумма расходов зон' : 'большая из 2 режимов', '', rf(o.Lv, 0) + ' м³/ч') + repF('Давление', 'большее из 2 трасс', '', rf(o.Psv, 0) + ' Па');
  return repSup('<div class="rep">' + h + repNote(o) + '</div>');
}
/* ---------- схема: клетка с рассечкой, слева — режимы, справа — числа по этажам ---------- */
function st2Scheme(p, o) {
  if (!o || !isFinite(o.Lv) || !o.rows) return '';
  var N = Math.round(o.p.N), W = 680, H = 960, top = 200, bot = 890, dy = (bot - top) / N, sx = 330, fs = N > 40 ? 7.5 : N > 30 ? 8.5 : N > 20 ? 9.5 : 10.5, cx = [470, 545, 620], h = '', yb = bot - o.K * dy, by = {}, dx = 262;
  o.rows.forEach(function (r) { by[r.i] = r; });
  h += schT(W / 2, 22, o.dist ? 'Подпор в лестничную клетку Н2 — подача вверх и на ' + o.K + '-м этаже' : 'Подпор в лестничную клетку Н2 — 2 зоны с рассечкой над ' + o.K + '-м этажом', { a: 'middle', b: 1, fs: 14 }) + schT(W / 2, 40, 'Условная схема по расчёту; числа — из таблиц расчёта. Не чертёж.', { a: 'middle', fs: 10, c: '#444' });
  h += '<rect x="' + (sx - 40) + '" y="' + yb.toFixed(1) + '" width="80" height="' + (bot - yb).toFixed(1) + '" fill="#cfe3f5"/><rect x="' + (sx - 40) + '" y="' + top + '" width="80" height="' + (yb - top).toFixed(1) + '" fill="#d8efdc"/>';
  for (var k = 0; k <= N; k++) h += '<path d="M290 ' + (bot - k * dy).toFixed(1) + 'H' + (W - 20) + '" stroke="#bbb" stroke-width=".6"/>';
  h += schT(390, top - 8, 'Этаж', { a: 'middle', b: 1, fs: 10.5 }); ['P, Па', 'ΔPдв, Па', 'G, кг/с'].forEach(function (t, j) { h += schT(cx[j], top - 8, t, { a: 'middle', b: 1, fs: 10.5 }); });
  for (k = 1; k <= N; k++) {
    var y = bot - (k - 0.5) * dy, r = by[k];
    h += schT(390, y + 3.5, String(k), { a: 'middle', fs: fs });
    if (r) [schF(r.P, 1), schF(r.dPd, 1), schF(r.G, 3)].forEach(function (v, j) { h += schT(cx[j], y + 3.5, v, { a: 'middle', fs: fs }); });
  }
  h += '<rect x="' + (sx - 40) + '" y="' + top + '" width="80" height="' + (bot - top) + '" fill="none" stroke="#000" stroke-width="1.6"/>' + (o.dist ? '' : '<path d="M' + (sx - 40) + ' ' + yb.toFixed(1) + 'h80" stroke="#c0281c" stroke-width="5"/>');
  /* подача: вверх каждой зоны */
  var ar = function (x, yy) { return '<path d="M' + x + ' ' + yy + 'l-9 -4v8z"/>'; }, yl = o.dist ? yb + dy / 2 : yb + 12;
  if (o.single) h += '<path d="M' + sx + ' ' + top + 'V124" stroke="#000" stroke-width="2"/><path d="M' + sx + ' 170H' + dx + 'V' + yl.toFixed(1) + 'H' + (sx - 41) + '" fill="none" stroke="#000" stroke-width="2"/>' + schValve(sx, 186, true) + schValve(dx, 186, true) + schFan(sx, 108, [esc(p.system || 'ДП') + ': ' + schF(o.Lv, 0) + ' м³/ч', schF(o.Psv, 0) + ' Па']);
  else h += '<path d="M' + sx + ' ' + top + 'V124" stroke="#000" stroke-width="2"/><path d="M' + dx + ' 176V' + yl.toFixed(1) + 'H' + (sx - 41) + '" fill="none" stroke="#000" stroke-width="2"/>' + schFan(dx, 160, [esc(p.system || 'ДП низ') + ': ' + schF(o.low.Lv, 0) + ' м³/ч', schF(o.low.Psv, 0) + ' Па']) + schFan(sx, 108, [esc(p.systemUp || 'ДП верх') + ': ' + schF(o.up.Lv, 0) + ' м³/ч', schF(o.up.Psv, 0) + ' Па']);
  h += ar(sx - 41, yl);
  /* пояснения слева */
  var box = function (yc, up) {
    var z = up ? o.up : o.low, t = o.dist ? [up ? 'ВЕРХНЯЯ ПОДАЧА' : 'НИЖНЯЯ ПОДАЧА, ' + o.K + '-й этаж', 'Пожар на любом этаже:', 'сюда ' + schF(z.Lv, 0) + ' м³/ч (' + schF(z.Gs, 2) + ' кг/с)', 'обе подачи одновременно'].concat(up ? ['ΔP на дверях до ' + schF(o.dpmax, 0) + ' Па'] : []) : [(up ? 'ВЕРХНЯЯ' : 'НИЖНЯЯ') + ' ЗОНА, этажи ' + st2Fl(o, up), 'Пожар ' + st2When(o, up) + ':', 'сюда ' + schF(z.Lv, 0) + ' м³/ч (' + schF(z.Gs, 2) + ' кг/с)', o.both ? 'обе зоны одновременно' : 'в ' + (up ? 'нижнюю' : 'верхнюю') + ' зону — 0', 'ΔP на дверях до ' + schF(z.dpmax, 0) + ' Па'];
    return t.map(function (s, i) { return schT(20, yc - 32 + i * 17, s, { fs: 12, b: i === 0 || i === 2 }); }).join('');
  };
  h += box(Math.max((top + yb) / 2, top + 45), true) + box(Math.min((yb + bot) / 2, bot - 45), false);
  h += schT(sx, bot + 18, 'лестничная клетка', { a: 'middle', fs: 10.5, b: 1 });
  h += schT(20, H - 24, (o.dist ? '' : 'Красная линия — рассечка (противопожарная перегородка 1-го типа). ') + 'P — давление в клетке на уровне этажа, ΔPдв — перепад на закрытых дверях.', { fs: 9.5, c: '#333' });
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="Times New Roman, serif" style="max-width:100%;height:auto"><rect width="100%" height="100%" fill="#fff"/>' + h + '</svg>';
}
/* ---------- форма: поля одной клетки + зоны ---------- */
function st2Form(base) {
  var g = base.map(function (x) { return [x[0], x[1].filter(function (f) { return ['part', 'NUG', 'hUG', 'ugFeed', 'name', 'system', 'Pplus', 'h0', 'lamCol'].indexOf(f[0]) < 0; })]; });
  g[0][1] = [['name', 'Проект', 't'], ['system', 'Система нижней зоны (или общая)', 't'], ['systemUp', 'Система верхней зоны', 't']];
  g.splice(1, 0, ['Две зоны', [['way', 'Способ', [['cut', 'рассечка: 2 отдельные зоны'], ['dist', 'без рассечки: подача вверх и вниз одновременно']]], ['K', 'Рассечка над этажом № (0 — подобрать)'], ['mF', 'Нижняя подача на этаже № (0 — подобрать)'], ['Gn', 'Нижняя подача, кг/с (0 — подобрать)'], ['sys', 'Подача воздуха', [['two', '2 системы'], ['one', 'одна система через вертикальный коллектор']]],
    ['light', 'Выходы зон в многосветные пространства', [[false, 'нет — воздух только в зону с этажом пожара'], [true, 'есть — воздух в обе зоны сразу']]]]]);
  g[g.length - 1][1] = [['Pplus', 'P+ — избыточное давление, Па'], ['h0', 'h0s нижней подачи, м', '', 'насколько воздухозабор ниже места подачи; выше — 0'], ['h0up', 'h0s верхней подачи, м', '', 'насколько воздухозабор ниже места подачи; выше — 0']];
  return g;
}
