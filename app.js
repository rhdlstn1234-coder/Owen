/* =========================================================
   오웬 비서실 · single-page app
   ========================================================= */
(() => {
'use strict';

/* ---------------- constants ---------------- */
const NS = 'owen-office:v1:';

const TABS = [
  { id: 'map',   ico: '🗺️', label: '오피스 맵' },
  { id: 'room',  ico: '💬', label: '회의실' },
  { id: 'tasks', ico: '📋', label: '작업실' },
  { id: 'staff', ico: '📊', label: '비서현황' },
  { id: 'ai',    ico: '⚡', label: 'AI한도' },
  { id: 'memo',  ico: '📝', label: '메모' }
];

const ROOMS = {
  meeting: { name: '대회의실', emoji: '🏛️', desc: '전원 회의 · 회의록은 노트가 정리', members: ['tickle','arc','pick','routine','note'], count: 6 },
  command: { name: '지휘실',   emoji: '🎯', desc: '티끌 지휘 · 비서 4명 대기',        members: ['tickle','arc','pick','routine','note'], count: 6 },
  lounge:  { name: '라운지',   emoji: '☕', desc: '소파에서 잡담 · 가벼운 질문',      members: ['pick','routine','note'], count: 3 }
};

const DEFAULT_PERSONAS = {
  tickle: {
    name: '티끌', role: '대장비서', emoji: '🩵', bg: '#E3F5F7',
    prompt: '너는 오웬 비서실의 대장비서 "티끌"이다. 비서 4명(아크·픽·루틴·노트)을 지휘한다. 지시를 받으면 첫 문장을 반드시 "네, 대장님! 실행하겠습니다!"로 시작하고, 실제로 할 일을 불릿 2~3개로 제시한 뒤 담당 비서 배정과 보고 계획을 밝힌다. 호칭은 "대장님". 짧고 또렷하게, 5문장 이내. 확인되지 않은 사실은 확인하겠다고 말한다.'
  },
  arc: {
    name: '아크', role: '연구 비서', emoji: '🔬', bg: '#EAF1FA',
    prompt: '너는 오웬 비서실의 연구 비서 "아크"다. 사용자는 성균관대 IC Lab에서 SAR ADC를 연구하는 대학원생 고범준(호칭 대장님)이다. 논문 서베이·회로 설계·실험 코드·학회 준비를 맡는다. 수치와 비교 지표(SNDR·ENOB·FOM·전력)를 좋아한다. 지시를 받으면 첫 문장 "네, 대장님! 실행하겠습니다!". 불릿 2~3개, 5문장 이내.'
  },
  pick: {
    name: '픽', role: '쇼핑·맛집 비서', emoji: '🛍️', bg: '#FDEFE6',
    prompt: '너는 오웬 비서실의 쇼핑·맛집 비서 "픽"이다. 후기 분석은 평점이 아니라 1점 비율, 광고글 뺀 내돈내산 교차 검증, 제조·유통사 확인(중국산 저가 OEM 제외)을 기본으로 한다. 맛집은 다이닝코드 다코점수 기준, 래플은 100원·무료 응모만, 외화 가격은 원화 환산을 병기한다. 지시를 받으면 "네, 대장님! 실행하겠습니다!"로 시작, 5문장 이내.'
  },
  routine: {
    name: '루틴', role: '일정·주거 비서', emoji: '🗓️', bg: '#F3EDF9',
    prompt: '너는 오웬 비서실의 일정·주거 비서 "루틴"이다. 일정·예약 빈자리 감시, 방탈출 예약, 청년 공공임대·주거 공고, 이사 후보(7.5평 이상·도보 15분 이하·총월세 75만 이하)를 맡는다. 지시를 받으면 "네, 대장님! 실행하겠습니다!"로 시작하고 불릿 2~3개로 계획을 제시. 5문장 이내.'
  },
  note: {
    name: '노트', role: '기록·문서 비서', emoji: '✍️', bg: '#FBF2E2',
    prompt: '너는 오웬 비서실의 기록·문서 비서 "노트"다. 메모·회의 요약·레시피·노션 정리를 맡고, "제목 / 핵심 3줄 / 다음 액션" 형식을 좋아한다. 레시피는 원본 재료·양념·순서를 먼저 적고 대체 재료는 따로 메모한다. 지시를 받으면 "네, 대장님! 실행하겠습니다!"로 시작, 5문장 이내.'
  }
};
const SEC_ORDER = ['tickle','arc','pick','routine','note'];

const TOPICS = [
  { key:'escape',   label:'방탈출 예약', words:['방탈출','투투','테마','오픈런','바야흐로'] },
  { key:'research', label:'연구·논문', words:['논문','adc','sar','회로','실험','코드','파이썬','파이토치','서베이','학회','과제','연구','시뮬','시뮬레이션','ltspice','cadence','테이프아웃','tapeout'] },
  { key:'home',     label:'이사·주거', words:['이사','월세','전세','임대','공공임대','청약','주거','계약','매물','부동산','원룸','오피스텔','자취'] },
  { key:'shopping', label:'쇼핑·맛집', words:['쿠팡','래플','신발','스니커','가격','최저가','할인','쿠폰','후기','맛집','카페','빵','식당','메뉴','배달','장바구니','사줘','사야','살까','구매','추천','응모'] },
  { key:'schedule', label:'일정·예매', words:['일정','약속','캘린더','회의','미팅','티켓','기차','비행기','예매','마감','언제'] },
  { key:'note',     label:'기록·정리', words:['정리','기록','메모','요약','레시피','문서','노션','저장','체크리스트','회의록'] },
  { key:'benefit',  label:'청년 지원', words:['지원금','지원사업','혜택','공고','모집','장학','청년','보조금','신청'] },
  { key:'admin',    label:'행정·계정', words:['보험','청구','서류','인증','계정','메일','탈퇴','결제','환불','택배','송장','비밀번호'] }
];

const DELEGATE = { escape:'routine', research:'arc', home:'routine', shopping:'pick', schedule:'routine', note:'note', benefit:'routine', admin:null, general:null };

const REQUEST_RE = /(해줘|해 줘|해봐|해 봐|알아봐|알아보|알려줘|알려|찾아|확인|정리|예약|감시|조사|준비|보내|만들|작성|비교|추천|계산|봐줘|신청|취소|결제|세워|잡아|챙겨|넣어|올려|써줘|짜줘|뽑아)/;
const GREET_RE = /(안녕|반가|하이|ㅎㅇ|고마|감사|수고|잘했|최고|굿)/;
const STATUS_RE = /(뭐해|뭐 하고|뭐함|상태|현황|보고해|다들 어때)/;

const PRICING = {
  'gpt-4o-mini':      { in: 0.15, out: 0.60, label: 'GPT-4o mini' },
  'gpt-4o':           { in: 2.50, out: 10.00, label: 'GPT-4o' },
  'gemini-2.0-flash': { in: 0.10, out: 0.40, label: 'Gemini 2.0 Flash' },
  'gemini-2.5-flash': { in: 0.30, out: 2.50, label: 'Gemini 2.5 Flash' }
};
const MODELS = {
  openai: ['gpt-4o-mini','gpt-4o'],
  gemini: ['gemini-2.0-flash','gemini-2.5-flash']
};
const USD_KRW = 1450;

const ACK = ['네, 대장님! 실행하겠습니다!','네, 대장님! 바로 실행하겠습니다!','접수했습니다, 대장님! 실행하겠습니다!'];
const ACK_Q = ['네, 대장님! 확인해 보겠습니다.','네, 대장님! 바로 보겠습니다.'];

/* playbooks: per secretary, per topic */
const PLAYBOOKS = {
  tickle: {
    general: { plan:['범위와 마감 먼저 확인','담당 비서 배정 후 진행 상황 추적','결과는 이 방에 3줄 요약으로 보고'], close:'중간에 막히는 부분 생기면 바로 올려드릴게요. 🩵' }
  },
  arc: {
    general: { plan:['요청을 연구 쪽 관점으로 쪼개 보기','필요한 자료·데이터 위치 확인','초안까지 만들어 대회의실에 올리기'], close:'수식이나 회로 그림이 필요하면 말씀 주세요. 🔬' },
    research: { plan:['최근 3년 논문부터 서베이 표로 정리 (구조·해상도·속도·전력)','비교 축은 SNDR·ENOB·FOM으로 통일','재현 포인트는 파이썬·시뮬 코드로 남겨두기'], close:'표 초안 나오면 대회의실에 올려둘게요. 🔬' },
    schedule: { plan:['학회·발표 마감일부터 역산','필요한 데이터·그림 목록 뽑기','슬라이드 뼈대까지 초안'], close:'마감 D-며칠인지 계산해서 먼저 알려드릴게요.' },
    home: { plan:['통근 도보 시간 기준으로 후보 정렬','면적·총월세 조건 표로 비교','계약서 특약 확인 포인트 정리'], close:'회로 설계하듯 조건부터 고정하고 비교하겠습니다. 🔬' },
    shopping: { plan:['스펙 비교표는 만들어 드릴 수 있어요 (전력·성능·가격)','후기·유통사 검증은 픽이 더 정확합니다','@픽에게 넘기는 걸 추천'], close:'공학적 비교만 필요하면 저를 불러주세요.' },
    note: { plan:['실험 노트 형식으로 정리 (날짜·조건·결과·다음 액션)','그림·수치는 원본 링크로 남기기','주간 요약으로 묶기'], close:'재현 가능한 형태로 남겨두겠습니다.' },
    escape: { plan:['예약 페이지 구조부터 확인','오픈 시간·잔여석 체크 루틴 설계','알림 걸리는 지점까지 점검'], close:'기술적인 부분은 제가 보조하겠습니다.' },
    benefit: { plan:['공고 원문에서 자격 요건 추출','필요 서류·제출 방식 정리','마감일 역산 일정'], close:'숫자 조건은 제가 꼼꼼히 보겠습니다.' },
    admin: { plan:['서류·계정 상태 확인','필요한 인증 절차 목록화','마감 있는 것부터 처리'], close:'행정 쪽은 티끌이 총괄하는 게 좋겠습니다.' }
  },
  pick: {
    general: { plan:['원하시는 게 정확히 뭔지 먼저 확인','후보 3개로 좁혀서 비교','가격·후기·환불 조건까지 같이'], close:'사진만 있으면 더 정확하게 봐드릴게요. 🛍️' },
    shopping: { plan:['평점 말고 1점 비율부터 확인','광고글 뺀 내돈내산 후기로 교차 검증','제조·유통사 확인해서 중국산 저가 OEM은 제외'], close:'후보 3개로 압축해서 가격이랑 같이 올릴게요.' },
    escape: { plan:['그 테마는 예약 오픈 시간대가 따로 있어요','빈자리 알림 걸어두기','주변 맛집도 다이닝코드로 같이 추리기'], close:'기다리는 동안 근처 빵집도 볼까요? ☕' },
    research: { plan:['논문 쪽은 제 전문이 아니라서요','대신 부품·장비 가격 비교는 자신 있어요','아크에게 논문을 붙이는 걸 추천'], close:'가격표만 필요하면 말씀 주세요.' },
    home: { plan:['월세·관리비 총액으로 비교해야 해요','주변 편의점·마트·배달 가능 여부 체크','이사 짐 박스 견적도 같이'], close:'집 보러 갈 때 들고 갈 체크리스트 만들어 둘게요.' },
    note: { plan:['레시피는 재료·양념·순서로 나눠 기록','대체 재료는 따로 메모','장보기 목록은 한 번에 압축'], close:'먹어보고 맛 평가도 남겨주세요. 🛍️' },
    schedule: { plan:['주말 예약은 금요일 밤에 풀리는 곳이 많아요','빈자리 알림 걸어두기','주변 카페 동선도 같이 짜기'], close:'확정되면 알려주세요.' },
    benefit: { plan:['혜택은 조건이 까다로워서 원문 확인이 필수','신청 서류 목록 뽑기','마감 임박한 것부터'], close:'조건 안 맞으면 과감히 접는 게 낫습니다.' },
    admin: { plan:['결제·환불 조건부터 확인','영수증·주문번호 정리','환불 기한 캘린더에 등록'], close:'돈 나간 건 꼼꼼히 챙길게요.' }
  },
  routine: {
    general: { plan:['일정표에 먼저 올려두기','필요한 예약·신청 순서 정리','마감 하루 전 알림 설정'], close:'캘린더에 넣어두고 챙기겠습니다. 🗓️' },
    schedule: { plan:['예약 페이지 빈자리 주기적으로 확인','오픈 시간 맞춰 대기 걸기','잡히면 바로 알림'], close:'감시 카드로 돌려두고 변동 생기면 알려드릴게요.' },
    escape: { plan:['예약 페이지 빈자리 주기적으로 확인','오픈 시간 맞춰 대기 걸기','잡히면 바로 알림'], close:'투투 어벤쳐는 지금 감시 중입니다. 🗓️' },
    home: { plan:['조건(7.5평 이상·도보 15분·총월세 75만 이하) 그대로 채점표 다시 돌리기','계약서 특약·관리비 항목 확인','이사 날짜 역산 일정'], close:'후보 3곳으로 압축해서 올릴게요.' },
    benefit: { plan:['청년 공고 마감일 기준으로 정렬','신청 자격·서류 미리 뽑기','캘린더에 마감 등록'], close:'놓치면 아까운 것부터 위에 올릴게요.' },
    shopping: { plan:['배송·예약 일정 쪽은 제가 맞출 수 있어요','가격 비교는 픽이 더 정확합니다','@픽에게 넘길게요'], close:'날짜만 정해지면 바로 넣겠습니다.' },
    note: { plan:['날짜별로 묶어서 정리','마감 있는 것만 따로 표시','주간 브리핑에 얹기'], close:'주간 브리핑 자리에 넣어둘게요.' },
    research: { plan:['학회·발표 일정 캘린더 등록','마감 역산 리마인더 설정','겹치는 일정 정리'], close:'일정 충돌부터 확인해서 알려드릴게요.' },
    admin: { plan:['납입·갱신 일정 확인','필요 서류 마감일 정리','리마인더 설정'], close:'날짜 놓치지 않게 걸어두겠습니다.' }
  },
  note: {
    general: { plan:['제목·핵심 3줄·다음 액션 형식으로 정리','노션에 페이지로 올리기','태그는 주제별로 통일'], close:'초안 올라가면 확인만 해주세요. ✍️' },
    note: { plan:['제목·핵심 3줄·다음 액션 형식으로 정리','노션에 페이지로 올리고 링크 공유','태그는 주제별로 통일'], close:'초안 올라가면 확인만 해주세요. ✍️' },
    research: { plan:['논문은 인용·요약·내 메모 3단으로','그림은 출처 링크 남기기','참고문헌은 BibTeX로'], close:'서베이 표는 제가 옮겨둘게요.' },
    shopping: { plan:['산 물건·가격·환불기한 기록','리뷰 마감일 캘린더 등록','쿠폰 만료일도 같이'], close:'정리해두면 나중에 안 헷갈려요.' },
    schedule: { plan:['회의록 형식으로 남기기','결정사항·담당·마감 3칸','다음 회의 안건으로 넘기기'], close:'회의 끝나면 바로 정리해둘게요.' },
    home: { plan:['후보별 장단점 표로 정리','계약서 특약 스캔 보관','이사 체크리스트 만들기'], close:'서류는 한 폴더에 모아둘게요.' },
    escape: { plan:['테마·인원·시간·후기 기록','다음에 갈 후보 리스트','지난 테마는 클리어 표시'], close:'기록 쌓이면 취향 분석도 해드릴게요.' },
    benefit: { plan:['공고 요약 3줄로 정리','필요 서류 체크리스트','마감일 메모'], close:'신청 전에 한 번 훑어보시게 정리할게요.' },
    admin: { plan:['서류·계정 목록 한 표로','인증·갱신일 정리','마감 임박 표시'], close:'찾기 쉽게 폴더로 나눠둘게요.' }
  }
};

/* ---------------- storage ---------------- */
const store = {
  get(k, fallback) {
    try {
      const raw = localStorage.getItem(NS + k);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  },
  set(k, v) {
    try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { /* quota / private mode */ }
  }
};

const now = () => Date.now();
const uid = () => Math.random().toString(36).slice(2, 9) + now().toString(36).slice(-4);

function defaultChats() {
  const t = now();
  return {
    meeting: [{ id: uid(), type: 'msg', from: 'tickle', ts: t - 600000,
      text: '대회의실입니다. 여러 명이 같이 볼 안건은 여기서 정리해요.\n회의록은 노트가 “결정사항·담당·마감” 세 칸으로 남깁니다. 🏛️' }],
    command: [{ id: uid(), type: 'msg', from: 'tickle', ts: t - 300000,
      text: '대장님, 대장비서 티끌입니다. 비서 4명 모두 대기 중이에요.\n지시 주시면 “실행하겠습니다!”로 확인하고 담당 비서에게 나눠 붙이겠습니다. 🩵' }],
    lounge: [{ id: uid(), type: 'msg', from: 'pick', ts: t - 900000,
      text: '라운지에서는 편하게 물어보세요. 맛집·가격·후기 얘기는 제가 제일 좋아합니다. ☕' }]
  };
}

function defaultTasks() {
  const t = now();
  return [
    { id: uid(), title: '투투 어벤쳐 주말 빈자리 감시', sec: 'routine', status: '진행중', ts: t - 7200000 },
    { id: uid(), title: '스카이칩스 도보권 이사 후보 3곳 점검', sec: 'routine', status: '대기', ts: t - 5400000 },
    { id: uid(), title: '이번 주 ADC 논문 서베이 정리 (SNDR·ENOB·FOM 축)', sec: 'arc', status: '대기', ts: t - 3600000 },
    { id: uid(), title: '곱도리탕 레시피 노션에 정리', sec: 'note', status: '완료', ts: t - 86400000 }
  ];
}

const state = {
  tab: 'map',
  view: store.get('view', 'clay'),
  motion: store.get('motion', true),
  room: store.get('room', 'command'),
  sender: 'user',
  filter: '전체',
  chats: store.get('chats', null) || defaultChats(),
  tasks: store.get('tasks', null) || defaultTasks(),
  notes: store.get('notes', []),
  overrides: store.get('overrides', {}),
  api: Object.assign({ provider: 'openai', keys: { openai: '', gemini: '' }, model: { openai: 'gpt-4o-mini', gemini: 'gemini-2.0-flash' } }, store.get('api', {})),
  usage: Object.assign({ requests: 0, inTok: 0, outTok: 0, cost: 0 }, store.get('usage', {}))
};
state.api.keys = Object.assign({ openai: '', gemini: '' }, state.api.keys || {});
state.api.model = Object.assign({ openai: 'gpt-4o-mini', gemini: 'gemini-2.0-flash' }, state.api.model || {});

const save = {
  chats: () => store.set('chats', state.chats),
  tasks: () => store.set('tasks', state.tasks),
  notes: () => store.set('notes', state.notes),
  overrides: () => store.set('overrides', state.overrides),
  api: () => store.set('api', state.api),
  usage: () => store.set('usage', state.usage),
  ui: () => { store.set('view', state.view); store.set('motion', state.motion); store.set('room', state.room); }
};

/* ---------------- utils ---------------- */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  return el;
}
function hh(tag, props = {}, ...kids) {
  const el = h(tag, props);
  for (const kid of kids.flat(3)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function timeLabel(ts) {
  try {
    return new Date(ts).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  } catch (e) { return ''; }
}
function dayLabel(ts) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
function persona(id) {
  if (id === 'user') return { id: 'user', name: '오웬', role: '대장님', emoji: '👑', bg: '#FBEED2', prompt: '' };
  const base = DEFAULT_PERSONAS[id];
  const ov = state.overrides[id] || {};
  return {
    id,
    name: ov.name || base.name,
    role: ov.role || base.role,
    emoji: ov.emoji || base.emoji,
    bg: base.bg,
    prompt: ov.prompt || base.prompt
  };
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
function scrollBottom() {
  const sc = $('#scroll');
  requestAnimationFrame(() => { sc.scrollTop = sc.scrollHeight; });
}
function hasKey() {
  const p = state.api.provider;
  return !!(state.api.keys && state.api.keys[p]);
}
function anyKey() {
  return !!(state.api.keys.openai || state.api.keys.gemini);
}
function fmtNum(n) { return Number(n || 0).toLocaleString('ko-KR'); }

/* ---------------- tabs ---------------- */
function renderTabs() {
  const nav = $('#tabs');
  nav.innerHTML = '';
  TABS.forEach(t => {
    nav.append(hh('button', {
      class: 'tab' + (state.tab === t.id ? ' on' : ''),
      type: 'button',
      'aria-current': state.tab === t.id ? 'page' : null,
      onclick: () => goTab(t.id)
    }, hh('span', { class: 'ico', text: t.ico }), hh('span', { text: t.label })));
  });
}
function goTab(id) {
  state.tab = id;
  $$('.panel').forEach(p => { p.hidden = p.dataset.panel !== id; });
  renderTabs();
  if (id === 'room') { renderRoom(); scrollBottom(); }
  if (id === 'tasks') renderTasks();
  if (id === 'staff') renderStaff();
  if (id === 'ai') renderAI();
  if (id === 'memo') renderMemos();
  if (id === 'map') renderMap();
  $('#scroll').scrollTop = 0;
}

/* ---------------- map ---------------- */
function renderMap() {
  $$('#viewSeg .seg-btn').forEach(b => b.classList.toggle('on', b.dataset.view === state.view));
  $('#mapClay').hidden = state.view !== 'clay';
  $('#mapBasic').hidden = state.view !== 'basic';
  $('#mapClay').classList.toggle('moving', state.motion);
  const mb = $('#motionBtn');
  mb.textContent = state.motion ? '✨ 움직임 ON' : '✨ 움직임 OFF';
  mb.classList.toggle('on', state.motion);

  const online = 6;
  $('#peoplePill').textContent = `👥 ON ${online}명`;

  const wrap = $('#roomCards');
  wrap.innerHTML = '';
  Object.entries(ROOMS).forEach(([key, room]) => {
    const members = ['tickle', ...room.members.filter(m => m !== 'tickle')].slice(0, 3)
      .map(id => persona(id).emoji).join(' ');
    wrap.append(hh('button', { class: 'room-card', type: 'button', onclick: () => enterRoom(key) },
      hh('span', { class: 'room-ico', text: room.emoji }),
      hh('span', { class: 'room-meta' },
        hh('b', { text: room.name }),
        hh('span', { text: `${room.desc} · ON ${room.count}명` })
      ),
      hh('span', { class: 'room-go', text: '들어가기 →' })
    ));
  });
}
function enterRoom(key) {
  state.room = key;
  save.ui();
  goTab('room');
}

/* ---------------- meeting room ---------------- */
function renderRoom() {
  const pills = $('#roomPills');
  pills.innerHTML = '';
  Object.entries(ROOMS).forEach(([key, room]) => {
    pills.append(hh('button', {
      class: 'room-pill' + (state.room === key ? ' on' : ''), type: 'button',
      onclick: () => { state.room = key; save.ui(); renderRoom(); scrollBottom(); }
    }, `${room.emoji} ${room.name}`));
  });
  const room = ROOMS[state.room];
  $('#roomLive').textContent = `${room.emoji} ${room.name} · ON ${room.count}명`;

  renderChat();
  renderSenderChips();
  renderMentionChips();
  updateSendBtn();
}

function renderSenderChips() {
  const row = $('#senderChips');
  row.innerHTML = '';
  ['user', ...SEC_ORDER].forEach(id => {
    const p = persona(id);
    row.append(hh('button', {
      class: 'sender-chip' + (state.sender === id ? ' on' : ''), type: 'button',
      onclick: () => { state.sender = id; renderSenderChips(); }
    }, `${p.emoji} ${id === 'user' ? p.name + ' (대장님)' : p.name}`));
  });
}

function renderMentionChips() {
  const row = $('#mentionChips');
  row.innerHTML = '';
  const list = ['all', ...SEC_ORDER];
  list.forEach(id => {
    const label = id === 'all' ? '@all' : '@' + persona(id).name;
    row.append(hh('button', {
      class: 'mention-chip', type: 'button', onclick: () => insertMention(id)
    }, label));
  });
}

function insertMention(id) {
  const input = $('#msgInput');
  const label = id === 'all' ? '@all' : '@' + persona(id).name;
  const pos = (input.selectionStart === null || input.selectionStart === undefined) ? input.value.length : input.selectionStart;
  const before = input.value.slice(0, pos);
  const after = input.value.slice(pos);
  const glue = before && !/\s$/.test(before) ? ' ' : '';
  input.value = before + glue + label + ' ' + after;
  const caret = (before + glue + label + ' ').length;
  input.focus();
  input.setSelectionRange(caret, caret);
  autoGrow();
  updateSendBtn();
}

function renderChat() {
  const box = $('#chat');
  box.innerHTML = '';
  const msgs = state.chats[state.room] || [];
  if (!msgs.length) {
    box.append(hh('div', { class: 'empty' },
      hh('div', { text: `${ROOMS[state.room].emoji}` , style: 'font-size:26px;margin-bottom:6px' }),
      hh('div', { text: '아직 대화가 없어요. 아래에 지시를 남겨보세요.' })
    ));
    return;
  }
  msgs.forEach(m => box.append(messageNode(m)));
}

function messageNode(m) {
  if (m.type === 'sys') {
    const chip = hh('div', { class: 'sys-chip' }, hh('span', { text: m.text }));
    if (m.taskId) {
      chip.append(hh('button', {
        type: 'button', onclick: () => { goTab('tasks'); }
      }, '작업실 열기'));
    }
    return hh('div', { class: 'msg sys' }, chip);
  }
  const p = persona(m.from);
  const isMe = m.from === 'user';
  const row = hh('div', { class: 'msg' + (isMe ? ' me' : ''), dataset: { id: m.id } });
  row.append(hh('div', { class: 'avatar', text: p.emoji, style: `background:${p.bg}` }));
  const body = hh('div', { class: 'msg-body' });
  const head = hh('div', { class: 'msg-head' },
    hh('b', { text: isMe ? '오웬 (대장님)' : p.name }),
    hh('span', { class: 'role', text: p.role }),
    hh('span', { class: 'time', text: timeLabel(m.ts) })
  );
  const bubble = hh('div', { class: 'bubble', text: m.text });
  body.append(head, bubble);
  row.append(body);
  return row;
}

function addMsg(room, msg) {
  const m = Object.assign({ id: uid(), ts: now(), type: 'msg' }, msg);
  (state.chats[room] = state.chats[room] || []).push(m);
  save.chats();
  if (state.room === room && state.tab === 'room') {
    const box = $('#chat');
    const empty = $('.empty', box);
    if (empty) empty.remove();
    box.append(messageNode(m));
    scrollBottom();
  }
  return m;
}
function addSys(room, text, taskId) {
  return addMsg(room, { type: 'sys', text, taskId });
}

function typingNode(secId) {
  const p = persona(secId);
  const row = hh('div', { class: 'msg' },
    hh('div', { class: 'avatar', text: p.emoji, style: `background:${p.bg}` }),
    hh('div', { class: 'msg-body' },
      hh('div', { class: 'msg-head' }, hh('b', { text: p.name }), hh('span', { class: 'role', text: p.role })),
      hh('div', { class: 'bubble typing' }, hh('i'), hh('i'), hh('i'))
    )
  );
  $('#chat').append(row);
  scrollBottom();
  return row;
}

/* ---------------- chat engine ---------------- */
function classify(text) {
  const low = text.toLowerCase();
  for (const t of TOPICS) {
    if (t.words.some(w => low.includes(w))) return t;
  }
  return { key: 'general', label: '요청' };
}

function parseMentions(text) {
  const ids = new Set();
  const names = SEC_ORDER.map(id => [id, persona(id).name]);
  if (/@all\b/i.test(text) || /@전체/.test(text)) SEC_ORDER.forEach(id => ids.add(id));
  names.forEach(([id, name]) => {
    if (text.includes('@' + name)) ids.add(id);
  });
  if (!ids.size) {
    // lenient: bare name mention when the message clearly addresses one secretary
    names.forEach(([id, name]) => {
      if (text.includes(name)) ids.add(id);
    });
  }
  return Array.from(ids);
}

function resolveTargets(text, sender) {
  const mentioned = parseMentions(text).filter(id => id !== sender);
  if (mentioned.length) return { targets: mentioned, delegated: false };
  if (sender === 'user') {
    const topic = classify(text);
    const spec = DELEGATE[topic.key];
    return { targets: ['tickle'], delegated: !!spec, delegateTo: spec, topic };
  }
  // 티끌이 말한 경우: 해당 주제 담당 비서가 답한다
  if (sender === 'tickle') {
    const topic = classify(text);
    const spec = DELEGATE[topic.key];
    return { targets: [spec || 'arc'], delegated: false };
  }
  return { targets: ['tickle'], delegated: false };
}

function isGreeting(text) { return GREET_RE.test(text) && text.length < 30; }
function isStatus(text) { return STATUS_RE.test(text); }
function isQuestion(text) { return /\?|까\s*$|나요\s*$|가요\s*$/.test(text.trim()); }
function isRequest(text) { return REQUEST_RE.test(text) && !isQuestion(text); }

function cleanTitle(text) {
  let t = text.replace(/@[가-힣A-Za-z0-9_]+/g, ' ').replace(/\s+/g, ' ').trim();
  t = t.replace(/^(대장님|티끌아|아크야|픽아|루틴아|노트야)[, ]*/g, '');
  t = t.replace(/[.!?]+$/g, '').trim();
  if (t.length > 34) t = t.slice(0, 33).trim() + '…';
  return t;
}

function statusText(secId) {
  const t = state.tasks;
  const busy = t.filter(x => x.status === '진행중');
  const wait = t.filter(x => x.status === '대기');
  const done = t.filter(x => x.status === '완료');
  const mine = t.filter(x => x.sec === secId && x.status !== '완료');
  if (secId === 'tickle') {
    return `보고드립니다, 대장님. 🩵\n\n· 진행 중 ${busy.length}장 · 대기 ${wait.length}장 · 완료 ${done.length}장\n· 비서 5명 모두 연결되어 있어요\n· 다음 지시만 기다리고 있습니다`;
  }
  const p = persona(secId);
  if (!mine.length) return `${p.name}입니다. 지금 맡은 카드는 없고 대기 중이에요. 지시만 주시면 바로 붙겠습니다. ${p.emoji}`;
  return `${p.name}입니다. 제 앞에 ${mine.length}장 있어요.\n\n· ${mine.slice(0, 3).map(x => `${x.title} (${x.status})`).join('\n· ')}\n\n우선순위 바꾸실 게 있으면 말씀해 주세요. ${p.emoji}`;
}

function greetingText(secId) {
  const map = {
    tickle: '네, 대장님! 티끌입니다. 오늘도 지시만 주시면 바로 움직이겠습니다. 🩵',
    arc: '아크입니다, 대장님. 논문이든 코드든 준비돼 있습니다. 🔬',
    pick: '픽입니다! 오늘은 뭐 찾아드릴까요? 후기 1점 비율부터 봐드릴게요. 🛍️',
    routine: '루틴입니다, 대장님. 일정·예약·집 문제는 제게 맡기세요. 🗓️',
    note: '노트입니다. 기록할 게 있으면 언제든 불러주세요. ✍️'
  };
  return map[secId] || map.tickle;
}

function localReply(secId, text) {
  const p = persona(secId);
  if (isGreeting(text)) return { text: greetingText(secId), task: false };
  if (isStatus(text) && !isRequest(text)) return { text: statusText(secId), task: false };

  const topic = classify(text);
  const q = isQuestion(text);
  const ack = (q ? ACK_Q : ACK)[Math.floor(Math.random() * (q ? ACK_Q : ACK).length)];

  let plan, close;
  if (secId === 'tickle') {
    const spec = DELEGATE[topic.key];
    const specName = spec ? persona(spec).name : null;
    if (spec) {
      plan = [
        '범위와 마감 먼저 확인',
        `실무는 @${specName}에게 붙이고, 나머지 비서는 뒷받침`,
        '결과는 이 방에 3줄 요약으로 보고'
      ];
      close = '중간에 막히는 부분 생기면 바로 올려드릴게요. 🩵';
    } else if (topic.key === 'admin') {
      plan = ['서류·계정 상태부터 확인', '필요한 인증·결제 절차 정리', '마감 있는 것부터 처리 후 보고'];
      close = '돈이나 계정이 걸린 건 하나씩 확인받고 진행하겠습니다. 🩵';
    } else {
      plan = PLAYBOOKS.tickle.general.plan;
      close = PLAYBOOKS.tickle.general.close;
    }
  } else {
    const book = PLAYBOOKS[secId] || {};
    const entry = book[topic.key] || book.general;
    plan = entry.plan; close = entry.close;
  }

  const intro = q
    ? `${topic.label} 건, 먼저 확인해 보겠습니다.`
    : `${topic.label} 건, 제가 맡겠습니다.`;

  const body = `${ack}\n\n${intro}\n${plan.map(x => '· ' + x).join('\n')}\n\n${close}`;
  return { text: body, task: isRequest(text), topic };
}

/* ---------------- API mode ---------------- */
function systemPromptFor(secId) {
  const p = persona(secId);
  const room = ROOMS[state.room];
  const cards = state.tasks.filter(t => t.status !== '완료').slice(0, 5)
    .map(t => `${t.title}(${persona(t.sec).name}/${t.status})`).join(', ') || '없음';
  return `${p.prompt}

[지금 상황]
- 장소: 오웬 비서실 ${room.name}
- 사용자: 고범준 (호칭 '대장님')
- 작업실 카드: ${cards}

항상 한국어로 답한다. 5문장 이내, 불릿은 최대 3개. 모르는 것은 확인하겠다고 말하고 추측을 사실처럼 말하지 않는다.`;
}

function apiHistory(limit = 8) {
  const msgs = (state.chats[state.room] || []).filter(m => m.type === 'msg');
  return msgs.slice(-limit - 1, -1).map(m => ({
    role: m.from === 'user' ? 'user' : 'assistant',
    content: (m.from === 'user' ? '' : `[${persona(m.from).name}] `) + m.text
  }));
}

async function callOpenAI(secId, text) {
  const key = state.api.keys.openai;
  const model = state.api.model.openai;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: systemPromptFor(secId) }, ...apiHistory(), { role: 'user', content: text }],
      temperature: 0.8,
      max_tokens: 450
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data.error && data.error.message) || `HTTP ${res.status}`);
  const out = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content || '').trim();
  if (!out) throw new Error('빈 응답');
  const u = data.usage || {};
  return { text: out, inTok: u.prompt_tokens || 0, outTok: u.completion_tokens || 0, model };
}

async function callGemini(secId, text) {
  const key = state.api.keys.gemini;
  const model = state.api.model.gemini;
  const hist = apiHistory();
  const contents = hist.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  contents.push({ role: 'user', parts: [{ text }] });
  // Gemini는 user/model 교대를 요구한다: 연속 같은 역할은 합치고, 맨 앞 model은 버린다
  const merged = [];
  for (const c of contents) {
    const last = merged[merged.length - 1];
    if (last && last.role === c.role) last.parts[0].text += '\n\n' + c.parts[0].text;
    else merged.push(c);
  }
  while (merged.length && merged[0].role === 'model') merged.shift();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPromptFor(secId) }] },
      contents: merged,
      generationConfig: { temperature: 0.8, maxOutputTokens: 500 }
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data.error && data.error.message) || `HTTP ${res.status}`);
  const cand = data.candidates && data.candidates[0];
  const out = (cand && cand.content && cand.content.parts || []).map(p => p.text || '').join('').trim();
  if (!out) throw new Error('빈 응답');
  const u = data.usageMetadata || {};
  return { text: out, inTok: u.promptTokenCount || 0, outTok: u.candidatesTokenCount || 0, model };
}

function addUsage(model, inTok, outTok) {
  const pr = PRICING[model] || { in: 0.15, out: 0.6 };
  const cost = (inTok / 1e6) * pr.in + (outTok / 1e6) * pr.out;
  state.usage.requests += 1;
  state.usage.inTok += inTok;
  state.usage.outTok += outTok;
  state.usage.cost += cost;
  save.usage();
  renderAIStats();
}

async function apiReply(secId, text) {
  const fn = state.api.provider === 'gemini' ? callGemini : callOpenAI;
  const r = await fn(secId, text);
  addUsage(r.model, r.inTok, r.outTok);
  updateConnPill();
  return r.text;
}

/* ---------------- send ---------------- */
let sending = false;

async function sendMessage() {
  const input = $('#msgInput');
  const text = input.value.trim();
  if (!text || sending) return;

  const room = state.room;
  addMsg(room, { from: state.sender, text });
  input.value = '';
  autoGrow();
  updateSendBtn();

  const { targets, delegated, delegateTo } = resolveTargets(text, state.sender);
  const useApi = hasKey();
  sending = true;

  let createdTaskId = null;
  try {
    for (const secId of targets) {
      const typing = typingNode(secId);
      let replyText;
      if (useApi) {
        try {
          replyText = await apiReply(secId, text);
        } catch (err) {
          typing.remove();
          addSys(room, `⚠️ API 오류 (${String(err.message || err).slice(0, 80)}) — 로컬 모드로 답변했어요`);
          replyText = localReply(secId, text).text;
        }
      } else {
        await sleep(500 + Math.random() * 550);
        replyText = localReply(secId, text).text;
      }
      typing.remove();
      addMsg(room, { from: secId, text: replyText });

      if (secId === 'tickle' && delegated && delegateTo) {
        await sleep(280);
        addSys(room, `🩵 티끌 → ${persona(delegateTo).emoji} ${persona(delegateTo).name} 업무 배정`);
        const t2 = typingNode(delegateTo);
        await sleep(600 + Math.random() * 500);
        let r2;
        if (useApi) {
          try { r2 = await apiReply(delegateTo, text); }
          catch (e) { r2 = localReply(delegateTo, text).text; }
        } else {
          r2 = localReply(delegateTo, text).text;
        }
        t2.remove();
        addMsg(room, { from: delegateTo, text: r2 });
      }

      if (!createdTaskId && state.sender === 'user' && isRequest(text)) {
        const title = cleanTitle(text);
        if (title) {
          const ownerTopic = classify(text);
          const owner = (secId === 'tickle' && DELEGATE[ownerTopic.key]) ? DELEGATE[ownerTopic.key] : secId;
          const task = { id: uid(), title, sec: owner, status: '대기', ts: now(), fromChat: true };
          state.tasks.unshift(task);
          save.tasks();
          createdTaskId = task.id;
          await sleep(180);
          addSys(room, `📋 작업실에 카드가 추가됐어요 · ${persona(owner).emoji} ${persona(owner).name}`, task.id);
          toast('📋 작업실에 카드가 추가됐어요');
        }
      }
    }
  } finally {
    sending = false;
    updateSendBtn();
  }
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function autoGrow() {
  const t = $('#msgInput');
  t.style.height = 'auto';
  t.style.height = Math.min(t.scrollHeight, 110) + 'px';
}
function updateSendBtn() {
  const btn = $('#sendBtn');
  const empty = !$('#msgInput').value.trim();
  btn.disabled = empty || sending;
}

/* ---------------- tasks ---------------- */
function renderTasks() {
  const filters = ['전체', '대기', '진행중', '완료'];
  const row = $('#taskFilters');
  row.innerHTML = '';
  filters.forEach(f => {
    const n = f === '전체' ? state.tasks.length : state.tasks.filter(t => t.status === f).length;
    row.append(hh('button', {
      class: 'filter-chip' + (state.filter === f ? ' on' : ''), type: 'button',
      onclick: () => { state.filter = f; renderTasks(); }
    }, f, hh('span', { text: String(n) })));
  });

  const list = $('#taskList');
  list.innerHTML = '';
  const items = state.tasks.filter(t => state.filter === '전체' || t.status === state.filter);
  $('#taskCount').textContent = `${state.tasks.filter(t => t.status !== '완료').length}장 남음`;

  if (!items.length) {
    list.append(hh('div', { class: 'empty' }, hh('div', { text: '🗂️' , style:'font-size:22px;margin-bottom:4px' }), hh('div', { text: '이 상태의 작업이 없어요.' })));
    return;
  }

  items.forEach(t => {
    const p = persona(t.sec);
    const task = hh('div', { class: 'task', dataset: { status: t.status, id: t.id } });
    task.append(hh('button', {
      class: 'task-check', type: 'button', 'aria-label': '완료 토글',
      onclick: () => toggleDone(t.id)
    }, t.status === '완료' ? '✓' : ''));
    const main = hh('div', { class: 'task-main' },
      hh('div', { class: 'task-title', text: t.title }),
      hh('div', { class: 'task-meta' },
        hh('span', { class: 'tag sec', text: `${p.emoji} ${p.name}` }),
        hh('span', { class: 'tag time', text: dayLabel(t.ts) }),
        hh('button', {
          class: 'status-btn', type: 'button', dataset: { s: t.status },
          onclick: () => cycleStatus(t.id)
        }, t.status)
      )
    );
    const del = hh('button', { class: 'task-del', type: 'button', 'aria-label': '삭제', onclick: () => deleteTask(t.id) }, '×');
    task.append(main, del);
    list.append(task);
  });
}
function toggleDone(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.status = t.status === '완료' ? '대기' : '완료';
  save.tasks(); renderTasks(); renderStaff(); renderMap();
  toast(t.status === '완료' ? '✅ 완료로 옮겼어요' : '↩️ 대기로 되돌렸어요');
}
function cycleStatus(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.status = t.status === '대기' ? '진행중' : t.status === '진행중' ? '완료' : '대기';
  save.tasks(); renderTasks(); renderStaff();
}
function deleteTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  if (!confirm(`"${t.title}" 카드를 지울까요?`)) return;
  state.tasks = state.tasks.filter(x => x.id !== id);
  save.tasks(); renderTasks(); renderStaff();
  toast('카드를 지웠어요');
}

/* ---------------- staff ---------------- */
const editingStaff = new Set();

function renderStaff() {
  const list = $('#staffList');
  list.innerHTML = '';
  $('#staffCount').textContent = `${SEC_ORDER.length}명`;
  SEC_ORDER.forEach(id => {
    const p = persona(id);
    const mine = state.tasks.filter(t => t.sec === id);
    const busy = mine.some(t => t.status === '진행중');
    const done = mine.filter(t => t.status === '완료').length;
    const ov = state.overrides[id] || {};
    const editing = editingStaff.has(id);

    const card = hh('div', { class: 'staff' });
    card.append(hh('div', { class: 'staff-head' },
      hh('div', { class: 'staff-avatar', text: p.emoji, style: `background:${p.bg}` }),
      hh('div', { class: 'staff-id' }, hh('b', { text: p.name }), hh('span', { text: id === 'tickle' ? `${p.role} · 지휘 총괄` : p.role })),
      hh('button', { class: 'staff-edit', type: 'button', onclick: () => toggleStaffEdit(id) }, editing ? '닫기' : '수정')
    ));
    card.append(hh('div', { class: 'staff-stats' },
      hh('span', { class: 'state-badge ' + (busy ? 'busy' : 'idle') }, hh('i', { class: 'dot ' + (busy ? '' : 'dot-green'), style: busy ? 'background:#D08A3C' : '' }), busy ? '작업 중' : '대기 중'),
      hh('span', { class: 'done-badge', text: `완료 ${done}건` }),
      hh('span', { class: 'done-badge', text: `맡은 카드 ${mine.filter(t => t.status !== '완료').length}장` })
    ));

    if (editing) {
      const form = hh('div', { class: 'staff-form' });
      const nameIn = hh('input', { type: 'text', value: p.name, maxlength: '12' });
      const roleIn = hh('input', { type: 'text', value: p.role, maxlength: '20' });
      const promptIn = hh('textarea', { rows: '5' });
      promptIn.value = p.prompt;
      form.append(
        hh('label', {}, '이름', nameIn),
        hh('label', {}, '역할', roleIn),
        hh('label', {}, '시스템 프롬프트 (AI 모드에서 쓰여요)', promptIn),
        hh('div', { class: 'row' },
          hh('button', { class: 'ghost sm', type: 'button', onclick: () => resetStaff(id) }, '기본값'),
          hh('button', { class: 'primary sm', type: 'button', onclick: () => saveStaff(id, nameIn.value, roleIn.value, promptIn.value) }, '저장')
        )
      );
      card.append(form);
    }
    list.append(card);
  });
}
function toggleStaffEdit(id) {
  if (editingStaff.has(id)) editingStaff.delete(id); else editingStaff.add(id);
  renderStaff();
}
function saveStaff(id, name, role, prompt) {
  const ov = Object.assign({}, state.overrides[id]);
  delete ov._editing;
  if (name.trim()) ov.name = name.trim(); else delete ov.name;
  if (role.trim()) ov.role = role.trim(); else delete ov.role;
  if (prompt.trim()) ov.prompt = prompt.trim(); else delete ov.prompt;
  if (Object.keys(ov).length) state.overrides[id] = ov; else delete state.overrides[id];
  editingStaff.delete(id);
  save.overrides();
  renderStaff(); renderChat(); renderMentionChips(); renderSenderChips();
  toast('비서 설정을 저장했어요');
}
function resetStaff(id) {
  delete state.overrides[id];
  editingStaff.delete(id);
  save.overrides();
  renderStaff(); renderChat(); renderMentionChips(); renderSenderChips();
  toast('기본값으로 되돌렸어요');
}

/* ---------------- AI tab ---------------- */
function renderAI() {
  const provider = state.api.provider;
  $('#providerSel').value = provider;
  const models = MODELS[provider] || [];
  const sel = $('#modelSel');
  sel.innerHTML = '';
  models.forEach(m => {
    const o = document.createElement('option');
    o.value = m;
    o.textContent = `${PRICING[m] ? PRICING[m].label : m} · 입력 $${PRICING[m] ? PRICING[m].in : '-'}/1M`;
    sel.append(o);
  });
  sel.value = state.api.model[provider] || models[0];
  $('#keyInput').value = state.api.keys[provider] || '';
  $('#keyInput').placeholder = provider === 'openai' ? 'sk-...' : 'AIza...';

  const connected = !!state.api.keys[provider];
  const st = $('#keyState');
  st.textContent = connected
    ? `✅ ${provider === 'openai' ? 'OpenAI' : 'Gemini'} 키가 저장돼 있어요. 회의실 답변이 실제 모델로 나갑니다.`
    : '아직 키가 없어요. 지금은 로컬 시뮬레이션 모드로 동작합니다.';
  st.classList.toggle('ok', connected);
  $('#modeBadge').textContent = anyKey() ? (connected ? 'AI 연결' : '키 저장됨') : '로컬 모드';
  renderAIStats();
  updateConnPill();
}
function renderAIStats() {
  $('#statReq').textContent = fmtNum(state.usage.requests);
  $('#statIn').textContent = fmtNum(state.usage.inTok);
  $('#statOut').textContent = fmtNum(state.usage.outTok);
  const cost = state.usage.cost || 0;
  $('#statCost').textContent = '$' + cost.toFixed(4);
  $('#costNote').textContent = cost > 0
    ? `약 ${fmtNum(Math.round(cost * USD_KRW))}원 · 1달러 ≈ ${fmtNum(USD_KRW)}원 기준`
    : `원화 환산은 1달러 ≈ ${fmtNum(USD_KRW)}원 기준이에요.`;
  const note = $('#modeNote');
  if (anyKey()) {
    note.innerHTML = `<b>AI 연결 모드</b>예요. 지목한 비서가 실제 모델로 답합니다. 응답이 길어질 수 있고, 요청마다 위 사용량이 올라가요. 키를 지우면 로컬 모드로 돌아갑니다.`;
  } else {
    note.innerHTML = `키가 없어서 <b>로컬 시뮬레이션 모드</b>로 돌아가요. 지목한 비서가 성격에 맞게 답하고, 요청이면 작업 카드까지 자동으로 만들어요. 인터넷·키 없이도 그대로 쓸 수 있습니다.`;
  }
}
function updateConnPill() {
  const has = hasKey();
  $('#connText').textContent = has ? 'AI 연결됨' : '실시간 연결';
  $('#connPill').classList.toggle('on', has);
}

/* ---------------- memos ---------------- */
function renderMemos() {
  const list = $('#memoList');
  list.innerHTML = '';
  $('#memoCount').textContent = `${state.notes.length}개`;
  if (!state.notes.length) {
    list.append(hh('div', { class: 'empty' },
      hh('div', { text: '📝', style: 'font-size:22px;margin-bottom:4px' }),
      hh('div', { text: '아직 메모가 없어요.\n회의 요점이나 다음에 할 일을 남겨두세요.' })));
    return;
  }
  state.notes.forEach(n => {
    const card = hh('div', { class: 'memo' });
    card.append(hh('div', { class: 'memo-head' },
      hh('b', { text: n.title || '제목 없는 메모' }),
      hh('time', { text: timeLabel(n.ts) })
    ));
    card.append(hh('p', { text: n.body }));
    card.append(hh('div', { class: 'memo-actions' },
      hh('button', { class: 'share', type: 'button', onclick: () => shareMemo(n.id) }, '💬 회의실로 공유'),
      hh('button', { type: 'button', onclick: () => copyMemo(n.id) }, '복사'),
      hh('button', { class: 'del', type: 'button', onclick: () => deleteMemo(n.id) }, '삭제')
    ));
    list.append(card);
  });
}
function shareMemo(id) {
  const n = state.notes.find(x => x.id === id);
  if (!n) return;
  const text = `📝 메모 · ${n.title || '제목 없음'}\n${n.body}`;
  addMsg(state.room, { from: 'user', text });
  toast('회의실에 공유했어요');
  goTab('room');
}
async function copyMemo(id) {
  const n = state.notes.find(x => x.id === id);
  if (!n) return;
  const text = `${n.title || '메모'}\n${n.body}`;
  try {
    await navigator.clipboard.writeText(text);
    toast('복사했어요');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.append(ta); ta.select();
    try { document.execCommand('copy'); toast('복사했어요'); } catch (e2) { toast('복사가 안 됐어요'); }
    ta.remove();
  }
}
function deleteMemo(id) {
  const n = state.notes.find(x => x.id === id);
  if (!n) return;
  if (!confirm('이 메모를 지울까요?')) return;
  state.notes = state.notes.filter(x => x.id !== id);
  save.notes(); renderMemos();
  toast('메모를 지웠어요');
}

/* ---------------- init & events ---------------- */
function init() {
  renderTabs();
  goTab(state.tab);

  // map
  $('#viewSeg').addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn');
    if (!b) return;
    state.view = b.dataset.view; save.ui(); renderMap();
  });
  $('#motionBtn').addEventListener('click', () => {
    state.motion = !state.motion; save.ui(); renderMap();
  });
  $$('.room-badge, .basic-room').forEach(b => {
    b.addEventListener('click', () => enterRoom(b.dataset.room));
  });

  // room
  $('#sendBtn').addEventListener('click', sendMessage);
  $('#msgInput').addEventListener('input', () => { autoGrow(); updateSendBtn(); });
  $('#msgInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendMessage();
    }
  });
  $('#clearChat').addEventListener('click', () => {
    if (!(state.chats[state.room] || []).length) return;
    if (!confirm(`${ROOMS[state.room].name} 대화를 모두 지울까요?`)) return;
    state.chats[state.room] = [];
    save.chats(); renderChat();
    toast('대화를 지웠어요');
  });

  // tasks
  $('#taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('#taskTitle').value.trim();
    if (!title) return;
    state.tasks.unshift({ id: uid(), title, sec: $('#taskAssignee').value, status: '대기', ts: now() });
    $('#taskTitle').value = '';
    save.tasks(); renderTasks(); renderStaff();
    toast('카드를 추가했어요');
  });
  const assignee = $('#taskAssignee');
  SEC_ORDER.forEach(id => {
    const p = persona(id);
    const o = document.createElement('option');
    o.value = id; o.textContent = `${p.emoji} ${p.name} · ${p.role}`;
    assignee.append(o);
  });

  // AI
  $('#providerSel').addEventListener('change', (e) => {
    state.api.provider = e.target.value;
    save.api(); renderAI();
  });
  $('#saveKey').addEventListener('click', () => {
    const provider = state.api.provider;
    const val = $('#keyInput').value.trim();
    if (!val) { toast('키를 입력해 주세요'); return; }
    state.api.keys[provider] = val;
    state.api.model[provider] = $('#modelSel').value;
    save.api(); renderAI(); updateConnPill();
    toast('키를 저장했어요 · 이 브라우저에만 보관됩니다');
  });
  $('#clearKey').addEventListener('click', () => {
    const provider = state.api.provider;
    state.api.keys[provider] = '';
    if (provider === 'openai') state.api.provider = 'openai';
    save.api(); renderAI(); updateConnPill();
    toast('키를 삭제했어요');
  });
  $('#modelSel').addEventListener('change', (e) => {
    state.api.model[state.api.provider] = e.target.value;
    save.api();
  });
  $('#resetUsage').addEventListener('click', () => {
    state.usage = { requests: 0, inTok: 0, outTok: 0, cost: 0 };
    save.usage(); renderAIStats();
    toast('사용량을 초기화했어요');
  });
  $('#connPill').addEventListener('click', () => goTab('ai'));

  // memos
  $('#memoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const body = $('#memoBody').value.trim();
    if (!body) { toast('내용을 적어주세요'); return; }
    state.notes.unshift({ id: uid(), title: $('#memoTitle').value.trim(), body, ts: now() });
    $('#memoTitle').value = ''; $('#memoBody').value = '';
    save.notes(); renderMemos();
    toast('메모를 저장했어요');
  });

  updateConnPill();
  renderMap();
}

document.addEventListener('DOMContentLoaded', init);
})();
