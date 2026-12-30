// 찢은 종이: 날짜 숫자와 가장자리. 같은 값이면 늘 같은 모양이 나온다.
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

const poly = (P, e = []) => ({ P, e });
// 고리 조각. cap: 'start' | 'end' | 'none' (찢긴 쪽)
function arc(cx, cy, R, w, a0, a1, cap = 'end') {
  const o = [], i = [];
  const n = Math.max(8, Math.ceil((a1 - a0) / 4));
  for (let k = 0; k <= n; k++) {
    const t = ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180;
    o.push([cx + R * Math.cos(t), cy + R * Math.sin(t)]);
    i.push([cx + (R - w) * Math.cos(t), cy + (R - w) * Math.sin(t)]);
  }
  const P = o.concat(i.reverse());
  return { P, e: cap === 'end' ? [o.length - 1] : cap === 'start' ? [P.length - 1] : [] };
}
// 양옆이 곧고 위아래가 둥근 0의 반쪽
function half(side) {
  const R = 114, w = 62, top = 114, bot = 216, cx = 114, lap = 10;
  const P = [], n = 14;
  const at = (r, cy, deg) => {
    const t = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  };
  if (side === 'L') {
    P.push([cx + lap, top - R]);
    for (let k = 0; k <= n; k++) P.push(at(R, top, 270 - (90 * k) / n));
    for (let k = 0; k <= n; k++) P.push(at(R, bot, 180 - (90 * k) / n));
    P.push([cx + lap, bot + R], [cx + lap, bot + R - w]);
    for (let k = 0; k <= n; k++) P.push(at(R - w, bot, 90 + (90 * k) / n));
    for (let k = 0; k <= n; k++) P.push(at(R - w, top, 180 + (90 * k) / n));
    P.push([cx + lap, top - R + w]);
    return poly(P, [P.length - 1]);
  }
  P.push([cx - lap, top - R]);
  for (let k = 0; k <= n; k++) P.push(at(R, top, 270 + (90 * k) / n));
  for (let k = 0; k <= n; k++) P.push(at(R, bot, (90 * k) / n));
  P.push([cx - lap, bot + R], [cx - lap, bot + R - w]);
  for (let k = 0; k <= n; k++) P.push(at(R - w, bot, 90 - (90 * k) / n));
  for (let k = 0; k <= n; k++) P.push(at(R - w, top, 360 - (90 * k) / n));
  P.push([cx - lap, top - R + w]);
  return poly(P, [Math.round(P.length / 2)]);
}
const flip = (s) => ({ P: s.P.map(([x, y]) => [228 - x, 330 - y]), e: s.e });

const six = [
  arc(214, 216, 212, 66, 180, 266, 'end'),
  arc(114, 214, 112, 62, -180, 180, 'start'),
];

// 0~9. 조각 순서대로 첫째 색, 둘째 색, 첫째 색.
const DIGITS = [
  [half('L'), half('R')],
  [poly([[70, 0], [136, 2], [136, 324], [70, 326]], [2]), poly([[6, 56], [108, 0], [136, 52], [36, 110]], [3])],
  [arc(114, 112, 112, 62, -172, 34, 'start'), poly([[158, 118], [208, 174], [112, 262], [226, 260], [228, 324], [4, 326], [4, 274]], [3])],
  [arc(112, 90, 90, 60, -164, 90, 'start'), arc(114, 224, 106, 62, -90, 160, 'end')],
  [poly([[136, 0], [212, 2], [78, 222], [2, 216]], [0]), poly([[4, 196], [228, 192], [230, 256], [4, 260]], [1]), poly([[144, 100], [210, 96], [210, 328], [144, 326]], [2])],
  [poly([[34, 4], [222, 0], [224, 64], [96, 68], [86, 154], [16, 154]], [1]), arc(114, 212, 112, 62, -147, 146, 'end')],
  six,
  [poly([[4, 4], [224, 0], [222, 64], [6, 68]], [3]), poly([[150, 2], [224, 0], [116, 326], [42, 324]], [2])],
  [arc(114, 90, 90, 58, -270, 90, 'start'), arc(114, 224, 106, 62, -90, 270, 'start')],
  six.map(flip),
];

function torn(P, ends, rnd, amp = 1) {
  const out = [];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.01) return;
    const t = ends.includes(i);
    const n = t ? Math.max(2, Math.round(L / 4)) : 1;
    const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    let d = 0;
    for (let j = 0; j < n; j++) {
      if (t && j) d = d * 0.75 + (rnd() - 0.5) * 7 * amp;
      const o = t && j ? d + (rnd() - 0.5) * 2.4 * amp : 0;
      out.push([a[0] + ((b[0] - a[0]) * j) / n + nx * o, a[1] + ((b[1] - a[1]) * j) / n + ny * o]);
    }
  });
  return out;
}

const PAIRS = [['#6FA8E8', '#EE5A3C'], ['#EE5A3C', '#6FA8E8'], ['#F2C443', '#EE5A3C'], ['#3E8C78', '#F2C443']];

export function numberSVG(day, cls = 'num') {
  const rnd = seeded(day * 97 + 13);
  const [c1, c2] = PAIRS[Math.floor((day - 1) / 7) % PAIRS.length];
  const gap = 20;
  let x = 0, paths = '';
  String(day).split('').forEach((ch) => {
    const pieces = DIGITS[+ch];
    const xs = pieces.flatMap((p) => p.P.map((q) => q[0]));
    const min = Math.min(...xs), max = Math.max(...xs);
    pieces.forEach((p, i) => {
      const q = torn(p.P, p.e, rnd);
      const k = paths.split('<path').length - 1;
      const fly = () => `${Math.round((rnd() - 0.5) * 260)}px`;
      paths += `<path style="--i:${k};--dx:${fly()};--dy:${fly()};--r:${Math.round((rnd() - 0.5) * 90)}deg" fill="${i % 2 ? c2 : c1}" d="M${q.map(([px, py]) => `${(px - min + x).toFixed(1)} ${py.toFixed(1)}`).join('L')}Z"/>`;
    });
    x += max - min + gap;
  });
  return `<svg class="${cls}" viewBox="-6 -8 ${(x - gap + 12).toFixed(0)} 346" aria-hidden="true" focusable="false">${paths}</svg>`;
}

// CSS clip-path: 고른 변만 찢긴 사각형
export function tearClip(seed, sides = 'b', amp = 3) {
  const rnd = seeded(seed * 131 + 7);
  const j = () => (rnd() * amp).toFixed(1);
  const pts = [];
  const N = 26;
  if (sides.includes('t')) for (let i = 0; i <= N; i++) pts.push(`${(100 * i) / N}% ${j()}px`);
  else pts.push('0 0', '100% 0');
  if (sides.includes('r')) for (let i = 1; i < 8; i++) pts.push(`calc(100% - ${j()}px) ${(100 * i) / 8}%`);
  if (sides.includes('b')) for (let i = N; i >= 0; i--) pts.push(`${(100 * i) / N}% calc(100% - ${j()}px)`);
  else pts.push('100% 100%', '0 100%');
  if (sides.includes('l')) for (let i = 7; i > 0; i--) pts.push(`${j()}px ${(100 * i) / 8}%`);
  return `polygon(${pts.join(',')})`;
}

// 나의 그림: 마친 일 하나가 색종이 한 조각이 된다. 자리는 늘 같다.
const blob = (cx, cy, rx, ry, from = 0, to = 360) => {
  const P = [];
  for (let a = from; a <= to; a += 12) P.push([cx + rx * Math.cos((a * Math.PI) / 180), cy + ry * Math.sin((a * Math.PI) / 180)]);
  return P;
};
const WORK = {
  ga: ['#F2C443', blob(92, 92, 66, 66)],
  na: ['#F6A493', blob(196, 150, 92, 92, 180, 360)],
  da: ['#6FA8E8', [[120, 40], [232, 62], [206, 210], [104, 186]]],
  ra: ['#EE5A3C', [[24, 170], [150, 132], [96, 232]]],
  ma: ['#3E8C78', [[168, 168], [286, 158], [292, 228], [180, 236]]],
};
export function workSVG(done, fresh) {
  const rnd = seeded(2027);
  return `<svg class="work" viewBox="0 0 312 256" role="img" aria-label="나의 그림, 색종이 ${done.length}조각">${Object.entries(WORK).map(([id, [color, P]]) => {
    const d = `M${torn(P, P.length > 6 ? [] : [1], rnd, 1.3).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
    return done.includes(id) ? `<path class="bit${id === fresh ? ' new' : ''}" fill="${color}" d="${d}"/>` : `<path class="hole" d="${d}"/>`;
  }).join('')}</svg>`;
}

// 뜯는 순간 흩날리는 종잇조각
export function scraps(x, y) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'scraps';
  box.setAttribute('aria-hidden', 'true');
  const colors = ['#F2C443', '#F6A493', '#6FA8E8', '#EE5A3C', '#3E8C78', '#F7F7F4'];
  for (let i = 0; i < 28; i++) {
    const s = document.createElement('i');
    const r = (n) => Math.round((Math.random() - 0.5) * n);
    s.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % 6]};--x:${r(320)}px;--up:${-Math.round(60 + Math.random() * 180)}px;--r:${r(720)}deg;width:${8 + Math.random() * 14}px;height:${6 + Math.random() * 10}px;animation-delay:${i * 8}ms`;
    box.append(s);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 1800);
}
