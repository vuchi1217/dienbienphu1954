/* Chương 1: Bản đồ tổng quan Đông Dương + sơ đồ tập trung/phân tán */
(() => {
  const { $, $$, RM } = window.MS;

  /* ---------- Bản đồ ---------- */
  const M = window.MAP_DONG_DUONG, box = $('#ddMap');
  if (!M || !box) return;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.append(n);
    return n;
  };
  const P = M.pts;

  const svg = el('svg', { viewBox: `0 0 ${M.w} ${M.h}`, preserveAspectRatio: 'xMidYMid meet', role: 'img',
    'aria-label': 'Bản đồ tổng quan Đông Dương trong cuộc Tiến công chiến lược Đông - Xuân 1953 - 1954' });
  box.prepend(svg);
  el('rect', { class: 'map-sea', x: -2000, y: -2000, width: 6000, height: 6000 }, svg);

  // Đất liền
  const defs = el('defs', {}, svg);
  const clip = el('clipPath', { id: 'land' }, defs);
  for (const k of ['vn', 'la', 'kh']) el('path', { d: M.countries[k] }, clip);
  const gLand = el('g', {}, svg);
  for (const k of ['cn', 'th', 'mm']) el('path', { class: 'map-land ctx', d: M.countries[k] }, gLand);
  for (const k of ['la', 'kh']) el('path', { class: 'map-land dd', d: M.countries[k] }, gLand);
  el('path', { class: 'map-land vn', d: M.countries.vn }, gLand);

  // Vùng highlight (cắt theo đất liền Đông Dương)
  const gZone = el('g', { 'clip-path': 'url(#land)' }, svg);
  const zones = {};
  for (const k in M.zones) zones[k] = el('path', { class: 'map-zone', d: M.zones[k] }, gZone);

  // Nhóm có kích thước cố định trên màn hình (tự co giãn ngược theo mức zoom)
  const fixed = [];
  const at = (pt, parent) => { const g = el('g', {}, parent); g._pt = pt; fixed.push(g); return g; };
  const label = (pt, text, cls = '', dx = 8, dy = -8, anchor = 'start', parent = svg) => {
    const g = at(pt, parent);
    const t = el('text', { class: 'map-label ' + cls, x: dx, y: dy, 'text-anchor': anchor }, g);
    t.textContent = text;
    return g;
  };

  // Nhãn quốc gia, biển, quần đảo
  const gBase = el('g', {}, svg);
  label(P.lbl_vn, 'Việt Nam', 'country', 0, 0, 'middle', gBase);
  label(P.lbl_la, 'Lào', 'country', 0, 0, 'middle', gBase);
  label(P.lbl_kh, 'Campuchia', 'country', 0, 0, 'middle', gBase);
  label(P.lbl_th, 'Thái Lan', 'country', 0, 0, 'middle', gBase);
  label(P.lbl_cn, 'Trung Quốc', 'country', 0, 0, 'middle', gBase);
  label(P.lbl_bd, 'BIỂN ĐÔNG', 'country sea', 0, 0, 'middle', gBase);
  for (const [k, name] of [['hoangsa', 'QĐ. Hoàng Sa'], ['truongsa', 'QĐ. Trường Sa']]) {
    const g = at(P[k], gBase);
    for (const [x, y] of [[0, 0], [-6, 4], [5, 5], [-2, -6], [7, -3]]) el('circle', { cx: x, cy: y, r: 1.6, fill: '#f2b732' }, g);
    const t = el('text', { class: 'map-label island', x: 0, y: 20, 'text-anchor': 'middle' }, g); t.textContent = name;
  }

  // Các lớp động
  const gLines = el('g', {}, svg), gMk = el('g', {}, svg), gLbl = el('g', {}, svg);
  const curve = (a, b, bend = .22) => {
    const [x1, y1] = a, [x2, y2] = b, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = x2 - x1, dy = y2 - y1;
    return { d: `M${x1},${y1} Q${mx - dy * bend},${my + dx * bend} ${x2},${y2}`, c: [mx - dy * bend, my + dx * bend] };
  };
  const routes = {};
  function route(id, from, to, bend, text) {
    const { d, c } = curve(from, to, bend);
    const p = el('path', { class: 'route', d }, gLines);
    // Đầu mũi tên theo hướng tiếp tuyến ở điểm cuối
    const ang = Math.atan2(to[1] - c[1], to[0] - c[0]) * 180 / Math.PI;
    const hg = at(to, gLines); const head = el('path', { class: 'route-head', d: 'M-12,-6 L0,0 L-12,6 Z', transform: `rotate(${ang})` }, hg);
    let tl = null;
    if (text) { const mid = [(from[0] + 2 * c[0] + to[0]) / 4, (from[1] + 2 * c[1] + to[1]) / 4]; tl = label(mid, text, 'phap small', 0, -10, 'middle', gLbl); }
    routes[id] = { p, head, tl };
  }
  const plane = (id) => {
    const g = el('g', { class: 'plane' }, gLines);
    el('path', { d: 'M8,0 L-6,-7 L-3,0 L-6,7 Z M-2,-2 L-8,-10 L-6,-10 L2,-2 Z M-2,2 L-8,10 L-6,10 L2,2 Z' }, g);
    routes[id].plane = g;
  };

  const markers = {};
  function marker(id, pt, kind, text, step, opt = {}) {
    const g = at(pt, gMk);
    g.setAttribute('class', `mk ${kind} hidden`);
    g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
    g.setAttribute('aria-label', `${text}: xem nội dung`);
    el('circle', { class: 'halo', r: 9, fill: 'none' }, g);
    if (kind === 'phap') el('rect', { class: 'sq', x: -5.5, y: -5.5, width: 11, height: 11 }, g);
    else if (kind === 'city') el('circle', { class: 'dot', r: 3.4, fill: '#e7ecdf', stroke: '#0b130f' }, g);
    else el('circle', { class: 'dot', r: 6 }, g);
    const t = el('text', { class: 'map-label ' + (opt.cls || (kind === 'phap' ? 'phap' : kind === 'ta' ? 'ta' : '')), x: opt.dx ?? 11, y: opt.dy ?? 4, 'text-anchor': opt.anchor || 'start' }, g);
    t.textContent = text;
    g._step = step; g._lbl = t; g._labelOn = opt.labelOn || null;
    const go = () => goStep(step, true);
    g.addEventListener('click', go);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    markers[id] = g;
    return g;
  }
  const threats = {}, reinforce = {};
  function threat(id, pt, r = 16) { const g = at(pt, gMk); threats[id] = el('circle', { class: 'threat', r }, g); }
  function reinf(id, pt) { const g = at(pt, gMk); reinforce[id] = el('circle', { class: 'reinforce', r: 13 }, g); }

  /* --- Tây Bắc, Lai Châu: zoom Lai Châu + mũi tên điều quân từ đồng bằng Bắc Bộ lên ĐBP (comment) --- */
  marker('bacbo', P.hanoi, 'phap', 'Đồng bằng Bắc Bộ', 'laichau', { dx: 10, dy: 16, labelOn: ['laichau', 'thuonglao', 'dbbacbo'] });
  route('r-dbp', P.hanoi, P.dienbienphu, -.18, '6 tiểu đoàn cơ động');
  marker('laichau', P.laichau, 'ta', 'Thị xã Lai Châu', 'laichau');
  marker('dbp', P.dienbienphu, 'phap', 'Điện Biên Phủ', 'laichau', { dx: -11, dy: 18, anchor: 'end' });
  /* --- Trung Lào: theo nội dung đoạn văn (Thà Khẹt, Sê Nô; Pháp tăng cường cho Sê Nô) --- */
  marker('thakhet', P.thakhet, 'ta', 'Thà Khẹt', 'trunglao', { dx: -11, anchor: 'end' });
  threat('thakhet', P.thakhet); threat('seno', P.seno, 19);
  marker('seno', P.seno, 'phap', 'Sê Nô', 'trunglao', { dx: 14, dy: 16 });
  reinf('seno', P.seno);
  /* --- Thượng Lào: highlight Nậm Hu, Phongsaly + máy bay, đường điều quân từ ĐB Bắc Bộ tới Luông Phabang, Mường Sài --- */
  marker('phongsaly', P.phongsaly, 'ta', 'Phongsaly', 'thuonglao', { dx: -11, anchor: 'end' });
  label(P.namhu, 'Lưu vực sông Nậm Hu', 'ta small', 0, -12, 'middle', gLbl)._only = 'thuonglao';
  route('r-lpb', P.hanoi, P.luangphabang, .2); plane('r-lpb');
  route('r-ms', P.hanoi, P.muongsai, .12); plane('r-ms');
  marker('lpb', P.luangphabang, 'phap', 'Luông Phabang', 'thuonglao', { dx: 11, dy: 16 });
  marker('ms', P.muongsai, 'phap', 'Mường Sài', 'thuonglao', { dx: 11, dy: 16 });
  /* --- Bắc Tây Nguyên: highlight Kon Tum, Pleiku; hiện Tuy Hòa; ký hiệu uy hiếp Pleiku; mũi tên Pháp Tuy Hòa -> Pleiku --- */
  marker('kontum', P.kontum, 'ta', 'Kon Tum', 'taynguyen', { dx: -11, anchor: 'end' });
  threat('pleiku', P.pleiku, 17);
  marker('pleiku', P.pleiku, 'phap', 'Pleiku', 'taynguyen', { dx: -12, dy: 18, anchor: 'end' });
  marker('tuyhoa', P.tuyhoa, 'city', 'Tuy Hòa (Phú Yên)', 'taynguyen', { dx: 8, dy: 16, cls: '', labelOn: ['taynguyen'] });
  route('r-pk', P.tuyhoa, P.pleiku, .25);
  /* --- Nam Trung Bộ: chú trọng Điện Bàn (Quảng Nam) --- */
  marker('dienban', P.dienban, 'ta', 'Điện Bàn (Quảng Nam)', 'namtrungbo');
  /* --- Đồng bằng Bắc Bộ: tuyến Hà Nội - Hải Phòng, Cát Bi, Gia Lâm --- */
  const road = el('path', { class: 'line-road', d: `M${P.hanoi[0]},${P.hanoi[1]} L${P.haiphong[0]},${P.haiphong[1]}` }, gLines);
  marker('gialam', P.gialam, 'ta', 'Sân bay Gia Lâm', 'dbbacbo', { dx: -6, dy: -12, anchor: 'end' , labelOn: ['dbbacbo'] });
  marker('catbi', P.catbi, 'ta', 'Sân bay Cát Bi', 'dbbacbo', { dx: 8, dy: 18 , labelOn: ['dbbacbo'] });
  marker('hanoi', P.hanoi, 'city', 'Hà Nội', 'dbbacbo', { dx: -8, dy: 18, anchor: 'end', cls: '' , labelOn: ['dbbacbo'] });
  marker('haiphong', P.haiphong, 'city', 'Hải Phòng', 'dbbacbo', { dx: 8, dy: -8, cls: '' , labelOn: ['dbbacbo'] });
  // nhãn vùng (không có điểm cụ thể)
  label([P.saigon[0] - 40, P.saigon[1] + 20], 'Nam Bộ', 'ta', 0, 0, 'middle', gLbl)._only = 'nambo';
  label([P.dienban[0] + 50, P.dienban[1] + 150], 'Nam Trung Bộ', 'ta', 0, 0, 'start', gLbl)._only = 'namtrungbo';
  label([P.hue[0] - 70, P.hue[1] - 30], 'Bình - Trị - Thiên', 'ta', 0, 0, 'middle', gLbl)._only = 'binhtrithien';

  /* ---------- Trạng thái từng bước ---------- */
  const ORDER = ['overview', 'laichau', 'trunglao', 'thuonglao', 'taynguyen', 'dukich', 'nambo', 'namtrungbo', 'binhtrithien', 'dbbacbo', 'all'];
  const VIEW = {
    overview: [70, 30, 880, 1000], dukich: [70, 30, 880, 1000], all: [70, 30, 880, 1000],
    laichau: [140, 80, 350, 250], trunglao: [230, 360, 260, 240], thuonglao: [100, 115, 440, 250],
    taynguyen: [430, 560, 250, 210], nambo: [300, 740, 300, 230], namtrungbo: [400, 480, 300, 360],
    binhtrithien: [360, 400, 240, 190], dbbacbo: [345, 168, 160, 115],
  };
  const STEP = {   // Vùng highlight, mũi tên, ký hiệu được bật ở bước đó
    laichau: { zone: 'laichau', routes: ['r-dbp'] },
    trunglao: { zone: 'trunglao', threats: ['thakhet', 'seno'], reinforce: ['seno'] },
    thuonglao: { zone: 'thuonglao', routes: ['r-lpb', 'r-ms'] },
    taynguyen: { zone: 'taynguyen', threats: ['pleiku'], routes: ['r-pk'] },
    nambo: { zone: 'nambo' }, namtrungbo: { zone: 'namtrungbo' }, binhtrithien: { zone: 'binhtrithien' },
    dbbacbo: { zone: 'dbbacbo', road: true },
  };
  const stageLabel = $('#mapStage');
  let cur = -1;
  function apply(id) {
    const n = ORDER.indexOf(id); if (n < 0 || n === cur) return; cur = n;
    const showAll = id === 'all' || id === 'dukich';
    // Điểm đánh dấu: hiện lần lượt theo trình tự nội dung
    for (const k in markers) {
      const m = markers[k], idx = ORDER.indexOf(m._step);
      m.classList.toggle('hidden', idx > n);
      m.classList.toggle('active', m._step === id);
      if (m._labelOn) m._lbl.style.opacity = m._labelOn.includes(id) ? 1 : 0;   // nhãn phụ chỉ hiện ở bước liên quan
    }
    for (const k in zones) { const st = ORDER.indexOf(k); zones[k].classList.toggle('on', k === STEP[id]?.zone); zones[k].classList.toggle('seen', st >= 0 ? false : false); }
    for (const z in STEP) if (ORDER.indexOf(z) < n && STEP[z].zone) zones[STEP[z].zone].classList.add('seen');
    for (const r in routes) { const R = routes[r]; const on = !!STEP[id]?.routes?.includes(r);
      const owner = Object.keys(STEP).find(s => STEP[s].routes?.includes(r)); const seen = !on && ORDER.indexOf(owner) < n && n > 0;
      for (const x of [R.p, R.head]) { x.classList.toggle('on', on); x.classList.toggle('seen', seen); }
      if (R.tl) R.tl.style.opacity = on ? 1 : 0;
      if (R.plane) R.plane.classList.toggle('on', on && !RM);
    }
    for (const t in threats) { const owner = Object.keys(STEP).find(s => STEP[s].threats?.includes(t)); threats[t].classList.toggle('on', ORDER.indexOf(owner) <= n); }
    for (const t in reinforce) reinforce[t].classList.toggle('on', id === 'trunglao');
    road.classList.toggle('on', n >= ORDER.indexOf('dbbacbo'));
    for (const g of gLbl.children) if (g._only) g.style.opacity = g._only === id ? 1 : 0;
    $$('.step').forEach(s => s.classList.toggle('is-active', s.dataset.step === id));
    stageLabel.textContent = $(`.step[data-step="${id}"] .tag`)?.textContent.replace(/^\d+ · /, '') || 'Toàn cảnh';
    zoomTo(VIEW[id] || VIEW.overview);
  }

  /* ---------- Zoom; nhãn và ký hiệu giữ nguyên cỡ trên màn hình ---------- */
  let vb = [...VIEW.overview], anim = null;
  function paint() {
    svg.setAttribute('viewBox', vb.map(v => v.toFixed(1)).join(' '));
    const w = svg.clientWidth || 600, h = svg.clientHeight || 600;
    const k = Math.max(vb[2] / w, vb[3] / h);
    for (const g of fixed) g.setAttribute('transform', `translate(${g._pt[0]},${g._pt[1]}) scale(${k.toFixed(4)})`);
  }
  function zoomTo(t0v) {
    if (anim) cancelAnimationFrame(anim);
    // Chừa lề quanh khung nhìn để nhãn sát mép không bị cắt 
    const m = innerWidth <= 980 ? .16 : .06;
    const t = [t0v[0] - t0v[2] * m, t0v[1] - t0v[3] * m, t0v[2] * (1 + 2 * m), t0v[3] * (1 + 2 * m)];
    const from = [...vb], t0 = performance.now(), D = RM ? 1 : 1100;
    const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const step = now => {
      const p = Math.min(1, (now - t0) / D), e = ease(p);
      vb = from.map((v, i) => v + (t[i] - v) * e); paint();
      if (p < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  new ResizeObserver(paint).observe(svg);

  // Máy bay bay dọc đường không vận
  if (!RM) {
    const fly = now => {
      for (const id of ['r-lpb', 'r-ms']) {
        const R = routes[id]; if (!R.plane.classList.contains('on')) continue;
        const L = R.p.getTotalLength(), s = ((now / 2600) + (id === 'r-ms' ? .45 : 0)) % 1;
        const a = R.p.getPointAtLength(L * s), b = R.p.getPointAtLength(Math.min(L, L * s + 1));
        const k = Math.max(vb[2] / (svg.clientWidth || 600), vb[3] / (svg.clientHeight || 600));
        R.plane.setAttribute('transform', `translate(${a.x},${a.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI}) scale(${k * 1.25})`);
      }
      requestAnimationFrame(fly);
    };
    requestAnimationFrame(fly);
  }

  /* ---------- Cuộn tới thẻ nào thì bản đồ chuyển tới chiến trường đó ---------- */
  const steps = $$('.step');
  const mobile = () => innerWidth <= 980;
  let io;
  function watch() {
    io?.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) apply(e.target.dataset.step); }),
      { rootMargin: mobile() ? '-64% 0px -24% 0px' : '-46% 0px -46% 0px' });
    steps.forEach(s => io.observe(s));
  }
  watch(); addEventListener('resize', () => { clearTimeout(watch._t); watch._t = setTimeout(watch, 200); });

  // bấm điểm trên bản đồ -> mở nội dung tương ứng (cuộn tới thẻ của chiến trường đó)
  function goStep(id) {
    const s = $(`.step[data-step="${id}"]`); if (!s) return;
    apply(id);
    const r = s.getBoundingClientRect(), target = mobile() ? innerHeight * .66 : innerHeight / 2 - r.height / 2;
    scrollTo({ top: scrollY + r.top - target, behavior: RM ? 'auto' : 'smooth' });
  }
  $('#mapReset').addEventListener('click', () => { cur = -1; zoomTo(VIEW.overview); stageLabel.textContent = 'Toàn cảnh'; });

  apply('overview');
})();

/* ---------- Sơ đồ tập trung <-> phân tán ---------- */
(() => {
  const d = document.querySelector('.dilemma');
  if (!d) return;
  const mk = (pole, n, spread) => {
    const box = document.createElement('div'); box.className = 'dilemma-dots';
    for (let i = 0; i < n; i++) { const s = document.createElement('i');
      if (spread) { s.style.setProperty('--dx', `${(i - n / 2) * 9}px`); s.style.setProperty('--dy', `${(i % 2 ? -1 : 1) * 10}px`); }
      box.append(s); }
    d.querySelector(pole).append(box);
  };
  mk('.pole.a', 6, false); mk('.pole.b', 6, true);
  d.querySelectorAll('.pole.b .dilemma-dots i').forEach(i => i.style.background = 'var(--phap)');
})();
