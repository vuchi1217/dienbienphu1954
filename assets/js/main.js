/* Dùng chung cho 4 trang */
(() => {
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.MS = { $, $$, RM };

  /* 1. Ảnh: thiếu file thì hiện khung */
  function placeholder(img) {
    const box = document.createElement('div');
    box.className = 'ph';
    box.innerHTML = '<span><b>Ảnh</b></span>';
    box.querySelector('span').append(img.dataset.ph || img.alt || 'Ảnh tư liệu');
    img.replaceWith(box);
  }

  /* File trong assets/img */
    $$('img[data-ph]').forEach(img => {
    if (img.complete && img.naturalWidth === 0) placeholder(img);
    else img.addEventListener('error', () => placeholder(img), { once: true });
  });

  /* 2. Thanh điều hướng: đánh dấu trang hiện tại + thanh tiến độ đọc */
  const page = document.body.dataset.page;
  $$('.nav a').forEach(a => { if (a.dataset.page === page) a.setAttribute('aria-current', 'page'); });
  const bar = $('.progress');
  if (bar) {
    let q = false;
    const upd = () => {
      q = false;
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
    };
    addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* 3. Xuất hiện khi cuộn tới: mỗi loại nội dung một kiểu hiệu ứng (data-fx), kích hoạt hiệu ứng riêng (.on) */
  const FX = [
    ['.title-art', 'zoom-out'],                                   // ảnh tiêu đề chương: thu nhẹ về đúng cỡ
    ['.ch-sapo, .quiz-intro', 'blur'],                            // đoạn mở đầu, quiz: từ mờ sang rõ
    ['.muc-head', 'wipe'],                                        // dải tiêu đề mục: quét từ trái sang
    ['.h-sub', 'track'],                                          // tiêu đề nhỏ: chữ dồn lại từ giãn rộng
    ['.split > .dossier, .event-card, .zones-2d > figure', 'left'], // ảnh, thẻ, lược đồ bên trái: lướt từ trái
    ['.split > .prose, .zones-2d > div', 'right'],                // chữ bên phải: lướt từ phải
    ['.editorial, .quote-art', 'curtain'],                        // trích dẫn kèm chân dung: kéo màn từ dưới lên
    ['.quote-img', 'wipe'],                                       // ảnh quote: quét từ trái sang, ảnh thu nhẹ về đúng cỡ                        // trích dẫn kèm chân dung: kéo màn từ dưới lên
    ['.force, .embed-3d, .video, .dilemma, .regions', 'zoom'],    // biểu đồ, lược đồ, video: phóng nhẹ ra
    ['.heroes', 'right'],                                         // dải anh hùng: trôi vào từ phải
    ['.phase, .m-card, .stat-group, .next-ch', 'rise'],          // thẻ nối tiếp nhau: nhô lên lần lượt
  ];
  if (!RM) FX.forEach(([sel, fx]) => $$(sel).forEach(el => { el.classList.add('reveal'); if (!el.dataset.fx) el.dataset.fx = fx; }));
  const io = new IntersectionObserver(es => {
    let k = 0;
    es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      io.unobserve(el);
      if (el.classList.contains('reveal')) {
        const d = k++ * 110;                       // nhiều khối cùng lúc thì hiện so le
        if (d) el.style.transitionDelay = d + 'ms';
        setTimeout(() => {                         // xong hiệu ứng thì gỡ lớp reveal để trả lại hover, bóng đổ
          el.classList.remove('reveal'); el.style.transitionDelay = ''; delete el.dataset.fx;
        }, 1300 + d);
      }
      el.classList.add('on');
      el.dispatchEvent(new CustomEvent('seen'));
    });
  }, { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  $$('.reveal, [data-on]').forEach(el => io.observe(el));
    /* ảnh quote: đợi ảnh tải xong mới quét, tránh quét qua khung trống rồi ảnh mới bật lên */
  $$('.quote-img').forEach(f => {
    const img = $('img', f);
    if (!img || img.complete) return;
    io.unobserve(f);
    const go = () => io.observe(f);
    img.addEventListener('load', go, { once: true });
    img.addEventListener('error', go, { once: true });
  });
  window.MS.observe = el => io.observe(el);

  /* 4. Hiệu ứng nhảy số: <b data-count="16200"> -> 16.200 (định dạng Việt Nam) */
  const fmt = n => Math.round(n).toLocaleString('vi-VN');
  const countIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, dur = to > 999 ? 2000 : 1400;
    if (RM) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const tick = t => {
      const p = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * k);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: .5 });
  $$('[data-count]').forEach(el => { el.textContent = '0'; countIO.observe(el); });

  /* 5. Chuyển trang: chờ font tiêu đề và nội dung tải xong (tối đa 0.9 giây) rồi mới mở màn che.
        Video tiêu đề đã có ảnh khung hình đầu (poster) nên không cần chờ video. */
  const root = document.documentElement;
  const waits = [];
  if (document.fonts) {
    ['300 1em "Be Vietnam Pro"', '700 1em "1FTV VIP Rostack"']
      .forEach(f => waits.push(document.fonts.load(f, 'Điện Biên Phủ').catch(() => {})));
  }
  Promise.race([Promise.all(waits), new Promise(r => setTimeout(r, 900))])
    .then(() => requestAnimationFrame(() => root.classList.add('pt-ready')));

  /* Rê chuột vào nút chuyển trang thì tải trước trang đó, bấm sang là hiện gần như ngay */
  const pre = new Set();
  document.addEventListener('pointerover', e => {
    const a = e.target.closest('a[href$=".html"]');
    if (!a || pre.has(a.href) || location.protocol === 'file:') return;
    pre.add(a.href);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.append(l);
  }, { passive: true });

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.hash) return;
    e.preventDefault();
    root.classList.remove('pt-in', 'pt-ready');
    root.classList.add('pt-out');
    setTimeout(() => { location.href = url.href; }, RM ? 0 : 360);
  });
  window.addEventListener('pageshow', e => {
    if (e.persisted) { root.classList.remove('pt-out'); root.classList.add('pt-in', 'pt-ready'); }
  });

  /* 6. Âm thanh trang chủ: mỗi lần vào trang chủ đều phát lại từ đầu */
  const bgm = $('#bgm'), sbtn = $('.sound');
  if (bgm && sbtn) {
    const label = $('.sound-label', sbtn);
    let off = false; // người xem tự bấm tắt thì không tự bật lại nữa
    const ui = on => {
      const t = on ? 'Tắt âm thanh' : 'Bật âm thanh';
      sbtn.classList.toggle('on', on); sbtn.setAttribute('aria-pressed', on); sbtn.setAttribute('aria-label', t); sbtn.title = t;
      if (label) label.textContent = t;
    };
    const play = () => bgm.play().then(() => ui(true)).catch(() => ui(false));
    const restart = () => { bgm.currentTime = 0; return play(); };
    bgm.volume = .7;
    restart();
    /* Trình duyệt chặn tự phát có tiếng: phát ngay ở lần chạm, bấm phím đầu tiên */
    const unlock = e => { if (!off && bgm.paused && !e.target.closest('.sound')) play(); };
    ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, unlock, { passive: true }));
    sbtn.addEventListener('click', () => {
      if (bgm.paused) { off = false; play(); } else { off = true; bgm.pause(); ui(false); }
    });
    window.addEventListener('pageshow', e => { if (e.persisted) { off = false; restart(); } });
    window.addEventListener('pagehide', () => bgm.pause());
  }
})();
