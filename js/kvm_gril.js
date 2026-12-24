/* 1.41.0: подбор решёток — дымоприёмные устройства (ДПУ) и клапаны компенсирующей подачи (ДП) на 1 систему; 1, 2, 3 системы.
   СП 7.13130 (ред. Изм. № 3): прил. Е (Е.1, Е.2), п. 7.8 (низ ДПУ не ниже верха дверей выходов; 45 / 30 / 20 м коридора на 1 ДПУ), п. 7.9 (≤ 500 м² на 1 ДПУ),
   п. 7.17 ж) (1,5 м по вертикали до подачи; 1,0 м при скорости ≤ 3 м/с), п. 7.14 и) (подача в нижнюю часть). МР ВНИИПО п. 5.1.1 — скорость ≤ 11 м/с.
   Подбор — по 10 м/с (запас), проверка — по 11 м/с. ζ решёток 2,0 и врезки 0,75 — принято в запас, уточняется по паспорту. */
var GR_V = 11, GR_VP = 10, GR_ZB = 0.75, GR_LB = 0.02;
function grDef(on) { return { on: on !== false, shape: 45, n: 0, fix: false, maxW: 900, maxB: 300, kf: 0.8, z: 2, brL: 0, brH: 400, pdW: 500, pdH: 500, pdN: 0 }; }
function grMM(x) { return dpuFmt(Math.round(x * 1000), 0); }
function grHall(p) { return +p.variant !== 0; }
function grTop(p) { return grHall(p) ? p.dExitH : p.dH; }
function grCheck(a, b, V1, p, o, vlim) { /* a, b — м; установка вертикальная под потолком, γ = 0,5 */
  var g = { a: a, b: b, D: smkDe(a, b), A: a * b }, H = grHall(p) ? p.H : p.cH, e = 1e-9;
  g.low = H - b; g.d = g.low - p.hNz; g.Vmax = 4.16 * 0.5 * Math.pow(Math.max(g.d, 0), 2.5) * Math.sqrt(Math.max(o.Tsm - o.Tr, 0) / o.Tr);
  g.vf = V1 / g.A; g.vl = V1 / (g.A * p.gr.kf);
  g.okLow = g.low >= grTop(p) - e; g.ok2D = g.d >= 2 * g.D - e; g.okV = V1 <= g.Vmax + e; g.okv = g.vl <= vlim + e; g.okA = Math.max(a, b) / Math.min(a, b) <= 4 + e;
  g.ok = g.okLow && g.ok2D && g.okV && g.okv && g.okA; return g;
}
function grBranch(p, o, g, Vs, n) { /* раздача между ближним и дальним ДПУ по сопротивлениям путей, без регулирующих устройств */
  var q = p.gr, L = +q.brL, ro = 353 / o.Tsm, best = null, big = null, ev = function (a, b) {
    var F = a * b, zx = GR_ZB + GR_LB * L / smkDe(a, b), k1 = q.z / (g.A * g.A), k2 = k1 + zx * (n - 1) * (n - 1) / (F * F), r = Math.sqrt(k2 / k1), V2 = Vs / (n - 1 + r), V1 = V2 * r;
    return { a: a, b: b, L: L, zx: zx, V1: V1, V2: V2, share: V1 / Vs, vd: V2 * (n - 1) / F, dP: k1 * ro * V1 * V1 / 2 };
  };
  for (var w = 200; w <= 1500; w += 50) for (var h = 150; h <= (+q.brH || 400); h += 50) {
    if (Math.max(w, h) / Math.min(w, h) > 4) continue;
    var e = ev(w / 1000, h / 1000); big = !big || e.a * e.b > big.a * big.b ? e : big;
    if (e.V1 <= g.Vmax + 1e-9 && e.vd <= GR_VP + 1e-9 && (!best || w * h < best.a * best.b * 1e6 - 1e-6 || (Math.abs(w * h - best.a * best.b * 1e6) < 1e-6 && e.b > best.b))) best = e;
  }
  var r = best || big; if (r) r.ok = !!best; return r;
}
function grDpu(p, o) {
  var q = p.gr, ro = 353 / o.Tsm, Vs = o.G / ro, ns = o.nsys, hall = grHall(p), r = { Vs: Vs, hall: hall }, n, V1, w, h, g, best, mx;
  r.Nlen = Math.max(1, Math.ceil((hall ? Math.ceil(o.Asm / 500 - 1e-9) : Math.ceil(p.cL / (+q.shape || 45) - 1e-9)) / ns - 1e-9));
  var n0 = Math.round(+q.n) || 0, W = +q.maxW || 900, B = +q.maxB || 300, last = n0 || Math.max(r.Nlen + 12, 12);
  for (n = n0 || r.Nlen; n <= last; n++) {
    V1 = Vs / n; best = null; mx = grCheck(W / 1000, B / 1000, V1, p, o, GR_V);
    if (q.fix) { if (mx.ok) best = mx; }
    else for (w = 200; w <= W; w += 50) for (h = 150; h <= B; h += 50) {
      g = grCheck(w / 1000, h / 1000, V1, p, o, GR_VP);
      if (g.ok && (!best || w * h < best.A * 1e6 - 1e-6 || (Math.abs(w * h - best.A * 1e6) < 1e-6 && g.Vmax > best.Vmax))) best = g;
    }
    if (best) break;
  }
  if (n > last) n = last;
  g = best || mx; r.n = n; r.V1 = Vs / n; r.ok = !!best; r.g = g; r.max = mx; r.Lmin = 0.9 * Math.sqrt(g.Vmax); r.dP = q.z * ro * g.vf * g.vf / 2;
  if (!best) {
    var y = []; if (!g.okV) y.push('расход через 1 ДПУ ' + rfg(r.V1) + ' м³/с больше Vmax = ' + rfg(g.Vmax) + ' м³/с (прил. Е)'); if (!g.okv) y.push('скорость в живом сечении ' + rfg(g.vl, 1) + ' м/с больше 11 (МР п. 5.1.1)');
    if (!g.okLow) y.push('низ ДПУ ' + rfg(g.low) + ' м ниже верха дверей выходов ' + rfg(grTop(p)) + ' м (п. 7.8)'); if (!g.ok2D) y.push('d = ' + rfg(g.d) + ' м меньше 2D = ' + rfg(2 * g.D) + ' м (прил. Е)'); if (!g.okA) y.push('стороны отличаются больше чем в 4 раза');
    o.warn.push('ДПУ до ' + W + '×' + B + ' мм не подобрано (' + n + ' шт. на систему): ' + (y.join('; ') || 'наибольший размер не проходит, меньшие — тоже') + '. Измени наибольший размер, число систем или Hнз.');
  }
  if (n > 1 && +q.brL > 0) { r.br = grBranch(p, o, g, Vs, n); if (r.br) { r.dP = r.br.dP; if (!r.br.ok) o.warn.push('Ответвление к дальнему ДПУ высотой до ' + (q.brH || 400) + ' мм не подобрано: ближнее ДПУ берёт ' + rfg(r.br.share * 100, 0) + ' % расхода.'); } }
  else if (n > 1) o.warn.push('ДПУ на систему — ' + n + ' шт., а длина ответвления к дальнему не задана: сечение ответвления не подобрано.');
  if (!hall && p.cL > 60) o.warn.push('Коридор ' + rfg(p.cL, 1) + ' м длиннее 60 м — расход определяют на каждый участок не длиннее 60 м (СП 7 п. 7.4 а).');
  o.gr = r; o.dPdpu = r.dP;
  p.dpuW = Math.round(g.a * 1000); p.dpuB = Math.round(g.b * 1000); p.dpuH = Math.round(g.low * 1000) / 1000; p.dpuType = 2;
}
function rfg(v, n) { return Number(v).toFixed(n === undefined ? 2 : n).replace('.', ','); }
/* клапаны ДП с решёткой: число и наименьший размер; пишет p.comp.vA, vB, nv, gF — дальше считает compCalc */
function grPd(p, o) {
  var q = p.gr, c = p.comp, V = o.Gac / o.roComp, W = +q.pdW || 500, H = +q.pdH || 500, n0 = Math.round(+q.pdN) || 0, best = null, n, w, h, low = o.gr.g.low;
  for (n = n0 || 1; n <= (n0 || 12) && !best; n++) for (w = 200; w <= W; w += 50) for (h = 200; h <= H; h += 50) {
    var vk = V / n / smkPass(w, h), vg = V / n / (w * h / 1e6), gap = vg <= 3 ? 1 : 1.5, top = Math.min(low - gap, p.hNz);
    if (vk > GR_VP + 1e-9 || 0.1 + Math.min(w, h) / 1000 > top + 1e-9 || Math.max(w, h) / Math.min(w, h) > 4) continue;
    if (!best || w * h < best.w * best.h || (w * h === best.w * best.h && Math.min(w, h) > Math.min(best.w, best.h))) best = { w: w, h: h, n: n, vk: vk, vg: vg, gap: gap, top: top, ok: true };
  }
  if (!best) { n = n0 || 12; best = { w: W, h: H, n: n, vk: V / n / smkPass(W, H), vg: V / n / (W * H / 1e6), ok: false }; best.gap = best.vg <= 3 ? 1 : 1.5; best.top = Math.min(low - best.gap, p.hNz);
    o.warn.push('Клапаны ДП до ' + W + '×' + H + ' мм не подобраны: нужно ≤ 11 м/с, верх решётки не выше ' + rfg(best.top) + ' м (Hнз и ' + rfg(best.gap, 1) + ' м до ДПУ).'); }
  o.gr.pd = best; c.vA = best.w; c.vB = best.h; c.nv = best.n; c.gF = best.w * best.h / 1e6; c.gZ = +q.z || 2;
}
/* ---------- варианты: 1, 2, 3 системы — шахта и клапан этажа подобраны на ≤ 10 м/с ---------- */
function grSizes(F, ar) { var a, b, l = []; for (a = 200; a <= 2000; a += 50) for (b = 200; b <= a; b += 50) if (a / b <= ar && a * b / 1e6 >= F) l.push([a, b]); return l.sort(function (x, y) { return x[0] * x[1] - y[0] * y[1] || y[1] - x[1]; }); }
function grVariants(p) {
  return [1, 2, 3].map(function (k) {
    var q = JSON.parse(JSON.stringify(p)), o, i, v, sh, set = function (a, b, key) { q.segs.forEach(function (s) { s[key[0]] = a; s[key[1]] = b; }); };
    q.nsys = k; q.gr.n = 0; q.gr.pdN = 0; q.adv = null;
    try {
      o = smkCalc(q, true); if (o.err.length) return { n: k, err: o.err.join(' ') };
      var F = o.G * o.Tsm / 353 / GR_VP; v = grSizes(F, 4).filter(function (x) { return smkPass(x[0], x[1]) >= F; })[0]; if (!v) return { n: k, err: 'клапан этажа больше 2000 мм' };
      var z = smkZkl(v[0], v[1]); if (!isFinite(z)) z = 0.53; q.segs.forEach(function (s) { s.vw = v[0]; s.vh = v[1]; s.zkl = z; });
      o = smkCalc(q, true); var l = grSizes(o.GN / o.roN / GR_VP * 0.95, 3);
      for (i = 0; i < l.length && i < 40; i++) { sh = l[i]; set(sh[0] / 1000, sh[1] / 1000, ['vA', 'vB']); set(sh[0] / 1000, sh[1] / 1000, ['hA', 'hB']); o = smkCalc(q, true); if (o.vmax <= GR_VP + 1e-9) break; }
      if (!(o.vmax <= GR_V)) return { n: k, err: 'шахта больше 2000 мм' };
      if (q.comp && q.comp.on) compCalc(q, o);
      return { n: k, o: o, q: q, valve: v, shaft: sh, z: z };
    } catch (e) { return { n: k, err: e.message }; }
  });
}
function grVarTable(vs, btn) {
  return repT(['Систем', 'ДПУ на систему', 'Клапан этажа', 'Шахта ДВ', 'ДВ: L, м³/ч', 'ДВ: P, Па', 'Клапанов ДП на систему', 'ДП: L, м³/ч', 'ДП: P, Па'].concat(btn ? [''] : []), vs.map(function (v) {
    if (v.err) return [v.n, v.err, '—', '—', '—', '—', '—', '—', '—'].concat(btn ? [''] : []);
    var g = v.o.gr, c = v.o.comp, pd = g.pd; return [v.n, g.n + ' × ' + grMM(g.g.a) + '×' + grMM(g.g.b) + (g.ok ? '' : ' — не проходит'), v.valve.join('×'), v.shaft.join('×'), rf(v.o.Lv, 0), rf(v.o.Psv, 0), pd ? pd.n + ' × ' + pd.w + '×' + pd.h + (pd.ok ? '' : ' — не проходит') : '—', c ? rf(c.Lv, 0) : rf(v.o.La, 0), c ? rf(c.Psv, 0) : '—'].concat(btn ? ['<button type="button" class="eibtn" data-grv="' + v.n + '">Принять</button>'] : []);
  }));
}
/* ---------- карточки ---------- */
function grCards(p, o) {
  var r = o.gr, g = r.g, s = o.nsys > 1 ? ' на каждую из ' + o.nsys + ' систем' : '', h = vnC('Решётки дымоудаления (ДПУ)', r.n + ' шт. × ' + grMM(g.a) + '×' + grMM(g.b) + ' мм', (s ? 'Это ' + s.trim() + '. ' : '') + 'Через 1 ДПУ ' + rf(r.V1 * 3600, 0) + ' м³/ч при наибольших ' + rf(g.Vmax * 3600, 0) + ' (прил. Е); в живом сечении ' + rf(g.vl, 1) + ' м/с. Низ ' + rf(g.low) + ' м от пола; между ДПУ не меньше ' + rf(r.Lmin) + ' м.', r.ok ? 'final' : 'warn');
  if (r.br) h += vnC('Ответвление к дальнему ДПУ', grMM(r.br.a) + '×' + grMM(r.br.b) + ' мм', 'Длина ' + rf(r.br.L, 1) + ' м, без диафрагмы: ближнее ДПУ берёт ' + rf(r.br.share * 100, 0) + ' % расхода, в ответвлении ' + rf(r.br.vd, 1) + ' м/с.', r.br.ok ? '' : 'warn');
  if (r.pd) h += vnC('Решётки компенсации (ДП)', r.pd.n + ' шт. × ' + r.pd.w + '×' + r.pd.h + ' мм', 'На этаж' + s + '. В клапане ' + rf(r.pd.vk, 1) + ' м/с, в решётке ' + rf(r.pd.vg, 1) + ' м/с. Верх решётки не выше ' + rf(r.pd.top) + ' м, до ДПУ по вертикали не меньше ' + rf(r.pd.gap, 1) + ' м.', r.pd.ok ? 'final' : 'warn');
  if (o.comp && o.comp.reg > 0) h += vnC('Регулирующий клапан на ДП', rf(o.comp.reg, 0) + ' Па', 'Чтобы давления ДВ и ДП отличались не больше чем на 30 % (СП 60 п. 9.8). В давление вентилятора ДП уже включён.');
  return h;
}
/* ---------- отчёт ---------- */
function grRep(p, o, n) {
  var r = o.gr, g = r.g, q = p.gr, ro = 353 / o.Tsm, yes = function (x) { return x ? 'выполнено' : 'НЕ выполнено'; }, h = repSec(n, 'Подбор решёток (на одну систему)');
  h += '<p class="rep-p">ДПУ — решётка с сеткой, установка вертикальная под потолком, γ = 0,5. ' + (q.fix ? 'Размер задан.' : 'Принят наименьший размер, проходящий по всем условиям, не больше ' + rf(+q.maxW, 0) + ' × ' + rf(+q.maxB, 0) + ' мм; при подборе скорость в живом сечении не больше 10 м/с — запас к пределу 11 м/с (МР п. 5.1.1).') + '</p>';
  h += (r.hall ? repF('1. Число ДПУ по площади (СП 7 п. 7.9)', 'N<sub>1</sub> = A/500' + (o.nsys > 1 ? ' / число систем' : ''), rf(o.Asm, 1) + ' / 500' + (o.nsys > 1 ? ' / ' + o.nsys : ''), 'не менее ' + r.Nlen + ' шт.') :
    repF('1. Число ДПУ по длине коридора (СП 7 п. 7.8)', 'N<sub>1</sub> = l<sub>c</sub>/' + q.shape + ' м' + (o.nsys > 1 ? ' / число систем' : ''), rf(p.cL, 1) + ' / ' + q.shape + (o.nsys > 1 ? ' / ' + o.nsys : '') + ' (' + ({ 45: 'прямолинейный', 30: 'угловой', 20: 'кольцевой' })[q.shape] + ')', 'не менее ' + r.Nlen + ' шт.')) +
    repF('2. Расход через 1 ДПУ', 'V<sub>1</sub> = V<sub>sm</sub>/N', rf(r.Vs, 3) + ' / ' + r.n, rf(r.V1, 3) + ' м³/с') +
    repF('3. Принято ДПУ', r.n + ' шт. × ' + grMM(g.a) + ' × ' + grMM(g.b) + ' мм; низ = ' + rf(r.hall ? p.H : p.cH) + ' − ' + rf(g.b) + ' = ' + rf(g.low) + ' м ≥ верх дверей выходов ' + rf(grTop(p)) + ' м', '', yes(g.okLow)) +
    repF('4. Заглубление в дымовой слой', 'd = ' + rf(g.low) + ' − ' + rf(p.hNz) + ' = ' + rf(g.d) + ' м ≥ 2D<sub>э</sub> = ' + rf(2 * g.D) + ' м', '', yes(g.ok2D)) +
    repF('5. Наибольший расход через 1 ДПУ (Е.1)', 'V<sub>1max</sub> = 4,16·γ·d<sup>5/2</sup>·[(T<sub>sm</sub> − T<sub>r</sub>)/T<sub>r</sub>]<sup>1/2</sup>', rf(g.Vmax, 3) + ' м³/с ≥ ' + rf(r.V1, 3), yes(g.okV)) +
    repF('6. Скорость в живом сечении', 'v = V<sub>1</sub>/(a·b·k<sub>f</sub>)', rf(r.V1, 3) + ' / (' + rf(g.A, 3) + ' · ' + rf(+q.kf) + ') = ' + rf(g.vl, 1) + ' м/с ≤ 11 м/с', yes(g.okv)) +
    repF('7. Наименьшее расстояние между ДПУ (Е.2)', 'L<sub>min</sub> = 0,9·V<sub>1max</sub><sup>1/2</sup>', '', rf(r.Lmin) + ' м');
  if (r.br) h += repF('8. Ответвление к дальнему ДПУ', grMM(r.br.a) + ' × ' + grMM(r.br.b) + ' мм, длина ' + rf(r.br.L, 1) + ' м; расход делится по сопротивлениям путей, без регулирующих устройств', 'ближнее ДПУ ' + rf(r.br.V1, 3) + ' м³/с (' + rf(r.br.share * 100, 0) + ' %) при V<sub>1max</sub> ' + rf(g.Vmax, 3) + '; скорость в ответвлении ' + rf(r.br.vd, 1) + ' м/с', yes(r.br.ok));
  h += repF('Сопротивление узла ДПУ', 'ΔP<sub>ДПУ</sub> = ζ·ρ<sub>sm</sub>·v²/2, ζ = ' + rf(+q.z, 1) + (r.br ? ' (по ближнему ДПУ)' : ''), 'ζ принят в запас, уточняется по паспорту', rf(r.dP, 1) + ' Па — включено в давление сети');
  if (r.pd) h += repF('Клапаны компенсации с решёткой', r.pd.n + ' шт. × ' + r.pd.w + ' × ' + r.pd.h + ' мм на этаже; проходное сечение (a − 50)·(b − 50) = ' + rf(smkPass(r.pd.w, r.pd.h), 4) + ' м²', 'скорость в клапане ' + rf(r.pd.vk, 1) + ' м/с ≤ 11 м/с; в решётке ' + rf(r.pd.vg, 1) + ' м/с', yes(r.pd.vk <= 11)) +
    repF('Размещение решётки ДП', 'верх ≤ min(низ ДПУ − ' + rf(r.pd.gap, 1) + '; H<sub>нз</sub>) = ' + rf(r.pd.top) + ' м (СП 7 п. 7.17 ж, 7.14 и)', 'низ решётки 0,10 м, верх ' + rf(0.1 + Math.min(r.pd.w, r.pd.h) / 1000) + ' м' + (0.1 + r.pd.h / 1000 <= r.pd.top + 1e-9 ? '' : ' (меньшей стороной вверх)'), yes(r.pd.ok));
  if (o.grVars) h += '<h3 class="rep-h">Сравнение: 1, 2 и 3 системы</h3><p class="rep-p">Для каждого варианта сечения ДВ подобраны на скорость не больше 10 м/с; ζ клапана без данных в справочнике принят 0,53. Сеть ДП — по заданным участкам.</p>' + grVarTable(o.grVars);
  return h;
}
function grVarHtml(o) { return o.grVars ? '<details class="issue" open><summary>Сравнение: 1, 2 и 3 системы</summary><div class="kvgv">' + grVarTable(o.grVars, true) + '</div></details>' : ''; }
var GR_F = ['Подбор решёток', [['gr.on', 'Число и размер решёток', [[true, 'подобрать'], [false, 'задам ДПУ сам']]], ['nsys', 'Систем дымоудаления на помещение или коридор', [[1, '1'], [2, '2'], [3, '3'], [4, '4']]],
  ['gr.shape', 'Форма коридора', [[45, 'прямолинейный — 45 м на 1 ДПУ'], [30, 'угловой — 30 м'], [20, 'кольцевой — 20 м']]], ['gr.fix', 'Размер ДПУ', [[false, 'наименьший, не больше заданного'], [true, 'ровно заданный']]],
  ['gr.maxW', 'ДПУ: ширина, мм'], ['gr.maxB', 'ДПУ: высота, мм'], ['gr.n', 'ДПУ на систему, шт. (0 — подобрать)'], ['gr.kf', 'Живое сечение решётки, доля'], ['gr.z', 'ζ решётки', '', 'по паспорту; 2,0 — в запас'],
  ['gr.brL', 'Ответвление к дальнему ДПУ: длина, м', '', '0 — нет'], ['gr.brH', 'Ответвление: наибольшая высота, мм'], ['gr.pdW', 'Клапан ДП: ширина не больше, мм'], ['gr.pdH', 'Клапан ДП: высота не больше, мм'], ['gr.pdN', 'Клапанов ДП на этаж, шт. (0 — подобрать)']]];
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-grv]'); if (!b || !KV.o || !KV.o.grVars) return;
  var v = KV.o.grVars[+b.dataset.grv - 1]; if (!v || v.err) return;
  var p = KV.p; p.nsys = v.n; p.gr.n = 0; p.gr.pdN = 0; p.segs = v.q.segs;
  if (p.typ) { p.typ.vw = v.valve[0]; p.typ.vh = v.valve[1]; p.typ.zkl = v.z; p.typ.vA = p.typ.hA = v.shaft[0] / 1000; p.typ.vB = p.typ.hB = v.shaft[1] / 1000; }
  $('#kv-form').innerHTML = kvForm(); if (window.hintsAttach) hintsAttach(); kvCalc();
});
