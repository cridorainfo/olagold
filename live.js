/* Makes the exported mockups behave: shimmer loading, instant feedback, and the home page scroll story.
   Rule shown here: settings, filters and "read" marks change at once and can be undone. Money and metal
   never look done before the server says so. */
(function () {
  var app = document.querySelector('.app'), main = document.querySelector('.content')
  if (!app || !main) return
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  var warm = app.classList.contains('mo-warm'), ar = app.lang === 'ar'
  var t = function (en, a) { return ar ? a : en }
  var slow = false
  try { slow = localStorage.getItem('mock-slow') === '1' } catch (e) { /* storage off */ }

  /* ---- shimmer: covers the exact words and pictures of any page ---- */
  function load(ms) {
    var marks = []
    main.setAttribute('aria-busy', 'true')
    main.querySelectorAll('*').forEach(function (el) {
      if (el.closest('.sk') || el.closest('.coin3d') || el.closest('[hidden]')) return
      var text = Array.prototype.some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.data.trim() })
      if (!text && !/^(IMG|svg)$/i.test(el.tagName)) return
      var box = el.getBoundingClientRect()
      if (!box.width || !box.height) return
      var clip = 'inset(0 round 10px)'
      if (text) {
        var r = document.createRange(); r.selectNodeContents(el); var b = r.getBoundingClientRect()
        clip = 'inset(' + [b.top - box.top + 2, box.right - b.right, box.bottom - b.bottom + 2, b.left - box.left].map(function (v) { return Math.max(0, v).toFixed(1) + 'px' }).join(' ') + ' round 8px)'
      }
      marks.push([el, clip])
    })
    marks.forEach(function (m) { if (m[0].parentElement.closest('.sk')) return; m[0].classList.add('sk'); m[0].style.clipPath = m[1] })
    setTimeout(function () {
      marks.forEach(function (m) { m[0].classList.remove('sk'); m[0].style.clipPath = '' })
      main.removeAttribute('aria-busy'); main.classList.add('arrived')
    }, ms)
  }
  if (slow) load(1600)

  var sw = document.createElement('button')
  sw.type = 'button'; sw.className = 'mock-theme-toggle mock-slow'
  sw.style.cssText = 'right:auto;left:16px'
  function label() { sw.textContent = 'Slow connection: ' + (slow ? 'on' : 'off'); sw.setAttribute('aria-pressed', String(slow)) }
  sw.onclick = function () { slow = !slow; try { localStorage.setItem('mock-slow', slow ? '1' : '0') } catch (e) { /* storage off */ } label(); if (slow) load(1600) }
  label(); document.body.appendChild(sw)

  /* ---- small message at the bottom ---- */
  var bar
  function say(text, undo, busy) {
    if (bar) bar.remove()
    bar = document.createElement('div'); bar.className = 'saved'; bar.setAttribute('role', 'status')
    if (busy) { var s = document.createElement('span'); s.className = 'spin'; bar.appendChild(s) }
    bar.appendChild(document.createTextNode(text))
    if (undo) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t('Undo', 'تراجع'); b.onclick = function () { undo(); mine.remove() }; bar.appendChild(b) }
    var mine = bar; app.appendChild(bar)
    if (!busy) setTimeout(function () { mine.remove() }, 4000)
  }
  function save(change, revert) {
    if (warm) { change(); say(t('Saved', 'تم الحفظ'), revert); return }
    say('Saving', null, true)                       // work desks wait for the server, then change
    setTimeout(function () { change(); say('Saved') }, slow ? 1600 : 500)
  }

  document.addEventListener('click', function (ev) {
    var el = ev.target
    if (!el.closest) return
    var s = el.closest('.switch')
    if (s) { ev.preventDefault(); if (s.getAttribute('aria-disabled') === 'true') return; var flip = function () { s.setAttribute('aria-checked', String(s.classList.toggle('on'))) }; save(flip, flip); return }
    var pick = el.closest('.chips>.chip,.seg>*,.tabs>*')
    if (pick && !(pick.getAttribute('href') || '').match(/\.html/)) {
      ev.preventDefault()
      pick.parentElement.querySelectorAll(':scope>.on').forEach(function (x) { x.classList.remove('on') }); pick.classList.add('on'); return
    }
    var b = el.closest('.btn,button')
    if (!b) return
    if (/^(Mark all read|تحديد الكل كمقروء)$/.test(b.textContent.trim())) {
      var dots = document.querySelectorAll('.li .dot'); var show = function (v) { dots.forEach(function (d) { d.style.visibility = v }) }
      show('hidden'); say(t('All marked as read', 'تم تحديد الكل كمقروء'), function () { show('') }); return
    }
    if (b.dataset.wait) {                            // money or metal: say it is working, then move on
      ev.preventDefault()
      if (b.classList.contains('wait')) return
      b.style.minWidth = b.offsetWidth + 'px'; b.classList.add('wait'); b.setAttribute('aria-disabled', 'true')
      b.innerHTML = '<span class="spin"></span>'; b.appendChild(document.createTextNode(b.dataset.wait))
      setTimeout(function () { location.href = b.getAttribute('href') }, slow ? 2200 : 800)
    }
  })

  /* ---- tables: search the rows on the page, in all columns or one (work desks and the passbook) ---- */
  if (!document.querySelector('.pubnav') && !main.querySelector('.doc')) main.querySelectorAll('.tbl-wrap').forEach(function (wrap) {
    var table = wrap.querySelector('table.tbl'), body = table && table.tBodies[0]
    if (!table || !table.tHead) return
    var rows = Array.prototype.filter.call(body.rows, function (r) { return !r.classList.contains('tot') })
    if (rows.length < 3) return
    var norm = function (s) { return s.trim().toLowerCase().replace(/\s+/g, ' ') }
    var row = document.createElement('div'); row.className = 'rowfind' + (wrap.classList.contains('only-d') ? ' only-d' : '')
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Search these rows')
    var col = document.createElement('select'); col.setAttribute('aria-label', 'Column')
    col.add(new Option('All columns', ''))
    Array.prototype.forEach.call(table.tHead.rows[0].cells, function (c, i) { if (c.textContent.trim()) col.add(new Option(c.textContent.trim(), i)) })
    var box = document.createElement('input'); box.type = 'search'; box.placeholder = 'Search these rows'; box.setAttribute('aria-label', 'Search these rows')
    var count = document.createElement('span'); count.setAttribute('aria-live', 'polite')
    function run() {
      var term = norm(box.value), n = 0
      rows.forEach(function (r) {
        var cell = col.value === '' ? r : r.cells[Number(col.value)], hit = !term || (cell && norm(cell.textContent).indexOf(term) > -1)
        r.hidden = !hit; if (hit) n++
      })
      count.textContent = n + ' of ' + rows.length
    }
    box.oninput = run; col.onchange = run; run()
    row.append(box, col, count); wrap.parentNode.insertBefore(row, wrap)
  })

  /* ---- public pages: cards lean towards the pointer ---- */
  var g = window.gsap
  if (!g || calm) return
  g.registerPlugin(window.ScrollTrigger)
  document.documentElement.classList.add('gsap-on')
  var ST = window.ScrollTrigger, q = function (s) { return g.utils.toArray(s) }, dir = ar ? -1 : 1
  var hero = main.querySelector('.band')

  // Opening: headline, then words and buttons, then the picture settles.
  var intro = g.timeline({ defaults: { ease: 'power3.out', duration: 0.8 } })
  var rises = hero ? hero.querySelectorAll('.rise,.fade') : []
  if (rises.length) intro.from(rises, { y: 26, autoAlpha: 0, stagger: 0.08, clearProps: 'transform,opacity,visibility' })

  // The coin rolls away as you leave the first screen.
  var coin = hero && hero.querySelector('.coin3d')
  if (coin) g.to(coin, { y: 120, rotation: 25 * dir, scale: 0.86, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } })

  // Buy, Keep, Sell, Send, Redeem: each card steps back as the next one covers it.
  var cards = q('.stackcard')
  cards.forEach(function (c, i) {
    if (i === cards.length - 1) return
    g.to(c, { scale: 0.93 + i * 0.012, transformOrigin: '50% 0%', ease: 'none', scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 20%', scrub: true } })
  })
  cards.forEach(function (c) {
    g.from(c.querySelector('.art'), { x: 70 * dir, rotation: 4 * dir, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 35%', scrub: 0.5 } })
  })

  // Everything else arrives in small groups.
  var later = q('.reveal')
  g.set(later, { y: 36, autoAlpha: 0 })
  ST.batch(later, { start: 'top 88%', once: true, onEnter: function (els) { g.to(els, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out', stagger: 0.09, overwrite: true, clearProps: 'transform,opacity,visibility' }) } })

  // The big name at the end comes up from below.
  q('.wordmark').forEach(function (w) { g.from(w, { yPercent: 45, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'top 70%', scrub: 0.5 } }) })

  if (matchMedia('(hover: hover)').matches) q('.scene .pic').forEach(function (p) {
    var rx = g.quickTo(p, 'rotationX', { duration: 0.4 }), ry = g.quickTo(p, 'rotationY', { duration: 0.4 })
    g.set(p, { transformPerspective: 700 })
    p.addEventListener('pointermove', function (e) { var r = p.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 10); rx((0.5 - (e.clientY - r.top) / r.height) * 10) })
    p.addEventListener('pointerleave', function () { rx(0); ry(0) })
  })
  if (document.fonts) document.fonts.ready.then(function () { ST.refresh() })
})()
