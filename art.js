// 날짜마다 달라지는 찢은 색종이 추상 구성(SVG).
// 찢어진 가장자리 계산은 site/paper.js 와 같은 난수 보행 방식을 따른다.

const SVG_NS = 'http://www.w3.org/2000/svg';

// site/style.css 및 site/paper.js 의 색만 사용
const PALETTE = {
  ink: '#15201d',
  leaf: '#f7f7f4',
  mist: '#c4cec8',
  red: '#ee5a3c',
  blue: '#6fa8e8',
  pink: '#f6a493',
  yellow: '#f2c443',
  teal: '#3e8c78',
};

// 흑백 인쇄에서도 명도 차이가 분명히 나도록 짝지은 6가지 배색
const COLOR_SETS = [
  [PALETTE.blue, PALETTE.red, PALETTE.yellow, PALETTE.ink],
  [PALETTE.teal, PALETTE.pink, PALETTE.yellow, PALETTE.ink],
  [PALETTE.red, PALETTE.blue, PALETTE.pink, PALETTE.ink],
  [PALETTE.yellow, PALETTE.teal, PALETTE.red, PALETTE.ink],
  [PALETTE.pink, PALETTE.ink, PALETTE.blue, PALETTE.yellow],
  [PALETTE.blue, PALETTE.yellow, PALETTE.teal, PALETTE.red],
];

const seeded = (s) => {
  let state = ((Math.floor(s) % 2147483646) + 2147483646) % 2147483646;
  state = state === 0 ? 1 : state;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

// YYYY-MM-DD 날짜가 하루만 바뀌어도 전혀 다른 구성을 만드는 시드
export function dateSeed(date) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  let h = y * 374761 + m * 668265 + d * 214748;
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return Math.abs(h ^ (h >>> 16)) || 1337;
}

export function colorToken(name) {
  return PALETTE[name] || PALETTE.mist;
}

export function dayPalette(date) {
  const rnd = seeded(dateSeed(date) + 19);
  const idx = Math.floor(rnd() * COLOR_SETS.length);
  return COLOR_SETS[idx];
}

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

// paper.js 의 torn() 방식: 고른 변만 찢고 나머지 변은 가위로 자른 듯 반듯하게 둔다
function tornPolygon(points, tornEdges, rnd, amp = 1.0) {
  const out = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.01) return;
    const isTorn = tornEdges.includes(i);
    const steps = isTorn ? Math.max(4, Math.round(len / 5.5)) : 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    let drift = 0;
    for (let j = 0; j < steps; j++) {
      if (isTorn && j > 0) {
        drift = drift * 0.72 + (rnd() - 0.5) * 6.5 * amp;
        drift = Math.max(-7.5 * amp, Math.min(7.5 * amp, drift));
      }
      const offset = isTorn && j > 0 ? drift + (rnd() - 0.5) * 2.2 * amp : 0;
      const t = j / steps;
      out.push([a[0] + (b[0] - a[0]) * t + nx * offset, a[1] + (b[1] - a[1]) * t + ny * offset]);
    }
  });
  return out;
}

function pointsToD(pts) {
  if (!pts.length) return '';
  return (
    'M' +
    pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') +
    'Z'
  );
}

// 직사각형(기울기 포함) 꼭짓점: 변 번호 0=위, 1=오른쪽, 2=아래, 3=왼쪽
function rectPts(x, y, w, h, skew = 0) {
  return [
    [x + skew, y],
    [x + w + skew, y],
    [x + w, y + h],
    [x, y + h],
  ];
}

// 고리 조각: paper.js 의 arc() 확장
function arcShape(cx, cy, rOuter, width, a0, a1, cap = 'both') {
  const outer = [];
  const inner = [];
  const span = Math.abs(a1 - a0);
  const segs = Math.max(12, Math.ceil(span / 4.5));
  for (let k = 0; k <= segs; k++) {
    const rad = ((a0 + ((a1 - a0) * k) / segs) * Math.PI) / 180;
    outer.push([cx + rOuter * Math.cos(rad), cy + rOuter * Math.sin(rad)]);
    inner.push([cx + (rOuter - width) * Math.cos(rad), cy + (rOuter - width) * Math.sin(rad)]);
  }
  const pts = outer.concat(inner.reverse());
  const tornEdges = [];
  if (cap === 'end' || cap === 'both') tornEdges.push(outer.length - 1);
  if (cap === 'start' || cap === 'both') tornEdges.push(pts.length - 1);
  return { pts, tornEdges };
}

// 부채꼴/반원 조각
function sectorPts(cx, cy, r, a0, a1) {
  const pts = [[cx, cy]];
  const span = Math.abs(a1 - a0);
  const segs = Math.max(14, Math.ceil(span / 5));
  for (let k = 0; k <= segs; k++) {
    const rad = ((a0 + ((a1 - a0) * k) / segs) * Math.PI) / 180;
    pts.push([cx + r * Math.cos(rad), cy + r * Math.sin(rad)]);
  }
  return pts;
}

// 닫힌 원 조각 (중심점을 거치지 않아 틈이 생기지 않는다)
function circlePts(cx, cy, r, segs = 28) {
  const pts = [];
  for (let k = 0; k < segs; k++) {
    const rad = (k / segs) * Math.PI * 2;
    pts.push([cx + r * Math.cos(rad), cy + r * Math.sin(rad)]);
  }
  return pts;
}

function rotatedPts(pts, cx, cy, deg) {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return pts.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  });
}

function range(rnd, min, max) {
  return min + rnd() * (max - min);
}

// 밝은 색(노랑, 분홍) 조각은 흑백 인쇄에서도 윤곽이 살아나도록 얇은 선을 줄지 결정
function addPiece(svg, pts, tornEdges, fill, rnd, opts = {}) {
  const amp = opts.amp ?? 1.0;
  const torn = tornPolygon(pts, tornEdges, rnd, amp);
  const attrs = {
    d: pointsToD(torn),
    fill,
    class: opts.blend === false ? 'art-piece art-solid' : 'art-piece',
  };
  if (opts.stroke) {
    attrs.stroke = opts.stroke;
    attrs['stroke-width'] = opts.strokeWidth ?? 1.1;
  }
  svg.appendChild(el('path', attrs));
}

// 구성 0: 수평 띠와 해(반원)
function buildHorizon(svg, colors, rnd, W, H) {
  const [c1, c2, c3, c4] = colors;
  const bandY = range(rnd, H * 0.56, H * 0.66);
  const bandH = range(rnd, 38, 52);
  addPiece(svg, rectPts(range(rnd, 24, 64), bandY, range(rnd, 540, 680), bandH), [1, 3], c1, rnd, { amp: 1.15 });

  const cx = range(rnd, 200, 560);
  const r = range(rnd, 72, 94);
  const sun = sectorPts(cx, bandY + range(rnd, 8, 24), r, 180, 360);
  addPiece(svg, sun, [0, sun.length - 1], c2, rnd, { amp: 0.9 });

  const barX = cx < W / 2 ? range(rnd, 490, 620) : range(rnd, 72, 180);
  const barPts = rotatedPts(rectPts(barX, range(rnd, 26, 48), range(rnd, 120, 175), range(rnd, 24, 34)), barX + 70, 56, range(rnd, -9, 9));
  addPiece(svg, barPts, [0, 2], c3, rnd, { amp: 1.0 });

  const chipX = cx < W / 2 ? range(rnd, 660, 720) : range(rnd, 36, 90);
  const chip = rectPts(chipX, range(rnd, bandY - 56, bandY - 24), range(rnd, 20, 30), range(rnd, 22, 30));
  addPiece(svg, chip, [1, 2], c4, rnd, { amp: 0.75, blend: false });
}

// 구성 1: 기울어진 두 기둥과 가로 띠
function buildMonoliths(svg, colors, rnd, W, H) {
  const [c1, c2, c3, c4] = colors;
  const x1 = range(rnd, 105, 195);
  const w1 = range(rnd, 118, 165);
  const leftTower = rotatedPts(rectPts(x1, range(rnd, 18, 34), w1, range(rnd, 148, 172)), x1 + w1 / 2, H / 2, range(rnd, -6, -1.5));
  addPiece(svg, leftTower, [0, 1], c1, rnd, { amp: 1.1 });

  const x2 = range(rnd, 360, 485);
  const w2 = range(rnd, 140, 210);
  const rightTower = rotatedPts(rectPts(x2, range(rnd, 24, 44), w2, range(rnd, 128, 152)), x2 + w2 / 2, H / 2, range(rnd, 1.5, 6));
  addPiece(svg, rightTower, [2, 3], c2, rnd, { amp: 1.05 });

  const ribY = range(rnd, 92, 134);
  const rib = rotatedPts(rectPts(range(rnd, 48, 96), ribY, range(rnd, 560, 680), range(rnd, 20, 28)), W / 2, ribY + 12, range(rnd, -2.5, 2.5));
  addPiece(svg, rib, [1, 3], c3, rnd, { amp: 0.95 });

  const aCx = range(rnd, 630, 710);
  const aCy = range(rnd, 60, 145);
  const arc = arcShape(aCx, aCy, range(rnd, 44, 58), range(rnd, 18, 24), range(rnd, 130, 175), range(rnd, 260, 325), 'both');
  addPiece(svg, arc.pts, arc.tornEdges, c4, rnd, { amp: 0.75, blend: false });
}

// 구성 2: 겹친 고리 조각 (paper.js 의 arc 오마주)
function buildNestedArcs(svg, colors, rnd) {
  const [c1, c2, c3, c4] = colors;
  const cx1 = range(rnd, 220, 330);
  const cy1 = range(rnd, 146, 176);
  const arc1 = arcShape(cx1, cy1, range(rnd, 118, 138), range(rnd, 42, 54), range(rnd, 186, 206), range(rnd, 320, 348), 'both');
  addPiece(svg, arc1.pts, arc1.tornEdges, c1, rnd, { amp: 1.05 });

  const cx2 = cx1 + range(rnd, 135, 220);
  const cy2 = range(rnd, 38, 68);
  const arc2 = arcShape(cx2, cy2, range(rnd, 108, 130), range(rnd, 38, 50), range(rnd, 8, 28), range(rnd, 145, 172), 'both');
  addPiece(svg, arc2.pts, arc2.tornEdges, c2, rnd, { amp: 1.0 });

  const blockX = range(rnd, 575, 650);
  const block = rotatedPts(rectPts(blockX, range(rnd, 56, 86), range(rnd, 82, 114), range(rnd, 86, 112)), blockX + 48, 110, range(rnd, -5, 5));
  addPiece(svg, block, [0, 3], c3, rnd, { amp: 0.95 });

  const stem = rectPts(range(rnd, 72, 140), range(rnd, 48, 86), range(rnd, 22, 30), range(rnd, 76, 102));
  addPiece(svg, stem, [2], c4, rnd, { amp: 0.75, blend: false });
}

// 구성 3: 찢긴 두 폭과 다리
function buildDiptych(svg, colors, rnd, W, H) {
  const [c1, c2, c3, c4] = colors;
  const split = range(rnd, 315, 485);
  const gap = range(rnd, 18, 34);
  const topY = range(rnd, 18, 30);
  const botY = range(rnd, H - 30, H - 18);

  const left = rectPts(range(rnd, 34, 72), topY, split - gap / 2 - 48, botY - topY);
  addPiece(svg, left, [1], c1, rnd, { amp: 1.4 });

  const rightStart = split + gap / 2;
  const right = rectPts(rightStart, topY + range(rnd, 4, 18), W - rightStart - range(rnd, 34, 76), botY - topY - range(rnd, 8, 22));
  addPiece(svg, right, [3], c2, rnd, { amp: 1.4 });

  const bridgeY = range(rnd, 70, 128);
  const bridge = rotatedPts(rectPts(split - range(rnd, 78, 115), bridgeY, range(rnd, 160, 230), range(rnd, 26, 36)), split, bridgeY + 16, range(rnd, -4, 4));
  addPiece(svg, bridge, [1, 3], c3, rnd, { amp: 0.9 });

  const markX = split + (rnd() > 0.5 ? range(rnd, -190, -135) : range(rnd, 115, 175));
  const markY = bridgeY > 100 ? range(rnd, 38, 66) : range(rnd, 138, 164);
  addPiece(svg, circlePts(markX, markY, range(rnd, 14, 20)), [], c4, rnd, { amp: 0.3, blend: false });
}

// 구성 4: 사선 종이 조각들
function buildCascade(svg, colors, rnd, W, H) {
  const [c1, c2, c3, c4] = colors;
  // 바닥 기준 막대
  addPiece(svg, rectPts(range(rnd, 44, 90), range(rnd, H - 46, H - 36), range(rnd, 620, 700), range(rnd, 16, 22)), [1, 3], c4, rnd, { amp: 0.7, blend: false });

  const count = 3;
  const stripColors = [c1, c2, c3];
  const baseStarts = [90, 290, 495];
  for (let i = 0; i < count; i++) {
    const x = baseStarts[i] + range(rnd, -24, 24);
    const y = range(rnd, 24, 54);
    const w = range(rnd, 110, 148);
    const h = range(rnd, 92, 128);
    const angle = range(rnd, -16, -7) * (i % 2 === 0 ? 1 : -0.85);
    const p = rotatedPts(rectPts(x, y, w, h, range(rnd, -10, 10)), x + w / 2, y + h / 2, angle);
    addPiece(svg, p, [0, 2], stripColors[i], rnd, { amp: 1.1 });
  }

  const accent = arcShape(range(rnd, 640, 710), range(rnd, 118, 144), range(rnd, 54, 70), range(rnd, 22, 28), range(rnd, 195, 225), range(rnd, 320, 350), 'both');
  addPiece(svg, accent.pts, accent.tornEdges, c1, rnd, { amp: 0.85 });
}

const MODES = [buildHorizon, buildMonoliths, buildNestedArcs, buildDiptych, buildCascade];

export function compositionSVG(date) {
  const W = 800;
  const H = 208;
  const seed = dateSeed(date);
  const rnd = seeded(seed);
  const colors = [...dayPalette(date)];

  // 같은 배색이라도 날짜마다 주색·부색 역할을 바꾼다
  const shift = seed % 3;
  if (shift > 0) {
    const main = colors.slice(0, 3);
    colors[0] = main[shift % 3];
    colors[1] = main[(shift + 1) % 3];
    colors[2] = main[(shift + 2) % 3];
  }

  const svg = el('svg', {
    class: 'art-svg',
    viewBox: `0 0 ${W} ${H}`,
    preserveAspectRatio: 'xMidYMid meet',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  // 연한 종이 바탕 조각 한 장(화면과 인쇄에서 여백 속 자리감을 잡아 준다)
  const bgMarginX = range(rnd, 8, 22);
  const bgMarginY = range(rnd, 6, 14);
  const bgRect = rectPts(bgMarginX, bgMarginY, W - bgMarginX * 2, H - bgMarginY * 2);
  addPiece(svg, bgRect, [Math.floor(rnd() * 4)], PALETTE.leaf, rnd, {
    amp: 0.75,
    blend: false,
    stroke: PALETTE.mist,
    strokeWidth: 1,
  });

  // 날짜별로 5가지 구성을 고르게 순환 (연속된 날짜가 겹치지 않도록)
  const modeIndex = (date.getDate() + date.getMonth() * 3 + Math.floor(seed % 5)) % MODES.length;
  // 좌우 반전도 섞어 시각적 리듬을 넓힌다
  const mirror = rnd() > 0.5;
  const layer = el('g', mirror ? { transform: `translate(${W} 0) scale(-1 1)` } : {});
  svg.appendChild(layer);

  // 선택된 구성 그리기
  const draw = MODES[modeIndex];
  draw(layer, colors, rnd, W, H);

  return svg;
}

// 찢은 색종이 띠/조각 SVG (카드 옆 색표, 2쪽 판권 띠, 인쇄 단추 배경)
export function tornStripSVG(seed, fill, width, height, sides = 'b', opts = {}) {
  const rnd = seeded(seed * 131 + 7);
  const amp = opts.amp ?? 1.0;
  const pad = opts.pad ?? 3;
  const pts = [
    [pad, pad],
    [width - pad, pad],
    [width - pad, height - pad],
    [pad, height - pad],
  ];
  const edges = [];
  if (sides.includes('t')) edges.push(0);
  if (sides.includes('r')) edges.push(1);
  if (sides.includes('b')) edges.push(2);
  if (sides.includes('l')) edges.push(3);

  const svg = el('svg', {
    class: opts.cls || 'torn-strip',
    viewBox: `0 0 ${width} ${height}`,
    preserveAspectRatio: opts.preserveAspectRatio || 'none',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  const attrs = {
    d: pointsToD(tornPolygon(pts, edges, rnd, amp)),
    fill,
  };
  if (opts.stroke) {
    attrs.stroke = opts.stroke;
    attrs['stroke-width'] = opts.strokeWidth ?? 1;
  }
  svg.appendChild(el('path', attrs));
  return svg;
}
