import { CARDS, FIND, CHECKED, CENTER_SEARCH } from './content.js';
import { compositionSVG, tornStripSVG, dayPalette, colorToken, dateSeed } from './art.js';

const ORDER = ['ga', 'na', 'da', 'ra', 'ma'];
const WD = '일월화수목금토';

// 날짜 결정: ?today=YYYY-MM-DD 형식 지원 (site/app.js 와 동일)
function resolveDate() {
  const override = new URLSearchParams(location.search).get('today');
  if (override && /^\d{4}-\d\d-\d\d$/.test(override)) {
    const [y, m, d] = override.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatDate(d) {
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${WD[d.getDay()]}요일`;
}

function h(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}

// content.js 의 tel 항목 [label, raw] 에서 번호와 역할을 분리 (글·숫자 변형 없음)
function splitTel(label, raw) {
  const parts = label.trim().split(/\s+/);
  const numPart = parts.find((p) => p.replace(/[^0-9]/g, '') === raw);
  if (!numPart) {
    return { role: '', num: label };
  }
  const rest = parts.filter((p) => p !== numPart).join(' ');
  // '112 전화하기' 처럼 번호가 앞에 오는 경우 숫자만 크게 표시
  if (parts[0] === numPart) {
    return { role: '', num: numPart };
  }
  return { role: rest, num: numPart };
}

function buildHeader(titleText, dateText, folioText) {
  const header = h('header', 'page-head');
  const title = h('h1', 'page-title', titleText);
  const meta = h('div', 'head-meta');
  if (dateText) {
    meta.appendChild(h('span', 'head-date', dateText));
  }
  meta.appendChild(h('span', 'folio', folioText));
  header.append(title, meta);
  return header;
}

function buildPage1(today) {
  const page = h('section', 'page page-1');
  page.setAttribute('aria-label', '할 일 순서');
  page.appendChild(buildHeader('할 일 순서', formatDate(today), '1 / 2'));

  // 날짜마다 달라지는 찢은 색종이 추상 구성 한 점
  const plate = h('div', 'art-plate');
  plate.appendChild(compositionSVG(today));
  page.appendChild(plate);

  // 할 일 카드 5장 순서와 그대로 읽는 문장
  const list = h('ol', 'steps');
  ORDER.forEach((id, idx) => {
    const card = CARDS[id];
    const item = h('li', 'step-item');

    const mark = h('div', 'step-mark');
    const swatch = tornStripSVG(
      dateSeed(today) + idx * 17 + 3,
      colorToken(card.color),
      18,
      72,
      'tb',
      { cls: 'step-swatch', amp: 0.7, pad: 1.5, stroke: '#15201d', strokeWidth: 0.9 }
    );
    const num = h('span', 'step-num', String(idx + 1));
    mark.append(swatch, num);

    const body = h('div', 'step-body');
    body.appendChild(h('h2', 'step-title', card.title));
    body.appendChild(h('p', 'step-say-lead', card.sayLead));
    body.appendChild(h('blockquote', 'step-say', card.say));

    const check = h('span', 'step-check');
    check.setAttribute('aria-hidden', 'true');

    item.append(mark, body, check);
    list.appendChild(item);
  });

  page.appendChild(list);
  return page;
}

function buildPage2(today) {
  const page = h('section', 'page page-2');
  page.setAttribute('aria-label', '상황별 전화번호');
  page.appendChild(buildHeader('상황별 전화번호', formatDate(today), '2 / 2'));

  const palette = dayPalette(today);
  const accentColors = [palette[0], palette[1], palette[2]];

  const list = h('ul', 'find-list');
  FIND.forEach((entry, idx) => {
    const item = h('li', 'find-item');

    const textCol = h('div', 'find-text');
    textCol.appendChild(h('h2', 'find-q', entry.q));
    textCol.appendChild(h('p', 'find-a', entry.a));

    const contactCol = h('div', 'find-contact');

    if (entry.tel && entry.tel.length) {
      entry.tel.forEach(([label, raw], tIdx) => {
        const { role, num } = splitTel(label, raw);
        const isUrgent = raw === '112';
        const wrap = h('div', isUrgent ? 'tel-entry urgent' : 'tel-entry');

        if (isUrgent) {
          wrap.appendChild(h('span', 'tel-num', num));
        } else {
          const row = h('div', 'tel-row');
          if (role) {
            row.appendChild(h('span', 'tel-role', role));
          }
          row.appendChild(h('span', 'tel-num', num));
          wrap.appendChild(row);

          const barColor = accentColors[(idx + tIdx) % accentColors.length];
          wrap.appendChild(
            tornStripSVG(
              dateSeed(today) + idx * 31 + tIdx * 11,
              barColor,
              140,
              14,
              'rl',
              { cls: 'tel-bar', amp: 0.65, pad: 1.5, stroke: '#15201d', strokeWidth: 0.7 }
            )
          );
        }

        contactCol.appendChild(wrap);
      });
    } else if (entry.card && entry.card.length) {
      const refs = h('div', 'card-refs');
      entry.card.forEach((cardId) => {
        const pos = ORDER.indexOf(cardId) + 1;
        const ref = h('div', 'card-ref');
        ref.appendChild(h('span', 'card-ref-num', String(pos)));
        ref.appendChild(h('span', 'card-ref-title', CARDS[cardId].title));
        refs.appendChild(ref);
      });
      contactCol.appendChild(refs);
    }

    item.append(textCol, contactCol);
    list.appendChild(item);
  });

  page.appendChild(list);

  // 하단 판권: content.js 의 콜센터 운영 안내(CARDS.na.fail), 센터 찾기 주소, 확인 날짜만 사용
  const colophon = h('footer', 'colophon');
  colophon.appendChild(
    tornStripSVG(
      dateSeed(today) + 77,
      palette[0],
      700,
      18,
      'tb',
      { cls: 'colophon-ribbon', amp: 0.85, pad: 2, stroke: '#15201d', strokeWidth: 0.75 }
    )
  );
  colophon.appendChild(h('p', 'colophon-note', CARDS.na.fail));

  const meta = h('div', 'colophon-meta');
  meta.appendChild(h('span', '', CENTER_SEARCH));
  meta.appendChild(h('span', '', `${CHECKED}에 확인했어요.`));
  colophon.appendChild(meta);

  page.appendChild(colophon);
  return page;
}

function init() {
  const today = resolveDate();
  const root = document.getElementById('catalog');
  if (root) {
    root.append(buildPage1(today), buildPage2(today));
  }

  const btn = document.getElementById('print-btn');
  if (btn) {
    const bg = tornStripSVG(dateSeed(today) + 5, colorToken('yellow'), 280, 74, 'rltb', {
      cls: 'print-btn-bg',
      amp: 0.8,
      pad: 2,
    });
    btn.prepend(bg);
    btn.addEventListener('click', () => window.print());
  }
}

init();
