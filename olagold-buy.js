/* Buy panel inside the hero phone. Sample prices, like every figure in these mockups.
   Amounts are whole numbers (fils and 0.0001 g) in BigInt, never floating point. The live page must
   take the rate, the history and the final amounts from the server. */
(function () {
  var f = document.querySelector('.og-buy')
  if (!f) return
  var $ = function (s) { return f.querySelector(s) }, all = function (s) { return Array.prototype.slice.call(f.querySelectorAll(s)) }
  // Prices in fils per gram, oldest first. The last one is the rate now.
  var DATA = {
    gold: { name: 'gold', aed: ['100', '500', '1,000'], g: ['1', '5', '10'], hist: {
      '1D': [43510, 43535, 43490, 43560, 43605, 43580, 43640, 43615, 43660, 43700],
      '1W': [43080, 43150, 43040, 43290, 43260, 43470, 43400, 43620, 43580, 43700],
      '1M': [42150, 42390, 42280, 42610, 42870, 42740, 43060, 43310, 43180, 43490, 43420, 43700],
      '1Y': [33800, 34650, 35900, 35400, 36850, 37700, 38900, 38450, 40100, 41300, 42150, 43700] } },
    silver: { name: 'silver', aed: ['100', '500', '1,000'], g: ['10', '50', '100'], hist: {
      '1D': [789, 788, 790, 787, 788, 785, 786, 783, 785, 784],
      '1W': [771, 775, 769, 778, 781, 777, 786, 790, 787, 784],
      '1M': [742, 748, 745, 757, 762, 755, 768, 774, 770, 781, 788, 784],
      '1Y': [512, 530, 561, 548, 590, 618, 655, 640, 689, 721, 742, 784] } }
  }
  var SPAN = { '1D': [24, 'today'], '1W': [168, 'this week'], '1M': [720, 'this month'], '1Y': [8760, 'this year'] }
  var MIN = 1000n                                            // AED 10.00
  var metal = 'gold', range = '1W', unit = 'aed', box = $('.og-in input')
  var points = function () { return DATA[metal].hist[range] }, rate = function () { var h = DATA[metal].hist['1D']; return BigInt(h[h.length - 1]) }

  function show(n, places) {                                 // 100000n, 2 -> "1,000.00"
    var s = n.toString().padStart(places + 1, '0'), cut = s.length - places
    return s.slice(0, cut).replace(/\B(?=(\d{3})+$)/g, ',') + '.' + s.slice(cut)
  }
  function clean(v, places) {
    v = v.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632 }).replace(/٫/g, '.').replace(/[^\d.]/g, '')
    var p = v.split('.'), whole = p[0].replace(/^0+(?=\d)/, '').slice(0, 7)
    return p.length > 1 ? (whole || '0') + '.' + p.slice(1).join('').slice(0, places) : whole
  }
  function units(v, places) { var p = clean(v, places).split('.'); return BigInt((p[0] || '0') + (p[1] || '').padEnd(places, '0')) }

  function amounts() {
    var r = rate(), fils, grams
    if (unit === 'aed') { fils = units(box.value, 2); grams = fils * 10000n / r }        // grams round down
    else { grams = units(box.value, 4); fils = (grams * r + 5000n) / 10000n }            // fils round half up
    return { fils: fils, grams: grams }
  }
  function sum() {
    var a = amounts(), low = a.fils < MIN
    $('[data-out]').textContent = unit === 'aed' ? show(a.grams, 4) + '\u00a0g' : 'AED\u00a0' + show(a.fils, 2)
    $('.og-in').classList.toggle('error', low && box.value !== '')
    box.setAttribute('aria-invalid', String(low && box.value !== ''))
    $('.og-now').setAttribute('aria-disabled', String(low))
    $('.og-note').textContent = low ? 'The smallest buy is AED 10.00.' : 'You open a free account first, then pay.'
    all('.og-quick .chip').forEach(function (c) { var on = units(c.dataset.v, 4) === units(box.value, 4); c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)) })
    return !low
  }
  function quick() {
    var q = $('.og-quick'); q.textContent = ''
    DATA[metal][unit].forEach(function (v) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.v = v
      b.textContent = unit === 'aed' ? 'AED\u00a0' + v : v + '\u00a0g'
      b.onclick = function () { box.value = v; setTimeout(sum) }
      q.appendChild(b)
    })
  }
  function xy(i) {
    var p = points(), lo = Math.min.apply(0, p), hi = Math.max.apply(0, p)
    return [i * 240 / (p.length - 1), 50 - (p[i] - lo) * 44 / (hi - lo || 1)]
  }
  function chart() {
    var p = points(), d = p.map(function (_, i) { return (i ? 'L' : 'M') + xy(i).map(function (n) { return n.toFixed(1) }).join(' ') }).join('')
    $('.og-chart .l').setAttribute('d', d); $('.og-chart .a').setAttribute('d', d + 'L240 56L0 56Z')
    var up = p[p.length - 1] >= p[0], bp = BigInt(Math.abs(p[p.length - 1] - p[0])) * 10000n / BigInt(p[0])
    var move = (up ? 'Up ' : 'Down ') + show(bp, 2) + '%'
    $('[data-move]').textContent = move; $('[data-move]').classList.toggle('down', !up)
    $('.og-chart').setAttribute('aria-label', DATA[metal].name + ' price, ' + move.toLowerCase() + ' ' + SPAN[range][1])
    now()
  }
  function now() {
    $('[data-when]').textContent = 'You buy at'; $('[data-set]').textContent = 'Set 10:19'
    $('[data-rate]').textContent = show(rate(), 2) + ' AED/g'; $('.og-chart .c').setAttribute('d', '')
  }
  function scrub(e) {                                        // slide along the line to read an earlier price
    var b = $('.og-chart').getBoundingClientRect(), p = points(), last = p.length - 1
    var i = Math.max(0, Math.min(last, Math.round((e.clientX - b.left) / b.width * last)))
    if (i === last) return now()
    var h = Math.round(SPAN[range][0] * (last - i) / last), days = Math.round(h / 24)
    $('[data-when]').textContent = 'Price then'
    $('[data-set]').textContent = h < 24 ? h + (h === 1 ? ' hour ago' : ' hours ago') : days + (days === 1 ? ' day ago' : ' days ago')
    $('[data-rate]').textContent = show(BigInt(p[i]), 2) + ' AED/g'
    $('.og-chart .c').setAttribute('d', 'M' + xy(i)[0].toFixed(1) + ' 0V56')
  }
  function press(list, on) { list.forEach(function (b) { b.setAttribute('aria-pressed', String(b === on)); if (b.dataset.pick) b.classList.toggle('on', b === on) }) }

  all('[data-pick]').forEach(function (b) { b.onclick = function () { metal = b.dataset.pick; press(all('[data-pick]'), b); $('[data-metal]').textContent = DATA[metal].name; quick(); chart(); sum() } })
  all('[data-range]').forEach(function (b) { b.onclick = function () { range = b.dataset.range; press(all('[data-range]'), b); chart() } })
  $('.og-swap').onclick = function () {
    var a = amounts(); unit = unit === 'aed' ? 'g' : 'aed'
    box.value = unit === 'aed' ? show(a.fils, 2) : show(a.grams, 4)
    $('[data-pre]').hidden = unit !== 'aed'; $('[data-post]').hidden = unit === 'aed'
    $('[data-ask]').textContent = unit === 'aed' ? 'I want to spend' : 'I want to buy'
    $('[data-gives]').textContent = unit === 'aed' ? 'You get' : 'You pay'
    $('.og-swap span').textContent = unit === 'aed' ? 'Enter grams' : 'Enter AED'
    quick(); sum()
  }
  box.oninput = function () { var end = box.selectionStart === box.value.length, at = box.selectionStart, v = clean(box.value, unit === 'aed' ? 2 : 4); if (v !== box.value) { box.value = v; if (!end) box.setSelectionRange(at, at) } sum() }
  box.onfocus = function () { box.value = box.value.replace(/,/g, ''); box.select() }   // a new number replaces the old one
  box.onblur = function () { var p = clean(box.value, unit === 'aed' ? 2 : 4).split('.'); box.value = p[0].replace(/\B(?=(\d{3})+$)/g, ',') + (p[1] ? '.' + p[1] : '') }
  var c = $('.og-chart'); c.onpointermove = scrub; c.onpointerdown = scrub; c.onpointerleave = now; c.onpointercancel = now
  $('.og-now').onclick = function (e) { if (!sum()) { e.preventDefault(); box.focus() } }
  f.onsubmit = function (e) { e.preventDefault(); if (sum()) location.href = $('.og-now').getAttribute('href'); else box.focus() }
  quick(); chart(); sum()
})()
