
/* 3D 郑州二七纪念塔 × 美式复古黑胶唱盘交互渲染器（支持滚动运镜 + 鼠标/触控 360° 拖拽旋转） */
(() => {
  'use strict';
  const TAU = 2 * Math.PI;
  const ring = (r, y, n = 90) => Array.from({ length: n }, (_, i) => [
    Math.sin(i * TAU / n) * r, y, Math.cos(i * TAU / n) * r
  ]);
  const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const circleRim = ring(3.82, -0.19);
  const circleTop = ring(3.82, 0);
  const grooves = [2.98, 3.10, 3.22, 3.34, 3.46, 3.58, 3.68, 3.75].map(r => ring(r, 0.008));
  const grooveMarks = Array.from({ length: 96 }, (_, i) => {
    const a = i * TAU / 96, inner = i % 8 === 0 ? 3.44 : 3.60;
    return [[inner * Math.cos(a), 0.015, inner * Math.sin(a)], [3.72 * Math.cos(a), 0.015, 3.72 * Math.sin(a)]];
  });

  const outline = [[0, -0.49], [-0.61, -0.76], [-1.25, 0], [-0.61, 0.76], [0, 0.49]];
  const sides = [];
  for (const sign of [-1, 1]) {
    const shape = outline.map(([x, z]) => [x * sign, z]);
    for (let i = 0; i < shape.length - 1; i++) sides.push([shape[i], shape[i + 1], sign, i]);
  }

  const materials = {
    stone: [229, 212, 182],
    clock: [204, 178, 140],
    tile: [46, 86, 78],
    eave: [34, 48, 52],
    gold: [244, 118, 62],
    base: [162, 152, 134]
  };

  function shaded(rgb, amount) {
    return 'rgb(' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v * amount)))).join(',') + ')';
  }
  const pointAt = (a, y, factor) => [a[0] * factor, y, a[1] * factor];

  function facade(face, y0, y1, factor, paint, feature) {
    const [a, b, sign, index] = face;
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    const nx = sign * -dz / length, nz = sign * dx / length;
    const shine = 0.72 + 0.27 * (-0.7 * nx + 0.72 * nz);
    return {
      points: [pointAt(a, y0, factor), pointAt(b, y0, factor), pointAt(b, y1, factor), pointAt(a, y1, factor)],
      color: shaded(paint, shine), nx, nz, feature, index, shine
    };
  }

  function band(from, to, factor, m, feature = '') {
    return sides.map(side => facade(side, from, to, factor, m, feature));
  }

  function roof(y, radius, overhang) {
    const faces = [];
    for (const side of sides) {
      const [a, b] = side;
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      for (const [left, right, raisedL, raisedR] of [[a, mid, 0.095, 0], [mid, b, 0, 0.095]]) {
        const root = facade(side, 0, 1, 1, materials.tile);
        const ol = pointAt(left, y + raisedL, overhang), or = pointAt(right, y + raisedR, overhang);
        const il = pointAt(left, y + 0.145, radius), ir = pointAt(right, y + 0.145, radius);
        faces.push({ ...root, points: [ol, or, ir, il], color: shaded(materials.tile, root.shine + 0.25), feature: 'roofTiles', top: true });
        faces.push({ ...root, points: [pointAt(left, y + raisedL - 0.043, overhang), pointAt(right, y + raisedR - 0.043, overhang), or, ol], color: shaded(materials.gold, root.shine), top: false });
      }
    }
    return faces;
  }

  function cap(y, factor, color) {
    return [-1, 1].map(sign => ({
      points: outline.map(([x, z]) => [x * factor * sign, y, z * factor]), color, top: true
    }));
  }

  const courses = [];
  for (let i = 0; i < 3; i++) {
    const y = 0.025 + i * 0.16, factor = 1.55 - i * 0.13;
    courses.push(band(y, y + 0.145, factor, materials.base));
    courses.push(cap(y + 0.146, factor, shaded(materials.base, 0.83)));
    courses.push(band(y + 0.147, y + 0.20, factor * 0.996, materials.stone, 'terrace'));
  }
  const floorHeight = 0.412;
  for (let floor = 0; floor < 10; floor++) {
    const y = 0.53 + floor * floorHeight, radius = 0.995 - floor * 0.012;
    courses.push(band(y, y + 0.362, radius, materials.stone, 'windows'));
    courses.push(band(y + 0.315, y + 0.365, radius * 1.04, materials.eave));
    courses.push(roof(y + 0.337, radius * 0.986, radius * 1.17));
  }
  const crown = 0.53 + 10 * floorHeight;
  courses.push(band(crown, crown + 0.49, 0.872, materials.clock, 'clock'));
  courses.push(roof(crown + 0.47, 0.73, 1.015));
  courses.push(band(crown + 0.60, crown + 0.75, 0.73, materials.stone));
  courses.push(roof(crown + 0.73, 0.38, 0.9));
  courses.push(cap(crown + 0.875, 0.38, '#5f7367'));
  const crestHeight = crown + 0.99;

  const blocks = [
    [-1.85, -0.58, 0.21, 0.28, 0.38], [-1.94, 0.20, 0.23, 0.34, 0.23], [-2.10, 0.99, 0.18, 0.31, 0.18],
    [1.83, -0.81, 0.24, 0.26, 0.40], [2.22, -0.12, 0.20, 0.37, 0.29], [1.92, 0.65, 0.22, 0.23, 0.20],
    [-0.85, -1.72, 0.31, 0.20, 0.24], [0.12, -1.91, 0.41, 0.18, 0.28], [0.9, -1.68, 0.21, 0.16, 0.17],
    [-0.88, 1.70, 0.25, 0.16, 0.15], [0.28, 1.89, 0.30, 0.15, 0.16], [1.12, 1.61, 0.20, 0.16, 0.15]
  ];

  const canvas = document.getElementById('opening-city');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const stage = canvas.parentElement;
  const accent = '#F44E1C';
  let width = 1, height = 1, unit = 1, centerX = 0, centerY = 0, sky, lowerShadow;
  let eyeDistance = 21, pitchCos = Math.cos(0.245), pitchSin = Math.sin(0.245), yawCos = 1, yawSin = 0;
  let baseAngle = -0.35, userYaw = 0, lastProgress = 0.25;
  let drag = null;
  const colors = new Map();

  function lightColor(source) {
    if (colors.has(source)) return colors.get(source);
    if (source === accent || source === '#F44E1C' || source === '#ff794d') return source;
    const hex = /^#([a-f0-9]{6})$/i.exec(source);
    const parts = hex ? [0, 2, 4].map(i => parseInt(hex[1].slice(i, i + 2), 16)) : source.match(/[.\d]+/g)?.map(Number);
    if (!parts || parts.length < 3) return source;
    const [r, g, b, a = 1] = parts;
    const luminance = (r * 0.26 + g * 0.59 + b * 0.15) / 255;
    const brightness = Math.pow(luminance, 0.86);
    const rgb = [24 + brightness * 218, 29 + brightness * 195, 50 + brightness * 150].map(Math.round);
    const value = 'rgba(' + rgb.join(',') + ',' + a + ')';
    colors.set(source, value);
    return value;
  }

  function project([x, y, z]) {
    const depth = x * yawSin + z * yawCos;
    const dy = y - 3.06;
    const perspective = eyeDistance / (eyeDistance - depth * pitchCos - dy * pitchSin);
    return [
      centerX + (x * yawCos - z * yawSin) * unit * perspective,
      centerY - (dy * pitchCos - depth * pitchSin) * unit * perspective
    ];
  }

  function path(points, fill, stroke, thickness = 1, close = true) {
    const p = project(points[0]);
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...project(points[i]));
    if (close) ctx.closePath();
    if (fill) { ctx.fillStyle = lightColor(fill); ctx.fill(); }
    if (stroke) { ctx.strokeStyle = lightColor(stroke); ctx.lineWidth = thickness; ctx.stroke(); }
  }

  function line(points, color, thickness) { path(points, null, color, thickness, false); }

  function atmosphere() {
    ctx.save();
    const eye = project([0, 0, 0]);
    const x = centerX + width * 0.12, y = height * 0.04;
    const haze = ctx.createLinearGradient(x, y, eye[0], eye[1]);
    haze.addColorStop(0, 'rgba(244, 78, 28, 0.22)');
    haze.addColorStop(0.55, 'rgba(229, 212, 182, 0.09)');
    haze.addColorStop(1, 'rgba(229, 212, 182, 0)');
    ctx.fillStyle = haze;
    for (const offset of [-0.07, 0.06]) {
      ctx.beginPath();
      ctx.moveTo(x + width * offset, y - height * 0.12);
      ctx.lineTo(eye[0] - unit * (1.3 - offset * 4.5), eye[1] + unit * 0.9);
      ctx.lineTo(eye[0] - unit * (0.55 - offset * 5.2), eye[1] + unit * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.translate(eye[0], eye[1]);
    ctx.scale(1, 0.22);
    const spill = ctx.createRadialGradient(0, 0, unit * 0.8, 0, 0, unit * 7.6);
    spill.addColorStop(0, 'rgba(244, 78, 28, 0.36)');
    spill.addColorStop(0.52, 'rgba(244, 78, 28, 0.12)');
    spill.addColorStop(1, 'rgba(244, 78, 28, 0)');
    ctx.fillStyle = spill;
    ctx.fillRect(-8 * unit, -8 * unit, 16 * unit, 16 * unit);
    ctx.restore();
  }

  function drawFacade(face) {
    const { points, color, feature, index } = face;
    const facing = face.nx * (eyeDistance * yawSin - points[0][0]) + face.nz * (eyeDistance * yawCos - points[0][2]);
    if (facing < 0 && !face.top) return;
    path(points, color, color, 0.45);
    if (!feature) return;
    const at = (u, v) => between(between(points[0], points[1], u), between(points[3], points[2], u), v);
    if (feature === 'roofTiles') {
      if (facing > 0) {
        for (const u of [0.25, 0.55, 0.85]) line([at(u, 0), at(u, 0.9)], 'rgba(229,212,182,0.24)', Math.max(0.4, unit * 0.008));
      }
      return;
    }
    if (feature === 'terrace') {
      line([at(0, 0.9), at(1, 0.9)], '#e5d4b6', Math.max(0.55, unit * 0.011));
      for (const u of [0.15, 0.5, 0.85]) line([at(u, 0), at(u, 0.9)], '#58584c', Math.max(0.5, unit * 0.01));
      return;
    }
    const rect = (u0, v0, u1, v1, fill) => path([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], fill);
    if (feature === 'windows' || (feature === 'clock' && ((index === 1 && points[0][0] > 0) || (index === 2 && points[0][0] < 0)))) {
      rect(0.01, 0.90, 0.99, 0.95, shaded([178, 164, 136], face.shine));
      rect(0.18, 0.16, 0.82, 0.83, shaded([74, 63, 51], face.shine));
      rect(0.21, 0.19, 0.79, 0.75, shaded([28, 38, 52], face.shine));
      for (const u of [0.385, 0.50, 0.615]) rect(u - 0.012, 0.19, u + 0.012, 0.76, shaded([143, 120, 88], face.shine));
      rect(0.20, 0.52, 0.80, 0.55, shaded([153, 128, 94], face.shine));
      return;
    }
    const span = Math.hypot(points[0][0] - points[1][0], points[0][2] - points[1][2]);
    const rx = 0.194 / span, ry = 0.194 / (points[3][1] - points[0][1]);
    const dial = (fraction, angle) => at(0.5 + rx * fraction * Math.sin(angle), 0.51 + ry * fraction * Math.cos(angle));
    const rim = Array.from({ length: 32 }, (_, i) => dial(1, i * TAU / 32));
    path(rim, '#EFE2CB', '#F44E1C', Math.max(0.75, unit * 0.014));
    for (let i = 0; i < 12; i++) line([dial(0.73, i * TAU / 12), dial(0.9, i * TAU / 12)], '#1C223A', Math.max(0.48, unit * 0.009));
    line([dial(0.53, -Math.PI / 3), dial(0, 0), dial(0.68, Math.PI / 3)], '#F44E1C', Math.max(0.72, unit * 0.017));
  }

  function drawCourse(faces) {
    const depth = f => (f.points[0][0] + f.points[1][0]) * yawSin + (f.points[0][2] + f.points[1][2]) * yawCos;
    faces.slice().sort((a, b) => depth(a) - depth(b)).forEach(drawFacade);
  }

  function drawMast() {
    for (const x of [-0.51, 0.51]) {
      path([[x - 0.085, crown + 0.88, 0], [x, crown + 1.02, 0], [x + 0.085, crown + 0.88, 0]], '#617366', '#798070', 0.6);
    }
    const bottom = crestHeight - 0.1, top = 6.44;
    line([[0, bottom, 0], [0, top, 0]], '#E5D4B6', Math.max(0.9, unit * 0.028));
    const star = [];
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5, radius = i % 2 === 0 ? 0.20 : 0.085;
      star.push([Math.sin(a) * radius, top + Math.cos(a) * radius, 0]);
    }
    const center = [0, top, 0.048 * (yawCos < 0 ? -1 : 1)];
    for (let i = 0; i < 10; i++) path([star[i], star[(i + 1) % 10], center], i % 2 ? '#F44E1C' : '#ff794d');
  }

  function podium() {
    ctx.save();
    const shadowCenter = project([0, -0.22, 0]);
    ctx.translate(shadowCenter[0], shadowCenter[1]);
    ctx.scale(1, 0.25);
    const radius = unit * 4.65;
    const shadow = ctx.createRadialGradient(0, 0, unit, 0, 0, radius);
    shadow.addColorStop(0, 'rgba(0,0,0,0.86)');
    shadow.addColorStop(0.72, 'rgba(0,0,0,0.58)');
    shadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();

    path(circleRim, '#101424', '#F44E1C', 1.1);
    path(circleTop, '#181e36', '#6c6454', 0.9);
    for (const g of grooves) path(g, null, 'rgba(229,212,182,0.25)', 0.7);
    ctx.globalAlpha = 0.86;
    for (let i = 0; i < grooveMarks.length; i++) {
      line(grooveMarks[i], i % 8 === 0 ? '#F44E1C' : '#8c8878', i % 8 === 0 ? 1.7 : 0.65);
    }
    ctx.globalAlpha = 1;
    path(ring(2.86, 0.01), '#282f4c', '#E5D4B6', 0.85);
    for (let i = -2; i <= 2; i++) {
      const len = Math.sqrt(2.84 ** 2 - i * i);
      line([[-len, 0.017, i], [len, 0.017, i]], '#474f6f', 0.8);
      line([[i, 0.017, -len], [i, 0.017, len]], '#474f6f', 0.8);
    }
    path([[-1.65, 0.021, -0.94], [1.65, 0.021, -0.94], [1.65, 0.021, 0.94], [-1.65, 0.021, 0.94]], '#363e5e', '#F44E1C', 1.0);
  }

  function block(x, z, w, d, h) {
    const corners = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([ox, oz]) => [x + ox, z + oz]);
    const faces = corners.map((p, i) => {
      const q = corners[(i + 1) % 4], dx = q[0] - p[0], dz = q[1] - p[1];
      const bright = 0.78 + (dz * 0.5 + dx * 0.26) / Math.hypot(dx, dz) * 0.28;
      return {
        points: [[p[0], 0.024, p[1]], [q[0], 0.024, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]],
        nx: dz, nz: -dx, color: shaded([92, 98, 118], bright)
      };
    });
    drawCourse(faces);
    path(corners.map(([cx, cz]) => [cx, h, cz]), '#787e96', '#53586e', 0.5);
  }

  function resize(box = canvas.getBoundingClientRect()) {
    width = box.width;
    height = box.height;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const shortSide = Math.min(width, height);
    const xf = width >= height ? 0.69 : 0.60;
    sky = ctx.createRadialGradient(width * xf, height * 0.34, shortSide * 0.02, width * xf, height * 0.34, Math.max(width, height) * 0.8);
    sky.addColorStop(0, '#503d56');
    sky.addColorStop(0.26, '#2d3150');
    sky.addColorStop(0.58, '#1C223A');
    sky.addColorStop(1, '#121627');
    lowerShadow = ctx.createLinearGradient(0, height * 0.52, 0, height);
    lowerShadow.addColorStop(0, 'rgba(18,22,39,0)');
    lowerShadow.addColorStop(0.55, 'rgba(18,22,39,0.45)');
    lowerShadow.addColorStop(1, '#1C223A');
  }

  function renderScene(progress = lastProgress) {
    lastProgress = progress;
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    if (Math.abs(box.width - width) > 1 || Math.abs(box.height - height) > 1) resize(box);
    const t = Math.max(0, Math.min(1, progress));
    const smooth = t * t * (3 - 2 * t);
    const wide = width > height;

    eyeDistance = 18.8 + 3.2 * smooth;
    const pitch = 0.35 - 0.29 * smooth;
    pitchCos = Math.cos(pitch);
    pitchSin = Math.sin(pitch);
    baseAngle = -0.88 + 1.48 * smooth;
    const angle = baseAngle + userYaw;
    yawCos = Math.cos(angle);
    yawSin = Math.sin(angle);

    centerX = width * ((wide ? 0.68 : 0.58) + 0.03 * smooth);
    centerY = height * ((wide ? 0.47 : 0.40) + 0.04 * smooth);
    unit = Math.min(height * (wide ? 0.102 : 0.084), width * 0.205) * (1 + 0.26 * smooth);

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    atmosphere();
    podium();
    const objects = blocks.map(b => ({ depth: b[0] * yawSin + b[1] * yawCos, block: b }));
    objects.push({ depth: 0 });
    objects.sort((a, b) => a.depth - b.depth);
    for (const obj of objects) {
      if (obj.block) block(...obj.block);
      else {
        for (const course of courses) drawCourse(course);
        drawMast();
      }
    }
    ctx.fillStyle = lowerShadow;
    ctx.fillRect(0, 0, width, height);
  }

  // 支持鼠标/触屏左右拖拽 360° 旋转唱盘
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startYaw: userYaw, active: false };
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.active && Math.abs(dx) < 4) return;
    if (!drag.active && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
    if (!drag.active) {
      drag.active = true;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
    userYaw = drag.startYaw - dx * 0.009;
    renderScene(lastProgress);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(ev, e => {
      if (drag && drag.id === e.pointerId) drag = null;
    });
  }

  window.TNGCityShot = progress => {
    if (!Number.isFinite(progress) || document.hidden) return;
    renderScene(progress);
  };
  resize();
  renderScene(0.2);
})();
