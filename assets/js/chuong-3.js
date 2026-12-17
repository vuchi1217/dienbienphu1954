/* Chương 3: Bàn tròn 9 đoàn, flip book 6 điều, quiz 5 câu */
(() => {
  const { $, $$, RM } = window.MS;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Bàn tròn: chỉ hiện sơ đồ, chuột (hoặc chạm) vào nước nào mới hiện hồ sơ ---------- */
  const D = window.DELEGATIONS, prof = $('#profile');
  if (D && prof) {
    const show = id => {
      const d = D[id];
      $$('.seat').forEach(s => s.classList.toggle('on', s.dataset.d === id));
      const sign = d['Thái độ ký kết'] || '';
      prof.innerHTML = `<p class="kicker">Hồ sơ đoàn đại biểu</p><h3>${esc(d.name)}</h3>
        <dl><div><dt>Trưởng đoàn</dt><dd>${esc(d['Trưởng đoàn'])}</dd></div>
        <div><dt>Vị thế hội nghị</dt><dd>${esc(d['Vị thế hội nghị'])}</dd></div></dl>
        ${sign ? `<p class="sign${/^không/i.test(sign) ? ' no' : ''}">${esc(sign)}</p>` : ''}`;
    };
    $$('.seat').forEach(s => {
      s.addEventListener('mouseenter', () => show(s.dataset.d));
      s.addEventListener('focus', () => show(s.dataset.d));
      s.addEventListener('click', () => show(s.dataset.d));
    });

    /* Đường nối từ bàn tới từng đoàn + màu bàn đổi theo đoàn đang chọn + hiệu ứng ngồi vào bàn */
    const round = $('#round');
    if (round) {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'spokes'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
      const seats = $$('.seat', round);
      seats.forEach((s, i) => {
        s.style.setProperty('--i', i);
        const ln = document.createElementNS(NS, 'line');
        ln.setAttribute('x1', 50); ln.setAttribute('y1', 50);
        ln.setAttribute('x2', parseFloat(s.style.getPropertyValue('--x'))); ln.setAttribute('y2', parseFloat(s.style.getPropertyValue('--y')));
        ln.dataset.d = s.dataset.d; svg.append(ln);
      });
      round.prepend(svg);
      const lines = $$('line', svg);
      const mark = s => {
        lines.forEach(l => l.classList.toggle('on', l.dataset.d === s.dataset.d));
        round.style.setProperty('--act', getComputedStyle(s).getPropertyValue('--c'));
      };
      seats.forEach(s => ['mouseenter', 'focus', 'click'].forEach(ev => s.addEventListener(ev, () => mark(s))));
      if (!RM && 'IntersectionObserver' in window) {
        round.classList.add('pre');
        const io = new IntersectionObserver(es => es.forEach(e => {
          if (!e.isIntersecting) return;
          io.disconnect();
          round.classList.add('in');
          requestAnimationFrame(() => round.classList.remove('pre'));
          setTimeout(() => round.classList.remove('in'), 1400);
        }), { threshold: .35 });
        io.observe(round);
      }
    }
  }

  /* ---------- Flip book: mỗi trang một điều ---------- */
  const book = $('#book');
  if (book) {
    const pages = $$('.page', book), dots = $$('.book-dots button', book);
    const prev = $('.prev', book), next = $('.next', book);
    let i = 0, busy = false;
    const sync = () => {
      prev.disabled = i === 0; next.disabled = i === pages.length - 1;
      dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
    };
    /* Lật trang bằng Web Animations: chạy mượt trên GPU, lật xuôi và lật ngược đều có hiệu ứng.
       Lật xuôi: trang hiện tại gập sang trái, lộ trang mới bên dưới.
       Lật ngược: trang trước gập từ trái trở về, phủ lên trang hiện tại. */
    const DUR = 800, EASE = 'cubic-bezier(.45, .05, .25, 1)';
    const go = n => {
      if (busy || n === i || n < 0 || n >= pages.length) return;
      const from = pages[i], to = pages[n], fwd = n > i;
      i = n; sync();
      if (RM) { from.classList.remove('cur'); to.classList.add('cur'); return; }
      busy = true;
      const top = fwd ? from : to, under = fwd ? to : from;
      under.classList.add('cur'); top.classList.add('turning');
      const shut = [{ transform: 'rotateY(0deg)', filter: 'brightness(1)' }, { transform: 'rotateY(-92deg)', filter: 'brightness(.55)' }];
      const opt = { duration: DUR, easing: EASE, fill: 'forwards' };   // giữ khung cuối tới khi đổi xong lớp, tránh nháy trang
      const flip = top.animate(fwd ? shut : shut.slice().reverse(), opt);
      const shade = under.animate(fwd ? [{ filter: 'brightness(.7)' }, { filter: 'brightness(1)' }] : [{ filter: 'brightness(1)' }, { filter: 'brightness(.75)' }], opt);
      flip.onfinish = () => {
        top.classList.remove('turning');
        if (fwd) top.classList.remove('cur'); else { under.classList.remove('cur'); top.classList.add('cur'); }
        flip.cancel(); shade.cancel();
        busy = false;
      };
    };
    prev.addEventListener('click', () => go(i - 1));
    next.addEventListener('click', () => go(i + 1));
    dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
    book.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); });
    // Vuốt trên điện thoại
    let x0 = null;
    book.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    book.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
    sync();
  }

  /* ---------- Quiz ---------- */
  const Q = window.QUIZ, box = $('#qBox'), start = $('#qStart');
  if (Q && box && start) {
    let n = 0, picks = [];
    const L = 'ABCD';
    const card = () => {
      const q = Q[n], answered = picks[n] != null;
      box.innerHTML = `<div class="q-card">
        <div class="q-top"><span>CÂU ${n + 1}/${Q.length}</span><span class="q-dots">${Q.map((_, k) => `<i class="${k === n ? 'on' : ''}"></i>`).join('')}</span></div>
        <h3>${esc(q.q)}</h3>
        <div class="answers">${q.a.map((a, k) => {
          let cls = '';
          if (answered) cls = k === q.c ? 'right' : (k === picks[n] ? 'wrong' : '');
          return `<button type="button" class="ans ${cls}" data-k="${k}" ${answered ? 'disabled' : ''}><b>${L[k]}</b><span>${esc(a)}</span></button>`;
        }).join('')}</div>
        ${answered ? `<div class="q-explain"><strong>Đáp án:</strong> ${esc(q.e)}</div>` : ''}
        <div class="q-nav">${answered ? `<button type="button" class="btn" id="qNext">${n < Q.length - 1 ? 'Câu tiếp →' : 'Xem kết quả →'}</button>` : ''}</div></div>`;
      $$('.ans', box).forEach(b => b.addEventListener('click', () => { picks[n] = +b.dataset.k; card(); }));
      $('#qNext', box)?.addEventListener('click', () => { if (n < Q.length - 1) { n++; card(); } else summary(); });
    };
    const summary = () => {
      const score = Q.reduce((s, q, k) => s + (picks[k] === q.c ? 1 : 0), 0);
      box.innerHTML = `<div class="q-card q-sum"><p class="kicker">Kết quả</p><div class="score">${score}/${Q.length}</div>
        <ol>${Q.map((q, k) => `<li class="${picks[k] === q.c ? '' : 'x'}"><strong>Câu ${k + 1}.</strong> ${esc(q.q)}<br><span class="muted">Đáp án: ${esc(q.e)}</span></li>`).join('')}</ol>
        <p style="margin-top:22px"><button type="button" class="btn" id="qAgain">Làm lại</button></p></div>`;
      $('#qAgain', box).addEventListener('click', () => { n = 0; picks = []; card(); });
    };
    start.addEventListener('click', () => { n = 0; picks = []; start.hidden = true; card(); box.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); });
  }
})();
