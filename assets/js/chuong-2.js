/* Chương 2: Bản đồ 3 vùng, biểu đồ tương quan lực lượng, video, dải anh hùng, khung 3D */
(() => {
  const { $, $$, RM } = window.MS;
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- Bản đồ Việt Nam 3 vùng: di chuột/chạm vào vùng nào hiện nội dung vùng đó ---------- */
  const D = window.MAP_VN_3_VUNG, host = $('#rgMap');
  if (D && host) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${D.w} ${D.h}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Bản đồ Việt Nam chia ba vùng Bắc Bộ, Trung Bộ, Nam Bộ');
    const names = { bac: 'Bắc Bộ', trung: 'Trung Bộ', nam: 'Nam Bộ' };
    const paths = {};
    for (const k of ['bac', 'trung', 'nam']) {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', D.regions[k]); p.setAttribute('class', 'rg' + (k === 'bac' ? ' on' : ''));
      p.setAttribute('tabindex', '0'); p.setAttribute('role', 'button'); p.setAttribute('aria-label', names[k]);
      p.dataset.rg = k; svg.append(p); paths[k] = p;
    }
    for (const k in names) {
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('class', 'rg-label'); t.setAttribute('x', D.pts[k][0]); t.setAttribute('y', D.pts[k][1]);
      t.setAttribute('text-anchor', 'middle'); t.textContent = names[k]; svg.append(t);
    }
    for (const [k, n] of [['hoangsa', 'QĐ. Hoàng Sa'], ['truongsa', 'QĐ. Trường Sa']]) {
      const [x, y] = D.pts[k];
      for (const [dx, dy] of [[0, 0], [-6, 4], [5, 5], [-2, -6]]) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x + dx); c.setAttribute('cy', y + dy); c.setAttribute('r', 2.2); c.setAttribute('fill', '#f2b732'); svg.append(c); }
      const t = document.createElementNS(NS, 'text'); t.setAttribute('x', x); t.setAttribute('y', y + 24); t.setAttribute('text-anchor', 'middle');
      t.setAttribute('style', 'font:600 13px "Be Vietnam Pro",sans-serif;fill:#f2b732;letter-spacing:.06em'); t.textContent = n; svg.append(t);
    }
    host.append(svg);
    const sel = k => {
      for (const x in paths) paths[x].classList.toggle('on', x === k);
      $$('.region-panel').forEach(p => p.classList.toggle('on', p.dataset.rg === k));
      $$('.region-tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.rg === k)));
    };
    for (const k in paths) {
      paths[k].addEventListener('mouseenter', () => sel(k));
      paths[k].addEventListener('click', () => sel(k));
      paths[k].addEventListener('focus', () => sel(k));
    }
    $$('.region-tabs button').forEach(b => b.addEventListener('click', () => sel(b.dataset.rg)));
  }

  /* ---------- Biểu đồ: thanh màu chạy khi cuộn tới ---------- */
  const force = $('#force');
  if (force) new IntersectionObserver((es, o) => es.forEach(e => {
    if (!e.isIntersecting) return; o.disconnect();
    $$('.fill', force).forEach((f, i) => setTimeout(() => { f.style.width = f.dataset.w + '%'; }, RM ? 0 : i * 120));
  }), { threshold: .25 }).observe(force);

  /* ---------- video ----------
  Không mở trực tiếp từ máy (file://) -> chạy trên localhost hoặc đã đưa lên mạng */

  const v = $('#video');
  if (v && location.protocol === 'file:') {
    const f = $('iframe', v), id = (f.src.match(/embed\/([\w-]+)/) || [])[1];
    const a = document.createElement('a');
    a.className = 'yt-fallback'; a.href = `https://www.youtube.com/watch?v=${id}`; a.target = '_blank'; a.rel = 'noopener';
    a.style.backgroundImage = `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)`;
    a.innerHTML = '<span class="play"></span><span class="vlabel">Xem videographic trên YouTube ↗</span><small>Đang mở file trực tiếp trên máy nên YouTube chặn phát nhúng. Khi chạy qua localhost hoặc đưa web lên mạng, video phát ngay tại đây.</small>';
    f.replaceWith(a);
  }

  /* ---------- Dải anh hùng: chạy ngang, rê chuột thì dừng và hiện thông tin ---------- */
  const heroes = $('#heroes');
  if (heroes) {
    $$('img', heroes).forEach(img => { img.loading = 'eager'; });
    const track = $('.heroes-track', heroes);
    const n = $$('.hero-card', track).length / 2;
    track.style.setProperty('--dur', `${Math.max(60, n * 6)}s`);
    // Điện thoại: chạm để mở/đóng thông tin, dải dừng khi đang mở
    $$('.hero-card', track).forEach(c => c.addEventListener('click', () => {
      const open = !c.classList.contains('open');
      $$('.hero-card.open', track).forEach(x => x.classList.remove('open'));
      c.classList.toggle('open', open);
      heroes.classList.toggle('paused', open);
    }));
    // Bản sao chỉ để vòng chạy liền mạch: không cho bàn phím đi vào
    $$('.dup .hero-card', track).forEach(c => c.setAttribute('tabindex', '-1'));
  }

  /* ---------- Lược đồ 3D: bấm nút mở toàn màn hình (file 3D tính chiều cao theo vh nên không nhúng thẳng vào trang) ---------- */
  const box3 = $('#box3d');
  if (box3) {
    const SRC = box3.dataset.src;
    const ov = $('#overlay3d');
    $('.open3d', box3).addEventListener('click', () => {
      if (!$('iframe', ov)) { const f = document.createElement('iframe'); f.src = SRC; f.title = 'Lược đồ 3D diễn biến chiến dịch Điện Biên Phủ'; ov.append(f); }
      ov.hidden = false; document.body.style.overflow = 'hidden'; $('.close3d', ov).focus();
    });
    $('.close3d', ov).addEventListener('click', () => { ov.hidden = true; document.body.style.overflow = ''; $('.open3d', box3).focus(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !ov.hidden) $('.close3d', ov).click(); });
  }
})();
