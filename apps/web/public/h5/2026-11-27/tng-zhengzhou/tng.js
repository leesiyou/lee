
/* TNG 新生代街舞 · 美式复古视觉、Web Audio 实时鼓机合成、五层 3D 景深与全站交互引擎 */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // 1. 极速揭幕切屏动画
  requestAnimationFrame(() => {
    setTimeout(() => root.classList.add('is-ready'), 90);
  });

  // 2. 桌面端美式复古跟随光标
  const cursor = document.getElementById('retro-cursor');
  let mouseNX = 0, mouseNY = 0; // -0.5 .. 0.5 用于首屏 3D 视差
  if (cursor && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', e => {
      root.style.setProperty('--cx', e.clientX + 'px');
      root.style.setProperty('--cy', e.clientY + 'px');
      mouseNX = (e.clientX / Math.max(1, window.innerWidth)) - 0.5;
      mouseNY = (e.clientY / Math.max(1, window.innerHeight)) - 0.5;
    }, { passive: true });

    document.addEventListener('mouseover', e => {
      const hit = e.target.closest('a, button, summary, .image-mask img, .reel img, .bento-card');
      cursor.classList.toggle('is-hover', Boolean(hit));
    });
  }

  // =========================================================================
  // 3. Web Audio 实时频谱分析 + 零依赖街头鼓机合成器 (MPC Beat & Style Synth)
  // =========================================================================
  const track = document.getElementById('soundtrack');
  const toggleBtn = document.getElementById('beat-toggle');
  const beatLabel = toggleBtn?.querySelector('[data-beat-label]');
  const eqBars = toggleBtn ? [...toggleBtn.querySelectorAll('.equalizer i')] : [];

  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let mediaLinked = false;
  let audible = false;

  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (audioCtx && track && !mediaLinked) {
      try {
        const src = audioCtx.createMediaElementSource(track);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.76;
        src.connect(analyser);
        analyser.connect(audioCtx.destination);
        freqData = new Uint8Array(analyser.frequencyBinCount);
        mediaLinked = true;
      } catch {
        mediaLinked = true;
      }
    }
    return audioCtx;
  }

  function updateAudioUI(on, customText) {
    audible = on;
    root.dataset.beat = on ? 'on' : 'off';
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(on));
      toggleBtn.setAttribute('aria-label', customText || (on ? '88.5 BPM · 律动播放中' : '88.5 BPM · 开启原声'));
    }
    if (beatLabel) {
      beatLabel.textContent = customText || (on ? '88.5 BPM · 律动中' : '88.5 BPM · 开启原声');
    }
    document.querySelectorAll('[data-hero-play]').forEach(btn => {
      if (btn.id === 'auto-demo-beat') return;
      btn.textContent = on ? '⏸ 暂停 88.5 BPM 课堂原声' : '▶ 试听 88.5 BPM 课堂律动';
    });
  }

  function toggleSoundtrack() {
    if (!track) return;
    ensureAudioContext();
    if (!track.paused || audible) {
      track.pause();
      updateAudioUI(false);
    } else {
      track.volume = 0.88;
      track.play().then(() => updateAudioUI(true)).catch(() => updateAudioUI(false, '点此开启原声'));
    }
  }

  toggleBtn?.addEventListener('click', toggleSoundtrack);
  document.querySelectorAll('[data-hero-play]').forEach(btn => {
    btn.addEventListener('click', toggleSoundtrack);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && track && !track.paused) {
      track.pause();
      updateAudioUI(false);
    }
  });

  // 合成真实街头鼓机音色：Kick / Snare / Clap / Freeze Hit / HiHat / Funky Cowbell
  function triggerSynth(type) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'kick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.34);
      gain.gain.setValueAtTime(0.95, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.37);
      pulseShock(0.9);
    } else if (type === 'snare') {
      // 军鼓噪声 + 腔体共振
      const len = Math.floor(ctx.sampleRate * 0.18);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.055));
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 950;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.65, now);
      nGain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);

      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
      oGain.gain.setValueAtTime(0.55, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
      pulseShock(0.65);
    } else if (type === 'clap') {
      for (const offset of [0, 0.012, 0.024]) {
        const len = Math.floor(ctx.sampleRate * 0.12);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.032));
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1350;
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.5, now + offset);
        g.gain.exponentialRampToValueAtTime(0.008, now + offset + 0.12);
        src.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        src.start(now + offset);
      }
      pulseShock(0.55);
    } else if (type === 'hey' || type === 'stab') {
      // 美式复古 Funky Brass/Chord Hit 定格重音
      for (const freq of [220, 277.18, 329.63, 415.3]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + 0.24);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2600, now);
        lp.frequency.exponentialRampToValueAtTime(520, now + 0.24);
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.27);
      }
      pulseShock(1.0);
    } else if (type === 'hat') {
      const len = Math.floor(ctx.sampleRate * 0.05);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.012));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const g = ctx.createGain();
      g.gain.value = 0.26;
      src.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    } else if (type === 'zap') {
      // Popping 电子寸劲音效
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.11);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
      pulseShock(0.75);
    }
  }

  let manualBassBoost = 0;
  function pulseShock(amount) {
    manualBassBoost = Math.max(manualBassBoost, amount);
    wakeCanvas();
  }

  // MPC 打击垫绑定 + 键盘 1-4 快捷键 + 自动示范
  const padButtons = [...document.querySelectorAll('.mpc-pad')];
  function hitPadElement(padType) {
    triggerSynth(padType);
    const btn = padButtons.find(b => b.dataset.pad === padType);
    if (!btn) return;
    btn.classList.add('is-triggered');
    setTimeout(() => btn.classList.remove('is-triggered'), 140);
  }

  padButtons.forEach(btn => {
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      hitPadElement(btn.dataset.pad);
    });
  });

  window.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) return;
    const map = { '1': 'kick', '2': 'snare', '3': 'clap', '4': 'hey' };
    if (map[e.key]) hitPadElement(map[e.key]);
  });

  let demoTimer = 0;
  const demoBtn = document.getElementById('auto-demo-beat');
  demoBtn?.addEventListener('click', () => {
    if (demoTimer) {
      clearInterval(demoTimer);
      demoTimer = 0;
      demoBtn.textContent = '▶ 播放 Boom-Bap 示范律动';
      return;
    }
    const pattern = ['kick', 'hat', 'snare', 'kick', 'kick', 'clap', 'snare', 'hey'];
    let step = 0;
    demoBtn.textContent = '⏹ 停止示范律动';
    hitPadElement(pattern[0]);
    step = 1;
    demoTimer = setInterval(() => {
      const s = pattern[step % pattern.length];
      if (s === 'hat') triggerSynth('hat');
      else hitPadElement(s);
      step++;
      if (step >= 16) {
        clearInterval(demoTimer);
        demoTimer = 0;
        demoBtn.textContent = '▶ 播放 Boom-Bap 示范律动';
      }
    }, 338); // ~88.5 BPM 八分音符
  });

  // =========================================================================
  // 4. 五大街舞舞种互动切换 + 舞种专属节奏步进器试听
  // =========================================================================
  const STYLES_DATA = {
    hiphop: {
      watermark: 'HIPHOP',
      age: '启蒙 / 基础皆宜',
      trait: '核心：上下弹性律动 Bounce & 全身松弛协调',
      title: 'HIP-HOP 嘻哈舞',
      desc: '顺着鼓点重拍做膝盖与胸廓的自然弹性起伏，动作大开大合、自由帅气。不苛求柔韧劈叉，能帮害羞或肢体偏紧的孩子快速找到「泡在音乐里」的自信状态。',
      stats: [96, 78, 84, 95],
      bpm: 90,
      pattern: ['kick', 'hat', 'snare', 'hat', 'kick', 'kick', 'clap', 'hey']
    },
    breaking: {
      watermark: 'BREAKING',
      age: '6岁+ 力量与胆量优选',
      trait: '核心：摇滚步 Toprock · 排腿 Footwork · 定格 Freeze',
      title: 'BREAKING 霹雳舞',
      desc: '入选亚运会与奥运会的竞技街舞项目！融合帅气的站立步法、敏捷的手脚支撑转换与极具视觉冲击力的定格造型，全面锻炼核心力量、平衡感与抗挫毅力。',
      stats: [88, 98, 92, 80],
      bpm: 116,
      pattern: ['kick', 'kick', 'snare', 'hat', 'kick', 'snare', 'clap', 'hey']
    },
    popping: {
      watermark: 'POPPING',
      age: '7岁+ 专注与控制优选',
      trait: '核心：肌肉瞬间收紧放松 (Pop) & 清晰机械框架',
      title: 'POPPING 震感舞',
      desc: '依靠肌肉瞬间的发力与放松，把音乐里的每一个鼓点变成肉眼可见的「震感卡点」与波浪传导。极度锻炼孩子对身体各关节的独立控制力与大脑专注度。',
      stats: [94, 86, 98, 82],
      bpm: 102,
      pattern: ['kick', 'zap', 'snare', 'zap', 'kick', 'hat', 'clap', 'zap']
    },
    locking: {
      watermark: 'LOCKING',
      age: '全年龄段快乐感染力',
      trait: '核心：干脆锁住动作 (Lock) · 手腕旋转与互动表情',
      title: 'LOCKING 锁舞',
      desc: '伴随欢快跳跃的 Funk 放克音乐，在快速运动中突然「咔」地定格锁住，配合标志性的手腕花、指人与灿烂笑容，舞台感染力拉满，天性活泼或想练表现力的孩子超爱！',
      stats: [95, 84, 88, 90],
      bpm: 112,
      pattern: ['kick', 'clap', 'snare', 'hat', 'kick', 'clap', 'hey', 'snare']
    },
    jazz: {
      watermark: 'STREET JAZZ',
      age: '启蒙 / 基础 / 编舞优选',
      trait: '核心：挺拔体态延伸 · 利落定点与齐舞气场',
      title: 'JAZZ 爵士舞',
      desc: '兼具力量爆发点与修长干净的肢体线条，注重头肩胸胯的协调隔离与编舞队形美感。既能帮孩子改善含胸驼背、拔高气质，又非常适合在公演舞台上大放异彩。',
      stats: [92, 82, 91, 93],
      bpm: 108,
      pattern: ['kick', 'hat', 'clap', 'hat', 'kick', 'snare', 'clap', 'hey']
    }
  };

  let currentStyleKey = 'hiphop';
  let styleGrooveTimer = 0;
  const styleTabs = [...document.querySelectorAll('.style-tab')];
  const seqDots = [...document.querySelectorAll('#style-sequencer i')];
  const playStyleBtn = document.getElementById('play-style-groove');

  function stopStyleGroove() {
    if (styleGrooveTimer) {
      clearInterval(styleGrooveTimer);
      styleGrooveTimer = 0;
    }
    seqDots.forEach(d => d.classList.remove('is-hit'));
    if (playStyleBtn) playStyleBtn.textContent = '▶ 试听该舞种节奏鼓点';
  }

  function renderStyleCard(key) {
    const item = STYLES_DATA[key];
    if (!item) return;
    currentStyleKey = key;
    stopStyleGroove();

    styleTabs.forEach(t => {
      const active = t.dataset.styleKey === key;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });

    document.getElementById('style-watermark').textContent = item.watermark;
    document.getElementById('style-badge-age').textContent = item.age;
    document.getElementById('style-badge-trait').textContent = item.trait;
    document.getElementById('style-title').textContent = item.title;
    document.getElementById('style-desc').textContent = item.desc;

    item.stats.forEach((val, idx) => {
      const vEl = document.getElementById('stat-v' + (idx + 1));
      const bEl = document.getElementById('stat-b' + (idx + 1));
      if (vEl) vEl.textContent = val + '%';
      if (bEl) bEl.style.setProperty('--val', val + '%');
    });
  }

  styleTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      renderStyleCard(tab.dataset.styleKey);
      triggerSynth('hat');
    });
  });

  playStyleBtn?.addEventListener('click', () => {
    if (styleGrooveTimer) {
      stopStyleGroove();
      return;
    }
    const item = STYLES_DATA[currentStyleKey];
    if (!item) return;
    const stepMs = Math.round((60 / item.bpm) * 500); // 八分音符
    let step = 0;
    playStyleBtn.textContent = '⏹ 停止鼓点试听 (' + item.bpm + ' BPM)';

    const tick = () => {
      const idx = step % 8;
      seqDots.forEach((d, i) => d.classList.toggle('is-hit', i === idx));
      triggerSynth(item.pattern[idx]);
      step++;
      if (step >= 16) stopStyleGroove();
    };
    tick();
    styleGrooveTimer = setInterval(tick, stepMs);
  });

  // =========================================================================
  // 5. 首屏五层 3D 海报景深合成器 + 美式复古错位贴纸描边 + 暗房快门曝光
  // =========================================================================
  const coverShot = document.querySelector('.hero-shot');
  const original = coverShot?.querySelector('.cover-original');
  const backdrop = document.getElementById('cover-backdrop');
  const cutout = document.getElementById('cover-cutout');
  const classroom = [...document.querySelectorAll('.lesson-mask img')];

  const clamp = v => Math.max(0, Math.min(1, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const sweep = (a, b, t) => ease(clamp((t - a) / (b - a)));

  function canvasLayer(id, opaque = false) {
    const canvas = document.getElementById(id);
    const pen = canvas?.getContext('2d', { alpha: !opaque });
    if (!pen) return null;
    return { canvas, pen, progress: 0, visible: false, width: 0, height: 0, dirty: true };
  }

  const depth = canvasLayer('cover-composite', true);
  const cover = canvasLayer('cover-particles');
  const city = canvasLayer('city-particles');
  const stage = canvasLayer('stage-particles');
  const strips = canvasLayer('lesson-exposure');

  let cleanSubject = null;
  let orangeSilhouette = null;
  let creamSilhouette = null;

  function usable(img) {
    return Boolean(img?.complete && img.naturalWidth);
  }

  function fit(image, w, h, x = 0.5, y = 0.5, zoom = 1) {
    const factor = Math.max(w / image.naturalWidth, h / image.naturalHeight) * zoom;
    const width = image.naturalWidth * factor;
    const height = image.naturalHeight * factor;
    return [x * (w - width), y * (h - height), width, height];
  }

  function resizeLayer(layer) {
    if (!layer) return false;
    if (!layer.dirty) return layer.width > 0 && layer.height > 0;
    const rect = layer.canvas.getBoundingClientRect();
    const w = rect.width, h = rect.height;
    if (!w || !h) return false;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    layer.width = w;
    layer.height = h;
    layer.canvas.width = Math.max(1, Math.round(w * ratio));
    layer.canvas.height = Math.max(1, Math.round(h * ratio));
    layer.pen.setTransform(layer.canvas.width / w, 0, 0, layer.canvas.height / h, 0, 0);
    layer.dirty = false;
    return true;
  }

  // 对抠图做边缘白边净化 + 生成美式复古错位橙红/暖米丝网印剪影层！
  function prepareCutoutAssets() {
    const cw = cutout.naturalWidth, ch = cutout.naturalHeight;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const p = c.getContext('2d');
    if (!p) return;
    p.drawImage(cutout, 0, 0);

    try {
      const imgData = p.getImageData(0, 0, cw, ch);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (a === 0) continue;
        // 消除原始抠图外圈半透明亮白毛边
        const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
        if (a < 205 && lum > 205) {
          d[i + 3] = Math.max(0, Math.round(a * 0.12));
        } else if (a < 140) {
          d[i + 3] = Math.round(a * 0.65);
        }
      }
      p.putImageData(imgData, 0, 0);
    } catch {}

    // 底部柔和渐隐融合舞台
    const fade = p.createLinearGradient(0, ch * 0.83, 0, ch);
    fade.addColorStop(0, '#000');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    p.globalCompositeOperation = 'destination-in';
    p.fillStyle = fade;
    p.fillRect(0, 0, cw, ch);
    cleanSubject = c;

    const makeTint = hex => {
      const tc = document.createElement('canvas');
      tc.width = cw;
      tc.height = ch;
      const tp = tc.getContext('2d');
      tp.drawImage(cleanSubject, 0, 0);
      tp.globalCompositeOperation = 'source-in';
      tp.fillStyle = hex;
      tp.fillRect(0, 0, cw, ch);
      return tc;
    };
    orangeSilhouette = makeTint('#F44E1C');
    creamSilhouette = makeTint('#E5D4B6');
  }

  function drawHeroComposite(pulse) {
    if (!depth || !resizeLayer(depth) || ![original, backdrop, cutout].every(usable)) return;
    if (!cleanSubject) prepareCutoutAssets();

    const { pen, width: w, height: h } = depth;
    const p = cover.progress;
    const portrait = w < 720;
    const lift = sweep(0.08, 0.92, p);
    const exchange = sweep(0.02, 0.52, p);
    const px = mouseNX * (portrait ? 6 : 22);
    const py = mouseNY * (portrait ? 4 : 14);

    // Layer 1: 赛场实拍底图
    const body = fit(original, w, h, portrait ? 0.66 : 0.58, 0.5, 1.03 + 0.03 * (1 - exchange));
    pen.drawImage(original, body[0] - px * 0.35, body[1] - py * 0.35, body[2], body[3]);

    // Layer 2: 赛场实拍与 TNG 蓝光舞台随滚动丝滑叠化，同时首屏即保持深邃杂志质感
    pen.save();
    pen.fillStyle = 'rgba(18, 22, 39, 0.42)';
    pen.fillRect(0, 0, w, h);
    if (exchange > 0.01) {
      pen.globalAlpha = exchange;
      const bgFit = fit(backdrop, w, h, 0.5 + 0.12 * lift, 0.56, 1.06 + 0.14 * lift);
      pen.drawImage(backdrop, bgFit[0] - px * 0.5, bgFit[1] - py * 0.5, bgFit[2], bgFit[3]);
      pen.fillStyle = 'rgba(18, 22, 39, 0.56)';
      pen.fillRect(0, 0, w, h);
    }
    pen.restore();

    // Layer 3 (夹在背景与舞者抠图之间的巨型美式复古烈焰光环 & 巨字——首屏第一眼即全开炸裂！)
    const scale = body[2] / original.naturalWidth;
    const natural = cutout.naturalWidth * scale;
    const size = mix(natural * 1.08, portrait ? Math.min(w * 0.94, natural * 1.18) : natural * 1.30, lift);
    const dx = mix(body[0] + 706 * scale, w * (portrait ? 0.14 : 0.55), lift) + px * 0.95;
    const dy = mix(body[1] + 332 * scale, h * (portrait ? 0.20 : 0.12), lift) + py * 0.85;
    const dh = size * (cutout.naturalHeight / cutout.naturalWidth);

    const haloX = dx + size * 0.52 - px * 0.35;
    const haloY = dy + dh * 0.31 - py * 0.35;
    const haloR = Math.min(w * 0.23, h * 0.41) * (0.95 + 0.18 * lift + pulse * 0.07);

    pen.save();
    // 实心复古烈焰橙太阳圆盘（位于小舞者身后，形成强烈美式海报视觉焦点！）
    pen.globalAlpha = 0.92;
    pen.fillStyle = '#F44E1C';
    pen.beginPath();
    pen.arc(haloX, haloY, haloR * 0.86, 0, Math.PI * 2);
    pen.fill();

    // 黑胶唱片同心刻纹环
    pen.strokeStyle = '#E5D4B6';
    pen.lineWidth = 1.8;
    pen.globalAlpha = 0.72;
    pen.beginPath();
    pen.arc(haloX, haloY, haloR * 0.93, -0.4 + p * 1.8, 2.7 + p * 1.8);
    pen.stroke();

    pen.setLineDash([6, 9]);
    pen.strokeStyle = '#F44E1C';
    pen.lineWidth = 2.4;
    pen.beginPath();
    pen.arc(haloX, haloY, haloR * 1.08, 0, Math.PI * 2);
    pen.stroke();
    pen.setLineDash([]);

    // 夹层巨型美式空心字 "BREAK / RULES"（被前景小舞者身体自然遮挡，产生强烈杂志封面景深！）
    if (!portrait) {
      pen.globalAlpha = 0.52 + 0.32 * lift;
      pen.font = 'italic 900 ' + Math.round(w * 0.112) + 'px "Anton", "TNG Lettering", Impact, sans-serif';
      pen.strokeStyle = '#E5D4B6';
      pen.lineWidth = 2.2;
      pen.strokeText('BREAK', w * 0.45 - lift * 36 - px * 0.25, h * 0.34);
      pen.fillStyle = 'rgba(229, 212, 182, 0.14)';
      pen.fillText('RULES', w * 0.49 + lift * 28 - px * 0.25, h * 0.49);
    }
    pen.restore();

    // Layer 4: 前景小舞者美式复古错位丝网印剪影 + 主体高清抠图（首屏即 100% 清晰锐利！）
    pen.save();
    if (creamSilhouette && orangeSilhouette) {
      pen.globalAlpha = 0.88;
      pen.drawImage(creamSilhouette, dx - 7 - lift * 3, dy - 4, size, dh);
      pen.globalAlpha = 0.92;
      pen.drawImage(orangeSilhouette, dx + 9 + lift * 6, dy + 6 + lift * 3, size, dh);
    }
    pen.globalAlpha = 1;
    pen.shadowColor = 'rgba(12, 15, 28, 0.78)';
    pen.shadowBlur = 32;
    pen.shadowOffsetY = 14;
    pen.drawImage(cleanSubject, dx, dy, size, dh);
    pen.restore();

    coverShot.classList.add('is-composited');
  }

  // 粒子与舞台光束氛围层
  let seed = 72193;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const particles = Array.from({ length: 84 }, () => ({
    x: rnd(), y: rnd(), speed: 0.45 + rnd() * 1.15, size: 0.5 + rnd() * 1.5, light: rnd()
  }));

  let scrollVelocity = 0;

  function drawAir(layer, now, pulse, speed = 1) {
    if (!layer || !resizeLayer(layer)) return;
    const { pen, width: w, height: h, progress: p } = layer;
    pen.clearRect(0, 0, w, h);
    const count = w < 720 ? 44 : particles.length;
    const sec = now / 1000;
    const force = Math.min(1, Math.abs(scrollVelocity));

    for (let i = 0; i < count; i++) {
      const pt = particles[i];
      const phase = (pt.y + sec * 0.08 * pt.speed * speed + p * 0.25) % 1;
      const x = w * (pt.x + Math.sin(phase * 6 + i + sec * 0.35) * 0.05);
      const y = h * (0.98 - phase * 0.92);
      const alpha = Math.sin(Math.PI * phase) * (0.24 + 0.68 * pt.light) * (0.65 + 0.35 * pulse);
      pen.globalAlpha = alpha;
      pen.fillStyle = i % 3 === 0 ? '#F44E1C' : '#E5D4B6';
      pen.strokeStyle = pen.fillStyle;
      if (i % 6 === 0) {
        pen.lineWidth = 1.2 + pt.size * 0.35;
        pen.beginPath();
        pen.moveTo(x, y);
        pen.lineTo(x + (4 + force * 18) * pt.speed, y - (4 + force * 24) * pt.speed);
        pen.stroke();
      } else {
        pen.beginPath();
        pen.arc(x, y, pt.size + pulse * 0.6, 0, Math.PI * 2);
        pen.fill();
      }
    }
    pen.globalAlpha = 1;
  }

  function drawStageBeams(now, pulse) {
    if (!stage || !resizeLayer(stage)) return;
    const { pen, width: w, height: h, progress: p } = stage;
    pen.clearRect(0, 0, w, h);
    const strength = sweep(0.03, 0.42, p) * (1 - 0.55 * sweep(0.72, 1, p));
    for (const [srcX, dir, col] of [[0.14, 1, '#F44E1C'], [0.86, -1, '#E5D4B6'], [0.5, 0.2, '#F44E1C']]) {
      const fx = w * srcX;
      const ex = fx + dir * w * (0.34 + 0.18 * Math.sin(p * Math.PI));
      const bloom = w * (0.14 + p * 0.11 + pulse * 0.04);
      const grad = pen.createLinearGradient(fx, h * 0.04, ex, h * 0.82);
      grad.addColorStop(0, col + '90');
      grad.addColorStop(0.45, col + '26');
      grad.addColorStop(1, col + '00');
      pen.globalAlpha = strength * (0.66 + pulse * 0.28);
      pen.fillStyle = grad;
      pen.beginPath();
      pen.moveTo(fx, h * 0.02);
      pen.lineTo(ex - bloom, h * 0.92);
      pen.lineTo(ex + bloom, h * 0.92);
      pen.closePath();
      pen.fill();
    }
    pen.globalAlpha = 1;
    drawAir(stage, now, pulse, 0.9);
  }

  // 课堂百叶快门图像冲洗切换动画
  let exposure = null;
  function exposeLesson(from, to) {
    if (reduced.matches || document.hidden || from === to || !strips) return;
    const first = classroom[from], next = classroom[to];
    if (!usable(first) || !usable(next) || !resizeLayer(strips)) return;
    exposure = { first, next, forward: to > from, begins: performance.now() };
    strips.canvas.classList.add('is-exposing');
    wakeCanvas();
  }

  function renderExposure(now) {
    if (!exposure || !strips) return;
    const elapsed = now - exposure.begins;
    if (elapsed >= 580 || !resizeLayer(strips)) {
      exposure = null;
      strips.canvas.classList.remove('is-exposing');
      return;
    }
    const { first, next, forward } = exposure;
    const { pen, width: w, height: h } = strips;
    const t = clamp(elapsed / 580);
    const f1 = fit(first, w, h, 0.55, 0.53, 1.025);
    const f2 = fit(next, w, h, 0.55, 0.53, 1.025);
    pen.drawImage(first, ...f1);
    const cols = 8, cw = w / cols;
    for (let i = 0; i < cols; i++) {
      const lead = forward ? i : cols - i - 1;
      const gate = sweep(lead * 0.048, 0.46 + lead * 0.068, t);
      if (gate <= 0) continue;
      const left = i * cw;
      const down = (i % 2 === 0) === forward;
      const edge = down ? h * gate : h * (1 - gate);
      pen.save();
      pen.beginPath();
      pen.rect(left, down ? 0 : edge, cw + 0.6, h * gate);
      pen.clip();
      pen.drawImage(next, ...f2);
      if (gate < 0.99) {
        pen.fillStyle = '#F44E1C';
        pen.fillRect(left, down ? edge - 3 : edge, cw + 0.6, 3);
      }
      pen.restore();
    }
  }

  // 主 Canvas 动画循环（仅当可见元素在屏幕内或音频激活时唤醒）
  const atmospheric = [cover, city, stage].filter(Boolean);
  let animReq = 0, prevCanvasPaint = 0;
  const beatPeriod = 60 / 88.5;

  function computeAudioPulse(now) {
    manualBassBoost *= 0.86;
    if (analyser && freqData && audible && track && !track.paused) {
      analyser.getByteFrequencyData(freqData);
      const low = (freqData[0] + freqData[1] + freqData[2] + freqData[3]) / (4 * 255);
      // 同步顶部 5 根真实频谱柱
      if (eqBars.length === 5) {
        const bins = [1, 3, 6, 10, 15];
        eqBars.forEach((bar, idx) => {
          const v = 0.22 + (freqData[bins[idx]] / 255) * 0.95;
          bar.style.transform = `scaleY(${v.toFixed(2)})`;
        });
      }
      return Math.max(manualBassBoost, Math.pow(low, 1.35));
    }
    const sec = now / 1000;
    const beat = (sec - 0.168) / beatPeriod;
    const sim = Math.exp(-(beat - Math.floor(beat)) * 5.6) * 0.45;
    return Math.max(manualBassBoost, sim);
  }

  function wakeCanvas() {
    const active = exposure || audible || manualBassBoost > 0.02 || atmospheric.some(l => l.visible);
    if (!animReq && active && !document.hidden && !reduced.matches) {
      animReq = requestAnimationFrame(paintCanvasLoop);
    }
  }

  function paintCanvasLoop(now) {
    animReq = 0;
    if (document.hidden || reduced.matches) return;
    if (now - prevCanvasPaint >= 24 || exposure) {
      const pulse = computeAudioPulse(now);
      root.style.setProperty('--bass', pulse.toFixed(3));
      if (cover?.visible) {
        drawHeroComposite(pulse);
        drawAir(cover, now, pulse, 1);
      }
      if (city?.visible) drawAir(city, now, pulse * 0.8, 0.72);
      if (stage?.visible) drawStageBeams(now, pulse);
      if (exposure) renderExposure(now);
      prevCanvasPaint = now;
    }
    wakeCanvas();
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const target = [cover, city, stage].find(l => l?.canvas === entry.target);
        if (target) target.visible = entry.isIntersecting;
      }
      wakeCanvas();
    });
    atmospheric.forEach(l => io.observe(l.canvas));
  }

  const invalidateLayers = () => {
    [depth, cover, city, stage, strips].forEach(l => { if (l) l.dirty = true; });
    wakeCanvas();
  };
  window.addEventListener('resize', invalidateLayers);
  [original, backdrop, cutout].forEach(img => img?.addEventListener('load', invalidateLayers, { once: true }));

  // =========================================================================
  // 6. 全站滚动驱动时间轴、跑马灯速度倾斜物理与导航高亮
  // =========================================================================
  const hero = document.querySelector('.hero');
  const heroPin = hero?.querySelector('.hero-pin');
  const citySec = document.querySelector('.origin');
  const cityPin = citySec?.querySelector('.city-pin');
  const battle = document.querySelector('.battle');
  const battlePin = battle?.querySelector('.battle-pin');
  const reelWindow = battle?.querySelector('.reel-window');
  const reel = reelWindow?.querySelector('.reel');
  const reelFrames = reel ? [...reel.querySelectorAll('.reel-picture')] : [];
  const showSec = document.querySelector('.show');
  const showPin = showSec?.querySelector('.show-pin');
  const lesson = document.querySelector('.lesson-sequence');
  const lessonBeats = lesson ? [...lesson.querySelectorAll('[data-lesson-beat]')] : [];
  const lessonPhotos = lesson ? [...lesson.querySelectorAll('.lesson-mask img')] : [];
  const growth = document.querySelector('.growth-steps');
  const driftItems = [...document.querySelectorAll('[data-drift]')];
  const navLinks = [...document.querySelectorAll('.chapter-nav a')];
  const trackedChapters = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  let scrollFrame = 0;
  let lastScrollY = window.scrollY;
  let velDecayTimer = 0;

  function pinnedProgress(section, pin, box) {
    const distance = section.offsetHeight - pin.offsetHeight;
    return distance > 0 ? clamp(-box.top / distance) : 0;
  }

  function updateScroll() {
    scrollFrame = 0;
    const vh = window.innerHeight;
    const sy = window.scrollY;
    const dy = sy - lastScrollY;
    lastScrollY = sy;

    // 滚动速度物理量（用于跑马灯与胶片倾斜）
    scrollVelocity = Math.max(-1, Math.min(1, scrollVelocity * 0.65 + dy / 95));
    root.style.setProperty('--vel', scrollVelocity.toFixed(3));
    clearTimeout(velDecayTimer);
    velDecayTimer = setTimeout(() => {
      scrollVelocity = 0;
      root.style.setProperty('--vel', '0');
    }, 120);

    const maxScroll = Math.max(1, root.scrollHeight - vh);
    root.style.setProperty('--read', clamp(sy / maxScroll).toFixed(4));

    // 章节导航高亮
    let activeId = '';
    for (const sec of trackedChapters) {
      const r = sec.getBoundingClientRect();
      if (r.top <= vh * 0.42) activeId = '#' + sec.id;
    }
    navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === activeId));

    const shouldMove = !reduced.matches;
    if (citySec && cityPin) {
      const box = citySec.getBoundingClientRect();
      if (box.top < vh && box.bottom > 0) {
        const p = shouldMove ? pinnedProgress(citySec, cityPin, box) : 0.4;
        citySec.style.setProperty('--p', p.toFixed(3));
        if (city) city.progress = p;
        window.TNGCityShot?.(p);
      }
    }
    if (!shouldMove) return;

    if (hero && heroPin) {
      const box = hero.getBoundingClientRect();
      if (box.bottom > 0) {
        const p = pinnedProgress(hero, heroPin, box);
        hero.style.setProperty('--p', p.toFixed(3));
        if (cover) cover.progress = p;
      }
    }

    if (battle && battlePin && reel && reelWindow) {
      const box = battle.getBoundingClientRect();
      if (box.top < vh && box.bottom > 0) {
        const p = pinnedProgress(battle, battlePin, box);
        const dist = Math.max(0, reel.scrollWidth - reelWindow.clientWidth);
        battle.style.setProperty('--p', p.toFixed(3));
        reel.style.setProperty('--travel', (-p * dist).toFixed(1) + 'px');
        for (const frame of reelFrames) {
          const fb = frame.getBoundingClientRect();
          const present = Math.min(fb.right, window.innerWidth) - Math.max(fb.left, 0);
          frame.style.setProperty('--aperture', clamp(present / Math.min(fb.width * 0.55, window.innerWidth * 0.62)).toFixed(3));
        }
      }
    }

    if (showSec && showPin) {
      const box = showSec.getBoundingClientRect();
      if (box.top < vh && box.bottom > 0) {
        const p = pinnedProgress(showSec, showPin, box);
        showSec.style.setProperty('--p', p.toFixed(3));
        const gate = clamp(0.06 + p * 1.55);
        showSec.style.setProperty('--stage-gate', (gate * gate * (3 - 2 * gate)).toFixed(3));
        if (stage) stage.progress = p;
      }
    }

    if (lesson) {
      const box = lesson.getBoundingClientRect();
      if (box.top < vh && box.bottom > 0) {
        const line = vh * 0.62;
        let idx = 0, prog = 0;
        lessonBeats.forEach((beat, i) => {
          const r = beat.getBoundingClientRect();
          if (r.top <= line) {
            idx = i;
            prog = clamp((line - r.top) / Math.max(1, r.height));
          }
        });
        if (lesson.dataset.lesson !== String(idx)) {
          const prev = Number(lesson.dataset.lesson);
          lesson.dataset.lesson = String(idx);
          exposeLesson(prev, idx);
          lessonPhotos.forEach((ph, i) => ph.setAttribute('aria-hidden', String(i !== idx)));
        }
        lesson.style.setProperty('--lesson-progress', prog.toFixed(3));
      }
    }

    if (growth) {
      const box = growth.getBoundingClientRect();
      const span = Math.max(140, box.height - vh * 0.1);
      growth.style.setProperty('--growth', clamp((vh * 0.72 - box.top) / span).toFixed(3));
    }

    for (const item of driftItems) {
      const box = item.getBoundingClientRect();
      const prog = clamp((vh - box.top) / (vh + box.height));
      item.style.setProperty('--drift', ((0.5 - prog) * Number(item.dataset.drift)).toFixed(1) + 'px');
    }

    wakeCanvas();
  }

  const scheduleScroll = () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
  };

  function syncMotionClass() {
    root.classList.toggle('motion', !reduced.matches);
    scheduleScroll();
  }

  if ('IntersectionObserver' in window) {
    const revObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in-view');
        revObserver.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    document.querySelectorAll('[data-reveal]').forEach(el => revObserver.observe(el));
  } else {
    document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('in-view'));
  }

  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', scheduleScroll);
  if (reduced.addEventListener) reduced.addEventListener('change', syncMotionClass);
  syncMotionClass();

  // =========================================================================
  // 7. 30秒智能选班诊断器 × 校区预约单深度联动
  // =========================================================================
  const quizState = {
    age: '7-9岁',
    exp: '零基础',
    goal: '培养自信与协调体态',
    recStage: '基础阶',
    recCourse: '日常班'
  };

  const ticketEl = document.getElementById('matcher-ticket');
  const ticketTitle = document.getElementById('ticket-stage-title');
  const ticketTags = document.getElementById('ticket-tags');
  const ticketTip = document.getElementById('ticket-tip');
  const applyTicketBtn = document.getElementById('apply-ticket-btn');

  function evaluateMatcher() {
    let stageName = '基础阶';
    let courseName = '日常班';
    let tip = '';

    if (quizState.age === '4-6岁' && quizState.exp === '零基础') {
      stageName = '启蒙阶';
    } else if (quizState.exp === '学过半年-1年') {
      stageName = quizState.age === '4-6岁' ? '基础阶' : '基础 / 进阶衔接';
    } else if (quizState.exp === '1年以上有基础') {
      stageName = '进阶 / 提高阶';
    }

    if (quizState.goal === '假期集中突破一段作品') {
      courseName = '假期集训班';
      tip = `针对「${quizState.age} · ${quizState.exp}」，利用寒暑假连续整块时间参加【假期集训班】，能快速打通肢体协调并完成一段完整街舞片段！`;
    } else if (quizState.goal === '登台公演或冲击赛事考级' && quizState.exp !== '零基础') {
      courseName = '专业竞技班';
      tip = `孩子已有「${quizState.exp}」且渴望舞台与赛场，建议预约校区导师现场评估基本功，冲刺【${stageName} · 专业竞技班】或公演选拔！`;
    } else {
      courseName = '日常班';
      tip = `针对「${quizState.age} · ${quizState.exp}」，推荐从【${stageName} · 日常班】开启第一堂体验课，循序渐进把听拍意识、动作框架与自信表达稳稳练出来。`;
    }

    quizState.recStage = stageName;
    quizState.recCourse = courseName;

    if (ticketEl) {
      ticketEl.classList.add('is-updating');
      setTimeout(() => ticketEl.classList.remove('is-updating'), 220);
    }
    if (ticketTitle) ticketTitle.textContent = `${stageName} · ${courseName}`;
    if (ticketTags) {
      ticketTags.innerHTML = [quizState.age, quizState.exp, quizState.goal]
        .map(t => `<span>${t}</span>`).join('');
    }
    if (ticketTip) ticketTip.textContent = tip;
  }

  document.querySelectorAll('.quiz-group').forEach(group => {
    const key = group.dataset.quiz;
    group.querySelectorAll('.quiz-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        group.querySelectorAll('.quiz-pill').forEach(p => p.classList.remove('is-selected'));
        pill.classList.add('is-selected');
        quizState[key] = pill.dataset.val;
        triggerSynth('hat');
        evaluateMatcher();
        syncEnrolInputsFromMatcher();
      });
    });
  });

  // =========================================================================
  // 8. 升级版校区预约咨询弹窗（双向实时同步 + 一键复制反馈）
  // =========================================================================
  const enrol = document.getElementById('enrol');
  const mapLink = document.getElementById('map-link');
  const inquiry = document.getElementById('inquiry-text');
  const copyStatus = document.getElementById('copy-status');
  const copyBtn = document.getElementById('copy-inquiry');
  const ageInput = document.getElementById('kid-age-input');
  const timeInput = document.getElementById('kid-time-input');
  const courseFocus = document.getElementById('course-focus');
  const campusChoices = enrol ? [...enrol.querySelectorAll('input[name="campus"]')] : [];
  const courseChoices = enrol ? [...enrol.querySelectorAll('input[name="course"]')] : [];
  let opener = null;

  function buildInquiryMessage() {
    if (!enrol || !inquiry) return;
    const campus = enrol.querySelector('input[name="campus"]:checked')?.value || '郑密路店';
    const course = enrol.querySelector('input[name="course"]:checked')?.value || '日常班';
    const kidInfo = ageInput?.value.trim() || `${quizState.age}，${quizState.exp}`;
    const timeInfo = timeInput?.value.trim() || '周末或周中放学后';

    inquiry.value = `老师好，想咨询 TNG ${campus}的【${course}】（意向起点：${quizState.recStage}）。孩子情况：${kidInfo}；方便试课的时间：${timeInfo}。请问近期适合哪个班次、怎么排课、能否先预约一节体验课？`;

    if (courseFocus && !courseFocus.hidden) {
      courseFocus.textContent = `★ 已带入您的选班偏好：${quizState.recStage} · ${course}（${kidInfo}）——请点选下方就近校区生成微信咨询单：`;
    }
    if (mapLink) {
      const query = new URLSearchParams({ keyword: 'TNG新生代街舞 ' + campus, city: '郑州', view: 'list', src: 'tng_h5' });
      mapLink.href = 'https://uri.amap.com/search?' + query;
      mapLink.textContent = `📍 在高德地图查看「${campus}」位置与路线 ↗`;
    }
    if (copyStatus) copyStatus.textContent = '';
  }

  function syncEnrolInputsFromMatcher() {
    if (ageInput) ageInput.value = `${quizState.age}，${quizState.exp}`;
    const cRadio = courseChoices.find(r => r.value === quizState.recCourse);
    if (cRadio) cRadio.checked = true;
    buildInquiryMessage();
  }

  applyTicketBtn?.addEventListener('click', () => {
    syncEnrolInputsFromMatcher();
    if (courseFocus) {
      courseFocus.hidden = false;
      buildInquiryMessage();
    }
    triggerSynth('clap');
    document.getElementById('campus')?.scrollIntoView({ behavior: 'smooth' });
  });

  document.querySelectorAll('[data-course-interest]').forEach(link => {
    link.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const choice = courseChoices.find(r => r.value === link.dataset.courseInterest);
      if (choice) choice.checked = true;
      if (courseFocus) courseFocus.hidden = false;
      buildInquiryMessage();
    });
  });

  if (enrol && typeof enrol.showModal === 'function') {
    document.querySelectorAll('[data-campus]').forEach(link => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const selected = campusChoices.find(c => c.value === link.dataset.campus);
        if (selected) selected.checked = true;
        opener = link;
        buildInquiryMessage();
        enrol.showModal();
        triggerSynth('hat');
      });
    });

    document.getElementById('enrol-close')?.addEventListener('click', () => enrol.close());
    enrol.addEventListener('close', () => opener?.focus({ preventScroll: true }));
    enrol.addEventListener('change', buildInquiryMessage);
    ageInput?.addEventListener('input', buildInquiryMessage);
    timeInput?.addEventListener('input', buildInquiryMessage);
    enrol.addEventListener('click', e => {
      if (e.target !== enrol) return;
      const box = enrol.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) enrol.close();
    });

    copyBtn?.addEventListener('click', async () => {
      const val = inquiry.value;
      let ok = false;
      if (navigator.clipboard?.writeText) {
        try { await navigator.clipboard.writeText(val); ok = true; } catch {}
      }
      if (!ok) {
        inquiry.focus();
        inquiry.select();
        try { ok = document.execCommand('copy'); } catch {}
      }
      triggerSynth('hey');
      if (copyStatus) {
        copyStatus.textContent = ok
          ? '✓ 已复制到剪贴板！现在可直接粘贴发给招生老师微信。'
          : '已为您全选文字，请使用系统复制后发给招生老师。';
      }
    });
  }

  // =========================================================================
  // 9. 实拍照片高清暗房灯箱预览
  // =========================================================================
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbText = document.getElementById('lightbox-text');

  if (lightbox && typeof lightbox.showModal === 'function') {
    document.querySelectorAll('.image-mask img, .reel-picture img, .lesson-mask img').forEach(img => {
      img.addEventListener('click', () => {
        lbImg.src = img.src;
        lbImg.alt = img.alt || '';
        lbText.textContent = img.alt || 'TNG 新生代街舞实拍';
        lightbox.showModal();
      });
    });
    document.getElementById('lightbox-close')?.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) lightbox.close();
    });
  }
})();
