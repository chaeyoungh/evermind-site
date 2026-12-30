import { CARDS, FIND, PHONES, CHECKED } from './content.js';
import { numberSVG, tearClip } from './paper.js';

const KEY = 'evermind.v1';
const $ = document.getElementById('app');
const WD = '일월화수목금토';

// ---------- 저장 (이 기기에만) ----------
const fresh = () => ({ started: false, when: null, urgent: false, done: {}, plan: null, torn: null, size: 'm' });
let S = fresh();
try { S = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* 저장이 막혀도 화면은 쓴다 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 위와 같음 */ } };

// ---------- 날짜 ----------
const override = new URLSearchParams(location.search).get('today');
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => (override && /^\d{4}-\d\d-\d\d$/.test(override) ? parse(override) : new Date(new Date().setHours(0, 0, 0, 0)));
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const nextTuesday = (d) => add(d, ((2 - d.getDay() + 7) % 7) || 7);
const long = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`;
const short = (d) => `${d.getDate()}일 ${WD[d.getDay()]}요일`;

// ---------- 순서 ----------
const order = () => (S.urgent ? ['ra', 'ga', 'na', 'da', 'ma'] : ['ga', 'na', 'da', 'ra', 'ma']);
const isDone = (id) => (id === 'da' ? S.done.da || (S.done.na && S.done.yak) : !!S.done[id]);
const current = () => order().find((id) => !isDone(id)) || null;
function card(id) {
  if (id === 'da' && S.done.na && !S.done.yak) {
    return { ...CARDS.da, title: '센터에서 약값 지원 신청하기', hint: '등록은 하셨으니 약값 지원만 신청하면 돼요.', say: '“약값 지원을 신청하려고요. 뭘 더 챙겨 가면 될까요?”' };
  }
  return CARDS[id];
}

// ---------- 조각 ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let seq = 1;
const clip = (sides, amp) => `style="--clip:${tearClip(seq++, sides, amp)}"`;
const btn = (label, act, kind = 'slip', extra = '') => `<button type="button" class="piece ${kind}" data-act="${act}" ${clip(seq % 2 ? 'r' : 'l', 5)} ${extra}><span>${label}</span></button>`;
const link = (label, href, kind = 'slip', extra = '') => `<a class="piece ${kind}" href="${href}" ${clip(seq % 2 ? 'r' : 'l', 5)} ${extra}><span>${label}</span></a>`;
const ext = 'target="_blank" rel="noopener"';

const sos = () => `<nav class="sos" aria-label="급할 때"><p>급할 때</p>${link('112 경찰', 'tel:112', 'dim')}${link('119 구급', 'tel:119', 'dim')}</nav>`;
const menu = () => `<nav class="menu" aria-label="메뉴">${link('전체 순서', '#/all', 'ghost')}${link('상황별 찾기', '#/find', 'ghost')}${link('설정', '#/settings', 'ghost')}</nav>`;
const trial = () => `<p class="trial">시험판이에요. 기관 검토를 받지 않았으니 신청 전에 센터에 확인하세요.</p>`;

function leaf(d, prev = 'yellow') {
  return `<section class="leaf" aria-label="${long(d)}">
    <div class="stub ${prev}" ${clip('b', 9)}></div><i class="nail l"></i><i class="nail r"></i>
    <p class="month">${d.getMonth() + 1}월</p>
    ${numberSVG(d.getDate())}
    <p class="weekday">${WD[d.getDay()]}요일</p>
  </section>`;
}
const note = (color, body) => `<section class="note ${color}" ${clip('tb', 7)}>${body}</section>`;
const prevColor = () => { const i = order().indexOf(current()); return i > 0 ? CARDS[order()[i - 1]].color : 'blue'; };

// ---------- 화면 ----------
function home() {
  const t = today();
  if (S.torn) return tornView(t);
  const id = current();
  if (!id) {
    return leaf(t, 'pink') + note('yellow', `<h1 tabindex="-1">정해진 장은 여기까지예요</h1>
      <p>더 필요한 일이 있으면 상황별 찾기를 눌러 보세요.</p>${link('상황별 찾기', '#/find', 'solid')}`) + menu() + sos() + trial();
  }
  const c = card(id);
  const plan = S.plan && S.plan.id === id ? parse(S.plan.date) : null;

  if (!plan) {
    const days = [0, 1, 2, 3].map((n) => add(t, n));
    return leaf(t, prevColor()) + note(c.color, `<h1 tabindex="-1">${c.title}</h1><p>${c.hint}</p>
      <h2 id="pick">언제 하실래요?</h2>
      <div class="days" role="group" aria-labelledby="pick">${days.map((d, i) => `<button type="button" class="mini" data-act="pick" data-date="${iso(d)}" ${clip('t', 4)} aria-label="${long(d)}${i ? '' : ', 오늘'}"><span><b>${d.getDate()}</b><em>${i ? WD[d.getDay()] : '오늘'}</em></span></button>`).join('')}</div>`)
      + `<div class="row">${btn('이미 했어요', 'already')}${btn('다음 주에 할래요', 'later')}</div>` + menu() + sos() + trial();
  }

  if (plan > t) {
    return leaf(t, prevColor()) + note(c.color, `<p class="when">${short(plan)}에 하기로 했어요</p><h1 tabindex="-1">${c.title}</h1>
      <p>${c.hint}</p>${btn('휴대폰 달력에 넣어 두기', 'ics', 'solid')}`)
      + `<div class="row">${btn('지금 할게요', 'now', 'light')}${btn('다른 날로', 'replan')}</div>` + menu() + sos() + trial();
  }

  const late = plan < t ? `<p class="when">${long(plan)}에 하기로 했던 일이에요</p>` : '';
  const call = c.call
    ? link(c.call.label, c.call.href, 'solid', c.call.href.startsWith('http') ? ext : '')
    : link(`상담 ${PHONES.center.num} 걸기`, 'tel:18999988', 'solid');
  return leaf(t, prevColor()) + note(c.color, `${late}<h1 tabindex="-1">${c.title}</h1>
    <h2>${c.sayLead}</h2><blockquote>${c.say}</blockquote>${call}${link('챙길 서류 보기', `#/card/${id}`, 'paper')}`)
    + `<div class="row">${btn(c.done, 'done', 'light')}${btn('다른 날로', 'replan')}</div>` + menu() + sos() + trial();
}

function tornView(t) {
  const next = current();
  const when = nextTuesday(t);
  const body = next
    ? `<h1 tabindex="-1">한 장 뜯었어요</h1><p>다음 쪽지는 ${long(when)} 거예요.</p><p>급하면 지금 봐도 돼요.</p>${btn('다음 일 지금 보기', 'next', 'solid')}`
    : `<h1 tabindex="-1">다 뜯었어요</h1><p>정해진 장은 여기까지예요.</p>${btn('확인했어요', 'next', 'solid')}`;
  return leaf(t, CARDS[S.torn].color) + note('paperwhite', body) + `<div class="row">${btn('방금 것 다시 붙이기', 'undo')}</div>` + menu() + sos() + trial();
}

function cardView(id) {
  if (!CARDS[id]) return home();
  const c = card(id);
  const list = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  return `${top()}<article class="sheet">
    <div class="stub ${c.color}" ${clip('b', 9)}></div>
    <h1 tabindex="-1">${c.title}</h1>
    <h2>${c.sayLead}</h2><blockquote>${c.say}</blockquote>
    <h2>챙길 것</h2>${list(c.bring)}
    <h2>왜 지금 하나요</h2>${list(c.why)}
    <h2>우리 집도 되나요</h2>${list(c.who)}
    <h2>하고 나면</h2><p>${c.next}</p>
    <h2>잘 안 되면</h2><p>${c.fail}</p>
    <details><summary>어디에서 확인한 내용인가요</summary>${list(c.src)}<p>${CHECKED}에 확인했어요.</p></details>
    </article><div class="row">${link('돌아가기', '#/', 'light')}</div>` + sos() + trial();
}

const top = () => `<header class="top">${link('‹ 이번 장', '#/', 'ghost')}</header>`;

function allView() {
  const cur = current();
  return `${top()}<h1 class="wall" tabindex="-1">전체 순서</h1><p class="wall">집마다 다를 수 있어요. 먼저 해도 괜찮아요.</p><ol class="stack">${order().map((id) => {
    const c = card(id), done = isDone(id);
    return `<li class="note ${done ? 'gone' : c.color}" ${clip('tb', 5)}>
      <p class="state">${done ? '뜯은 장' : id === cur ? '지금 할 일' : '아직'}</p>
      <h2>${c.title}</h2>
      <div class="row">${link('자세히', `#/card/${id}`, 'paper')}${done ? btn('다시 붙이기', 'restore', 'paper', `data-id="${id}"`) : btn('했어요', 'mark', 'paper', `data-id="${id}"`)}</div></li>`;
  }).join('')}</ol>` + sos() + trial();
}

function findView() {
  return `${top()}<h1 class="wall" tabindex="-1">어떤 일이 있으세요?</h1><div class="stack">${FIND.map((f) => `<details class="ask" ${clip('b', 5)}><summary>${f.q}</summary><p>${f.a}</p><div class="row">${
    (f.tel || []).map(([l, n]) => link(l, `tel:${n}`, 'solid')).join('')}${(f.card || []).map((id) => link(CARDS[id].title, `#/card/${id}`, 'solid')).join('')}</div></details>`).join('')}</div>` + sos() + trial();
}

function settingsView() {
  const size = (v, l) => `<button type="button" class="piece ${S.size === v ? 'light' : 'slip'}" data-act="size" data-v="${v}" aria-pressed="${S.size === v}" ${clip('r', 4)}><span>${l}</span></button>`;
  return `${top()}<h1 class="wall" tabindex="-1">설정</h1>
    <h2 class="wall">글자 크기</h2><div class="row">${size('m', '보통')}${size('l', '크게')}${size('xl', '더 크게')}</div>
    <h2 class="wall">휴대폰 첫 화면에 두기</h2>
    <p class="wall">아이폰은 Safari의 공유 단추에서 “홈 화면에 추가”를 누르세요. 안드로이드는 Chrome 메뉴에서 “홈 화면에 추가”를 누르세요.</p>
    <h2 class="wall">알려 드리는 방법</h2>
    <p class="wall">지금 시험판은 먼저 알림을 보내지 못해요. 날을 고른 뒤 “휴대폰 달력에 넣어 두기”를 누르면 휴대폰이 그날 알려 줘요.</p>
    <h2 class="wall">저장하는 것</h2>
    <p class="wall">진단 시기, 마친 일, 고른 날짜를 이 휴대폰에만 저장해요. 이름과 전화번호는 묻지 않아요.</p>
    <div class="row">${btn('처음부터 다시', 'reset')}${btn('그만 쓰고 지우기', 'wipe')}</div>` + sos() + trial();
}

let step = 0;
function startView() {
  const t = today();
  const opt = (act, v, label, on) => `<button type="button" class="piece ${on ? 'solid' : 'paper'}" data-act="${act}" data-v="${v}" ${on === undefined ? '' : `aria-pressed="${on}"`} ${clip('r', 5)}><span>${label}</span></button>`;
  let body;
  if (step === 0) {
    body = `<h1 tabindex="-1">진단 뒤에 할 일을<br>한 장씩 알려 드려요</h1>
      <p>세 가지만 여쭐게요. 이름과 전화번호는 묻지 않아요.</p>
      <h2 id="q">진단받은 지 얼마나 됐나요?</h2><div class="opts" role="group" aria-labelledby="q">
      ${opt('when', 'week', '이번 주에 받았어요')}${opt('when', 'month', '한 달이 안 됐어요')}${opt('when', 'quarter', '석 달이 안 됐어요')}${opt('when', 'older', '더 지났어요')}</div>`;
  } else if (step === 1) {
    const items = [['ga', '병원에서 서류와 산정특례를 확인'], ['na', '치매안심센터에 등록'], ['yak', '약값 지원 신청'], ['ra', '장기요양등급 신청'], ['ma', '등급 방문조사 받기']];
    body = `<h1 tabindex="-1">이미 하신 일이 있나요?</h1><p>있는 것만 눌러 주세요.</p><div class="opts" role="group">${items.map(([v, l]) => opt('toggle', v, `${S.done[v] ? '✓ ' : ''}${l}`, !!S.done[v])).join('')}</div>${btn('다음', 'toStep2', 'ink')}`;
  } else {
    body = `<h1 tabindex="-1">지금 혼자 두기 어려우세요?</h1><p>그렇다면 돌봄 신청부터 알려 드릴게요.</p><div class="opts" role="group">${opt('urgent', '1', '네, 돌봄이 급해요')}${opt('urgent', '0', '아니요, 아직 괜찮아요')}</div>`;
  }
  return leaf(t, 'pink') + note('yellow', body) + (step ? `<div class="row">${btn('이전', 'prevStep')}</div>` : '') + sos() + trial();
}

// ---------- 달력에 넣기 ----------
function ics() {
  const d = parse(S.plan.date), day = iso(d).replace(/-/g, '');
  const url = location.origin + location.pathname;
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//evermind//ko', 'BEGIN:VEVENT', `UID:${day}-${S.plan.id}@evermind`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART:${day}T100000`, `DTEND:${day}T101500`,
    'SUMMARY:이번 주 할 일', `DESCRIPTION:열어 보기 ${url}`, `URL:${url}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:이번 주 할 일', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  a.download = `할일-${day}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  say('달력 파일을 만들었어요. 열어서 저장하면 그날 알려 줘요.');
}

// ---------- 그리기 ----------
function say(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(say.t);
  say.t = setTimeout(() => el.classList.remove('on'), 4500);
}

function render(focus) {
  seq = 1;
  document.documentElement.dataset.size = S.size;
  const [, page = '', id] = location.hash.split('/');
  let html;
  if (page === 'card') html = cardView(id);
  else if (!S.started) html = startView();
  else if (page === 'all') html = allView();
  else if (page === 'find') html = findView();
  else if (page === 'settings') html = settingsView();
  else html = home();
  $.innerHTML = html;
  if (focus) $.querySelector('h1')?.focus({ preventScroll: true });
}

function tearOff(then) {
  const paper = [...$.querySelectorAll('.leaf, .note')];
  if (!paper.length || matchMedia('(prefers-reduced-motion: reduce)').matches) { then(); return; }
  paper.forEach((el) => el.classList.add('tearing'));
  setTimeout(then, 620);
}

const redraw = (focus = true) => { save(); render(focus); };

const ACT = {
  when: (v) => { S.when = v; step = 1; redraw(); },
  toggle: (v) => { S.done[v] = !S.done[v]; if (v === 'ma' && S.done.ma) S.done.ra = true; save(); render(false); $.querySelector(`[data-act="toggle"][data-v="${v}"]`)?.focus(); },
  toStep2: () => { step = 2; redraw(); },
  prevStep: () => { step -= 1; redraw(); },
  urgent: (v) => { S.urgent = v === '1'; S.started = true; step = 0; history.replaceState(null, '', location.pathname + location.search); redraw(); },
  pick: (_, el) => { S.plan = { id: current(), date: el.dataset.date }; redraw(); },
  later: () => { S.plan = { id: current(), date: iso(nextTuesday(today())) }; redraw(); },
  replan: () => { S.plan = null; redraw(); },
  now: () => { S.plan = { id: current(), date: iso(today()) }; redraw(); },
  already: () => finish(),
  done: () => finish(),
  next: () => { S.torn = null; redraw(); scrollTo(0, 0); },
  undo: () => { if (S.torn) { S.done[S.torn] = false; S.torn = null; } redraw(); },
  mark: (_, el) => { S.done[el.dataset.id] = true; S.plan = null; redraw(false); say('뜯었어요.'); },
  restore: (_, el) => { const id = el.dataset.id; S.done[id] = false; if (id === 'da') S.done.yak = false; S.torn = null; redraw(false); say('다시 붙였어요.'); },
  ics: () => ics(),
  size: (v) => { S.size = v; redraw(false); $.querySelector(`[data-act="size"][data-v="${v}"]`)?.focus(); },
  reset: () => { S = { ...fresh(), size: S.size }; step = 0; save(); location.hash = '#/'; render(true); },
  wipe: () => { try { localStorage.removeItem(KEY); } catch { /* 없음 */ } S = fresh(); step = 0; location.hash = '#/'; render(true); say('저장한 것을 모두 지웠어요.'); },
};

function finish() {
  const id = current();
  if (!id) return;
  tearOff(() => { S.done[id] = true; S.torn = id; S.plan = null; redraw(); scrollTo(0, 0); });
}

$.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el) ACT[el.dataset.act]?.(el.dataset.v, el);
});
addEventListener('hashchange', () => { render(true); scrollTo(0, 0); });
render(false);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
