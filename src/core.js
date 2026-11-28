/* =====================================================================
   core · 김카마 놀이터 공통 (라우터 · 복사/공유 · 결과 카드 PNG)
   ===================================================================== */
(function () {
  'use strict';

  var SITE = 'https://kimkamatune.github.io/play/';
  var HOME_TEXT = '오늘 심심할 때 이거 해봐 🎭\n사주·심리테스트·운세·타로·궁합·밸런스게임·부캐동물상·꿈해몽 8종 무료\n👉 ' + SITE;

  var K = {
    SITE: SITE,
    HOME_TEXT: HOME_TEXT,
    machines: []
  };

  /* ---------------- 기본 도구 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function nowStamp() {
    var d = new Date();
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  }
  function urlOf(hash) { return SITE + (hash || ''); }

  K.$ = $; K.$$ = $$; K.esc = esc; K.clamp = clamp; K.nowStamp = nowStamp; K.urlOf = urlOf;

  /* ---------------- 토스트 ---------------- */
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) toastEl = document.getElementById('toast');
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2400);
  }
  K.toast = toast;

  /* ---------------- 복사 ---------------- */
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'readonly');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function copy(text, btn, doneMsg) {
    var value = String(text == null ? '' : text);
    if (!value.trim()) { toast('복사할 내용이 없어요.'); return; }
    function finish(ok) {
      if (!ok) { toast('복사가 막혔어요. 내용을 길게 눌러 직접 복사해 주세요.'); return; }
      toast(doneMsg || '복사했어요. 붙여넣기 하세요!');
      if (btn) {
        var raw = btn.getAttribute('data-label') || btn.textContent;
        btn.setAttribute('data-label', raw);
        btn.textContent = '복사됨 ✓';
        setTimeout(function () { btn.textContent = raw; }, 1500);
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () { finish(true); }, function () { finish(legacyCopy(value)); });
    } else {
      finish(legacyCopy(value));
    }
  }
  K.copy = copy;

  /* ---------------- 공유 ---------------- */
  function shareOrCopy(opts) {
    var text = String(opts.text || '');
    var url = String(opts.url || '');
    if (navigator.share) {
      var payload = { title: opts.title || '김카마 놀이터', text: text };
      if (url) payload.url = url;
      try {
        navigator.share(payload).catch(function () { copy(text + (url ? '\n' + url : ''), null, '공유 대신 복사했어요.'); });
        return;
      } catch (e) { /* 아래 복사로 */ }
    }
    copy(text + (url ? '\n' + url : ''), null, '공유 문구를 복사했어요.');
  }
  K.share = shareOrCopy;

  /* ---------------- 모달 (카드 미리보기) ---------------- */
  var modalEl = null;
  function ensureModal() {
    if (modalEl) return modalEl;
    var st = document.createElement('style');
    st.textContent = '.kp-modal{position:fixed;inset:0;z-index:80;background:rgba(14,12,24,.82);display:none;align-items:center;justify-content:center;padding:16px}' +
      '.kp-modal.on{display:flex}' +
      '.kp-modal .box{max-width:420px;width:100%;max-height:92vh;overflow:auto;background:#fff;border-radius:20px;padding:14px}' +
      '.kp-modal img{width:100%;height:auto;border-radius:12px;display:block}' +
      '.kp-modal .h{margin:0 0 10px;font-size:12.5px;font-weight:800;color:#4B4A57;text-align:center;line-height:1.6}' +
      '.kp-modal .row{display:flex;gap:8px;margin-top:10px}' +
      '.kp-modal .row button{flex:1;height:44px;border-radius:12px;font-size:13px;font-weight:800}' +
      '.kp-modal .x{margin-left:auto;display:block;background:#F3F1FA;color:#5B5A69;font-size:12px;padding:0 12px;height:34px;border-radius:10px}';
    document.head.appendChild(st);
    modalEl = document.createElement('div');
    modalEl.className = 'kp-modal';
    modalEl.innerHTML = '<div class="box"><p class="h"></p><div class="imgwrap"></div>' +
      '<div class="row"><button type="button" class="dl" style="background:#6C4CF1;color:#fff">파일로 저장</button>' +
      '<button type="button" class="x">닫기</button></div></div>';
    document.body.appendChild(modalEl);
    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl || e.target.className === 'x') closeModal();
    });
    return modalEl;
  }
  function closeModal() { if (modalEl) modalEl.classList.remove('on'); }

  function showPreview(url, filename, hint) {
    var m = ensureModal();
    $('.h', m).textContent = hint || '이미지를 길게 눌러 “사진에 저장”을 누르면 끝. 아래 버튼으로 파일 저장도 됩니다.';
    $('.imgwrap', m).innerHTML = '<img alt="결과 카드" src="' + esc(url) + '">';
    var dl = $('.dl', m);
    dl.onclick = function () {
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast('저장했어요. 사진첩·파일 앱에서 확인하세요.');
    };
    m.classList.add('on');
  }
  K.showPreview = showPreview;

  /* ---------------- 결과 카드 PNG ---------------- */
  function roundRect(x, cx, cy, w, h, r) {
    x.beginPath();
    x.moveTo(cx + r, cy);
    x.lineTo(cx + w - r, cy);
    x.quadraticCurveTo(cx + w, cy, cx + w, cy + r);
    x.lineTo(cx + w, cy + h - r);
    x.quadraticCurveTo(cx + w, cy + h, cx + w - r, cy + h);
    x.lineTo(cx + r, cy + h);
    x.quadraticCurveTo(cx, cy + h, cx, cy + h - r);
    x.lineTo(cx, cy + r);
    x.quadraticCurveTo(cx, cy, cx + r, cy);
    x.closePath();
  }

  var SANS = '-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';

  function wrapText(x, text, maxW) {
    var s = String(text == null ? '' : text);
    var lines = [], cur = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '\n') { lines.push(cur); cur = ''; continue; }
      var test = cur + ch;
      if (x.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = ch === ' ' ? '' : ch;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawCard(o, cb) {
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    var accent = o.accent || '#6C4CF1';
    var accent2 = o.accent2 || accent;

    /* 배경 */
    var g = x.createLinearGradient(0, 0, W * 0.6, H);
    g.addColorStop(0, o.bg1 || '#F4F0FF');
    g.addColorStop(0.55, o.bg2 || '#FFFFFF');
    g.addColorStop(1, '#FFFFFF');
    x.fillStyle = g; x.fillRect(0, 0, W, H);

    var g2 = x.createLinearGradient(0, 0, W, 0);
    g2.addColorStop(0, accent); g2.addColorStop(1, accent2);
    x.fillStyle = g2; x.fillRect(0, 0, W, 16);

    var M = 84, maxW = W - M * 2;

    /* 상단 브랜드 */
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = accent; x.font = '800 27px ' + SANS;
    x.fillText(o.kicker || '김카마 놀이터', M, 108);
    x.textAlign = 'right'; x.fillStyle = '#9C9AA8'; x.font = '700 24px ' + SANS;
    x.fillText(o.badge || nowStamp(), W - M, 108);
    x.textAlign = 'left';

    var y = 150;
    /* 이모지 */
    if (o.emoji) { x.font = '72px ' + SANS; x.fillText(o.emoji, M, y + 70); y += 86; }

    /* 제목 */
    x.fillStyle = '#17171B';
    var titleSize = o.titleSize || 54;
    x.font = '900 ' + titleSize + 'px ' + SANS;
    var tLines = wrapText(x, o.title || '', maxW).slice(0, 2);
    for (var i = 0; i < tLines.length; i++) {
      y += titleSize * 1.16;
      x.fillText(tLines[i], M, y);
    }
    if (o.subtitle) {
      x.fillStyle = '#75737F'; x.font = '700 28px ' + SANS;
      var sLines = wrapText(x, o.subtitle, maxW).slice(0, 2);
      for (var j = 0; j < sLines.length; j++) { y += 40; x.fillText(sLines[j], M, y); }
    }
    y += 26;
    x.strokeStyle = '#EDEAF6'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(M, y); x.lineTo(W - M, y); x.stroke();
    y += 26;

    var limit = H - 220;
    var blocks = o.blocks || [];
    for (var b = 0; b < blocks.length; b++) {
      var blk = blocks[b];
      if (y > limit - 60) break;
      if (blk.type === 'hero') {
        x.fillStyle = '#8B89A0'; x.font = '800 24px ' + SANS;
        if (blk.label) { x.fillText(blk.label, M, y + 24); }
        x.fillStyle = accent; x.font = '900 64px ' + SANS;
        x.fillText(blk.value || '', M, y + 92);
        if (blk.sub) {
          x.fillStyle = '#5E5C6B'; x.font = '700 28px ' + SANS;
          var hs = wrapText(x, blk.sub, maxW).slice(0, 2);
          for (var hh = 0; hh < hs.length; hh++) { y += 0; x.fillText(hs[hh], M, y + 138 + hh * 36); }
        }
        y += blk.sub ? 178 : 118;
      } else if (blk.type === 'kv') {
        x.fillStyle = '#6C6B7A'; x.font = '700 26px ' + SANS;
        x.fillText(blk.k || '', M, y + 26);
        x.fillStyle = '#17171B'; x.font = '800 27px ' + SANS;
        x.textAlign = 'right';
        x.fillText(String(blk.v || ''), W - M, y + 26);
        x.textAlign = 'left';
        y += 46;
      } else if (blk.type === 'text') {
        if (blk.title) {
          x.fillStyle = accent; x.font = '800 24px ' + SANS;
          x.fillText(blk.title, M, y + 24);
          y += 34;
        }
        x.fillStyle = '#2A2937'; x.font = '600 27px ' + SANS;
        var tl = wrapText(x, blk.body || '', maxW).slice(0, blk.maxLines || 4);
        for (var t = 0; t < tl.length; t++) { x.fillText(tl[t], M, y + 30 + t * 40); }
        y += tl.length * 40 + 24;
      } else if (blk.type === 'chips') {
        var cx = M, cy = y + 6;
        x.font = '800 22px ' + SANS;
        var items = blk.items || [];
        for (var c = 0; c < items.length; c++) {
          var label = String(items[c]);
          var tw = x.measureText(label).width;
          if (cx + tw + 44 > W - M) { cx = M; cy += 46; if (cy > limit) break; }
          x.fillStyle = '#F3F0FB';
          roundRect(x, cx, cy, tw + 40, 36, 18); x.fill();
          x.fillStyle = '#5B4EA8';
          x.fillText(label, cx + 20, cy + 25);
          cx += tw + 50;
        }
        y = cy + 56;
      } else if (blk.type === 'score') {
        var items2 = blk.items || [];
        for (var s = 0; s < items2.length; s++) {
          var it = items2[s];
          if (y > limit) break;
          x.fillStyle = '#6C6B7A'; x.font = '800 25px ' + SANS;
          x.fillText(it.k, M, y + 26);
          var bw = maxW - 190;
          x.fillStyle = '#F0EEF7';
          roundRect(x, M, y + 36, bw, 14, 7); x.fill();
          var pct = clamp(Number(it.pct || 0), 0, 100);
          x.fillStyle = it.color || accent;
          roundRect(x, M, y + 36, Math.max(10, bw * pct / 100), 14, 7); x.fill();
          x.fillStyle = '#17171B'; x.font = '800 25px ' + SANS; x.textAlign = 'right';
          x.fillText(String(it.v || (pct + '%')), W - M, y + 24);
          x.textAlign = 'left';
          y += 76;
        }
      } else if (blk.type === 'quote') {
        x.fillStyle = '#FAF8FE';
        roundRect(x, M, y, maxW, 96, 20); x.fill();
        x.fillStyle = accent; x.font = '900 26px ' + SANS;
        x.fillText('“', M + 18, y + 40);
        x.fillStyle = '#3A3944'; x.font = '700 26px ' + SANS;
        var ql = wrapText(x, blk.body || '', maxW - 60).slice(0, 2);
        for (var q = 0; q < ql.length; q++) x.fillText(ql[q], M + 42, y + 40 + q * 36);
        y += 112;
      }
    }

    /* 푸터 */
    var fy = H - 196;
    x.fillStyle = '#FFFFFF';
    roundRect(x, M, fy, maxW, 124, 22); x.fill();
    x.strokeStyle = '#EDEAF6'; x.lineWidth = 2;
    roundRect(x, M, fy, maxW, 124, 22); x.stroke();
    x.fillStyle = accent; x.font = '900 30px ' + SANS;
    x.fillText(o.cta || '너도 해보기 →', M + 26, fy + 52);
    x.fillStyle = '#7A7887'; x.font = '700 24px ' + SANS;
    x.fillText(o.link || 'kimkamatune.github.io/play', M + 26, fy + 92);
    x.textAlign = 'right'; x.fillStyle = '#B4B2C0'; x.font = '700 21px ' + SANS;
    x.fillText(o.note || '재미로 보는 콘텐츠', W - M - 20, fy + 92);
    x.textAlign = 'left';

    /* 워터마크 */
    x.fillStyle = '#B9B6C8'; x.font = '700 22px ' + SANS;
    x.fillText('🎭 김카마 놀이터', M, H - 34);

    function done(url, blob) { cb(null, { url: url, blob: blob, filename: o.filename || ('kimkama-' + Date.now() + '.png') }); }
    if (cv.toBlob) {
      cv.toBlob(function (blob) {
        if (!blob) { cb(new Error('no blob')); return; }
        done(URL.createObjectURL(blob), blob);
      }, 'image/png');
    } else {
      try { done(cv.toDataURL('image/png'), null); } catch (e) { cb(e); }
    }
  }
  K.drawCard = drawCard;

  /* 카드 생성 → 공유(가능하면 파일 공유) 또는 미리보기 */
  function exportCard(opts, shareText) {
    drawCard(opts, function (err, res) {
      if (err) { toast('이미지를 만들지 못했어요. 다른 브라우저로 열어 주세요.'); return; }
      var name = res.filename;
      var canFile = false;
      try {
        if (res.blob && navigator.canShare && window.File) {
          var file = new File([res.blob], name, { type: 'image/png' });
          canFile = navigator.canShare({ files: [file] });
          if (canFile) {
            navigator.share({ files: [file], text: shareText || opts.title || '' })
              .then(function () { toast('공유 창을 열었어요.'); })
              .catch(function () { showPreview(res.url, name); });
            return;
          }
        }
      } catch (e) { canFile = false; }
      showPreview(res.url, name);
    });
  }
  K.exportCard = exportCard;

  /* ---------------- 링크 복사 / 공유 묶음 ---------------- */
  function linkRow(opts) {
    /* opts: {hash, text, title} */
    var url = urlOf(opts.hash);
    return '<div class="share-bar">' +
      '<button class="btn btn-sm btn-soft" type="button" data-kp="copy-link">🔗 링크 복사</button>' +
      '<button class="btn btn-sm btn-line" type="button" data-kp="share-link">📤 공유하기</button>' +
      '</div>';
  }
  K.linkRow = linkRow;

  function bindLinkRow(root, opts) {
    var url = urlOf(opts.hash);
    var copyBtn = $('[data-kp="copy-link"]', root);
    if (copyBtn) copyBtn.addEventListener('click', function () { copy(url, copyBtn, '링크를 복사했어요. 카톡에 붙여넣으세요!'); });
    var shareBtn = $('[data-kp="share-link"]', root);
    if (shareBtn) shareBtn.addEventListener('click', function () {
      shareOrCopy({ title: opts.title || '김카마 놀이터', text: opts.text || '', url: url });
    });
  }
  K.bindLinkRow = bindLinkRow;

  /* ---------------- 라우터 ---------------- */
  function parseHash() {
    var raw = String(location.hash || '').replace(/^#\/?/, '');
    var qs = {};
    var qAt = raw.indexOf('?');
    if (qAt >= 0) {
      var query = raw.slice(qAt + 1);
      raw = raw.slice(0, qAt);
      query.split('&').forEach(function (pair) {
        if (!pair) return;
        var kv = pair.split('=');
        qs[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
      });
    }
    return { id: raw.trim(), params: qs };
  }

  function machineById(id) {
    for (var i = 0; i < K.machines.length; i++) if (K.machines[i].id === id) return K.machines[i];
    return null;
  }
  K.machineById = machineById;

  function renderTabs(activeId) {
    var box = document.getElementById('tabs');
    if (!box) return;
    box.innerHTML = K.machines.map(function (m) {
      return '<button class="tab' + (m.id === activeId ? ' on' : '') + '" type="button" data-tab="' + m.id + '">' +
        m.emoji + ' ' + esc(m.name) + '</button>';
    }).join('');
  }

  function render() {
    var route = parseHash();
    var app = document.getElementById('app');
    if (!app) return;
    if (!route.id) route.id = 'home';
    var machine = machineById(route.id);
    renderTabs(machine ? machine.id : 'home');
    app.innerHTML = '';
    if (machine) {
      machine.render(app, route.params);
    } else if (K.renderHome) {
      K.renderHome(app);
    } else {
      app.innerHTML = '<p class="foot">화면을 찾지 못했어요.</p>';
    }
    window.scrollTo(0, 0);
  }
  K.render = render;

  function go(hash) {
    if (('#' + (location.hash || '').replace(/^#/, '')) === hash) { render(); return; }
    location.hash = hash;
  }
  K.go = go;

  document.addEventListener('click', function (e) {
    var tab = e.target.closest ? e.target.closest('[data-tab]') : null;
    if (tab) { go('#' + tab.getAttribute('data-tab')); return; }
    var back = e.target.closest ? e.target.closest('[data-back]') : null;
    if (back) { e.preventDefault(); go('#/'); }
  });

  window.addEventListener('hashchange', render);

  /* 첫 진입: 최상단 '링크 복사' */
  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('copy-home');
    if (btn) btn.addEventListener('click', function () { copy(HOME_TEXT, btn, '놀이터 링크를 복사했어요!'); });
  });

  /* 앱 시작 */
  K.start = function (machines, renderHome) {
    K.machines = machines || [];
    K.renderHome = renderHome;
    var btn = document.getElementById('copy-home');
    if (btn) btn.addEventListener('click', function () { copy(HOME_TEXT, btn, '놀이터 링크를 복사했어요!'); });
    render();
  };

  window.K = K;
})();
