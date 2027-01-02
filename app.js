import { CARDS, FIND, CHECKED, CENTER_SEARCH } from './content.js';
import { DAILY, CARE, MONEY } from './tips.js';
import { QA as FIRST, LTC, VISIT } from './more.js';
import { MORE, STAGES, ASK, TOUR, CARE_LTC, WORDS } from './info.js';
import { CENTERS } from './centers.js';
import { numberSVG, tearClip, scraps } from './paper.js';
import { picto } from './pictos.js';

const QA = [...FIRST, ...MORE];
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
// 병원과 센터가 쉬는 토·일·1월 1일은 고르는 날에서 뺀다 (다른 공휴일은 아직 모른다)
const workday = (d) => d.getDay() % 6 !== 0 && !(d.getMonth() === 0 && d.getDate() === 1);
const workdays = (from, n) => { const out = []; for (let d = from; out.length < n; d = add(d, 1)) if (workday(d)) out.push(d); return out; };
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

const trial = () => `<p class="trial">시험판이에요. 기관 검토를 받지 않았으니 신청 전에 센터에 확인하세요.</p>`;

function leaf(d, prev = 'yellow', cls = '') {
  return `<section class="leaf ${cls}" aria-label="${long(d)}">
    <div class="stub ${prev}" ${clip('b', 9)}></div><i class="nail l"></i><i class="nail r"></i>
    <p class="month">${d.getMonth() + 1}월</p>
    ${numberSVG(d.getDate())}
    <p class="weekday">${WD[d.getDay()]}요일</p>
  </section>`;
}
const note = (color, body) => `<section class="note ${color}" ${clip('tb', 7)}>${body}</section>`;
const prevColor = () => { const i = order().indexOf(current()); return i > 0 ? CARDS[order()[i - 1]].color : 'blue'; };

// ---------- 화면 ----------
// ---------- 오늘 화면 아래쪽: 할 일 하나 뒤에 붙는 것들 ----------
const TELS = [['치매상담콜센터', '1899-9988', '아침 7시부터 밤 10시까지'], ['건강보험공단', '1577-1000', '장기요양 문의'], ['보건복지상담센터', '129', '복지 전반']];
const QUICK = ['s01', 's07', 's02', 's06', 's03', 's09'];
const PAID = [['m01', '치매 약값 지원'], ['m02', '산정특례'], ['m03', '장기요양보험'], ['m04', '세금 추가공제']];
const sect = (title, body, cls = '') => `<section class="more-sec ${cls}"><h2 class="wall">${title}</h2>${body}</section>`;
const tile = (sec, k, label, color) => `<button type="button" class="tile ${color}" data-act="jump" data-sec="${sec}" data-k="${k}" ${clip('tb', 4)}>${picto(k)}<span>${label}</span></button>`;

// 기한이나 기다리는 일이 있을 때만
function watch(t) {
  const out = [];
  if (!isDone('ga') && (S.when === 'week' || S.when === 'month')) out.push(['산정특례는 기한이 있어요', '확진일부터 30일 안에 신청하면 확진일부터 적용돼요. 대상인지 병원에 먼저 물어보세요.']);
  if (S.done.ra && !S.done.ma && S.on?.ra) {
    const n = Math.max(1, Math.round((t - parse(S.on.ra)) / 86400000) + 1);
    out.push([`장기요양 신청한 지 ${n}일째`, '신청서를 낸 날부터 30일 안에 등급을 정하는 것이 원칙이에요. 더 늦어질 수도 있어요.']);
  }
  return out.map(([h, p]) => `<div class="watch" ${clip('tb', 4)}><h2>${h}</h2><p>${p}</p></div>`).join('');
}

function extras(t) {
  const id = current();
  const c = id && card(id);
  const bring = c?.bring?.length ? sect('챙길 것', `<ul class="bring" ${clip('tb', 4)}>${c.bring.map((v) => `<li>${v}</li>`).join('')}</ul>`) : '';
  const why = c?.why?.length ? sect('왜 지금 하나요', `<div class="why">${c.why.map((v) => `<p>${v}</p>`).join('')}</div>`) : '';
  const path = sect('내 순서', `<ol class="path">${order().map((k) => {
    const state = isDone(k) ? 'done' : k === id ? 'now' : 'next';
    return `<li class="${state}"><a href="#/card/${k}" ${clip('r', 3)}><span>${card(k).title}</span><em>${state === 'done' ? '했어요' : state === 'now' ? '지금' : '다음에'}</em></a></li>`;
  }).join('')}</ol>`);
  const quick = sect('이럴 땐 어떻게 하죠', `<div class="tiles">${QUICK.map((k) => tile('care', k, CARE.find((x) => x.id === k).title, 'art')).join('')}</div>`);
  const paid = sect('받을 수 있는 것', `<div class="tiles">${PAID.map(([k, label], i) => tile('money', k, label, ['yellow', 'white', 'blue', 'pink'][i])).join('')}</div>`);
  const mine = S.center ? [[S.center.name, S.center.tel, '우리 센터로 저장한 곳']] : [];
  const tels = sect('바로 거는 전화', `<ul class="tels">${[...mine, ...TELS].map(([n, num, when]) => `<li><a href="tel:${num.replace(/-/g, '')}" ${clip('lr', 3)}><span>${n}<small>${when}</small></span><b>${num}</b></a></li>`).join('')}</ul>`);
  const center = `<div class="row more">${link(S.center ? '다른 치매안심센터 찾기' : '우리 동네 치매안심센터 찾기', '#/center', 'light')}</div>`;
  const visit = VISIT && (id === 'ma' || (S.done.ra && !S.done.ma)) ? `<div class="row more">${link('방문조사 메모 만들기', '#/visit', 'light')}</div>` : '';
  const ask = id === 'ga' ? `<div class="row more">${link('병원에 물어볼 것 고르기', '#/doctor', 'light')}</div>` : '';
  return watch(t) + visit + ask + bring + why + path + daily(t) + quick + paid + tels + center;
}

function home() {
  const t = today();
  if (S.torn && S.tornOn !== iso(t)) S.torn = null; // 뜯은 화면은 그날만
  if (S.torn) return tornView(t);
  const id = current();
  if (!id) {
    return leaf(t, 'pink') + note('yellow', `<h1 tabindex="-1">정해진 장은 여기까지예요</h1>
      <p>더 필요한 일이 있으면 상황별 찾기를 눌러 보세요.</p>${link('상황별 찾기', '#/find', 'solid')}`) + extras(t) + trial();
  }
  const c = card(id);
  const plan = S.plan && S.plan.id === id ? parse(S.plan.date) : null;

  if (!plan) {
    const days = workdays(t, 4);
    const isToday = (d) => iso(d) === iso(t);
    return leaf(t, prevColor()) + note(c.color, `<h1 tabindex="-1">${c.title}</h1><p>${c.hint}</p>
      <h2 id="pick">언제 하실래요?</h2>
      <div class="days" role="group" aria-labelledby="pick">${days.map((d) => `<button type="button" class="mini" data-act="pick" data-date="${iso(d)}" ${clip('t', 4)} ><span><b>${d.getDate()}</b> <em>${isToday(d) ? '오늘' : WD[d.getDay()]}</em><i class="sr">, ${long(d)}</i></span></button>`).join('')}</div>`)
      + `<div class="row">${btn('이미 했어요', 'already')}${btn('다음 주에 할래요', 'later')}</div>` + extras(t) + trial();
  }

  if (plan > t) {
    return leaf(t, prevColor()) + note(c.color, `<p class="when">${short(plan)}에 하기로 했어요</p><h1 tabindex="-1">${c.title}</h1>
      <p>그날 열면 이 쪽지가 기다리고 있어요.</p>${installer ? btn('휴대폰 첫 화면에 놓기', 'install', 'solid') : ''}`)
      + `<div class="row">${btn('지금 할게요', 'now', 'light')}${btn('다른 날로', 'replan')}</div>` + extras(t) + trial();
  }

  spoken = plain(c);
  shared = `${c.title}\n\n${c.sayLead}\n${c.say}`;
  sharedPath = `#/card/${id}`;
  const late = plan < t ? `<p class="when">${long(plan)}에 하기로 했던 일이에요</p>` : '';
  const toCenter = c.call?.href === CENTER_SEARCH;
  const call = !c.call ? '' : toCenter && S.center ? link(`${S.center.name}에 전화`, `tel:${S.center.tel.replace(/-/g, '')}`, 'solid')
    : link(c.call.label, toCenter ? '#/center' : c.call.href, 'solid', !toCenter && c.call.href.startsWith('http') ? ext : '');
  return leaf(t, prevColor()) + note(c.color, `${late}<h1 tabindex="-1">${c.title}</h1>
    <h2>${c.sayLead}</h2><blockquote>${c.say}</blockquote>${call}${helpers()}${link(c.more || '챙길 서류 보기', `#/card/${id}`, c.call ? 'paper' : 'solid')}`)
    + `<div class="pull">${btn(`<b>${c.done}</b><small>눌러도 되고, 아래로 당겨 뜯어도 돼요</small>`, 'done', 'light', 'data-pull')}</div>`
    + `<div class="row">${btn('다른 날로', 'replan')}</div>` + extras(t) + trial();
}

// 뜯은 장: 무엇을 언제 했는지 남는다
const kept = () => {
  const ids = order().filter(isDone);
  if (!ids.length) return '';
  return `<section class="kept" aria-labelledby="kept-h"><h2 id="kept-h" class="wall">뜯은 장</h2><ol>${ids.map((id) => {
    const on = S.on?.[id];
    return `<li class="${CARDS[id].color}" ${clip('tb', 5)}><b>${CARDS[id].title}</b><span>${on ? `${long(parse(on))}에 했어요` : '전에 하셨어요'}</span></li>`;
  }).join('')}</ol></section>`;
};

function tornView(t) {
  const next = current();
  const body = next
    ? `<h1 tabindex="-1">한 장 뜯었어요</h1><p>오늘은 여기까지 해도 괜찮아요.</p><p>더 하실 수 있으면 다음 일을 볼 수 있어요.</p>${btn('다음 일 지금 보기', 'next', 'solid')}`
    : `<h1 tabindex="-1">다 뜯었어요</h1><p>정해진 장은 여기까지예요.</p>${btn('확인했어요', 'next', 'solid')}`;
  return leaf(t, CARDS[S.torn].color) + note('paperwhite', body) + `<div class="row">${btn('방금 것 다시 붙이기', 'undo')}</div>` + kept() + extras(t) + trial();
}

function cardView(id) {
  if (!CARDS[id]) return home();
  const c = card(id);
  const list = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  spoken = `${plain(c)} 챙길 것. ${c.bring.join('. ')}. 하고 나면, ${c.next}`;
  sharedPath = `#/card/${id}`;
  shared = `${c.title}\n\n${c.say}\n\n챙길 것\n- ${c.bring.join('\n- ')}`;
  return `${back()}<article class="sheet">
    <div class="stub ${c.color}" ${clip('b', 9)}></div>
    <h1 tabindex="-1">${c.title}</h1>
    <h2>${c.sayLead}</h2><blockquote>${c.say}</blockquote>${helpers()}
    <h2>챙길 것</h2>${list(c.bring)}
    <h2>왜 지금 하나요</h2>${list(c.why)}
    <h2>우리 집도 되나요</h2>${list(c.who)}
    <h2>하고 나면</h2><p>${c.next}</p>
    <h2>잘 안 되면</h2><p>${c.fail}</p>
    <details><summary>어디에서 확인한 내용인가요</summary>${list(c.src)}<p>${CHECKED}에 확인했어요.</p></details>
    </article><div class="row">${btn('← 뒤로', 'back', 'light')}</div>` + trial();
}

const back = () => `<header class="top">${btn('← 뒤로', 'back', 'slip')}</header>`;
const icon = (d) => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
const TABS = [
  ['', '오늘', 'yellow', icon('<path d="M5 6l22-1 1 22-23 1z"/><path class="cut" d="M5 6l22-1v6l-22 1z"/>')],
  ['find', '찾아보기', 'pink', icon('<path d="M14 3a11 11 0 1 0 .1 0zm0 5a6 6 0 1 1-.1 0z" fill-rule="evenodd"/><path d="M20 23l4-4 7 7-4 4z"/>')],
  ['all', '할 일 순서', 'blue', icon('<path d="M4 5l23-1v6L4 11zM4 14l18 0 1 6-19 0zM5 23l24-1-1 6-23 1z"/>')],
  ['settings', '설정', 'red', icon('<path d="M3 9l26-1v3L3 12zM3 21l26-1v3L3 24z"/><path d="M8 5l8 0 0 11-8 0zM18 16l8 0 0 11-8 0z"/>')],
];
const tabs = (cur) => `<nav class="tabs" aria-label="주요 화면">${TABS.map(([p, l, c, svg]) => `<a href="#/${p}" class="${c}" ${p === cur ? 'aria-current="page"' : ''} ${clip('tblr', 4)}>${svg}<span>${l}</span></a>`).join('')}</nav>`;

// ---------- 읽어 주기와 보내기 ----------
let spoken = ''; // 지금 화면에서 읽어 줄 글
let shared = ''; // 지금 화면에서 가족에게 보낼 글
let sharedPath = ''; // 받는 사람이 열 장
const canSpeak = 'speechSynthesis' in window;
const helpers = () => `<div class="row">${canSpeak ? btn('읽어 주기', 'read', 'paper') : ''}${btn('가족에게 보내기', 'share', 'paper')}</div>`;
const plain = (c) => `${c.title}. ${c.sayLead}. ${c.say}`;
function hush() {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const b = $.querySelector('[data-act="read"] span');
  if (b) b.textContent = '읽어 주기';
}

function allView() {
  const cur = current();
  return `<h1 class="wall" tabindex="-1">전체 순서</h1><p class="wall">집마다 다를 수 있어요. 먼저 해도 괜찮아요.</p><ol class="stack">${order().map((id) => {
    const c = card(id), done = isDone(id);
    return `<li class="note ${done ? 'gone' : c.color}" ${clip('tb', 5)}>
      <p class="state">${done ? '뜯은 장' : id === cur ? '지금 할 일' : '아직'}</p>
      <h2>${c.title}</h2>
      <div class="row">${link('자세히', `#/card/${id}`, 'paper')}${done ? btn('다시 붙이기', 'restore', 'paper', `data-id="${id}"`) : btn('했어요', 'mark', 'paper', `data-id="${id}"`)}</div></li>`;
  }).join('')}</ol><div class="row more">${link('냉장고에 붙일 종이 뽑기', 'print.html', 'light')}</div>` + trial();
}

// 찾아보기: 갈래별로 보거나, 말하듯 검색한다
const SECTIONS = [['', '급한 일', '어떤 일이 있으세요?'], ['care', '돌보는 법', '이럴 땐 어떻게 하죠?'], ['hospital', '병원과 약', '병원에 가기 전에'],
  ['ltc', '장기요양', '장기요양, 무엇부터 볼까요?'], ['agency', '돌봄 기관', '맡길 곳을 고를 때'], ['local', '동네 도움', '우리 동네에서 받는 도움'],
  ['money', '돈과 지원', '받을 수 있는 것'], ['family', '가족과 나', '혼자 버티지 않게'], ['words', '낱말 풀이', '모르는 말 찾기']];
const TITLES = Object.fromEntries(SECTIONS.map(([k, , t]) => [k, t]));
const source = (x) => `<p class="src">근거: ${x.src}</p><a class="srclink" href="${encodeURI(x.url)}" ${ext}>${new URL(x.url).pathname === '/' ? '기관 누리집 열기' : '원문 열기'}</a>`;
const items = (title, arr) => `<h3>${title}</h3><ul>${arr.map((v) => `<li>${v}</li>`).join('')}</ul>`;
const fold = (key, title, inner) => `<details class="ask" data-q="${key}" ${opened.has(key) ? 'open' : ''} ${clip('b', 5)}><summary><h2>${title}</h2></summary>${inner}</details>`;
const calls = (list) => `<div class="row">${list.map(([l, n]) => link(l, `tel:${n.replace(/-/g, '')}`, 'solid')).join('')}</div>`;

const showFind = (f) => fold(f.q, f.q, `<p>${f.a}</p><div class="row">${
  (f.tel || []).map(([l, n]) => link(l, `tel:${n}`, 'solid')).join('')}${(f.card || []).map((id) => link(CARDS[id].title, `#/card/${id}`, 'solid')).join('')}</div>`);
const showCare = (c) => fold(c.id, c.title,
  `${picto(c.id)}${items('이렇게 해 보세요', c.try)}${items('이건 피하세요', c.avoid)}<h3>이렇게 말해 보세요</h3><blockquote>“${c.say}”</blockquote><h3>병원에 갈 때</h3><p>${c.when}</p>${source(c)}`);
const showMoney = (m) => fold(m.id, m.title, `<p>${m.what}</p><h3>누가 받나요</h3><p>${m.who}</p><h3>어떻게 신청하나요</h3><p>${m.how}</p>${source(m)}`);
const showQA = (x) => fold(x.id, x.q, `<p class="lead">${x.short}</p>${items('할 일', x.steps)}${
  x.say ? `<h3>이렇게 말해 보세요</h3><blockquote>“${x.say}”</blockquote>` : ''}${
  x.warn ? `<p class="warn">${x.warn}</p>` : ''}${x.tel?.length ? calls(x.tel) : ''}<p class="src">말 예시와 행동 제안은 이 사이트에서 적었어요. 아래는 제도 내용의 근거예요.</p>${source(x)}`);

// 시기, 장기요양 안내, 낱말
const showStage = (x) => fold(`stage-${x.name}`, `${x.name}에 보이는 모습과 할 일`, `${items('이런 모습이 보여요', x.look)}${items('이렇게 도와요', x.do)}${items('미리 챙겨요', x.prepare)}${source(STAGES)}`);
const showSteps = () => fold('ltc-steps', '신청부터 이용까지 여덟 단계', `${CARE_LTC.steps.map((x) => `<h3>${x.title}</h3><p>${x.body}</p><p class="who">${x.who}</p>`).join('')}${source({ src: CARE_LTC.steps_src, url: CARE_LTC.steps_url })}`);
const showDiscount = () => fold('ltc-less', '돈을 덜 내는 집도 있어요', `<p>건강보험료와 재산을 보고 정해요. 우리 집이 되는지는 공단에 물어보세요.</p>${CARE_LTC.discount.map((x) => `<h3>${x.label}</h3><p>집에서 받으면 ${x.home}%, 요양원은 ${x.facility}%를 내요.</p><p>${x.who}</p>`).join('')}${calls([['공단 1577-1000', '1577-1000']])}${source({ src: CARE_LTC.discount_src, url: CARE_LTC.discount_url })}`);
const showEquip = () => fold('ltc-equip', '휠체어, 침대 같은 복지용구', `<p>${CARE_LTC.equip.note}</p>${items('사는 것', CARE_LTC.equip.buy)}${items('빌리는 것', CARE_LTC.equip.rent)}${items('이렇게 받아요', CARE_LTC.equip.steps)}${source(CARE_LTC.equip)}`);
const showWord = (x) => `<dt>${x.w}</dt><dd>${x.m}</dd>`;
const showWords = (g) => {
  const from = [...new Map(g.items.map((x) => [x.url, x])).values()];
  return `<section class="words" ${clip('tb', 5)}><h2>${g.title}</h2><dl>${g.items.map(showWord).join('')}</dl><details><summary>어디에서 확인했나요</summary>${from.map(source).join('')}</details></section>`;
};

// 검색: 보호자가 쓰는 말로도 걸리게 낱말을 더해 둔다
const ALIAS = { s01: '잠 수면 낮밤 새벽 안자', s02: '도둑 의심 돈 지갑 망상 훔쳤 훔친 가져갔', s03: '반복 또 계속 물어', s04: '목욕 샤워 안씻', s05: '밥 식사 삼킴 사레 안먹', s06: '배회 나가 귀가 집', s07: '폭력 때려 욕 소리 난폭', s08: '병원 검사 진료 거부', s09: '운전 차 면허', s10: '약 복용 뱉', m01: '약값 치료비 병원비', m02: '산정특례 병원비', m03: '요양 등급 방문요양 요양원', m04: '세금 연말정산 공제', m05: '휴가 쉬고 지쳐', m06: '기저귀 물품', m07: '실종 길 gps 위치', m08: '후견 통장 재산', m09: '통장 재산 돈관리' };
const textOf = (o) => Object.values(o).flat(2).filter((v) => typeof v === 'string').join(' ');
const flat = (s) => s.toLowerCase().replace(/\s+/g, '');
const INDEX = [
  ...FIND.map((x) => ({ title: x.q, body: textOf(x), show: () => showFind(x) })),
  ...CARE.map((x) => ({ title: x.title, body: `${textOf(x)} ${ALIAS[x.id] || ''}`, show: () => showCare(x) })),
  ...MONEY.map((x) => ({ title: x.title, body: `${textOf(x)} ${ALIAS[x.id] || ''}`, show: () => showMoney(x) })),
  ...QA.map((x) => ({ title: x.q, body: textOf(x), show: () => showQA(x) })),
  { title: '우리 동네 치매안심센터 찾기', body: `치매안심센터 전화번호 주소 위치 보건소 ${Object.entries(CENTERS).map(([k, v]) => `${k} ${v.map((r) => r[0]).join(' ')}`).join(' ')}`, show: () => `<div class="row">${link('우리 동네 치매안심센터 찾기', '#/center', 'light')}</div>` },
  ...STAGES.list.map((x) => ({ title: `${x.name}에 보이는 모습과 할 일`, body: `치매 단계 시기 진행 ${textOf(x)}`, show: () => showStage(x) })),
  { title: '신청부터 이용까지 여덟 단계', body: `장기요양 신청 절차 순서 등급 ${CARE_LTC.steps.map(textOf).join(' ')}`, show: showSteps },
  { title: '돈을 덜 내는 집도 있어요', body: `장기요양 본인부담 감경 할인 ${CARE_LTC.discount.map(textOf).join(' ')}`, show: showDiscount },
  { title: '휠체어, 침대 같은 복지용구', body: `복지용구 대여 구매 ${textOf(CARE_LTC.equip)}`, show: showEquip },
  { title: '병원에 물어볼 것 고르기', body: `진료 질문 의사 ${ASK.groups.map(textOf).join(' ')}`, show: () => `<div class="row">${link('병원에 물어볼 것 고르기', '#/doctor', 'light')}</div>` },
  { title: '기관 둘러볼 때 확인할 것', body: `요양원 주야간보호 견학 방문 상담 ${TOUR.groups.map(textOf).join(' ')}`, show: () => `<div class="row">${link('기관 둘러볼 때 확인할 것', '#/tour', 'light')}</div>` },
  ...WORDS.flatMap((g) => g.items).map((x) => ({ title: x.w, body: x.m, show: () => `<section class="words" ${clip('tb', 5)}><dl>${showWord(x)}</dl>${source(x)}</section>` })),
  ...(VISIT ? [{ title: '방문조사 메모 만들기', body: '방문조사 조사원 등급 적어 두기 메모', show: () => `<div class="row">${link('방문조사 메모 만들기', '#/visit', 'light')}</div>` }] : []),
].map((e) => ({ ...e, t: flat(e.title), b: flat(e.body) }));
function search(q) {
  const words = q.trim().split(/\s+/).filter(Boolean).map((w) => flat(w.length > 2 ? w.replace(/(은|는|이|가|을|를|에|요|해요|하세요)$/, '') : w));
  if (!words.length) return [];
  const rank = (list) => INDEX.map((e) => ({ e, n: list.reduce((s, w) => s + (e.t.includes(w) ? 3 : e.b.includes(w) ? 1 : 0), 0), all: list.every((w) => e.b.includes(w) || e.t.includes(w)) }))
    .filter((r) => r.n).sort((a, b) => b.all - a.all || b.n - a.n).slice(0, 8).map((r) => r.e);
  const hit = rank(words);
  // 말끝이 달라 못 찾았으면 앞 두 글자로 다시 본다
  return hit.length ? hit : rank(words.filter((w) => w.length > 2).map((w) => w.slice(0, 2)));
}
let query = '';
const found = () => {
  const list = search(query);
  return list.length ? `<p class="wall count" role="status">${list.length}개를 찾았어요</p><div class="stack">${list.map((e) => e.show()).join('')}</div>`
    : `<p class="wall count" role="status">찾지 못했어요. 다른 말로 적거나 상담 전화에 물어보세요.</p>${calls([['상담 1899-9988', '1899-9988']])}`;
};

// 장기요양 비용: 등급을 누르면 한도와 내는 돈
let grade = null;
const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;
const calc = () => {
  if (!LTC) return '';
  const data = LTC.next && today().getFullYear() >= LTC.next.year ? { ...LTC, ...LTC.next } : LTC;
  const g = data.limits.find((x) => x.grade === grade);
  const out = g ? `<p class="sum"><span>한 달에 쓸 수 있는 한도</span><b>${won(g.monthly)}</b></p><p class="sum"><span>다 쓰면 내는 돈 (${LTC.rate_home}%)</span><b>약 ${won(Math.floor((g.monthly * LTC.rate_home) / 100 / 10) * 10)}</b></p>` : '<p>등급을 누르면 보여요.</p>';
  const more = CARE_LTC.grades.find((x) => x.grade === grade);
  const stay = CARE_LTC.facility.years.find((y) => y.year === data.year);
  const day = stay?.daily.find((x) => x.grade === grade);
  const live = g && day ? `<p class="sum"><span>${/^[12]/.test(grade) ? '요양원에' : '따로 인정받아 요양원에'} 30일 있으면 내는 돈 (${CARE_LTC.facility.rate}%)</span><b>약 ${won(Math.floor((day.won * 30 * CARE_LTC.facility.rate) / 100 / 10) * 10)}</b></p><p class="small">밥값과 1·2인실 비용은 따로 내요.</p>` : '';
  const what = g ? `<p class="state">${more.state}</p>${out}${live}${items('쓸 수 있어요', more.can)}${items('알아 두세요', more.cannot)}<p class="src">근거: ${CARE_LTC.grades_src}${day ? ` / ${stay.src}` : ''}</p>` : out;
  const notice = data.year === 2027 ? ' 보건복지부가 2026년 10월에 발표한 금액이고, 최종 고시는 아직 확인하지 못했어요.' : '';
  return `<section class="calc" ${clip('tb', 5)} aria-labelledby="calc-h"><h2 id="calc-h">등급마다 무엇을 쓰고 얼마를 내나요</h2><div class="grades" role="group">${
    data.limits.map((x) => `<button type="button" data-act="grade" data-v="${x.grade}" aria-pressed="${x.grade === grade}">${x.grade.replace('지원등급', '지원')}</button>`).join('')}</div>
    <div aria-live="polite">${what}</div><p class="small">${data.year}년 금액이에요.${notice} ${LTC.note}</p>${source(data)}</section>`;
};

function findView(sec = '') {
  const title = TITLES[sec] || TITLES[''];
  const box = `<form class="finder" role="search"><label for="finder">말하듯 찾아보세요</label><input id="finder" type="search" value="${esc(query)}" placeholder="예: 밤에 안 자요" autocomplete="off" enterkeyhint="search"></form>`;
  const seg = `<nav class="seg" aria-label="찾아보기 갈래">${SECTIONS.map(([k, l]) => `<a href="#/find${k ? `/${k}` : ''}" ${k === sec ? 'aria-current="true"' : ''} ${clip('tb', 4)}>${l}</a>`).join('')}</nav>`;
  const ask = (...cats) => QA.filter((x) => cats.includes(x.cat)).map(showQA).join('');
  const stack = (inner) => `<div class="stack">${inner}</div>`;
  const go = (label, href) => `<div class="row">${link(label, href, 'light')}</div>`;
  const list = {
    '': () => stack(FIND.map(showFind).join('')),
    care: () => `<p class="wall">말 예시, 일부 방법, 병원에 갈 때의 일부는 이 사이트에서 적은 것이에요. 전문가 검토 전이에요.</p>${stack(CARE.map(showCare).join(''))}
      <h2 class="wall">몸과 마음이 달라졌을 때</h2>${stack(ask('증상'))}<h2 class="wall">다치지 않게</h2>${stack(ask('안전'))}
      <h2 class="wall">시기마다 달라지는 것</h2><p class="wall">사람마다 달라요. 꼭 이 순서대로 가지는 않아요.</p>${stack(STAGES.list.map(showStage).join(''))}`,
    hospital: () => `${go('병원에 물어볼 것 고르기', '#/doctor')}${stack(ask('병원'))}`,
    ltc: () => `${calc()}${VISIT ? go('방문조사 메모 만들기', '#/visit') : ''}${stack(showSteps() + ask('등급') + showDiscount() + showEquip())}`,
    agency: () => `${go('기관 둘러볼 때 확인할 것', '#/tour')}${stack(ask('기관'))}`,
    local: () => `${go(S.center ? '치매안심센터 찾기' : '우리 동네 치매안심센터 찾기', '#/center')}${stack(ask('지역'))}`,
    money: () => `<p class="wall">금액과 조건은 해마다 바뀌어요. 신청 전에 꼭 확인하세요.</p>${stack(MONEY.map(showMoney).join(''))}<h2 class="wall">병원비와 생활비가 걱정될 때</h2>${stack(ask('돈'))}`,
    family: () => stack(ask('가족')),
    words: () => `<p class="wall">병원과 공단에서 자주 듣는 말이에요.</p>${stack(WORDS.map(showWords).join(''))}`,
  }[sec in TITLES ? sec : '']();
  const near = sec ? '' : `<div class="row">${link(S.center ? '치매안심센터 찾기' : '우리 동네 치매안심센터 찾기', '#/center', 'light')}</div>`;
  const inner = `${seg}<h1 class="wall" tabindex="-1">${title}</h1>${list}${near}`;
  return `${box}<div id="found">${query ? found() : ''}</div><div id="browse" ${query ? 'hidden' : ''}>${inner}</div>` + trial();
}

// 우리 동네 치매안심센터: 시도, 시군구를 차례로 누르면 전화번호가 나온다
const SHORT = { 충청북도: '충북', 충청남도: '충남', 경상북도: '경북', 경상남도: '경남', 전남광주통합특별시: '전남·광주' };
const shortSido = (s) => SHORT[s] || s.slice(0, 2);
function centerView(a, b) {
  const sidos = Object.keys(CENTERS);
  const sido = sidos[a];
  const names = sido ? [...new Set(CENTERS[sido].map((r) => r[0]))] : [];
  const place = names.length === 1 ? names[0] : names[b];
  const pickBox = (list, path) => `<div class="places">${list.map((l, i) => `<a href="#/center/${path}${i}" ${clip('tb', 4)}>${l}</a>`).join('')}</div>`;
  if (!sido) return `${back()}<h1 class="wall" tabindex="-1">어디에 사세요?</h1><p class="wall">등록은 주소와 달라도 돼요. 다니기 편한 곳을 고르세요.</p>${pickBox(sidos.map(shortSido), '')}` + trial();
  if (!place) return `${back()}<h1 class="wall" tabindex="-1">${shortSido(sido)} 어디인가요?</h1>${pickBox(names, `${a}/`)}` + trial();
  const list = CENTERS[sido].map((r, i) => [r, i]).filter(([r]) => r[0] === place);
  return `${back()}<h1 class="wall" tabindex="-1">${place} 치매안심센터</h1><p class="wall">가기 전에 전화로 여는 시간과 위치를 먼저 물어보세요.</p>
    <div class="stack">${list.map(([[, name, addr, tel, tel2], i]) => {
      const mine = S.center?.tel === tel && S.center?.name === name;
      const map = `https://map.kakao.com/link/search/${encodeURIComponent(`${sido} ${place} ${addr.split(',')[0]}`)}`;
      return `<section class="center" ${clip('tb', 5)}><h2>${name}</h2><p>${addr}</p>
        <a class="bignum" href="tel:${tel.replace(/-/g, '')}" ${clip('lr', 3)}><span>전화하기</span><b>${tel}</b></a>
        ${tel2 ? `<p class="alt">안 받으면 <a href="tel:${tel2.replace(/-/g, '')}">${tel2}</a></p>` : ''}
        <div class="row">${btn(mine ? '저장했어요' : '우리 센터로 저장', 'center', 'paper', `data-v="${a}.${i}" aria-pressed="${mine}"`)}${link('지도 보기', map, 'paper', ext)}</div></section>`;
    }).join('')}</div>
    <h2 class="wall">전화해서 이렇게 말해 보세요</h2><p class="wall say">${CARDS.na.say}</p>
    <p class="wall src">근거: 공공데이터포털 전국치매센터표준데이터와 중앙치매센터 치매시설 찾기를 맞대어 정리, 2026년 12월 31일. 번호가 바뀌었으면 치매상담콜센터 1899-9988에 물어보세요.</p>` + trial();
}

// 골라 두는 화면 셋: 눌러 둔 것만 모아 읽어 주거나 보낸다
const PICK = {
  visit: { data: VISIT, title: '방문조사 메모', lead: '최근 한 달의 평소 모습을 눌러 두세요. 조사 날 괜찮아 보여도 이 목록을 보여 주세요.', send: '방문조사 때 말할 평소 모습' },
  doctor: { data: ASK, title: '병원에 물어볼 것', lead: '궁금한 것만 눌러 두세요. 진료실에서 이 화면을 보고 물으면 돼요.', send: '진료 때 물어볼 것' },
  tour: { data: TOUR, title: '기관 둘러볼 때 확인할 것', lead: '직접 가서 보거나 물어본 것을 눌러 두세요. 안 눌린 것이 더 물어볼 것이에요.', send: '둘러보며 확인한 것' },
};
function pickView(page) {
  const { data, title, lead, send } = PICK[page];
  const on = (i, k) => !!S[page]?.[`${i}.${k}`];
  const picked = data.groups.map((g, i) => ({ title: g.title, items: g.items.filter((_, k) => on(i, k)) })).filter((g) => g.items.length);
  const n = picked.reduce((s, g) => s + g.items.length, 0);
  shared = `${send}\n${picked.map((g) => `\n[${g.title}]\n${g.items.map((v) => `- ${v}`).join('\n')}`).join('\n')}`;
  sharedPath = `#/${page}`;
  spoken = picked.flatMap((g) => g.items).join('. ');
  return `${back()}<h1 class="wall" tabindex="-1">${title}</h1><p class="wall">${lead}</p>
    <div class="stack">${data.groups.map((g, i) => { const c = g.items.filter((_, k) => on(i, k)).length; return fold(`${page}${i}`, `${g.title} <span class="picked">${c ? `${c}개` : ''}</span>`, `<div class="memo" role="group" aria-label="${g.title}">${g.items.map((v, k) =>
      `<button type="button" data-act="memo" data-v="${page}.${i}.${k}" aria-pressed="${on(i, k)}" ${clip('r', 3)}>${v}</button>`).join('')}</div>`); }).join('')}</div>
    <p class="wall" aria-live="polite"><strong>${n}개를 골랐어요.</strong> 이 휴대폰에만 저장돼요.</p>
    ${n ? `<div class="row">${helpers()}</div>` : ''}<div class="wall">${source(data)}</div>` + trial();
}

// 오늘의 쪽지: 날마다 하나
const daily = (t) => {
  const n = Math.round((t - new Date(2026, 0, 1)) / 86400000);
  const x = DAILY[((n % DAILY.length) + DAILY.length) % DAILY.length];
  return `<aside class="daily" ${clip('tb', 4)}><h2>오늘의 쪽지</h2><h3>${x.title}</h3><p>${x.body}</p>${source(x)}</aside>`;
};

function settingsView() {
  const size = (v, l) => `<button type="button" class="piece ${S.size === v ? 'light' : 'slip'}" data-act="size" data-v="${v}" aria-pressed="${S.size === v}" ${clip('r', 4)}><span>${l}</span></button>`;
  return `<h1 class="wall" tabindex="-1">설정</h1>
    <h2 class="wall">글자 크기</h2><div class="row">${size('m', '보통')}${size('l', '크게')}${size('xl', '더 크게')}</div>
    <h2 class="wall">휴대폰 첫 화면에 두기</h2>
    ${installer ? `<div class="row">${btn('휴대폰 첫 화면에 놓기', 'install', 'light')}</div>` : ''}
    <p class="wall">아이폰은 Safari의 공유 단추에서 “홈 화면에 추가”를 누르세요. 안드로이드는 Chrome 메뉴에서 “홈 화면에 추가”를 누르세요.</p>
    <h2 class="wall">알려 드리는 방법</h2>
    <p class="wall">지금 시험판은 아직 먼저 알림을 보내지 못해요. 고른 날에 이 화면을 열면 할 일이 기다리고 있어요.</p>
    <h2 class="wall">저장하는 것</h2>
    <p class="wall">진단 시기, 마친 일, 고른 날짜와 센터, 눌러 둔 메모를 이 휴대폰에만 저장해요. 이름과 전화번호는 묻지 않아요.</p>
    <div class="row">${btn('처음부터 다시', 'reset')}${btn('그만 쓰고 지우기', 'wipe')}</div>` + trial();
}

const opened = new Set();
let installer = null; // 안드로이드에서 한 번 눌러 첫 화면에 놓기
function startView(step) {
  const t = today();
  const opt = (act, v, label, on) => `<button type="button" class="piece ${on ? 'solid' : 'paper'}" data-act="${act}" data-v="${v}" ${on === undefined ? '' : `aria-pressed="${on}"`} ${clip('r', 5)}><span>${label}</span></button>`;
  let body;
  if (step === 0) {
    body = `<p class="step">질문 1 / 3</p><h1 tabindex="-1">진단 뒤에 할 일을<br>한 장씩 알려 드려요</h1>
      <p>세 가지만 여쭐게요. 이름과 전화번호는 묻지 않아요.</p>
      <h2 id="q">진단받은 지 얼마나 됐나요?</h2><div class="opts" role="group" aria-labelledby="q">
      ${opt('when', 'week', '이번 주에 받았어요')}${opt('when', 'month', '한 달이 안 됐어요')}${opt('when', 'quarter', '석 달이 안 됐어요')}${opt('when', 'older', '더 지났어요')}</div>`;
  } else if (step === 1) {
    const items = [['ga', '병원에서 서류와 산정특례를 확인'], ['na', '치매안심센터에 등록'], ['yak', '약값 지원 신청'], ['ra', '장기요양등급 신청'], ['ma', '등급 방문조사 받기']];
    body = `<p class="step">질문 2 / 3</p><h1 tabindex="-1">이미 하신 일이 있나요?</h1><p>있는 것만 눌러 주세요.</p><div class="opts" role="group">${items.map(([v, l]) => opt('toggle', v, `${S.done[v] ? '✓ ' : ''}${l}`, !!S.done[v])).join('')}</div>${btn('다음', 'toStep2', 'ink')}`;
  } else {
    body = `<p class="step">질문 3 / 3</p><h1 tabindex="-1">지금 혼자 두기 어려우세요?</h1><p>그렇다면 돌봄 신청부터 알려 드릴게요.</p><div class="opts" role="group">${opt('urgent', '1', '네, 돌봄이 급해요')}${opt('urgent', '0', '아니요, 아직 괜찮아요')}</div>`;
  }
  return leaf(t, 'pink', 'small') + note('yellow', body) + (step ? `<div class="row">${btn('← 앞 질문', 'back')}</div>` : '') + trial();
}

// ---------- 그리기 ----------
function say(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(say.t);
  say.t = setTimeout(() => el.classList.remove('on'), 4500);
}

let lastScene = '';
function render(focus) {
  seq = 1;
  spoken = shared = '';
  document.documentElement.dataset.size = S.size;
  const [, page = '', id, sub] = location.hash.split('/');
  let html;
  if (page === 'card') html = cardView(id);
  else if (page === 'center') html = centerView(id, sub);
  else if (!S.started) html = startView(page === 'start' ? Math.min(2, Number(id) || 0) : 0);
  else if (page === 'all') html = allView();
  else if (page === 'find') html = findView(id || '');
  else if (page === 'settings') html = settingsView();
  else if (PICK[page]) html = pickView(page);
  else html = home();
  if (S.started) html += tabs(['find', 'all', 'settings'].includes(page) ? page : page === 'card' ? null : PICK[page] || page === 'center' ? 'find' : '');
  const scene = `${location.hash}|${S.started}|${S.torn}|${current()}|${S.plan?.date}`;
  $.classList.toggle('enter', scene !== lastScene);
  lastScene = scene;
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
  back: () => { if (moves > 0) history.back(); else location.hash = '#/'; },
  read: (_, el) => {
    const label = el.querySelector('span');
    if (label.textContent === '그만 읽기') { hush(); return; }
    speechSynthesis.cancel();
    label.textContent = '그만 읽기';
    // 긴 글은 문장으로 나눠야 중간에 끊기지 않는다
    const parts = spoken.match(/[^.?!]+[.?!”"]*/g) || [spoken];
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = 'ko-KR'; u.rate = 0.9;
      if (i === parts.length - 1) u.onend = () => { label.textContent = '읽어 주기'; };
      speechSynthesis.speak(u);
    });
  },
  share: async () => {
    const text = `${shared}\n\n${location.origin}${location.pathname}${sharedPath}`;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      say('복사했어요. 카카오톡에 붙여 넣으세요.');
    } catch (e) { if (e.name !== 'AbortError') say('보내지 못했어요. 화면을 캡처해서 보내 주세요.'); }
  },
  when: (v) => { S.when = v; save(); location.hash = '#/start/1'; },
  toggle: (v) => { S.done[v] = !S.done[v]; if (v === 'ma' && S.done.ma) S.done.ra = true; save(); render(false); $.querySelector(`[data-act="toggle"][data-v="${v}"]`)?.focus(); },
  toStep2: () => { location.hash = '#/start/2'; },
  urgent: (v) => { S.urgent = v === '1'; S.started = true; history.replaceState(null, '', location.pathname + location.search); redraw(); scrollTo(0, 0); },
  jump: (_, el) => { opened.add(el.dataset.k); goTo = el.dataset.k; location.hash = `#/find/${el.dataset.sec}`; },
  grade: (v) => { grade = v; render(false); $.querySelector(`[data-act="grade"][data-v="${v}"]`)?.focus({ preventScroll: true }); },
  memo: (v) => { const [page, ...at] = v.split('.'); const key = at.join('.'); S[page] = { ...S[page], [key]: !S[page]?.[key] }; const y = scrollY; save(); render(false); scrollTo(0, y); $.querySelector(`[data-act="memo"][data-v="${v}"]`)?.focus({ preventScroll: true }); },
  center: (v) => {
    const [a, i] = v.split('.');
    const [, name, , tel] = Object.values(CENTERS)[a][i];
    S.center = S.center?.tel === tel && S.center?.name === name ? null : { name, tel };
    const y = scrollY; redraw(false); scrollTo(0, y);
    $.querySelector(`[data-act="center"][data-v="${v}"]`)?.focus({ preventScroll: true });
    say(S.center ? '저장했어요. 오늘 화면에 번호가 보여요.' : '저장한 센터를 지웠어요.');
  },
  pick: (_, el) => { S.plan = { id: current(), date: el.dataset.date }; redraw(); },
  later: () => { S.plan = { id: current(), date: iso(workdays(add(today(), 7), 1)[0]) }; redraw(); },
  install: () => { installer?.prompt(); installer = null; render(false); },
  replan: () => { S.plan = null; redraw(); },
  now: () => { S.plan = { id: current(), date: iso(today()) }; redraw(); },
  already: () => finish(),
  done: () => finish(),
  next: () => { S.torn = null; redraw(); scrollTo(0, 0); },
  undo: () => { if (S.torn) { S.done[S.torn] = false; delete S.on?.[S.torn]; S.torn = null; } redraw(); },
  mark: (_, el) => { S.done[el.dataset.id] = true; (S.on ||= {})[el.dataset.id] = iso(today()); S.plan = null; redraw(false); say('뜯었어요.'); },
  restore: (_, el) => { const id = el.dataset.id; S.done[id] = false; delete S.on?.[id]; if (id === 'da') S.done.yak = false; S.torn = null; redraw(false); say('다시 붙였어요.'); },
  size: (v) => { S.size = v; redraw(false); $.querySelector(`[data-act="size"][data-v="${v}"]`)?.focus(); },
  reset: () => { S = { ...fresh(), size: S.size }; save(); location.hash = '#/'; render(true); },
  wipe: () => { try { localStorage.removeItem(KEY); } catch { /* 없음 */ } S = fresh(); location.hash = '#/'; render(true); say('저장한 것을 모두 지웠어요.'); },
};

function finish() {
  const id = current();
  if (!id) return;
  const at = $.querySelector('[data-act=done], [data-act=already]')?.getBoundingClientRect();
  if (at) scraps(at.left + at.width / 2, at.top);
  tearOff(() => { S.done[id] = true; (S.on ||= {})[id] = iso(today()); S.torn = id; S.tornOn = iso(today()); S.plan = null; redraw(); scrollTo(0, 0); });
}

$.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el && !(pulled && el.hasAttribute('data-pull'))) ACT[el.dataset.act]?.(el.dataset.v, el);
});
// 목록에서 자세한 장을 보고 돌아오면 보던 자리로
let moves = 0;
let goTo = null; // 오늘 화면에서 고른 항목을 펼친 채로 보여 준다
const spots = new Map();
history.scrollRestoration = 'manual';
addEventListener('hashchange', (e) => {
  moves += 1;
  const from = new URL(e.oldURL).hash;
  spots.set(from, scrollY);
  hush();
  const draw = () => {
    render(true);
    scrollTo(0, from.startsWith('#/card') ? spots.get(location.hash) || 0 : 0);
    if (goTo) { $.querySelector(`[data-q="${goTo}"]`)?.scrollIntoView({ block: 'start' }); goTo = null; }
  };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // 빠르게 두 번 누르면 앞의 전환은 건너뛴다. 오류가 아니다
    const tr = document.startViewTransition(draw);
    tr.ready.catch(() => {});
    tr.finished.catch(() => {});
  } else draw();
});

// 당겨 뜯기: 단추를 아래로 끌면 쪽지가 따라 내려오다가 뜯긴다
let drag = null;
let pulled = false;
$.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-pull]');
  pulled = false;
  if (el) { drag = { el, y: e.clientY, dy: 0 }; el.setPointerCapture(e.pointerId); }
});
$.addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.dy = Math.max(0, e.clientY - drag.y);
  if (drag.dy > 8) pulled = true;
  drag.el.style.transform = `translateY(${Math.min(drag.dy, 150)}px) rotate(${Math.min(drag.dy, 150) / 45}deg)`;
});
const drop = () => {
  if (!drag) return;
  const { el, dy } = drag;
  drag = null;
  el.style.transform = '';
  if (dy > 110) finish();
};
$.addEventListener('pointerup', drop);
$.addEventListener('pointercancel', () => { if (drag) { drag.el.style.transform = ''; drag = null; } });
// 숫자를 누르면 조각이 흩어졌다 다시 붙는다
$.addEventListener('click', (e) => {
  const num = e.target.closest('.leaf .num');
  if (!num) return;
  num.classList.remove('again');
  void num.getBoundingClientRect();
  num.classList.add('again');
});
$.addEventListener('submit', (e) => { e.preventDefault(); document.activeElement?.blur(); });
$.addEventListener('input', (e) => {
  if (e.target.id !== 'finder') return;
  query = e.target.value;
  document.getElementById('found').innerHTML = query.trim() ? found() : '';
  document.getElementById('browse').hidden = !!query.trim();
});
$.addEventListener('toggle', (e) => { const q = e.target.dataset?.q; if (q) opened[e.target.open ? 'add' : 'delete'](q); }, true);
render(false);
// 화면을 켜 둔 채 날이 바뀌면 다시 그린다
let shownDay = iso(today());
document.addEventListener('visibilitychange', () => { if (!document.hidden && shownDay !== iso(today())) { shownDay = iso(today()); render(false); } });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; render(false); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
