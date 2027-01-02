// CARE 돌봄 상황(s01~s10)을 위한 찢은 색종이 콜라주 SVG 그림.
// 색은 site/style.css 의 :root 색 변수 값만 사용하고,
// 찢은 가장자리는 site/paper.js 의 고정 시드 난수 보행 방식을 따른다.

const C = {
  ink: '#15201d',
  leaf: '#f7f7f4',
  slip: '#2c3b36',
  mist: '#c4cec8',
  red: '#ee5a3c',
  blue: '#6fa8e8',
  pink: '#f6a493',
  yellow: '#f2c443',
};

// site/paper.js 와 같은 고정 시드 LCG (같은 id 는 늘 같은 모양)
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// 고른 변만 찢고 나머지 변은 반듯하게 둔다 (paper.js 의 torn() 을 120x90 크기에 맞게 조정)
function torn(pts, ends, rnd, amp = 1) {
  const out = [];
  const all = ends === 'all';
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.05) return;
    const isTorn = all || ends.includes(i);
    const n = isTorn ? Math.max(2, Math.round(L / 3.2)) : 1;
    const nx = -(b[1] - a[1]) / L;
    const ny = (b[0] - a[0]) / L;
    let d = 0;
    for (let j = 0; j < n; j++) {
      if (isTorn && j > 0) {
        d = d * 0.68 + (rnd() - 0.5) * 1.9 * amp;
        d = Math.max(-2.1 * amp, Math.min(2.1 * amp, d));
      }
      const o = isTorn && j > 0 ? d + (rnd() - 0.5) * 0.7 * amp : 0;
      const t = j / n;
      out.push([a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + ny * o]);
    }
  });
  return out;
}

const dRing = (pts) =>
  pts.length ? `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z` : '';

const path = (rings, fill, evenodd = false) =>
  `<path fill="${fill}"${evenodd ? ' fill-rule="evenodd"' : ''} d="${rings.map(dRing).join(' ')}"/>`;

const rotPts = (pts, cx, cy, deg) => {
  const rad = (deg * Math.PI) / 180;
  const co = Math.cos(rad);
  const si = Math.sin(rad);
  return pts.map(([x, y]) => [
    cx + (x - cx) * co - (y - cy) * si,
    cy + (x - cx) * si + (y - cy) * co,
  ]);
};

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / n));

function circlePts(cx, cy, r, segs = 28) {
  return range(segs, (i) => {
    const a = (i / segs) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

function arcPts(cx, cy, r, a0Deg, a1Deg, segs = 16) {
  return Array.from({ length: segs + 1 }, (_, i) => {
    const a = ((a0Deg + ((a1Deg - a0Deg) * i) / segs) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

function starPts(cx, cy, rOut, rIn, spikes, rotDeg = -90) {
  const pts = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = ((rotDeg + (i * 180) / spikes) * Math.PI) / 180;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

// 매끈한 초승달 (두 원의 교차로 뾰족한 끝과 고른 곡선)
function crescentPts(cx, cy, R, rCut, dx, dy, rotDeg = 0) {
  const outer = [];
  const inner = [];
  const d = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  const alpha = Math.acos(Math.max(-1, Math.min(1, (R * R + d * d - rCut * rCut) / (2 * R * d))));
  const a0 = ((ang + alpha) * 180) / Math.PI;
  const a1 = ((ang + Math.PI * 2 - alpha) * 180) / Math.PI;
  outer.push(...arcPts(cx, cy, R, a0, a1, 24));
  const icx = cx + dx;
  const icy = cy + dy;
  const [x1, y1] = outer[outer.length - 1];
  const [x0, y0] = outer[0];
  let b1 = (Math.atan2(y1 - icy, x1 - icx) * 180) / Math.PI;
  let b0 = (Math.atan2(y0 - icy, x0 - icx) * 180) / Math.PI;
  if (b0 > b1) b0 -= 360;
  // 짧은 안쪽 호를 선택
  if (b1 - b0 > 180) {
    const t = b0;
    b0 = b1;
    b1 = t + 360;
    inner.push(...arcPts(icx, icy, rCut, b0, b1, 18).reverse());
  } else {
    inner.push(...arcPts(icx, icy, rCut, b1, b0, 18));
  }
  const pts = outer.concat(inner.slice(1, -1));
  return rotDeg ? rotPts(pts, cx, cy, rotDeg) : pts;
}

// 둥근 말풍선 (꼬리 방향: 'bl' | 'br')
function bubblePts(x, y, w, h, r, tail = 'bl') {
  const pts = [];
  pts.push(...arcPts(x + w - r, y + r, r, -90, 0, 5));
  pts.push(...arcPts(x + w - r, y + h - r, r, 0, 90, 5));
  if (tail === 'br') {
    pts.push([x + w - r - 1, y + h]);
    pts.push([x + w - 2, y + h + 11]);
    pts.push([x + w - r - 11, y + h]);
  }
  pts.push(...arcPts(x + r, y + h - r, r, 90, 180, 5));
  if (tail === 'bl') {
    pts.splice(pts.length - 5, 0,
      [x + r + 11, y + h],
      [x + 2, y + h + 11],
      [x + r + 1, y + h]
    );
  }
  pts.push(...arcPts(x + r, y + r, r, 180, 270, 5));
  return pts;
}

// 매끈한 물방울 (매개변수 곡선)
function dropletPts(cx, topY, botY, halfW, segs = 32) {
  const h = botY - topY;
  return range(segs, (i) => {
    const t = (i / segs) * Math.PI * 2;
    // 위쪽 꼭짓점을 0, 아래쪽을 1 로 두고 폭 균형 조정
    const u = (1 - Math.cos(t)) / 2;
    const w = Math.sin(t) * Math.pow(u, 0.45);
    return [cx + halfW * 1.16 * w, topY + h * u];
  });
}

// 굵은 곡선 화살표 (되풀이 기호)
function curvedArrowPts(cx, cy, rOuter, rInner, a0Deg, a1Deg, headExtra = 5, headSpanDeg = 28) {
  const bodyEnd = a1Deg - headSpanDeg;
  const outer = arcPts(cx, cy, rOuter, a0Deg, bodyEnd, 14);
  const inner = arcPts(cx, cy, rInner, bodyEnd, a0Deg, 14);
  const midR = (rOuter + rInner) / 2;
  const bRad = (bodyEnd * Math.PI) / 180;
  const tRad = (a1Deg * Math.PI) / 180;
  return [
    ...outer,
    [cx + (rOuter + headExtra) * Math.cos(bRad), cy + (rOuter + headExtra) * Math.sin(bRad)],
    [cx + midR * Math.cos(tRad), cy + midR * Math.sin(tRad)],
    [cx + (rInner - headExtra) * Math.cos(bRad), cy + (rInner - headExtra) * Math.sin(bRad)],
    ...inner,
  ];
}

// 반쪽 캡슐 알약 (side: 'L' | 'R')
function capsuleHalf(cx, cy, bodyLen, r, deg, side) {
  const pts = [];
  if (side === 'L') {
    pts.push([cx + 1.1, cy - r]);
    pts.push([cx - bodyLen, cy - r]);
    pts.push(...arcPts(cx - bodyLen, cy, r, -90, -270, 12));
    pts.push([cx + 1.1, cy + r]);
  } else {
    pts.push([cx - 1.1, cy + r]);
    pts.push([cx + bodyLen, cy + r]);
    pts.push(...arcPts(cx + bodyLen, cy, r, 90, -90, 12));
    pts.push([cx - 1.1, cy - r]);
  }
  return rotPts(pts, cx, cy, deg);
}

// 둥근 사각형
function roundRect(x, y, w, h, r) {
  return [
    ...arcPts(x + w - r, y + r, r, -90, 0, 4),
    ...arcPts(x + w - r, y + h - r, r, 0, 90, 4),
    ...arcPts(x + r, y + h - r, r, 90, 180, 4),
    ...arcPts(x + r, y + r, r, 180, 270, 4),
  ];
}

// S자 김 조각 (한 덩어리 리본)
function steamPts(cx, topY, botY, w, amp) {
  const left = [];
  const right = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = topY + (botY - topY) * t;
    const x = cx + Math.sin(t * Math.PI * 2) * amp;
    const hw = w * (0.45 + 0.55 * Math.sin(t * Math.PI));
    left.push([x - hw, y]);
    right.push([x + hw, y]);
  }
  return left.concat(right.reverse());
}

// 각 상황별 찢은 색종이 콜라주 생성 (2~5조각)
const DRAW = {
  // s01 밤에 안 주무세요: 기울어진 초승달과 침대 위 포근한 이불·베개
  s01() {
    const rnd = seeded(101);
    const moon = torn(crescentPts(82, 24, 17, 14.5, 7, -6, 0), [4, 14, 24], rnd, 0.4);
    const star = torn(starPts(52, 21, 7.5, 2.8, 4, 0), [0, 4], rnd, 0.25);
    // 침대 머리판과 프레임
    const frame = torn([
      [10, 42], [19, 42], [19, 64], [108, 64], [108, 82], [10, 82],
    ], [5], rnd, 0.6);
    // 베개
    const pillow = torn(rotPts(roundRect(19, 44, 30, 19, 8), 34, 53, -6), [2, 8], rnd, 0.45);
    // 도톰하게 덮인 이불 + 살짝 접힌 깃 (한 조각)
    const blanket = torn([
      [39, 55],
      ...arcPts(70, 86, 42, -135, -35, 16),
      [109, 75], [39, 75],
    ], [18], rnd, 0.75);
    return [
      path([moon], C.yellow),
      path([star], C.pink),
      path([frame], C.mist),
      path([pillow], C.pink),
      path([blanket], C.blue),
    ].join('');
  },

  // s02 물건을 훔쳐 갔다고 하세요: 파란 돋보기 속 노란 열쇠 (높은 대비)
  s02() {
    const rnd = seeded(202);
    // 돋보기 손잡이 (아래 오른쪽)
    const handle = torn(rotPts([
      [79, 50], [90, 50], [91, 82], [78, 82],
    ], 84, 66, -42), [2], rnd, 0.75);
    // 돋보기 렌즈 바탕 (파란 유리 느낌 - 노란 열쇠와 강한 대비)
    const lens = torn(circlePts(63, 39, 21, 24), [3, 11, 19], rnd, 0.35);
    // 돋보기 테두리 (빨간 종이 고리)
    const rimOuter = torn(circlePts(63, 39, 26, 28), [2, 10, 18, 25], rnd, 0.45);
    const rimInner = circlePts(63, 39, 18.5, 24).reverse();
    // 열쇠 (고리 구멍 포함, 돋보기 위로 또렷하게 겹침)
    const kOuter = [
      ...arcPts(27, 41, 14, 24, 336, 20),
      [81, 35], [82, 44], [75, 44], [75, 53], [68, 53], [68, 44], [61, 44], [61, 51], [54, 51], [54, 45],
    ];
    const kHole = circlePts(24, 41, 5.8, 12).reverse();
    const key = torn(kOuter, [19, 22, 26], rnd, 0.38);
    return [
      path([handle], C.blue),
      path([lens], C.blue),
      path([rimOuter, rimInner], C.red, true),
      path([key, kHole], C.yellow, true),
    ].join('');
  },

  // s03 같은 말을 자꾸 물으세요: 겹쳐 울리는 말풍선 셋과 둥근 되풀이 화살표
  s03() {
    const rnd = seeded(303);
    const b1 = torn(rotPts(bubblePts(12, 10, 49, 31, 11, 'bl'), 36, 25, -4), [4, 12], rnd, 0.45);
    const b2 = torn(rotPts(bubblePts(49, 22, 53, 33, 11, 'br'), 75, 38, 3), [2, 10], rnd, 0.45);
    const b3 = torn(rotPts(bubblePts(20, 40, 52, 30, 10, 'bl'), 46, 55, -1), [14], rnd, 0.5);
    // 둥글게 되감기는 반복 화살표
    const arrow = torn(curvedArrowPts(86, 65, 19, 11.5, -10, 215, 4.5, 34), [0, 18], rnd, 0.32);
    return [
      path([b1], C.pink),
      path([b2], C.blue),
      path([b3], C.yellow),
      path([arrow], C.red),
    ].join('');
  },

  // s04 씻기를 거부하세요: 걸린 수건과 매끈한 물방울
  s04() {
    const rnd = seeded(404);
    const bar = torn([[10, 13], [74, 12], [74, 19], [10, 20]], [1, 3], rnd, 0.5);
    const towel = torn([
      [18, 16], [64, 15], [66, 78], [16, 79],
    ], [2], rnd, 1.0);
    const stripe = torn([
      [16.6, 57], [65.3, 56], [65.6, 66], [16.3, 67],
    ], [0, 2], rnd, 0.55);
    const dropBig = torn(dropletPts(91, 30, 77, 16.5), [8, 22], rnd, 0.3);
    const dropSm = torn(dropletPts(76, 13, 38, 9), [6, 18], rnd, 0.28);
    return [
      path([bar], C.mist),
      path([towel], C.pink),
      path([stripe], C.yellow),
      path([dropBig], C.blue),
      path([dropSm], C.blue),
    ].join('');
  },

  // s05 식사를 안 하세요: 밥그릇, 매끈한 숟가락, 둥글게 피어오르는 김
  s05() {
    const rnd = seeded(505);
    const rice = torn([
      [15, 45],
      ...arcPts(43, 50, 27, 190, 350, 16),
      [71, 45],
    ], [4, 9, 13], rnd, 0.5);
    // 굽까지 하나로 이어진 밥그릇
    const bowl = torn([
      [10, 44], [76, 44],
      ...arcPts(43, 44, 33, 5, 65, 9),
      [58, 75], [59, 82], [27, 82], [28, 75],
      ...arcPts(43, 44, 33, 115, 175, 9),
    ], [0, 13], rnd, 0.5);
    // 매끈한 숟가락 (대칭 타원 머리 + 곧게 이어지는 자루)
    const spoon = torn(rotPts([
      ...arcPts(94, 23, 10, 180, 360, 10).map(([x, y]) => [x, 23 + (y - 23) * 1.35]),
      ...arcPts(94, 23, 10, 0, 72, 6).map(([x, y]) => [x, 23 + (y - 23) * 1.35]),
      [97.5, 42], [97, 80], [91, 80], [90.5, 42],
      ...arcPts(94, 23, 10, 108, 180, 6).map(([x, y]) => [x, 23 + (y - 23) * 1.35]),
    ], 94, 48, 4), [18], rnd, 0.35);
    const steam1 = torn(steamPts(36, 9, 30, 3.2, 3.8), [], rnd, 0.25);
    const steam2 = torn(steamPts(52, 12, 31, 2.8, -3.5), [], rnd, 0.25);
    return [
      path([steam1], C.pink),
      path([steam2], C.mist),
      path([rice], C.yellow),
      path([bowl], C.red),
      path([spoon], C.blue),
    ].join('');
  },

  // s06 집에 가겠다고 하세요: 작은 집과 길게 굽이치는 귀갓길
  s06() {
    const rnd = seeded(606);
    const sun = torn(circlePts(98, 22, 10.5, 20), [3, 10, 16], rnd, 0.45);
    // 문 앞에서 아래쪽으로 길게 굽이치는 길
    const road = torn([
      [51, 56], [67, 56],
      [74, 65], [88, 76], [96, 86],
      [44, 86], [56, 75], [53, 66],
    ], [4], rnd, 0.7);
    const body = torn([[31, 31], [81, 31], [80, 57], [32, 57]], [2], rnd, 0.6);
    const roof = torn([[19, 35], [56, 9], [93, 35], [88, 40], [24, 40]], [3], rnd, 0.6);
    const door = torn(roundRect(49, 41, 14, 17, 2.5), [6], rnd, 0.35);
    return [
      path([sun], C.pink),
      path([road], C.blue),
      path([body], C.yellow),
      path([roof], C.red),
      path([door], C.ink),
    ].join('');
  },

  // s07 화를 내세요: 뾰족한 불꽃 폭발과 노란 바탕 안의 번개(얼굴 없음)
  s07() {
    const rnd = seeded(707);
    const burst = torn(starPts(60, 46, 41, 22, 9, -12), [1, 5, 9, 13], rnd, 0.6);
    const inner = torn(starPts(60, 46, 29, 17, 7, 16), [2, 6, 10], rnd, 0.45);
    const bolt = torn([
      [62, 23], [74, 23], [62, 42], [72, 42], [53, 68], [58, 48], [47, 48],
    ], [], rnd, 0.32);
    const sparkL = torn([[11, 15], [27, 22], [20, 30]], [0], rnd, 0.45);
    const sparkR = torn([[109, 17], [94, 26], [102, 34]], [1], rnd, 0.45);
    return [
      path([burst], C.red),
      path([inner], C.yellow),
      path([bolt], C.ink),
      path([sparkL], C.pink),
      path([sparkR], C.pink),
    ].join('');
  },

  // s08 병원에 안 가려 하세요: 십자 표식이 선명한 병원 건물과 낮은 옆동
  s08() {
    const rnd = seeded(808);
    // 낮은 옆동(지붕 턱 포함)
    const wing = torn([
      [11, 41], [38, 41], [38, 80], [12, 80],
    ], [2], rnd, 0.65);
    const main = torn([[35, 13], [98, 13], [99, 80], [34, 80]], [2], rnd, 0.65);
    const badge = torn(circlePts(66.5, 36, 17, 24), [3, 11, 19], rnd, 0.38);
    const cross = torn([
      [62, 25], [71, 25], [71, 31.5], [77.5, 31.5], [77.5, 40.5],
      [71, 40.5], [71, 47], [62, 47], [62, 40.5], [55.5, 40.5],
      [55.5, 31.5], [62, 31.5],
    ], [], rnd, 0.25);
    const door = torn(roundRect(55, 59, 23, 21, 2), [], rnd, 0.35);
    return [
      path([wing], C.pink),
      path([main], C.blue),
      path([badge], C.leaf),
      path([cross], C.red),
      path([door], C.yellow),
    ].join('');
  },

  // s09 운전을 계속하려 하세요: 언덕 위로 뻗은 길과 3스포크 핸들
  s09() {
    const rnd = seeded(909);
    // 부드럽게 이어진 수평선 언덕
    const hill = torn([
      [0, 32],
      [26, 20], [56, 24], [86, 16], [120, 28],
      [120, 42], [0, 42],
    ], [0, 1, 2, 3], rnd, 0.55);
    // 원근감 있는 넓은 도로
    const road = torn([[45, 22], [75, 22], [116, 86], [4, 86]], [2], rnd, 0.7);
    // 도로 중앙 차선 (핸들 위쪽으로 분명히 보이게 배치)
    const dash = torn([[57.5, 24], [62.5, 24], [64.5, 42], [55.5, 42]], [], rnd, 0.3);
    // 핸들 (바깥 고리 + 세 개의 구멍)
    const wheelOut = torn(circlePts(60, 61, 26, 32), [4, 12, 20, 28], rnd, 0.42);
    const topHole = arcPts(60, 61, 18.5, -172, -8, 16).concat([[60, 56]]).reverse();
    const blHole = arcPts(60, 61, 18.5, 106, 170, 10).concat([[53.5, 67]]).reverse();
    const brHole = arcPts(60, 61, 18.5, 10, 74, 10).concat([[66.5, 67]]).reverse();
    const hub = torn(circlePts(60, 62, 6.2, 16), [2, 8], rnd, 0.25);
    return [
      path([hill], C.blue),
      path([road], C.mist),
      path([dash], C.yellow),
      path([wheelOut, topHole, blHole, brHole], C.red, true),
      path([hub], C.yellow),
    ].join('');
  },

  // s10 약을 안 드세요: 캡슐 알약, 둥근 정제, 물이 담긴 컵
  s10() {
    const rnd = seeded(1010);
    const cup = torn([[66, 20], [108, 20], [102, 79], [72, 79]], [2], rnd, 0.6);
    const water = torn([
      [70, 36], [78, 34], [87, 37], [96, 34], [104, 36],
      [99, 74], [75, 74],
    ], [0, 1, 2, 3], rnd, 0.5);
    const pillL = torn(capsuleHalf(36, 35, 11.5, 12, -28, 'L'), [], rnd, 0.35);
    const pillR = torn(capsuleHalf(36, 35, 11.5, 12, -28, 'R'), [], rnd, 0.35);
    // 캡슐과 넉넉히 띄운 둥근 정제
    const tab = torn(circlePts(29, 69, 9.8, 22), [3, 9, 15], rnd, 0.4);
    return [
      path([cup], C.mist),
      path([water], C.blue),
      path([pillL], C.red),
      path([pillR], C.yellow),
      path([tab], C.pink),
    ].join('');
  },
};

export function picto(id) {
  const fn = typeof id === 'string' && Object.hasOwn(DRAW, id) ? DRAW[id] : null;
  if (!fn) return '';
  return `<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false">${fn()}</svg>`;
}
