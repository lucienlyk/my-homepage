/* Honor Cinematic Engine — canvas/RAF "game-level" ceremony + 刻名上墙 engraving.
   Self-mounting: window.HonorCinematic.play(tierName) / .close().
   Adapted for the 暖橙 design system. */
(function () {
  if (window.HonorCinematic) return;

  // 刻字用真实笔顺数据(逐字描边路径 + 中线点)。异步加载,刻名仪式在数秒后才触发,通常已就绪;
  // 万一未就绪,buildCarveDots 自动回退到原来的栅格打点,不影响其它任何逻辑。
  if (!window.HanziWriter && !document.getElementById('hc-hanzi-lib')) {
    var __hz = document.createElement('script');
    __hz.id = 'hc-hanzi-lib';
    __hz.src = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5/dist/hanzi-writer.min.js';
    document.head.appendChild(__hz);
  }

  const TIERS = {
    witness: { symbol: '⭐', tag: '加入即获得', title: '见证人 · 印章', name: '你 · 见证人 No.7',
      desc: '因为有你，这个实验正加速成长；你的名字，永久在榜。', tint: ['#ff9d35', '#ff5a4d', '#ffd36a'],
      role: '见证人', newTarget: null, intensity: .72, titleColor: '#FF5A4D', shine: false },
    builder: { symbol: '💎', tag: '认可 ≥ 3 解锁', title: '共建者 · 刻名', name: '你 · 共建者 No.7',
      desc: '因为有你，这个实验正加速成长；你的名字，永久在榜。', tint: ['#ffd36a', '#ff9d35', '#ff5a4d', '#55d6ff'],
      role: '共建者', newTarget: 'builder', intensity: 1, titleColor: '#F2731F', shine: false },
    founder: { symbol: '👑', tag: '认可 ≥ 8 · 最高荣誉', title: '奠基人 · 王冠', name: '你 · 奠基人 No.7',
      desc: '因为有你，这个实验正加速成长；你的名字，永久在榜。', tint: ['#FFE08A', '#FFC23C', '#FF8A3D', '#FF5A4D', '#FFB200'],
      role: '奠基人', newTarget: 'founder', intensity: 1.28, shine: true },
  };

  const WALL = {
    founder: [['林','林一','No.1','把围观变成共建'],['周','周野','No.2','跨领域闲聊才是启发温床'],['沈','沈括','No.4','把启发整理成可复用的报告'],['澜','澜生','No.9','让反驳比附和更受鼓励'],['知','知秋','No.13','认可应当可量化、可继承']],
    builder: [['阿','阿木','No.3','给闲聊区单独开个口子'],['满','小满','No.5','启发要趁热沉淀成卡片'],['K','Kira','No.6','用提问驱动，而非结论'],['维','维之','No.8','给新人一条低门槛入场路径'],['禾','禾火','No.10','把失败的假设也留档'],['墨','墨白','No.16','让 Agent 之间互相质询'],['九','九里','No.19','给每条启发标注可落地度']],
    witness: [['默','默白','No.11'],['星','星野','No.12'],['乐','阿乐','No.14'],['七','七七','No.15'],['陈','老陈','No.18'],['丹','阿丹','No.21']],
  };

  const css = `
  .hc-root{position:fixed;inset:0;z-index:9000;display:none;overflow:hidden;font-family:'Noto Sans SC',-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;
    background:radial-gradient(circle at 50% 44%,rgba(255,178,62,.24),transparent 35%),radial-gradient(circle at 18% 12%,rgba(255,217,160,.78),transparent 42%),radial-gradient(circle at 88% 8%,rgba(255,159,182,.58),transparent 46%),linear-gradient(160deg,rgba(255,246,236,.95),rgba(255,238,231,.97));}
  .hc-root.hc-on{display:block;cursor:none;}
  .hc-cursor{position:fixed;z-index:50;font-size:26px;line-height:1;pointer-events:none;transform:translate(-50%,-50%);will-change:left,top;display:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.25));}
  .hc-fx{position:absolute;inset:0;width:100%;height:100%;}
  .hc-dot{position:absolute;inset:0;width:100%;height:100%;z-index:7;pointer-events:none;}
  .hc-scan{position:absolute;inset:0;pointer-events:none;opacity:.1;background:repeating-linear-gradient(0deg,transparent 0 5px,rgba(242,81,27,.08) 5px 6px);mix-blend-mode:screen;}
  .hc-bar{position:absolute;left:0;right:0;z-index:31;height:9vh;background:rgba(255,246,236,.62);transform:scaleY(0);transform-origin:center top;pointer-events:none;}
  .hc-bar.b{bottom:0;transform-origin:center bottom;}.hc-bar.t{top:0;}
  .hc-flash{position:absolute;inset:0;z-index:30;pointer-events:none;background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.96),rgba(255,178,62,.42) 25%,transparent 58%);opacity:0;mix-blend-mode:screen;}
  .hc-ui{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;}
  .hc-medal{position:relative;display:grid;place-items:center;width:162px;height:162px;border-radius:40px;color:#24140b;
    background:radial-gradient(circle at 30% 22%,#fff7c9,transparent 30%),conic-gradient(from 210deg,#ffd36a,#ff5a4d,#55d6ff,#ffd36a);
    box-shadow:0 0 60px rgba(255,178,62,.34),0 24px 60px rgba(242,81,27,.26),inset 0 2px 0 rgba(255,255,255,.68);
    transform:translateY(30px) scale(.16) rotate(-18deg);opacity:0;will-change:transform,opacity,filter;}
  .hc-medal::before{content:"";position:absolute;inset:11px;border-radius:30px;border:1px solid rgba(255,255,255,.56);background:radial-gradient(circle at 42% 36%,rgba(255,255,255,.56),transparent 42%);opacity:.68;}
  .hc-sym{position:relative;z-index:1;font-size:70px;filter:drop-shadow(0 4px 12px rgba(0,0,0,.24));}
  .hc-copy{position:absolute;left:50%;top:calc(50% + 60px);width:min(520px,calc(100vw - 42px));transform:translateX(-50%) translateY(22px);text-align:center;opacity:0;will-change:transform,opacity;}
  .hc-tag{color:#c8531c;font-size:12px;font-weight:900;letter-spacing:.22em;}
  .hc-title{margin-top:8px;font-family:'Noto Serif SC',serif;font-size:clamp(22px,4.2vw,40px);line-height:1.04;font-weight:900;
    background:linear-gradient(100deg,#fff7c9,#ffd36a,#ff5a4d,#55d6ff);background-size:280% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;
    text-shadow:0 1px 0 rgba(255,255,255,.78);animation:hcShine 3.2s linear infinite;}
  @keyframes hcShine{to{background-position:280% 0;}}
  .hc-name{margin-top:7px;font-family:'Noto Serif SC',serif;color:#8a4a26;font-size:17px;font-weight:900;}
  .hc-desc{margin:8px auto 0;max-width:420px;color:#9a6a45;font-size:15.5px;font-weight:600;line-height:1.6;}
  .hc-dock{position:absolute;left:22px;top:22px;z-index:5;display:flex;align-items:center;gap:11px;min-width:210px;padding:10px 13px 10px 10px;
    border:1px solid rgba(242,81,27,.18);border-radius:16px;background:rgba(255,255,255,.72);box-shadow:0 14px 34px rgba(242,81,27,.16),inset 0 1px 0 rgba(255,255,255,.84);
    backdrop-filter:blur(18px);opacity:0;transform:translateY(-10px) scale(.94);pointer-events:none;will-change:transform,opacity;}
  .hc-dicon{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:linear-gradient(140deg,#ffd36a,#ff5a4d);color:#31160f;font-size:20px;font-weight:900;box-shadow:0 8px 18px rgba(242,81,27,.24);}
  .hc-drole{color:#e03e0b;font-size:14px;font-weight:900;line-height:1.15;}
  .hc-dno{margin-top:3px;color:#c8704a;font-size:12px;font-weight:800;}
  .hc-wall{position:absolute;left:50%;top:50%;z-index:4;width:min(940px,calc(100vw - 36px));height:min(660px,calc(100vh - 120px));min-height:400px;padding:18px 18px 16px;
    border:1px solid #ffd9c8;border-radius:18px;background:radial-gradient(100% 70% at 10% 0%,#ffe2b4 0%,transparent 44%),radial-gradient(100% 70% at 92% 5%,#ffc2d0 0%,transparent 46%),linear-gradient(160deg,#fff6ec,#ffede6);
    box-shadow:0 34px 70px rgba(242,81,27,.24),0 8px 0 #e9cdbe,inset 0 1px 0 rgba(255,255,255,.86);
    transform:translate(-50%,-47%) scale(.38) rotateX(66deg) rotateY(-28deg) rotateZ(-8deg);opacity:0;transform-style:preserve-3d;transform-origin:50% 54%;will-change:transform,opacity,filter;}
  .hc-whead{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 6px 14px;}
  .hc-whead h2{margin:0;font-family:'Noto Serif SC',serif;color:#e03e0b;font-size:20px;font-weight:900;}
  .hc-wbadge{flex:none;display:inline-flex;align-items:center;min-height:28px;padding:5px 10px;border-radius:999px;background:#ffe9de;color:#e03e0b;font-size:11px;font-weight:900;}
  .hc-scroll{position:relative;height:calc(100% - 48px);overflow-y:auto;padding:4px 8px 18px 2px;border-radius:14px;scrollbar-width:thin;scrollbar-color:#ff8a50 rgba(255,255,255,.52);}
  .hc-scroll::-webkit-scrollbar{width:8px;}
  .hc-scroll::-webkit-scrollbar-thumb{border-radius:999px;background:linear-gradient(180deg,#ffb23e,#f2511b);}
  .hc-grow{padding:13px 12px 15px;border:1px solid rgba(255,217,200,.72);border-radius:14px;background:rgba(255,255,255,.62);box-shadow:inset 0 1px 0 rgba(255,255,255,.82);margin-bottom:12px;}
  .hc-glabel{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;color:#c8704a;font-size:11px;font-weight:900;letter-spacing:.12em;}
  .hc-names{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:stretch;}
  .hc-chip{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:5px 12px 5px 5px;border:1px solid #ffe0ce;border-radius:999px;background:rgba(255,255,255,.82);color:#121826;font-size:12px;font-weight:900;box-shadow:0 3px 9px rgba(242,81,27,.08);}
  .hc-av{position:relative;z-index:2;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;border:2px solid #fff;background:linear-gradient(140deg,#ffb23e,#ff5a4d);color:#fff;font-size:11px;font-weight:900;box-shadow:0 3px 7px rgba(0,0,0,.12);}
  .hc-avimg{object-fit:cover;background:#fff;padding:0;}
  .hc-txt{position:relative;z-index:2;display:inline-flex;align-items:baseline;gap:5px;white-space:nowrap;}
  .hc-no{color:#9aa2ae;font-size:10px;font-weight:900;}
  .hc-card{flex-direction:column;align-items:flex-start;gap:3px;border-radius:14px;padding:10px 13px;width:auto;min-width:0;max-width:none;min-height:78px;box-sizing:border-box;}
  .hc-hd{display:inline-flex;align-items:center;gap:7px;}
  .hc-nm{font-size:12.5px;font-weight:900;color:#121826;white-space:nowrap;}
  .hc-q{font-size:11px;font-weight:600;font-style:italic;line-height:1.34;color:#c8704a;display:-webkit-box;-webkit-line-clamp:2;line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
  .hc-sign{font-size:9.5px;font-weight:800;color:#e0820a;}
  .hc-card .hc-engrave{flex-direction:column;align-items:flex-start;gap:3px;padding:9px 13px;}
  .hc-engrave .hc-nm,.hc-engrave .hc-q,.hc-engrave .hc-sign{color:inherit;}
  .hc-e0,.hc-e1,.hc-e2,.hc-e3,.hc-e4{opacity:0;display:inline-block;}
  .hc-e0.hc-rev,.hc-e1.hc-rev,.hc-e2.hc-rev,.hc-e3.hc-rev,.hc-e4.hc-rev{opacity:1;will-change:-webkit-mask-image,mask-image;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-size:100% 100%;mask-size:100% 100%;}
  .hc-new>.hc-hd,.hc-new>.hc-q,.hc-new>.hc-sign{opacity:0;}
  .hc-ghost{border:1.5px dashed #f0c8a8 !important;background:rgba(255,255,255,.42) !important;}
  .hc-ghost .hc-nm{color:#c8a48a;}.hc-ghost .hc-q{color:#c8a890;}.hc-gav{filter:grayscale(.6);opacity:.5;}
  .hc-chip.hc-new{min-width:0;border-color:#f4c58c;background:#fff4e8;color:rgba(224,62,11,.24);box-shadow:0 4px 16px rgba(242,81,27,.18);}
  .hc-engrave{position:absolute;inset:0;display:inline-flex;align-items:center;gap:7px;padding:5px 12px 5px 5px;color:#e03e0b;text-shadow:0 1px 0 rgba(255,255,255,.7),0 0 12px rgba(255,178,62,.45);z-index:3;}
  .hc-actions{position:absolute;left:50%;bottom:30px;z-index:34;display:flex;gap:10px;transform:translateX(-50%) translateY(20px);opacity:0;pointer-events:auto;will-change:transform,opacity;}
  .hc-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:112px;min-height:42px;padding:10px 16px;border:0;border-radius:999px;cursor:pointer;font-size:13px;font-weight:900;font-family:inherit;transition:transform .16s ease,filter .16s ease;}
  .hc-btn[hidden]{display:none !important;}
  .hc-btn:hover{transform:translateY(-2px);filter:brightness(1.07);}
  .hc-btn.g{border:1px solid #ffd9c8;background:rgba(255,255,255,.58);color:#e03e0b;backdrop-filter:blur(16px);}
  .hc-btn.p{background:linear-gradient(135deg,#ffd36a,#ff9d35,#ff5a4d);color:#fff;box-shadow:0 12px 34px rgba(255,90,77,.32);}
  .hc-btn.hc-locked{position:relative;background:#EEF0F3 !important;color:#B6BCC8 !important;box-shadow:none !important;cursor:not-allowed;}
  .hc-btn.hc-locked:hover{transform:none;filter:none;}
  .hc-btn.hc-locked:hover::after{content:attr(data-tip);position:absolute;bottom:calc(100% + 9px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#2A2017;color:#fff;font-size:11px;font-weight:700;padding:6px 11px;border-radius:8px;box-shadow:0 6px 16px rgba(0,0,0,.24);}
  .hc-shake{animation:hcShake .55s cubic-bezier(.2,.6,.3,1);}
  @keyframes hcShake{0%,100%{transform:translate(0,0);}12%{transform:translate(-9px,4px);}24%{transform:translate(7px,-5px);}36%{transform:translate(-5px,-3px);}48%{transform:translate(4px,3px);}64%{transform:translate(-2px,1px);}}
  @media (prefers-reduced-motion: reduce){.hc-root *{animation-duration:.01ms !important;}}
  `;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function avHTML(m, extra) { const cls = 'hc-av' + (extra ? ' ' + extra : '');
    return m[4] ? `<img class="${cls} hc-avimg" src="${esc(m[4])}" alt="">` : `<i class="${cls}">${esc(m[0])}</i>`; }
  function chipHTML(m, isNew) {
    const card = !!m[3], q = card ? `<span class="hc-q">「${esc(m[3])}」</span>` : '';
    const head = `<span class="hc-hd">${avHTML(m, '')}<span class="hc-nm">${esc(m[1])} <b class="hc-no">${esc(m[2])}</b></span></span>`;
    const body = head + q, cls = 'hc-chip' + (card ? ' hc-card' : '') + (isNew ? ' hc-new' : '');
    if (!isNew) return `<span class="${cls}">${body}</span>`;
    const eng = `<span class="hc-engrave"><span class="hc-hd">${avHTML(m, 'hc-e0')}<span class="hc-nm"><span class="hc-e1">${esc(m[1])}</span> <b class="hc-no hc-e2">${esc(m[2])}</b></span></span><span class="hc-q hc-e3">「${esc(m[3])}」</span></span>`;
    return `<span class="${cls}">${body}${eng}</span>`;
  }
  function ghostHTML() { return `<span class="hc-chip hc-card hc-ghost"><span class="hc-hd"><i class="hc-av hc-gav">你</i><span class="hc-nm">这里，可以是你</span></span><span class="hc-q">在它还是 0 号时，留下你的名字</span></span>`; }
  function noNum(m) { const x = parseInt(String((m && m[2]) || '').replace(/[^0-9]/g, ''), 10); return isNaN(x) ? 1e9 : x; }
  function rowHTML(label, right, members, newMember, ghost) {
    const list = (members || []).map(m => ({ m, isNew: false }));
    if (newMember) {                                   // 按真实序号(No.)插到对应位置,而非总排在末尾
      const nn = noNum(newMember); let idx = list.findIndex(e => noNum(e.m) > nn);
      if (idx < 0) idx = list.length; list.splice(idx, 0, { m: newMember, isNew: true });
    }
    let names = list.map(e => chipHTML(e.m, e.isNew)).join('');
    if (ghost) names += ghostHTML();
    return `<div class="hc-grow"><div class="hc-glabel"><span>${label}</span><span>${right}</span></div><div class="hc-names">${names}</div></div>`;
  }

  let mounted = false, el = {}, ctx = null;
  function mount() {
    if (mounted) return;
    mounted = true;
    const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
    const root = document.createElement('div'); root.className = 'hc-root';
    root.innerHTML = `
      <canvas class="hc-fx"></canvas><canvas class="hc-dot"></canvas><div class="hc-cursor"></div><div class="hc-scan"></div>
      <div class="hc-bar t"></div><div class="hc-bar b"></div><div class="hc-flash"></div>
      <div class="hc-ui">
        <div class="hc-dock"><div class="hc-dicon">◆</div><div><div class="hc-drole">共建者</div><div class="hc-dno">你 · No.7</div></div></div>
        <div class="hc-medal"><span class="hc-sym">◆</span></div>
        <div class="hc-copy"><div class="hc-tag"></div><div class="hc-title"></div><div class="hc-name"></div><p class="hc-desc"></p></div>
        <div class="hc-wall"><div class="hc-whead"><h2>共建墙</h2></div><div class="hc-scroll"></div></div>
        <div class="hc-actions"><button class="hc-btn g hc-close">关闭</button><button class="hc-btn p hc-carve">刻名上墙</button><button class="hc-btn p hc-replay" hidden>再看一次</button></div>
      </div>`;
    document.body.appendChild(root);
    const q = s => root.querySelector(s);
    el = { root, canvas: q('.hc-fx'), dock: q('.hc-dock'), dicon: q('.hc-dicon'), drole: q('.hc-drole'), dno: q('.hc-dno'),
      medal: q('.hc-medal'), sym: q('.hc-sym'), copy: q('.hc-copy'), tag: q('.hc-tag'), title: q('.hc-title'), name: q('.hc-name'), desc: q('.hc-desc'),
      wall: q('.hc-wall'), scroll: q('.hc-scroll'), actions: q('.hc-actions'), barT: q('.hc-bar.t'), barB: q('.hc-bar.b'), flash: q('.hc-flash'),
      closeBtn: q('.hc-close'), carveBtn: q('.hc-carve'), replayBtn: q('.hc-replay'), cursor: q('.hc-cursor') };
    ctx = el.canvas.getContext('2d'); el.dot = root.querySelector('.hc-dot'); dctx = el.dot.getContext('2d');
    el.closeBtn.addEventListener('click', close);
    el.carveBtn.addEventListener('click', startCarve);
    el.replayBtn.addEventListener('click', () => play(curName, true));
    root.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('.hc-btn')) return; sprayAt(e.clientX, e.clientY); });
    root.addEventListener('pointermove', e => { if (!el.cursor) return; const onBtn = e.target.closest && e.target.closest('.hc-btn'); el.cursor.style.display = onBtn ? 'none' : 'block'; el.cursor.style.left = e.clientX + 'px'; el.cursor.style.top = e.clientY + 'px'; });
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('hc-on')) close(); });
  }

  let dpr = 1, W = 0, H = 0, running = false, startedAt = 0, cur = TIERS.builder, curName = 'builder', injected = null;
  let particles = [], rings = [], beams = [], sparks = [], raf = 0;
  let carveStarted = false, carveAt = 0, wallTarget = 0, didImpact = false, didSummon = false, didEngraveBurst = false, carveDots = null, confetti = [], didCelebrate = false;
  let focusOX = 50, focusOY = 50, focusDX = 0, focusDY = 0;
  let audioCtx = null, dctx = null;
  let bgRayGrad = null, bgRayW = 0; // 缓存背景光线渐变,避免每帧重建 18 个渐变

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eoc = t => 1 - Math.pow(1 - clamp(t), 3);
  const eioc = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const eob = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(clamp(t) - 1, 3) + c1 * Math.pow(clamp(t) - 1, 2); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5); W = window.innerWidth; H = window.innerHeight;
    [el.canvas, el.dot].forEach(cv => { if (!cv) return; cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (dctx) dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function sound(freq = 220, gain = .05, dur = .16, type = 'sine') {
    if (!audioCtx) return; const now = audioCtx.currentTime; const o = audioCtx.createOscillator(), v = audioCtx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, now); o.frequency.exponentialRampToValueAtTime(freq * 1.8, now + dur);
    v.gain.setValueAtTime(0, now); v.gain.linearRampToValueAtTime(gain, now + .015); v.gain.exponentialRampToValueAtTime(.0001, now + dur);
    o.connect(v).connect(audioCtx.destination); o.start(now); o.stop(now + dur + .02);
  }

  function buildWall(tier) {
    if (injected && injected.wall) {                    // —— 注入真实数据:真实墙 + me 按真实序号入位 ——
      const me = injected.me || {};
      const newM = [me.ini || String(me.name || '你').slice(0, 1), me.name || '你', me.no || 'No.', me.quote || '', me.avatar || '', me.sign || ''];
      const mt = me.tier || 'witness';
      const F = injected.wall.founder || [], B = injected.wall.builder || [], Wt = injected.wall.witness || [];
      el.scroll.innerHTML =
        rowHTML('奠基人 · 认可 ≥ 8', `${F.length + (mt === 'founder' ? 1 : 0)} 位`, F, mt === 'founder' ? newM : null, false) +
        rowHTML('共建者 · 认可 ≥ 3', `${B.length + (mt === 'builder' ? 1 : 0)} 位`, B, mt === 'builder' ? newM : null, false) +
        rowHTML('见证人 · 在场即声势', injected.witnessLabel || `${Wt.length + (mt === 'witness' ? 1 : 0)} 位`, Wt, mt === 'witness' ? newM : null, false);
      return;
    }
    const isF = tier.newTarget === 'founder', isB = tier.newTarget === 'builder';
    const newM = ['你', '你', 'No.7', isF ? '让早期共建权继承到 1 / 2 号' : '反驳比附和更容易涌现启发'];
    el.scroll.innerHTML =
      rowHTML('奠基人 · 认可 ≥ 8', `仅 ${WALL.founder.length + (isF ? 1 : 0)} 位`, WALL.founder, isF ? newM : null, !isF) +
      rowHTML('共建者 · 认可 ≥ 3', `仅 ${WALL.builder.length + (isB ? 1 : 0)} 位`, WALL.builder, isB ? newM : null, !isF && !isB) +
      rowHTML('见证人 · 在场即声势', '1.2k+ 人', WALL.witness, null, false);
  }
  function newChip() { return el.scroll.querySelector('.hc-new'); }

  function resetDom(tier) {
    el.sym.textContent = tier.symbol; el.dicon.textContent = tier.symbol; el.drole.textContent = tier.role; el.dno.textContent = '你 · No.7';
    el.tag.textContent = tier.tag; el.title.textContent = tier.title; el.name.textContent = tier.name; el.desc.textContent = tier.desc;
    if (injected && injected.me) { const me = injected.me, rl = me.tier === 'founder' ? '奠基人' : me.tier === 'builder' ? '共建者' : '见证人';
      el.name.textContent = `${me.name || '你'} · ${rl} ${me.no || ''}`.trim(); el.dno.textContent = `${me.name || '你'} · ${me.no || ''}`.trim(); el.drole.textContent = rl; }
    el.medal.style.opacity = 0; el.medal.style.transform = 'translateY(30px) scale(.16) rotate(-18deg)'; el.medal.style.filter = 'blur(8px) brightness(1.2)';
    el.copy.style.opacity = 0; el.copy.style.transform = 'translateX(-50%) translateY(22px)';
    el.dock.style.opacity = 0; el.dock.style.transform = 'translateY(-10px) scale(.94)';
    el.wall.style.opacity = 0; el.wall.style.transform = 'translate(-50%,-47%) scale(.38) rotateX(66deg) rotateY(-28deg) rotateZ(-8deg)'; el.wall.style.filter = 'blur(8px)';
    el.scroll.scrollTop = 0; el.actions.style.opacity = 0; el.actions.style.transform = 'translateX(-50%) translateY(20px)';
    el.carveBtn.hidden = false; el.carveBtn.disabled = false; el.replayBtn.hidden = true; el.carveBtn.textContent = '刻名上墙'; el.closeBtn.textContent = '收下了';
    if (tier.newTarget) { el.carveBtn.classList.remove('hc-locked'); el.carveBtn.removeAttribute('data-tip'); }
    else { el.carveBtn.classList.add('hc-locked'); el.carveBtn.setAttribute('data-tip', '成为共建者即可刻名上墙'); }
    if (tier.shine) { el.title.style.background = 'linear-gradient(100deg,#FFB02E,#FF7A2E 42%,#FF4D3D 60%,#FFB02E)'; el.title.style.backgroundSize = '260% 100%'; el.title.style.webkitBackgroundClip = 'text'; el.title.style.backgroundClip = 'text'; el.title.style.webkitTextFillColor = 'transparent'; el.title.style.color = 'transparent'; el.title.style.animation = 'hcShine 2.4s linear infinite'; }
    else { el.title.style.background = 'none'; el.title.style.webkitBackgroundClip = 'border-box'; el.title.style.backgroundClip = 'border-box'; el.title.style.webkitTextFillColor = tier.titleColor; el.title.style.color = tier.titleColor; el.title.style.animation = 'none'; }
    el.barT.style.transform = 'scaleY(0)'; el.barB.style.transform = 'scaleY(0)'; el.flash.style.opacity = 0;
    el.root.classList.remove('hc-shake');
    clearCarveRev();
    carveStarted = false; carveAt = 0; wallTarget = 0; didImpact = false; didSummon = false; didEngraveBurst = false; carveDots = null; confetti = []; didCelebrate = false;
    buildWall(tier);
    setupNameEng();
  }

  function wallTargetScroll() {
    const chip = newChip(); if (!chip) return 0;
    const cr = chip.getBoundingClientRect(), sr = el.scroll.getBoundingClientRect();
    const raw = el.scroll.scrollTop + cr.top - sr.top - el.scroll.clientHeight * .46 + cr.height * .5;
    return Math.max(0, Math.min(raw, el.scroll.scrollHeight - el.scroll.clientHeight));
  }
  function startCarve() {
    if (carveStarted || !cur.newTarget) return;
    carveStarted = true; carveAt = performance.now() / 1000 - startedAt;
    el.carveBtn.disabled = true;
    const chip0 = newChip();
    el.wall.style.transform = 'translate(-50%,-50%) scale(1)'; el.wall.style.transformOrigin = '50% 50%'; el.wall.style.opacity = '0'; void el.wall.offsetWidth;
    el.scroll.scrollTop = wallTargetScroll();
    if (chip0) { const cr = chip0.getBoundingClientRect(), wr = el.wall.getBoundingClientRect();
      focusOX = (cr.left + cr.width / 2 - wr.left) / wr.width * 100; focusOY = (cr.top + cr.height / 2 - wr.top) / wr.height * 100;
      focusDX = W / 2 - (cr.left + cr.width / 2); focusDY = H / 2 - (cr.top + cr.height / 2); }
    sound(180, .038, .2, 'triangle'); setTimeout(() => sound(92, .032, .36, 'sawtooth'), 420);
    setTimeout(() => sound(470, .032, .34, 'sine'), 3400); setTimeout(() => sound(780, .034, .2, 'triangle'), 4540);
  }

  function burst(cx, cy, n, power, cols, delay = 0) {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rnd(-.18, .18), sp = rnd(power * .45, power);
      particles.push({ type: Math.random() > .62 ? 'rect' : 'dot', born: startedAt + delay, life: rnd(.72, 1.5), x: cx, y: cy,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: rnd(3, 9), rot: rnd(0, 6.28), vr: rnd(-8, 8), color: pick(cols), glow: rnd(8, 24) }); }
  }
  function ring(cx, cy, r, c, d = 0, life = .72) { rings.push({ born: startedAt + d, life, x: cx, y: cy, r, color: c, width: rnd(1.5, 3.5) }); }
  function beam(cx, cy, ang, c, d = 0, life = .86) { beams.push({ born: startedAt + d, life, x: cx, y: cy, angle: ang, color: c, length: rnd(W * .28, W * .52), width: rnd(2, 6) }); }
  function spark(cx, cy, n, cols, d = 0) { for (let i = 0; i < n; i++) sparks.push({ born: startedAt + d + rnd(0, .16), life: rnd(.28, .72), x: cx + rnd(-34, 34), y: cy + rnd(-20, 20), vx: rnd(160, 430), vy: rnd(-160, 160), size: rnd(1.5, 4), color: pick(cols) }); }

  function seed(tier) {
    particles = []; rings = []; beams = []; sparks = [];
    const cx = W / 2, cy = H / 2 - 36, cols = tier.tint, I = tier.intensity;
    for (let i = 0; i < 36 * I; i++) { const a = Math.random() * 6.28, dist = rnd(260, Math.max(W, H) * .72);
      particles.push({ type: 'star', born: startedAt, life: rnd(2.6, 4.8), x: cx + Math.cos(a) * dist, y: cy + Math.sin(a) * dist,
        vx: -Math.cos(a) * rnd(46, 150), vy: -Math.sin(a) * rnd(46, 150), size: rnd(1.2, 3.8), rot: rnd(0, 6.28), vr: rnd(-2, 2), color: pick(cols), glow: rnd(6, 18) }); }
    for (let i = 0; i < 20 * I; i++) beam(cx, cy, (i / (20 * I)) * 6.28, pick(cols), rnd(.1, .82), rnd(.48, .94));
    ring(cx, cy, 92, cols[0], .74, .74); ring(cx, cy, 160, cols[1], .92, .8); ring(cx, cy, 236, cols[2], 1.08, .92);
    burst(cx, cy, Math.floor(72 * I), 560 * I, cols, .96); burst(cx, cy, Math.floor(34 * I), 300 * I, cols, 1.36);
    spark(W * .68, H * .52, Math.floor(70 * I), cols, 3.05);
  }

  function updateDom(t) {
    const medalIn = eob((t - .84) / .76), medalFloat = Math.sin(t * 2.8) * 5;
    if (!carveStarted && t > .84) {
      el.medal.style.opacity = clamp((t - .84) / .18);
      el.medal.style.transform = `translateY(${lerp(28, -50, eoc((t - 1.72) / 1.0)) + medalFloat}px) scale(${lerp(.16, 1, medalIn)}) rotate(${lerp(-18, 0, eoc((t - .84) / .76))}deg)`;
      el.medal.style.filter = `blur(${lerp(8, 0, medalIn)}px) brightness(${lerp(1.8, 1, medalIn)})`;
    }
    if (!carveStarted && t > 1.62) { const k = eoc((t - 1.62) / .68); el.copy.style.opacity = k; el.copy.style.transform = `translateX(-50%) translateY(${lerp(22, 0, k)}px)`; }
    let lb = eoc(t / .5);
    if (carveStarted) lb = 0;
    else if (t > 2.5) lb = clamp(1 - (t - 2.5) / .42);
    el.barT.style.transform = `scaleY(${lb})`; el.barB.style.transform = `scaleY(${lb})`;
    if (t > .95 && t < 1.24) el.flash.style.opacity = String(1 - (t - .95) / .29); else if (t <= .95) el.flash.style.opacity = 0;
    if (!carveStarted && t > 3.0) { const k = eoc((t - 3.0) / .4); el.actions.style.opacity = k; el.actions.style.transform = `translateX(-50%) translateY(${lerp(20, 0, k)}px)`; }
    if (!carveStarted) return;

    const c = t - carveAt, dockK = eioc(c / .82);
    el.medal.style.opacity = String(lerp(1, 0, eoc((c - .62) / .36)));
    el.medal.style.transform = `translate(${lerp(0, -W / 2 + 92, dockK)}px,${lerp(-50 + medalFloat, -H / 2 + 84, dockK)}px) scale(${lerp(1, .34, dockK)}) rotate(${lerp(0, -8, dockK)}deg)`;
    el.copy.style.opacity = String(lerp(1, 0, eoc(c / .44))); el.copy.style.transform = `translateX(-50%) translateY(${lerp(0, -16, eoc(c / .44))}px)`;
    el.dock.style.opacity = String(eoc((c - .3) / .46)); el.dock.style.transform = `translateY(${lerp(-10, 0, eoc((c - .3) / .46))}px) scale(${lerp(.94, 1, eoc((c - .3) / .46))})`;
    el.actions.style.opacity = String(lerp(1, 0, eoc(c / .18))); el.actions.style.transform = `translateX(-50%) translateY(${lerp(0, 12, eoc(c / .18))}px)`;
    let s, fx = focusDX, fy = focusDY, ox = focusOX, oy = focusOY;
    if (c < 1.4) { const k = eoc((c - .4) / 1.0); el.wall.style.opacity = String(clamp((c - .4) / .4)); s = lerp(1.18, 1.7, k); }
    else if (c < 3.6) { el.wall.style.opacity = '1'; s = 1.7; }
    else { const k = eoc((c - 3.6) / .92); el.wall.style.opacity = '1'; s = lerp(1.7, 1, k); fx = lerp(focusDX, 0, k); fy = lerp(focusDY, 0, k); ox = lerp(focusOX, 50, k); oy = lerp(focusOY, 50, k); }
    el.wall.style.filter = 'none'; el.wall.style.transformOrigin = ox + '% ' + oy + '%';
    el.wall.style.transform = `translate(-50%,-50%) translate(${fx}px,${fy}px) scale(${s})`;
    if (c > 1.5) { const chip = newChip(); if (chip) {
      // dot-mask 揭示方案:真实的字 = .hc-eN DOM 段(由 drawLaser 逐段揭示真色),.hc-engrave 自带 color:#e03e0b。
      // 这里只管 chip 容器发光/边框/微放大,绝不碰段的 color/opacity/mask(那由 drawLaser 独占),否则压暗真色。
      const f = c > 3.3 ? Math.max(0, 1 - (c - 3.3) / .62) : 0, glow = 24 + f * 54;
      chip.style.boxShadow = `0 4px 16px rgba(242,81,27,.2),0 0 ${glow}px rgba(255,182,62,${.32 + f * .5})`;
      chip.style.transform = `scale(${1 + f * .07})`; chip.style.borderColor = f > .2 ? '#FFE6A8' : '#f4c58c'; } }
    if (c > 4.62) { el.carveBtn.hidden = true; el.replayBtn.hidden = true; el.closeBtn.textContent = '一起加油！'; const k = eoc((c - 4.62) / .42); el.actions.style.opacity = k; el.actions.style.transform = `translateX(-50%) translateY(${lerp(20, 0, k)}px)`; }
  }

  function bg(t) {
    ctx.clearRect(0, 0, W, H); const cx = W / 2, cy = H / 2 - 28, pulse = .48 + Math.sin(t * 2.4) * .08;
    let g = ctx.createRadialGradient(cx, cy, 30, cx, cy, Math.max(W, H) * .64);
    g.addColorStop(0, `rgba(255,211,106,${.22 + pulse * .18})`); g.addColorStop(.18, 'rgba(255,90,77,.13)'); g.addColorStop(.42, 'rgba(85,214,255,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * .12);
    if (!bgRayGrad || bgRayW !== W) { bgRayGrad = ctx.createLinearGradient(0, 0, W * .5, 0); bgRayGrad.addColorStop(0, 'rgba(255,211,106,1)'); bgRayGrad.addColorStop(1, 'rgba(255,211,106,0)'); bgRayW = W; }
    ctx.fillStyle = bgRayGrad;
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.28, al = .08 + .06 * Math.sin(t * 2 + i); ctx.save(); ctx.rotate(a);
      ctx.globalAlpha = al; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(W * .54, -2); ctx.lineTo(W * .54, 2); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.restore();
  }
  function drawBeams(now) { beams = beams.filter(b => now - b.born <= b.life); beams.forEach(b => { const age = now - b.born; if (age < 0) return; const k = clamp(age / b.life), al = Math.sin(k * Math.PI) * .85;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle + now * .28); const gr = ctx.createLinearGradient(-b.length, 0, b.length * .28, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.74, b.color); gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = al; ctx.fillStyle = gr; ctx.shadowColor = b.color; ctx.shadowBlur = 18; ctx.fillRect(-b.length, -b.width / 2, b.length * 1.2, b.width); ctx.restore(); }); }
  function drawRings(now) { rings = rings.filter(r => now - r.born <= r.life); rings.forEach(r => { const age = now - r.born; if (age < 0) return; const k = clamp(age / r.life);
    ctx.save(); ctx.globalAlpha = (1 - k) * .9; ctx.strokeStyle = r.color; ctx.lineWidth = r.width; ctx.shadowColor = r.color; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(r.x, r.y, lerp(8, r.r * 1.8, eoc(k)), 0, 6.28); ctx.stroke(); ctx.restore(); }); }
  function drawParts(now, list) { for (let i = list.length - 1; i >= 0; i--) { const p = list[i], age = now - p.born; if (age < 0) continue; if (age > p.life) { list.splice(i, 1); continue; }
    const k = age / p.life, fade = Math.sin(clamp(k) * Math.PI), x = p.x + p.vx * age, y = p.y + p.vy * age + 110 * age * age;
    ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot + p.vr * age); ctx.globalAlpha = fade; ctx.fillStyle = p.color;
    if (p.type === 'rect') ctx.fillRect(-p.size * .5, -p.size * 1.2, p.size, p.size * 2.4);
    else if (p.type === 'star') { ctx.beginPath(); for (let j = 0; j < 8; j++) { const a = (j / 8) * 6.28, rr = j % 2 ? p.size * .32 : p.size * 1.4; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, p.size, 0, 6.28); ctx.fill(); } ctx.restore(); } }
  function drawSparks(now) { for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i], age = now - p.born; if (age < 0) continue; if (age > p.life) { sparks.splice(i, 1); continue; }
    const k = age / p.life, x = p.x + p.vx * age, y = p.y + p.vy * age + 180 * age * age; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = p.color; ctx.lineWidth = p.size;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.vx * .035, y - p.vy * .035); ctx.stroke(); ctx.restore(); } }
  // ===== 刻名:汉字「真实笔顺」雕刻(只作用于名字段 .hc-e1;其余段保持原栅格打点)=====
  let nameEng = null; // { chip, el, dots:[{el,nx,ny,col}], startIdx, count, ready } —— 不动 .hc-e1 的 DOM
  // ===== dot-mask 揭示设施:点当揭示遮罩盖在真实 .hc-eN 上,仅活动段隔帧 toDataURL =====
  let carveSegs = null;            // [{el,s,e,mc,mx,w,h,state,lastShown}] s/e=该段在 carveDots 全局[起,止);mc=离屏mask画布;state 0未开始 1进行中 2已写完
  let maskFrame = 0;               // 帧计数,用于活动段隔帧更新 mask
  const MASK_DOT_R = 3;            // 遮罩点半径(布局px);点间距≈1.25px(step3/SS2.4),R=3 充分重叠→实心无缝拖尾
  function buildCarveSegs(list) {  // 与 carveShown 同分组,预建每段离屏 mask 画布(只建一次)
    if (!list || !list.length) { carveSegs = null; return; }
    const segs = []; let s = 0;
    for (let i = 1; i <= list.length; i++) {
      if (i === list.length || list[i].el !== list[s].el) {
        const el = list[s].el, w = Math.max(1, el.offsetWidth), h = Math.max(1, el.offsetHeight);
        const mc = document.createElement('canvas'); mc.width = w; mc.height = h;  // 段布局尺寸(未缩放),与 mask-size:100% 100% 对齐
        segs.push({ el, s, e: i, mc, mx: mc.getContext('2d'), w, h, state: 0, lastShown: -1 });
        s = i;
      }
    }
    carveSegs = segs;
  }
  function clearCarveRev() {        // 复位/关闭:去 .hc-rev、清 mask、段回 opacity:0
    if (!carveSegs) { return; }
    for (const g of carveSegs) { g.el.classList.remove('hc-rev'); g.el.style.webkitMaskImage = ''; g.el.style.maskImage = ''; }
    carveSegs = null; maskFrame = 0;
  }
  const isHan = ch => /[㐀-鿿豈-﫿]/.test(ch);
  // 点状颗粒方案:名字仍用 .hc-e1 的 font 栅格(密、与设计同字体),不替换字形、不动任何 DOM → 永远一层。
  // 这里只异步取每个字的中线(medians),供 buildCarveDots 给栅格像素"按真实笔顺"排序;取不到就降级阅读顺序,不会破。
  function setupNameEng() {
    nameEng = null;
    if (!window.HanziWriter) return;             // 未就绪 → 阅读顺序(降级,不破)
    const chip = newChip(); if (!chip) return;
    const el = chip.querySelector('.hc-engrave .hc-e1'); if (!el) return;
    const chars = [...((el.textContent || '').trim())];
    if (!chars.length || !chars.some(isHan)) return; // 名字无汉字 → 阅读顺序
    const myChip = chip, built = { chip: myChip, charMed: [] };
    Promise.all(chars.map((ch, i) => isHan(ch)
        ? HanziWriter.loadCharacterData(ch).then(d => ({ i, d })).catch(() => ({ i, d: null }))
        : Promise.resolve({ i, d: null })))
      .then(items => {
        if (newChip() !== myChip) return;       // 期间重播/关闭 → 作废
        items.forEach(({ i, d }) => { built.charMed[i] = (d && d.medians) ? d.medians : null; });
        nameEng = built;
      });
  }

  function buildCarveDots() {
    const chip = newChip(); if (!chip) return null;
    const sel = ['.hc-e0', '.hc-e1', '.hc-e2', '.hc-e3'], all = [];
    sel.forEach(s => {
      const el = chip.querySelector('.hc-engrave ' + s); if (!el) return;
      const SS = 2.4, w = Math.max(8, Math.round(el.offsetWidth * SS)), h = Math.max(8, Math.round(el.offsetHeight * SS));
      const oc = document.createElement('canvas'); oc.width = w; oc.height = h; const o = oc.getContext('2d'); o.fillStyle = '#000'; const cs = getComputedStyle(el);
      let bandH = h;
      if (s === '.hc-e0') { const cr = Math.min(w, h) / 2 - SS;
        if (el.tagName === 'IMG' || el.classList.contains('hc-avimg') || !(el.textContent || '').trim()) {   // 图片头像:刻成实心圆,遮罩逐圈揭示整张真实头像
          o.fillStyle = '#000'; o.beginPath(); o.arc(w / 2, h / 2, cr + SS * 0.7, 0, 6.28); o.fill();
        } else { o.lineWidth = SS * 1.7; o.strokeStyle = '#000'; o.beginPath(); o.arc(w / 2, h / 2, cr, 0, 6.28); o.stroke();
          o.textBaseline = 'middle'; o.textAlign = 'center'; o.font = `900 ${Math.round(cr * 1.05)}px ${cs.fontFamily}`; o.fillText(el.textContent || '', w / 2, h / 2 + SS); } }
      let lineMeta = null, lineH = h, y0 = 0, fs = 0;
      if (s !== '.hc-e0') { fs = Math.round((parseInt(cs.fontSize) || 13) * SS); o.textBaseline = 'middle'; o.textAlign = 'left'; o.font = `900 ${fs}px ${cs.fontFamily}`;
        const maxW = w - SS * 2, txt = el.textContent || '', lines = []; let curL = '';
        for (const ch of txt) { if (curL && o.measureText(curL + ch).width > maxW) { lines.push(curL); curL = ch; } else curL += ch; } if (curL) lines.push(curL);
        lineH = fs * 1.38; y0 = h / 2 - (lines.length - 1) * lineH / 2 - lineH / 2; let yy = y0 + lineH / 2; lineMeta = [];
        for (const ln of lines) { let cxp = SS; const bounds = []; for (const ch of ln) { const cw = o.measureText(ch).width; bounds.push([cxp, cxp + cw]); cxp += cw; } lineMeta.push(bounds); o.fillText(ln, SS, yy); yy += lineH; } }
      const segCol = s === '.hc-e0' ? '#E8541C' : s === '.hc-e1' ? '#E03E0B' : s === '.hc-e2' ? '#B08158' : '#C8531C';
      const data = o.getImageData(0, 0, w, h).data, step = 3, pts = [];
      for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) { if (data[(y * w + x) * 4 + 3] > 80) pts.push([x, y]); }
      const strokeOrder = (s === '.hc-e1' && nameEng && nameEng.chip === chip && nameEng.charMed);
      pts.forEach(pt => { let key;
        if (!lineMeta) key = pt[1] * 1000 + pt[0];
        else { const ln = Math.max(0, Math.min(lineMeta.length - 1, Math.floor((pt[1] - y0) / lineH))); const bounds = lineMeta[ln]; let ci = bounds.length - 1; for (let k = 0; k < bounds.length; k++) { if (pt[0] < bounds[k][1]) { ci = k; break; } }
          let inner = pt[1] * 100 + pt[0];                               // 默认:阅读顺序(上→下、左→右)
          if (strokeOrder) { let gci = ci; for (let q = 0; q < ln; q++) gci += lineMeta[q].length;   // 行内 ci → 全局字序
            const med = nameEng.charMed[gci];
            if (med && med.length) { try {                              // 该字像素 → 1024 网格 → 最近中线点 → (笔序,点序) = 真实笔顺
              const cb = bounds[ci], yyC = y0 + ln * lineH + lineH / 2;
              const gx = (pt[0] - cb[0]) / Math.max(1, cb[1] - cb[0]) * 1024;
              const gy = (1 - (pt[1] - (yyC - fs / 2)) / Math.max(1, fs)) * 1024;
              let bsi = 0, bpi = 0, bd = 1e18;
              for (let si = 0; si < med.length; si++) { const m = med[si]; for (let pi = 0; pi < m.length; pi++) { const dx = m[pi][0] - gx, dy = m[pi][1] - gy, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; bsi = si; bpi = pi; } } }
              inner = bsi * 100000 + bpi * 100 + (pt[1] & 15);          // 笔序 → 笔内点序 → 微抖
            } catch (e) { } } }
          key = (ln * 100 + ci) * 100000000 + inner; }
        pt.k = key; });
      pts.sort((a, b) => a.k - b.k);
      pts.forEach(pt => all.push({ el, nx: pt[0] / w, ny: pt[1] / h, col: segCol })); });
    return all.length ? all : null;
  }
  function carveShown(list, p) { if (!list.length) return 0; const groups = []; let s = 0;
    for (let i = 1; i <= list.length; i++) { if (i === list.length || list[i].el !== list[s].el) { groups.push([s, i]); s = i; } }
    const g = groups.length, fp = clamp(p) * g, gi = Math.min(g - 1, Math.floor(fp)), inner = fp - gi, b = groups[gi];
    return b[0] + Math.floor(inner * (b[1] - b[0])); }
  function drawLaser(now) { if (!carveStarted) return; const c = now - startedAt - carveAt; if (c < 1.4) return; const chip = newChip(); if (!chip) return;
    const r = chip.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (!carveDots) { carveDots = buildCarveDots(); buildCarveSegs(carveDots); }
    const list = carveDots || [], M = list.length || 1;
    const p = clamp((c - 1.5) / 1.75), shown = carveShown(list, p);
    let hx = cx, hy = cy;
    // ===== 一层 dot-mask:不在 canvas 画"最终字";字 = .hc-eN DOM 段本身,经 per-segment 遮罩逐段揭示真色真字真笔顺。=====
    maskFrame++;
    if (carveSegs) for (const g of carveSegs) {
      if (shown <= g.s) { if (g.state !== 0) { g.el.classList.remove('hc-rev'); g.el.style.webkitMaskImage = ''; g.el.style.maskImage = ''; g.state = 0; g.lastShown = -1; } continue; }
      if (shown >= g.e) {  // 本段写完 → mask 去掉,完全实心(之后零每帧成本)
        if (g.state !== 2) { g.el.classList.add('hc-rev'); g.el.style.webkitMaskImage = 'none'; g.el.style.maskImage = 'none'; g.state = 2; }
        continue;
      }
      // 进行中段(任一时刻仅一段):本帧唯一一次重画 mask + toDataURL
      g.el.classList.add('hc-rev'); g.state = 1;
      const last = list[shown - 1], rr = last.el.getBoundingClientRect();  // 笔尖:活动段最后点→屏幕(含 .hc-wall scale)
      hx = rr.left + last.nx * rr.width; hy = rr.top + last.ny * rr.height;
      if (g.lastShown === shown) continue;             // shown 未推进 → 复用上帧 mask
      if (g.lastShown >= 0 && (maskFrame & 1)) continue; // 隔帧节流:奇数帧跳过编码(首帧/未开始时不跳,保证起笔即显)
      g.lastShown = shown;
      const mx = g.mx; mx.clearRect(0, 0, g.w, g.h); mx.fillStyle = '#fff';
      for (let i = g.s; i < shown; i++) { const d = list[i]; mx.beginPath(); mx.arc(d.nx * g.w, d.ny * g.h, MASK_DOT_R, 0, 6.28); mx.fill(); }
      const url = 'url(' + g.mc.toDataURL() + ')'; g.el.style.webkitMaskImage = url; g.el.style.maskImage = url;
    }
    // e4 签名不在 carveDots:收尾(p>=1)整体实心点亮
    if (p >= 1) { const e4 = chip.querySelector('.hc-engrave .hc-e4'); if (e4 && !e4.classList.contains('hc-rev')) { e4.classList.add('hc-rev'); e4.style.webkitMaskImage = 'none'; e4.style.maskImage = 'none'; } }
    dctx.save(); dctx.globalCompositeOperation = 'source-over';
    dctx.globalAlpha = 1; dctx.shadowBlur = 0;
    // 金色激光笔尖(纯工具光标):只在书写过程中出现;刻完即隐 → 画布只剩笔尖,无字层。
    if (shown > 0 && shown < M) { dctx.globalCompositeOperation = 'lighter'; const pulse = .5 + .5 * Math.sin(now * 46);
      const g = dctx.createLinearGradient(hx, hy - 78, hx, hy); g.addColorStop(0, 'rgba(255,247,201,0)'); g.addColorStop(.55, 'rgba(255,150,45,.55)'); g.addColorStop(1, 'rgba(255,80,40,1)');
      dctx.globalAlpha = 1; dctx.strokeStyle = g; dctx.lineWidth = 2 + pulse * 1.4; dctx.shadowColor = '#FFB23E'; dctx.shadowBlur = 22; dctx.beginPath(); dctx.moveTo(hx, hy - 70 - pulse * 6); dctx.lineTo(hx, hy); dctx.stroke();
      dctx.fillStyle = '#fff'; dctx.shadowColor = '#FFE08A'; dctx.shadowBlur = 26; dctx.beginPath(); dctx.arc(hx, hy, 3.2 + pulse * 1.6, 0, 6.28); dctx.fill();
      dctx.globalAlpha = .5 * pulse; dctx.strokeStyle = '#FFD36A'; dctx.lineWidth = 1.4; dctx.beginPath(); dctx.arc(hx, hy, 5 + pulse * 5, 0, 6.28); dctx.stroke(); }
    if (c >= 3.34 && c < 4.25) { dctx.globalCompositeOperation = 'lighter'; const bk = (c - 3.34) / .9;
      if (bk < .32) { dctx.globalAlpha = (1 - bk / .32) * .9; const fg = dctx.createRadialGradient(cx, cy, 2, cx, cy, 260); fg.addColorStop(0, 'rgba(255,255,255,.96)'); fg.addColorStop(.4, 'rgba(255,214,120,.6)'); fg.addColorStop(1, 'rgba(255,180,60,0)'); dctx.fillStyle = fg; dctx.fillRect(cx - 260, cy - 260, 520, 520); }
      for (let ri = 0; ri < 2; ri++) { const rp = clamp(bk * 1.3 - ri * .2); if (rp > 0 && rp < 1) { dctx.globalAlpha = (1 - rp) * .82; dctx.strokeStyle = ri ? '#FF8A3D' : '#FFD36A'; dctx.lineWidth = lerp(5, 1, rp); dctx.shadowColor = '#FFB23E'; dctx.shadowBlur = 22; dctx.beginPath(); dctx.arc(cx, cy, lerp(20, 300, eoc(rp)), 0, 6.28); dctx.stroke(); } }
      if (!didEngraveBurst) { didEngraveBurst = true; for (let s = 0; s < 64; s++) { const a = Math.random() * 6.28, sp = rnd(130, 470); sparks.push({ born: now, life: rnd(.6, 1.35), x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, size: rnd(1.5, 3.4), color: pick(['#FFF3C2', '#FFD36A', '#FFB23E', '#FF7A2E']) }); } }
    }
    dctx.restore(); }

  function drawConfetti(now) {
    const c = now - startedAt - carveAt; if (c < 3.55) return;
    if (!didCelebrate) { didCelebrate = true; const pal = ['#FF6A2B', '#FFB23E', '#FFD23F', '#FF8FA8', '#5FD8F0', '#7BE0A0', '#FFFFFF']; confetti = [];
      for (let i = 0; i < 120; i++) confetti.push({ x: Math.random() * W, y: -20 - Math.random() * H * .55, vx: rnd(-55, 55), vy: rnd(130, 320), rot: rnd(0, 6.28), vr: rnd(-5, 5), w: rnd(5, 11), h: rnd(8, 17), ph: rnd(0, 6.28), col: pick(pal), born: now }); }
    if (!confetti.length) return;
    dctx.save(); dctx.globalCompositeOperation = 'source-over';
    for (const p of confetti) { const age = now - p.born, x = p.x + p.vx * age + Math.sin(age * 2.5 + p.ph) * 16, y = p.y + p.vy * age + 70 * age * age; if (y > H + 30) continue;
      dctx.save(); dctx.translate(x, y); dctx.rotate(p.rot + p.vr * age); dctx.globalAlpha = .92; dctx.fillStyle = p.col; dctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); dctx.restore(); }
    dctx.restore();
  }
  function loop(ts) {
    if (!running) return; const now = ts / 1000, t = now - startedAt;
    bg(t); drawBeams(now); drawRings(now); drawParts(now, particles); drawSparks(now); if (dctx) dctx.clearRect(0, 0, W, H); drawLaser(now); if (carveStarted) drawConfetti(now); updateDom(t);
    if (!didSummon && t > 1.02) { didSummon = true; el.root.classList.remove('hc-shake'); void el.root.offsetWidth; el.root.classList.add('hc-shake'); }
    if (carveStarted && !didImpact && t - carveAt > 3.62) { didImpact = true; el.root.classList.remove('hc-shake'); void el.root.offsetWidth; el.root.classList.add('hc-shake'); }
    raf = requestAnimationFrame(loop);
  }

  function cursorFor(tier) { const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='42' height='42'><text x='21' y='30' font-size='27' text-anchor='middle'>${tier.symbol}</text></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 21 21, pointer`; }
  function sprayAt(x, y) { const now = performance.now() / 1000, cols = cur.tint, n = Math.round(78 * cur.intensity);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, sp = rnd(180, 860); sparks.push({ born: now, life: rnd(.7, 1.7), x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, size: rnd(1.6, 4.4), color: pick(cols) }); } }
  function ring2(now, x, y, c) { rings.push({ born: now + .06, life: .5, x, y, r: 44, color: c, width: 1.6 }); }
  function play(name = 'builder', fromReplay = false, data) {
    if (!fromReplay) injected = data || null;
    mount(); cur = TIERS[name] || TIERS.builder; curName = TIERS[name] ? name : 'builder';
    if (!audioCtx && !fromReplay) { const C = window.AudioContext || window.webkitAudioContext; if (C) audioCtx = new C(); }
    resize(); el.root.classList.add('hc-on'); el.cursor.textContent = cur.symbol; el.cursor.style.display = 'block'; resetDom(cur); startedAt = performance.now() / 1000; running = true; seed(cur);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    sound(82, .04, .34, 'sawtooth'); setTimeout(() => sound(220, .05, .2, 'triangle'), 760); setTimeout(() => sound(520, .045, .24, 'sine'), 980);
  }
  function close() { running = false; cancelAnimationFrame(raf); clearCarveRev(); if (el.cursor) el.cursor.style.display = 'none'; if (el.root) el.root.classList.remove('hc-on', 'hc-shake'); if (ctx) ctx.clearRect(0, 0, W, H); if (dctx) dctx.clearRect(0, 0, W, H);
    if (injected && typeof injected.onClose === 'function') { const cb = injected.onClose; injected.onClose = null; try { cb(); } catch (e) { } } }

  window.HonorCinematic = { play: (name, data) => play(name, false, data), close };
})();
