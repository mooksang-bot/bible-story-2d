const prayers = {
  morning: {
    label: '아침',
    opensAt: 6,
    opensLabel: '오전 6시',
    scene: '떨기나무 앞에서',
    verse: '출애굽기 3:4',
    story: '하나님은 광야에서 모세의 이름을 부르셨어요.',
  },
  midday: {
    label: '점심',
    opensAt: 12,
    opensLabel: '낮 12시',
    scene: '홍해를 건너며',
    verse: '출애굽기 14:21–22',
    story: '막혀 있던 바다 한가운데로 마른 길이 열렸어요.',
    prayer: '하나님, 한낮에 잠시 멈추어 주님을 바라봅니다.\n길이 보이지 않는 청년에게 한 걸음 내디딜 믿음을, 지친 청년에게 다시 힘을 주세요. 제가 그 곁에서 함께 기도하게 해 주세요. 아멘.',
  },
  evening: {
    label: '저녁',
    opensAt: 18,
    opensLabel: '오후 6시',
    scene: '불빛 아래 머무는 밤',
    verse: '출애굽기 40:38',
    story: '광야의 밤에도 성막 위에 불빛이 머물렀어요.',
    prayer: '하나님, 오늘의 감사와 걱정을 주님께 맡깁니다.\n함께 기도한 청년들이 평안히 쉬게 하시고, 아직 말하지 못한 마음까지 보살펴 주세요. 내일도 서로를 기억하며 사랑하게 해 주세요. 아멘.',
  },
};

const byId = id => document.getElementById(id);
const storageKey = 'my-prayer-notebook:v1';
const appVersion = document.querySelector('meta[name="app-version"]').content;
const periodNames = Object.keys(prayers);
const timeZone = 'Asia/Seoul';
const dateFormat = new Intl.DateTimeFormat('ko-KR', { timeZone, month: 'long', day: 'numeric', weekday: 'long' });
const clockFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
});
const periodButtons = [...document.querySelectorAll('[data-period]')];
const pageLinks = [...document.querySelectorAll('[data-page]')];
const dialog = byId('person-dialog');
const form = byId('person-form');
const nameDialog = byId('name-dialog');
const meditationDialog = byId('meditation-dialog');
const SHEET_ID = '1JJuTngYpBpRnZPHRvd0N6DfXTdRnMj_z0gaXOhOIEZI';
const SHEET_EDIT_URL = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit';
const sheetURL = name => 'https://docs.google.com/spreadsheets/d/' + SHEET_ID +
  '/gviz/tq?tqx=out:csv&sheet=' + encodeURIComponent(name) + '&t=' + Date.now();
const sharedDb = window.createSharedDb?.('prayer-notebook');
let addedDocs = new Map(); // 사람(personKey) → 앱에서 추가한 기도제목 문서 id들
const sheetCacheKey = 'my-prayer-notebook:sheet';
const periodByLabel = { '아침': 'morning', '점심': 'midday', '정오': 'midday', '저녁': 'evening' };
let state = readState() ?? emptyState();
let period;
let lockedPeriod;
let historyWeekOffset = 0;
let page;
let visibleDate;
let visibleHour;
let prayerHeading;
let visiblePerson;
let editingId;
let audioContext;
let memoryOnly = false;
let checkingVersion = false;
let sharedMeditation;
let meditationUnavailable = false;
let readingMeditation = false;
let meditationRevision = 0;
let masterMode = false;
try {
  const params = new URLSearchParams(location.search);
  if (params.has('guest')) localStorage.removeItem('my-prayer-notebook:master');
  masterMode = localStorage.getItem('my-prayer-notebook:master') === '1';
} catch {}

function emptyState() {
  return { people: [], days: {}, completions: {}, name: '', sound: true, importedBatches: [] };
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || !Array.isArray(saved.people) || !saved.days || typeof saved.days !== 'object') return null;
    return {
      people: saved.people, days: saved.days, sound: saved.sound !== false,
      name: typeof saved.name === 'string' ? saved.name : '',
      completions: saved.completions ?? Object.fromEntries(Object.entries(saved.days).map(([date, checks]) => [
        date, periodNames.filter(key => allChecked(saved.people, new Set(checks?.[key]))),
      ])),
      importedBatches: Array.isArray(saved.importedBatches) ? saved.importedBatches : [],
      verses: saved.verses && typeof saved.verses === 'object' ? saved.verses : {},
    };
  } catch {
    return null;
  }
}

function update(change) {
  const latest = memoryOnly ? null : readState();
  if (latest) state = latest;
  change(state);
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    memoryOnly = false;
    byId('notice').hidden = true;
  } catch {
    memoryOnly = true;
    const notice = byId('notice');
    notice.textContent = '브라우저에 저장할 수 없어 이 화면을 열어 둔 동안만 변경 내용이 유지됩니다.';
    notice.hidden = false;
  }
  render();
}

function personId() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
    byte.toString(16).padStart(2, '0')
  ).join('');
}

function registerPrayerEntries(batch) {
  if (!batch || state.importedBatches.includes(batch.id)) return render();
  const normalized = value => value.normalize('NFC').replace(/\s+/g, '');
  const topicKey = value => normalized(value).replace(/[.!。]+$/, '');
  update(data => {
    if (data.importedBatches.includes(batch.id)) return;
    const byName = new Map(data.people.map(person => [normalized(person.name), person]));
    for (const entry of batch.entries) {
      const person = byName.get(normalized(entry.name));
      if (!person) {
        data.people.push({ id: personId(), ...entry, topics: [...entry.topics] });
        continue;
      }
      const topics = new Set(person.topics.map(topicKey));
      person.day ??= entry.day;
      person.topics.push(...entry.topics.filter(topic => !topics.has(topicKey(topic))));
    }
    data.importedBatches.push(batch.id);
  });
}

function notebookClock(now = new Date()) {
  const parts = Object.fromEntries(clockFormat.formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: parts.year + '-' + parts.month + '-' + parts.day, hour: Number(parts.hour) };
}

function renderPrayerHeading(hour) {
  const title = hour >= prayers.evening.opensAt ? '저녁 기도'
    : hour >= prayers.midday.opensAt ? '정오 기도' : '아침 기도';
  if (title === prayerHeading) return;
  prayerHeading = title;
  byId('prayer-heading-label').textContent = title;
  byId('prayer-heading-link').setAttribute('aria-label', title + ' · 청년 기도제목 보기');
  byId('prayer-nav-label').textContent = title;
}

function allChecked(people, checks) {
  return people.length > 0 && people.every(person => checks.has(person.id));
}

function checkedFor(data, date, prayerPeriod = period) {
  return data.days[date]?.[prayerPeriod] ?? [];
}

function writeChecks(data, date, checks) {
  data.days[date] ??= {};
  data.days[date][period] = checks;
}

function recordCompletion(data, date, key) {
  data.completions[date] ??= [];
  if (!data.completions[date].includes(key)) data.completions[date].push(key);
  // 그 시간에 기도한 말씀을 함께 남긴다(다니엘의 기도 제목 기록용).
  const verse = dailyVerse(key, date);
  if (verse) ((data.verses ??= {})[date] ??= {})[key] ??= { reference: verse.reference, text: verse.text };
}

function playDrop(celebrate = false) {
  if (!state.sound) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audioContext ??= new Audio();
    if (audioContext.state !== 'running') void audioContext.resume().catch(() => {});
    const start = audioContext.currentTime;
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.16, start + 0.024);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.30);
    gain.connect(audioContext.destination);
    for (const [low, high, delay] of [[445, 830, 0], [260, 470, 0.015]]) {
      const note = audioContext.createOscillator();
      note.type = 'sine';
      note.frequency.setValueAtTime(low, start + delay);
      note.frequency.exponentialRampToValueAtTime(high, start + delay + 0.078);
      note.connect(gain);
      note.start(start + delay);
      note.stop(start + 0.32);
    }
    if (celebrate) playCelebration(start + 0.24);
  } catch {
    // The notebook remains usable on devices without Web Audio.
  }
}

function playCelebration(start) {
  const melody = [
    [523.25, 0, 0.21],
    [659.25, 0.12, 0.21],
    [783.99, 0.24, 0.24],
    [1046.50, 0.39, 0.55],
    [659.25, 0.39, 0.43],
  ];
  for (const [pitch, offset, duration] of melody) {
    const begin = start + offset;
    const end = begin + duration;
    const note = audioContext.createOscillator();
    const gain = audioContext.createGain();
    note.type = 'triangle';
    note.frequency.setValueAtTime(pitch, begin);
    gain.gain.setValueAtTime(0.001, begin);
    gain.gain.exponentialRampToValueAtTime(0.13, begin + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    note.connect(gain);
    gain.connect(audioContext.destination);
    note.start(begin);
    note.stop(end);
    note.onended = () => gain.disconnect();
  }
}

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function topicList(topics) {
  const list = element('ul', '', 'topics');
  list.append(...topics.map(topic => element('li', topic)));
  return list;
}

function renderHistory(date) {
  const monday = new Date(date + 'T00:00:00Z');
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7 + 7 * historyWeekOffset);
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setUTCDate(day.getUTCDate() + index);
    return day.toISOString().slice(0, 10);
  });
  const dotted = day => day.replaceAll('-', '.');
  byId('history-week').textContent = dotted(week[0]) + ' – ' + dotted(week[6]);
  byId('next-week').disabled = historyWeekOffset === 0;
  const rows = week.filter(day => state.completions[day]?.length).map(day => {
    const row = element('li');
    row.append(element('span', dotted(day) + ' 하루 세 번 기도', 'history-entry'));
    for (const key of periodNames.filter(key => state.completions[day].includes(key))) {
      const verse = state.verses?.[day]?.[key];
      const line = element('div', '', 'history-verse');
      line.append(element('b', prayers[key].label));
      if (verse) line.append(element('span', ' ' + verse.reference + ' — ' + verse.text));
      row.append(line);
    }
    return row;
  });
  byId('history-list').replaceChildren(...rows);
  byId('history-empty').hidden = rows.length > 0;
}

// 오늘 날짜·시간대(아침·점심·저녁)에 맞는 기도 말씀. 날마다 세 구절씩 차례로 바뀐다.
function dailyVerse(key, date = notebookClock().date) {
  // 구글 시트 묵상말씀 칸에 적은 말씀이 있으면 그것이 먼저, 비어 있으면 매일 바뀌는 말씀.
  if (sharedMeditation?.[key]?.text) return sharedMeditation[key];
  // 아침·점심·저녁마다 31개, 그 달의 날짜(1~31일)에 맞춰 바뀐다.
  const list = window.DAILY_VERSES?.[key];
  if (!list?.length) return undefined;
  const [reference, text] = list[(Number(date.slice(8, 10)) - 1) % list.length];
  return { reference, text };
}

function renderReading(key) {
  if (!key) return;
  const morning = key === 'morning';
  const shared = dailyVerse(key, visibleDate);
  byId('reading-title').textContent = prayers[key].label + ' 묵상 말씀';
  const reference = byId('meditation-reference');
  reference.textContent = shared?.reference ?? '';
  reference.hidden = !reference.textContent;
  const message = shared?.text ?? (!morning ? prayers[key].prayer
    : meditationUnavailable ? '말씀을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'
    : sharedMeditation === undefined ? '묵상 말씀을 불러오는 중이에요.' : '오늘의 묵상 말씀이 곧 올라와요.');
  const reading = byId('prayer-text');
  if (reading.dataset.message === message) return;
  reading.dataset.message = message;
  reading.replaceChildren(...message.split(/\r?\n/).filter(paragraph => paragraph.trim()).map(paragraph =>
    element('p', shared ? paragraph : paragraph.replace(' 아멘.', '\u00a0아멘.'))
  ));
}

function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

async function readSheet(name) {
  const response = await fetch(sheetURL(name), { cache: 'no-store' });
  if (!response.ok) throw new Error();
  const text = await response.text();
  if (text.trimStart().startsWith('<')) throw new Error();
  return parseCSV(text).slice(1);
}

// 공유 저장소 경로에는 ':' 를 못 쓴다(bad_path) → 'n:이름' 을 'n_이름' 으로
const docKey = id => String(id).replace(/^n:/, 'n_');
function personKey(name) { return 'n:' + name.normalize('NFC').replace(/\s+/g, ''); }

function applySheet(sheet) {
  sharedMeditation = sheet.meditation;
  meditationUnavailable = false;
  const people = sheet.people;
  update(data => {
    const remap = new Map();
    for (const person of data.people) {
      const id = personKey(person.name);
      if (person.id !== id) remap.set(person.id, id);
    }
    if (remap.size) {
      for (const day of Object.values(data.days)) {
        for (const key of Object.keys(day ?? {})) {
          if (Array.isArray(day[key])) day[key] = [...new Set(day[key].map(id => remap.get(id) ?? id))];
        }
      }
    }
    data.people = people;
  });
}

async function refreshMeditation() {
  if (readingMeditation || document.hidden) return;
  readingMeditation = true;
  try {
    const [topicRows, meditationRows, added, edits] = await Promise.all([readSheet('기도제목'), readSheet('묵상말씀'),
      sharedDb ? sharedDb.collection('topics').get().then(s => s.docs.map(d => ({ ...d.data(), docId: d.id }))).catch(() => []) : [],
      sharedDb ? sharedDb.collection('edits').get().then(s => s.docs.map(d => ({ ...d.data(), docId: d.id }))).catch(() => []) : []]);
    // 앱에서 마스터가 추가한 기도제목(공유 저장소)도 시트 줄처럼 합친다.
    addedDocs = new Map();
    for (const entry of added) {
      topicRows.push([entry.name ?? '', entry.day ?? '', entry.topic ?? '']);
      const id = personKey((entry.name ?? '').trim());
      addedDocs.set(id, [...(addedDocs.get(id) ?? []), entry.docId]);
    }
    const byName = new Map();
    for (const [name = '', day = '', topic = ''] of topicRows) {
      const cleanName = name.trim();
      const cleanTopic = topic.trim();
      if (!cleanName) continue;
      const id = personKey(cleanName);
      if (!byName.has(id)) byName.set(id, { id, origId: id, name: cleanName, day: day.trim(), topics: [] });
      const person = byName.get(id);
      if (!person.day && day.trim()) person.day = day.trim();
      if (cleanTopic) person.topics.push(cleanTopic);
    }
    const meditation = {};
    for (const [label = '', reference = '', text = ''] of meditationRows) {
      const key = periodByLabel[label.trim()];
      if (key && text.trim()) meditation[key] = { reference: reference.trim(), text: text.trim() };
    }
    // 앱에서 고친 기도제목(edits/<사람 id>)이 있으면 그 사람의 기도제목을 통째로 바꾼다.
    // edits/<원래 id>: 기도제목·이름 바꾸기, deleted 면 목록에서 빼기(시트에 있어도)
    for (const edit of edits) {
      const key = edit.docId.replace(/^n_/, 'n:');
      const person = byName.get(key);
      if (!person) continue;
      if (edit.deleted) { byName.delete(key); continue; }
      if (Array.isArray(edit.topics)) person.topics = edit.topics.filter(Boolean);
      const newName = (edit.name ?? '').trim();
      if (newName && newName !== person.name) {
        byName.delete(key);
        person.name = newName;
        person.id = personKey(newName);
        byName.set(person.id, person);
      }
    }
    const sheet = { people: [...byName.values()].filter(p => p.topics.length), meditation };
    const json = JSON.stringify(sheet);
    let cached = '';
    try { cached = localStorage.getItem(sheetCacheKey) ?? ''; localStorage.setItem(sheetCacheKey, json); } catch {}
    if (json !== cached || sharedMeditation === undefined) applySheet(sheet)
    else renderPeople(); // 삭제 버튼(addedDocs) 갱신
  } catch {
    if (sharedMeditation === undefined) {
      meditationUnavailable = true;
      if (page === 'today') renderReading(period);
    }
  } finally {
    readingMeditation = false;
  }
}

function renderToday() {
  const now = new Date();
  const { date, hour } = notebookClock(now);
  const openPeriods = periodNames.filter(key => hour >= prayers[key].opensAt);
  if (visibleDate !== date || !period || (!masterMode && !openPeriods.includes(period))) {
    period = openPeriods.at(-1) ?? (masterMode ? 'morning' : undefined);
  }
  if (masterMode || openPeriods.includes(lockedPeriod) || visibleDate !== date) lockedPeriod = undefined;
  visibleDate = date;
  visibleHour = hour;
  byId('today-date').dateTime = date;
  byId('today-date').textContent = dateFormat.format(now);
  const completed = state.completions[date] ?? [];
  const canCheck = openPeriods.includes(period);
  for (const button of periodButtons) {
    const key = button.dataset.period;
    const active = key === period;
    const open = openPeriods.includes(key);
    const complete = open && completed.includes(key);
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('period-locked', !open && !masterMode);
    button.classList.toggle('period-complete', complete);
    button.querySelector('.period-status').textContent = !open ? (masterMode ? '미리보기' : prayers[key].opensLabel)
      : complete ? '✓ 완료' : active ? '선택됨' : '기도 열기';
  }
  byId('period-notice').textContent = lockedPeriod
    ? prayers[lockedPeriod].label + ' 기도는 ' + prayers[lockedPeriod].opensLabel + '에 열려요.'
    : !period ? '아침 기도는 오전 6시에 열려요.'
      : !canCheck ? prayers[period].label + ' 기도 체크는 ' + prayers[period].opensLabel + '에 열려요.' : '';
  renderHistory(date);
  // 아침·점심 배경 그림(과 그 그림의 이야기)을 서로 바꿔 보여 준다.
  const scene = { morning: 'midday', midday: 'morning' }[period ?? 'morning'] ?? period;
  const prayer = prayers[scene];
  const journey = byId('journey');
  const image = byId('journey-image');
  journey.dataset.scene = scene;
  byId('journey-copy').dataset.scene = scene;
  if (image.dataset.loadedScene !== scene) {
    image.dataset.loadedScene = scene;
    image.src = 'assets/' + scene + '.webp' + (appVersion ? '?v=' + appVersion : '');
  }
  byId('journey-verse').textContent = prayer.verse;
  byId('journey-title').textContent = prayer.scene;
  byId('journey-text').textContent = prayer.story;
  byId('devotion').hidden = !period;
  visiblePerson = undefined;
  if (!period) return;
  renderReading(period);

  const complete = completed.includes(period);
  const total = state.people.length;
  const done = new Set(checkedFor(state, date));
  const count = state.people.filter(person => done.has(person.id)).length;
  const next = complete ? undefined : state.people.find(person => !done.has(person.id));
  visiblePerson = next?.id;
  byId('progress-row').hidden = !total || complete;
  byId('prayer-count').textContent = count + ' / ' + total + '명';
  byId('prayer-progress').max = total || 1;
  byId('prayer-progress').value = count;
  const container = byId('current-person');
  if (complete) {
    container.replaceChildren(element('h3', prayer.label + ' 기도를 마쳤어요'),
      element('p', '중보 기도 ' + date.replaceAll('-', '.') + ' 완료'));
  } else if (next) {
    container.replaceChildren(element('h3', next.name), topicList(next.topics));
  } else {
    container.replaceChildren(element('h3', '아직 기도제목이 없어요'), element('p', '청년의 이름과 기도제목을 먼저 추가해 주세요.'));
  }
  byId('check-prayer').hidden = !next || !canCheck;
  byId('start-person').hidden = true;
}

// 기도제목 카드를 누르면 녹색 ✔ (오늘·지금 기도 시간 기준, 브라우저에 저장돼 다음에 이어서)
function prayPeriod() {
  const { hour } = notebookClock();
  return [...periodNames].reverse().find(key => hour >= prayers[key].opensAt) ?? periodNames[0];
}
function togglePrayed(person, card) {
  const { date } = notebookClock();
  const key = prayPeriod();
  let on = false, finished = false;
  update(data => {
    const checks = checkedFor(data, date, key);
    on = !checks.includes(person.id);
    data.days[date] ??= {};
    data.days[date][key] = on ? [...checks, person.id] : checks.filter(id => id !== person.id);
    if (on && allChecked(data.people, new Set(data.days[date][key]))) { recordCompletion(data, date, key); finished = true; }
  });
  card.classList.toggle('prayed', on);
  reportProgress(date);
  if (finished) { fireworks(); playDrop(true); render(); }
}
function renderPeople() {
  const { date: todayDate } = notebookClock();
  const prayedNow = new Set(checkedFor(state, todayDate, prayPeriod()));
  // 지금 기도 시간을 모두 마치면 메뉴 「아침 기도」 버튼도 블링블링 완료
  byId('prayer-nav')?.classList.toggle('pray-complete', !!state.completions?.[todayDate]?.includes(prayPeriod()));
  const cards = state.people.map(person => {
    const card = element('li', '', 'card');
    card.classList.toggle('prayed', prayedNow.has(person.id));
    card.addEventListener('click', event => { if (!event.target.closest('button, a')) togglePrayed(person, card); });
    const heading = element('div', '', 'person-heading');
    const edit = element('button', '수정', 'text-button');
    edit.type = 'button';
    edit.setAttribute('aria-label', person.name + ' 기도제목 수정');
    edit.hidden = !canEdit(person);
    edit.addEventListener('click', () => openEditor(person));
    const identity = element('div');
    identity.append(element('h2', person.name));
    if (person.day) identity.append(element('p', person.day, 'person-day'));
    // 앱에서 추가한 기도제목만 지울 수 있다(구글 시트에 적은 것은 시트에서).
    const ids = addedDocs.get(person.origId ?? person.id) ?? [];
    const remove = element('button', '삭제', 'text-button remove-button');
    remove.type = 'button';
    remove.hidden = !sharedDb || (masterMode ? false : !ids.length || !canEdit(person));
    remove.addEventListener('click', async () => {
      if (!(await verifyOwner(person.name))) return;
      if (!window.confirm(person.name + ' 님의 이름과 기도제목을 모두 삭제할까요?')) return;
      remove.disabled = true;
      // 확인 직후 버튼 자리를 기억(저장하는 동안 목록이 새로 그려지면 버튼 위치를 잃는다)
      const hitBox = remove.getBoundingClientRect();
      const cardEl = remove.closest('.card');
      try {
        const key = person.origId ?? person.id;
        await Promise.all([...ids.map(id => sharedDb.doc('topics/' + id).delete()),
          // 시트에 적힌 사람은 지울 수 없으니 '삭제됨' 표시로 앱에서 감춘다.
          sharedDb.doc('edits/' + docKey(key)).set({ deleted: true, name: person.name, at: Date.now() })]);
        playDrop();
        // 사라지는 효과: 아기 천사가 날아와 화살을 쏘면 카드가 하트로 흩어지며 사라진다
        const card = cardEl?.isConnected ? cardEl : document.querySelector('.people-list .card.aimed') ?? cardEl;
        if (!card) { refreshMeditation(); return; }
        const box = card.getBoundingClientRect();
        // 효과의 중심 = 방금 누른 삭제 버튼 자리
        const cx = hitBox.left + hitBox.width / 2, cy = hitBox.top + hitBox.height / 2;
        const ax = Math.min(Math.max(8, cx - 190), innerWidth - 140), ay = Math.min(Math.max(8, cy - 170), innerHeight - 140);
        const fx = (cls, html, x, y) => {
          const el = document.createElement('div');
          el.className = cls; el.innerHTML = html;
          el.style.left = x + 'px'; el.style.top = y + 'px';
          document.body.append(el); return el;
        };
        const angel = fx('cupid', '<div class="cupid-sprite"></div>', ax, ay);
        card.classList.add('aimed');
        setTimeout(() => {
          // 화살: ChatGPT로 만든 4칸 시트(날아가는 잔상·반짝임). 화살 끝(오른쪽 가운데)이 삭제 버튼에 꽂히게.
          const sx = ax + 70, sy = ay + 62;
          const arrow = fx('cupid-arrow', '<div class="arrow-sprite"></div>', sx, sy);
          arrow.style.setProperty('--dx', (cx - sx - 114) + 'px');
          arrow.style.setProperty('--dy', (cy - sy - 16) + 'px');
          arrow.style.setProperty('--rot', Math.atan2(cy - sy - 15, cx - sx - 120) + 'rad');
          setTimeout(() => {
            arrow.remove();
            card.classList.add('hit');
            // 명중: 빛 고리 + 큰 하트 폭죽 30개
            const ring = fx('love-ring', '', cx - 30, cy - 30);
            setTimeout(() => ring.remove(), 900);
            for (let k = 0; k < 30; k++) {
              const h = fx('love-burst', ['💗', '💖', '✨', '💕', '❤️', '💘'][k % 6], cx - 20, cy - 20);
              const a = (Math.PI * 2 * k) / 30 + Math.random() * 0.3;
              const dist = 120 + Math.random() * 140;
              h.style.setProperty('--hx', Math.cos(a) * dist + 'px');
              h.style.setProperty('--hy', Math.sin(a) * dist - 40 + 'px');
              h.style.fontSize = (28 + Math.random() * 26) + 'px';
              h.style.animationDuration = (1.4 + Math.random() * 0.6) + 's';
              setTimeout(() => h.remove(), 2100);
            }
            angel.classList.add('leave');
            setTimeout(() => angel.remove(), 1600);
            setTimeout(() => card.classList.add('collapse'), 500);
            setTimeout(() => { card.remove(); refreshMeditation(); }, 1400);
          }, 1200);
        }, 700);
      } catch {
        alert('삭제하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.');
        remove.disabled = false;
      }
    });
    const reset = element('button', '🔑 초기화', 'text-button');
    reset.type = 'button';
    reset.hidden = !masterMode || !sharedDb;
    reset.title = '이 청년의 개인 비밀번호 초기화';
    reset.addEventListener('click', async () => {
      if (!window.confirm(person.name + ' 님의 비밀번호를 초기화할까요? 다음에 고칠 때 새로 정하게 됩니다.')) return;
      try { await sharedDb.doc('pw/' + docKey(person.id)).delete(); alert('초기화했어요.'); } catch { alert('초기화하지 못했어요.'); }
    });
    heading.append(identity, edit, remove, reset);
    card.append(heading, topicList(person.topics));
    return card;
  });
  byId('people-list').replaceChildren(...cards);
  byId('new-person').hidden = !masterMode; // 동역자는 아래·위 메뉴 「내 기도제목」으로
  byId('people-empty').hidden = cards.length > 0;
}

function render() {
  page = location.hash === '#people' ? 'people' : 'today';
  renderPrayerHeading(notebookClock().hour);
  const prayerNav = byId('prayer-nav');
  prayerNav.href = page === 'today' ? '#people' : '#today';
  prayerNav.title = page === 'today' ? '청년 기도제목 보기' : '기도 화면 열기';
  byId('today').hidden = page !== 'today';
  byId('people').hidden = page !== 'people';
  for (const link of pageLinks) {
    const active = link.dataset.page === page;
    link.toggleAttribute('data-active', active);
    if (active && link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  byId('sound-toggle').setAttribute('aria-pressed', String(state.sound));
  byId('sound-label').textContent = state.sound ? '소리 켜짐' : '소리 꺼짐';
  byId('sound-toggle').querySelector('.sound-mark').textContent = state.sound ? '🔊' : '🔇';
  byId('sound-toggle').setAttribute('aria-label', byId('sound-label').textContent);
  // 이름을 넣으면 "나의 기도 수첩" 대신 "○○ 기도수첩"으로 보인다.
  byId('brand-title').textContent = state.name ? state.name + ' 기도수첩' : '나의 기도 수첩';
  document.title = byId('brand-title').textContent;
  byId('notebook-name').hidden = true;
  if (page === 'today') renderToday();
  else renderPeople();
}

// 마스터는 모두, 청년은 자기 이름(수첩 이름)의 기도제목만 고칠 수 있다.
// shortcut: 화면에서만 막는 규칙, 저장소 쪽 확인은 없음. 악의적 수정까지 막으려면 서버에서 이름 확인 필요.
const isMine = person => !!state.name && personKey(state.name) === personKey(person.name);
const canEdit = person => masterMode || isMine(person);

// 청년 개인 비밀번호: 공유 저장소 pw/<사람 id> 에 해시만 저장. 처음 고칠 때 정하고, 맞히면 이 휴대폰은 기억.
// shortcut: 짧은 비밀번호 해시라 마음먹고 풀면 풀림, 교회 안 가벼운 잠금용.
async function verifyOwner(name) {
  if (masterMode) return true;
  const id = personKey(name);
  const remembered = 'my-prayer-notebook:verified:' + id;
  try { if (localStorage.getItem(remembered) === '1') return true; } catch {}
  // 동역자로 이름·비밀번호를 넣고 들어왔으면 자기 기도제목은 다시 묻지 않는다
  try { if (sessionStorage.getItem('my-prayer-notebook:partner') === id) return true; } catch {}
  if (!sharedDb) return false;
  const hash = async pw => [...new Uint8Array(await crypto.subtle.digest('SHA-256',
    new TextEncoder().encode('prayer-notebook:' + id + ':' + pw)))].map(b => b.toString(16).padStart(2, '0')).join('');
  let saved;
  try { saved = (await sharedDb.doc('pw/' + docKey(id)).get()).data()?.hash; } catch { alert('인터넷 연결을 확인해 주세요.'); return false; }
  if (!saved) {
    const first = prompt(name + ' 님, 처음이에요. 내 기도제목을 지킬 비밀번호(숫자 4자리 이상)를 정해 주세요.');
    if (!first) return false;
    if (first.trim().length < 4) { alert('4자리 이상으로 정해 주세요.'); return false; }
    if (prompt('확인을 위해 한 번 더 입력해 주세요.') !== first) { alert('두 번 입력한 비밀번호가 달라요.'); return false; }
    try { await sharedDb.doc('pw/' + docKey(id)).set({ hash: await hash(first.trim()), at: Date.now() }); } catch { alert('저장하지 못했어요. 다시 해 주세요.'); return false; }
  } else {
    const input = prompt(name + ' 님의 비밀번호를 입력해 주세요.');
    if (input == null) return false;
    if (await hash(input.trim()) !== saved) { alert('비밀번호가 맞지 않아요. 잊었으면 마스터에게 초기화를 부탁하세요.'); return false; }
  }
  try { localStorage.setItem(remembered, '1'); } catch {}
  return true;
}

async function openEditor(person) {
  if (!masterMode && !person) {
    // 청년은 자기 이름으로만 추가: 이름이 없으면 먼저 이름을 넣게 한다.
    if (!state.name) { alert('먼저 왼쪽 위 제목을 눌러 내 이름을 넣어 주세요.'); byId('open-name').click(); return; }
    const mine = state.people.find(isMine);
    if (mine) return openEditor(mine);
  }
  if (!masterMode && !(await verifyOwner(person?.name ?? state.name))) return;
  playDrop();
  editingId = person?.id;
  byId('person-title').textContent = person ? '기도제목 수정' : '이름·기도제목 추가';
  byId('person-name').value = person?.name ?? '';
  byId('person-topics').value = person?.topics.join('\n') ?? '';
  byId('remove-person').hidden = true; // 삭제는 카드의 삭제 버튼으로
  byId('person-name').readOnly = !masterMode; // 마스터는 이름도 고칠 수 있음, 청년은 이름 고정
  if (!person && !masterMode) byId('person-name').value = state.name;
  byId('person-title').textContent = person ? (isMine(person) && !masterMode ? '내 기도제목 수정' : '기도제목 수정') : masterMode ? '이름·기도제목 추가' : '내 기도제목 추가';
  dialog.showModal();
}

for (const link of [...pageLinks, byId('prayer-heading-link')]) {
  link.addEventListener('click', () => {
    if (link.hash !== '#' + page) playDrop();
  });
}
for (const button of periodButtons) {
  button.addEventListener('click', () => {
    refreshSchedule();
    const key = button.dataset.period;
    if (!masterMode && visibleHour < prayers[key].opensAt) {
      lockedPeriod = key;
      renderToday();
      return;
    }
    if (period === key && !lockedPeriod) return;
    lockedPeriod = undefined;
    period = key;
    playDrop();
    renderToday();
  });
}
byId('open-name').addEventListener('click', () => {
  byId('my-name').value = state.name;
  nameDialog.showModal();
  playDrop();
});
byId('cancel-name').addEventListener('click', () => nameDialog.close());
byId('open-meditation-editor').addEventListener('click', () => {
  byId('meditation-published').textContent = '';
  byId('meditation-passage').value = sharedMeditation?.reference ?? '';
  byId('meditation-text').value = sharedMeditation?.text ?? '';
  byId('meditation-feedback').textContent = '';
  meditationDialog.showModal();
});
byId('cancel-meditation').addEventListener('click', () => meditationDialog.close());
byId('meditation-form').addEventListener('submit', async event => {
  event.preventDefault();
  const submit = byId('publish-meditation');
  if (submit.disabled) return;
  const reference = byId('meditation-passage').value.trim();
  const text = byId('meditation-text').value.trim();
  const feedback = byId('meditation-feedback');
  if (!text) {
    feedback.textContent = '묵상 말씀을 입력해 주세요.';
    byId('meditation-text').focus();
    return;
  }
  submit.disabled = true;
  meditationRevision++;
  feedback.textContent = '말씀을 올리는 중이에요.';
  try {
    const response = await fetch(meditationURL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference, text }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    displayMeditation(data);
    meditationDialog.close();
    byId('meditation-published').textContent = '아침 묵상 말씀을 공유했어요.';
  } catch (error) {
    feedback.textContent = error instanceof Error && error.message
      ? '말씀을 올리지 못했어요. ' + error.message : '말씀을 올리지 못했어요.';
  } finally {
    submit.disabled = false;
  }
});
byId('name-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = byId('my-name');
  const name = input.value.trim();
  if (!name) {
    input.value = '';
    input.reportValidity();
    return;
  }
  update(data => { data.name = name; });
  nameDialog.close();
});
byId('previous-week').addEventListener('click', () => {
  historyWeekOffset--;
  renderHistory(visibleDate);
});
byId('next-week').addEventListener('click', () => {
  if (historyWeekOffset < 0) historyWeekOffset++;
  renderHistory(visibleDate);
});
byId('sound-toggle').addEventListener('click', () => {
  update(data => { data.sound = !data.sound; });
  playDrop();
});
byId('new-person').textContent = masterMode ? '＋ 이름·기도제목 추가' : '✎ 내 기도제목';
byId('new-person').addEventListener('click', () => openEditor());
byId('start-person').addEventListener('click', () => openEditor());
byId('cancel-person').addEventListener('click', () => dialog.close());
form.addEventListener('submit', event => {
  event.preventDefault();
  const name = byId('person-name').value.trim();
  const topics = byId('person-topics').value.split(/\r?\n/).map(topic => topic.trim()).filter(Boolean);
  if (!name || !topics.length) {
    (name ? byId('person-topics') : byId('person-name')).focus();
    return;
  }
  if (!masterMode) {
    const target = editingId ? state.people.find(person => person.id === editingId) : { name };
    if (!target || !isMine(target)) { alert('자기 기도제목만 고칠 수 있어요.'); return; }
  }
  if (editingId && sharedDb) {
    // 앱 안에서 바로 고치기: 공유 저장소에 고친 기도제목을 저장 → 모든 사람 앱에 반영
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    button.textContent = '저장 중…';
    const editing = state.people.find(person => person.id === editingId);
    sharedDb.doc('edits/' + docKey((editing?.origId ?? editingId))).set({ name, topics, at: Date.now() })
      .then(() => { dialog.close(); playDrop(); refreshMeditation(); })
      .catch(() => alert('저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'))
      .finally(() => { button.disabled = false; button.textContent = '저장'; });
    return;
  }
  if (!editingId && sharedDb) {
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    button.textContent = '저장 중…';
    // 전에 삭제한 이름을 다시 추가하면 '삭제됨' 표시를 지운다.
    sharedDb.doc('edits/' + docKey(personKey(name))).get()
      .then(snap => snap.data()?.deleted ? sharedDb.doc('edits/' + docKey(personKey(name))).delete() : null).catch(() => {})
      .then(() => Promise.all(topics.map(topic => sharedDb.collection('topics').add({ name, day: '', topic, at: Date.now() }))))
      .then(() => { dialog.close(); playDrop(); refreshMeditation(); })
      .catch(() => alert('저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'))
      .finally(() => { button.disabled = false; button.textContent = '저장'; });
    return;
  }
  update(data => {
    const existing = data.people.find(person => person.id === editingId);
    if (existing) Object.assign(existing, { name, topics });
    else if (!editingId) data.people.push({ id: personId(), name, topics });
  });
  dialog.close();
  playDrop();
});
byId('remove-person').addEventListener('click', () => {
  const person = state.people.find(person => person.id === editingId);
  if (!person || !window.confirm(person.name + ' 님의 기도제목을 삭제할까요?')) return;
  const { date, hour } = notebookClock();
  update(data => {
    data.people = data.people.filter(entry => entry.id !== person.id);
    for (const key of periodNames) {
      if (hour >= prayers[key].opensAt && allChecked(data.people, new Set(checkedFor(data, date, key)))) {
        recordCompletion(data, date, key);
      }
    }
  });
  dialog.close();
  playDrop();
});

byId('check-prayer').addEventListener('click', () => {
  const { date, hour } = notebookClock();
  if (visibleDate !== date || !period || hour < prayers[period].opensAt) return renderToday();
  const id = visiblePerson;
  if (!id) return;
  let added = false;
  let complete = false;
  update(data => {
    const checks = checkedFor(data, date);
    if (data.completions[date]?.includes(period) || checks.includes(id) ||
      !data.people.some(person => person.id === id)) return;
    const updated = [...checks, id];
    writeChecks(data, date, updated);
    added = true;
    complete = allChecked(data.people, new Set(updated));
    if (complete) recordCompletion(data, date, period);
  });
  if (added) { playDrop(complete); reportProgress(date); }
  if (byId('check-prayer').hidden) byId('current-person').focus();
});

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
window.addEventListener('storage', event => {
  if (memoryOnly || (event.key !== storageKey && event.key !== null)) return;
  state = readState() ?? emptyState();
  render();
});
function refreshSchedule() {
  const { date, hour } = notebookClock();
  renderPrayerHeading(hour);
  if (page === 'today' && (date !== visibleDate || hour !== visibleHour)) renderToday();
}

async function refreshPublishedApp() {
  if (!appVersion || checkingVersion || document.hidden || dialog.open || nameDialog.open || meditationDialog.open || memoryOnly) return;
  checkingVersion = true;
  try {
    const response = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!response.ok) return;
    const { version } = await response.json();
    if (!/^[a-f0-9]{16}$/.test(version) || version === appVersion || dialog.open || nameDialog.open || meditationDialog.open || memoryOnly || document.hidden) return;
    const url = new URL(location.href);
    if (url.searchParams.get('v') === version) return;
    url.searchParams.set('v', version);
    location.replace(url);
  } catch {
    // A later foreground check can retry after a connection interruption.
  } finally {
    checkingVersion = false;
  }
}

window.addEventListener('focus', refreshSchedule);
document.addEventListener('visibilitychange', refreshSchedule);
setInterval(refreshSchedule, 5_000);
window.addEventListener('pageshow', refreshPublishedApp);
document.addEventListener('visibilitychange', refreshPublishedApp);
document.addEventListener('visibilitychange', refreshMeditation);
dialog.addEventListener('close', refreshPublishedApp);
nameDialog.addEventListener('close', refreshPublishedApp);
meditationDialog.addEventListener('close', refreshPublishedApp);
window.addEventListener('focus', refreshPublishedApp);
if (appVersion) setInterval(refreshPublishedApp, 15_000);
try {
  const cached = JSON.parse(localStorage.getItem(sheetCacheKey));
  if (cached?.people) applySheet(cached); else render();
} catch { render(); }
byId('open-meditation-editor').hidden = true;
void refreshMeditation();
setInterval(refreshMeditation, 60_000);
window.addEventListener('focus', refreshMeditation);
// 메뉴(아침 기도·기도제목) 옆 버튼: 마스터는 이름 추가, 동역자는 내 기도제목
{
  const add = element('a', '', 'nav-add');
  add.href = '#';
  add.innerHTML = masterMode ? '<span aria-hidden="true">＋</span> 이름 추가' : '<span aria-hidden="true">✎</span> 내 기도제목';
  add.addEventListener('click', event => { event.preventDefault(); masterMode ? openEditor() : openMine(); });
  document.querySelector('.navigation').append(add);
}

// 입장 화면: 마스터(069182)·일반(9182) 비밀번호. 비밀번호 원문 대신 SHA-256 값만 둔다.
// shortcut: 공개 사이트라 브라우저에서 우회 가능한 가벼운 잠금, 진짜 보안이 필요하면 서버 확인으로 바꾼다.
{
  const ENTER_KEY = 'my-prayer-notebook:entered';
  const HASH = {
    master: 'b2d0d004240c36dc26b9de22fc5955e424735512203bf1d219db75e4243d20c8',
    guest: '92830841b2701a157ddf3f64eef2d392c992cf47d62ee624dec35ed31a1d7be3',
  };
  const sha = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))]
    .map(b => b.toString(16).padStart(2, '0')).join('');
  const gate = document.createElement('div');
  gate.className = 'gate';
  gate.innerHTML = `<div class="gate-box">
    <h1>✦ 나의 기도 수첩</h1>
    <blockquote class="gate-verse">예루살렘으로 향한 창문을 열고<br>하루 세 번씩 무릎을 꿇고 기도하며<br>하나님께 감사하였더라<cite>다니엘 6:10</cite></blockquote>
    <div class="gate-icons">
      <button type="button" data-role="master"><img class="gate-pic" src="assets/master.webp" alt="마스터 사진">마스터 모드</button>
      <button type="button" data-role="guest"><img class="gate-pic" src="assets/partner-2.webp" alt="아론과 훌이 모세의 손을 들어 주는 그림">기도의 동역자</button>
      <div class="gate-partners"><span>등록한 기도의 동역자 <b class="gate-count">…</b>명</span><button type="button" class="gate-view">기도의 동역자들 보기</button>
        <button type="button" class="gate-answers">🙌 응답된 기도 <b class="answer-count">…</b>개 보기</button></div>
    </div>
    <div class="gate-choice" hidden>
      <button type="button" data-mode="join">✍️ 기도의 동역자 등록하기</button>
      <button type="button" data-mode="login">🔑 내 이름과 비번으로 들어가기</button>
      <button type="button" class="gate-back2">뒤로</button>
    </div>
    <form class="gate-form" hidden>
      <p class="gate-title"></p>
      <input class="gate-name" type="text" autocomplete="off" maxlength="20" placeholder="이름" hidden>
      <input class="gate-job" type="text" autocomplete="off" maxlength="20" placeholder="직분 (처음 등록할 때, 예: 집사)" hidden>
      <input class="gate-pw" type="password" autocomplete="off" maxlength="20" placeholder="비밀번호">
      <p class="gate-error" hidden>비밀번호가 맞지 않아요.</p>
      <div class="gate-actions"><button type="button" class="gate-back">뒤로</button><button type="submit" class="primary-button">들어가기</button></div>
    </form></div>`;
  document.body.append(gate);
  const gateForm = gate.querySelector('.gate-form');
  const input = gateForm.querySelector('.gate-pw');
  const nameInput = gateForm.querySelector('.gate-name');
  const jobInput = gateForm.querySelector('.gate-job');
  const gateError = text => { const e = gateForm.querySelector('.gate-error'); e.textContent = text; e.hidden = false; };
  let role, mode;
  const choice = gate.querySelector('.gate-choice');
  // 등록한 동역자 수 + 이름·직분 보기(비밀번호는 보이지 않음)
  let partnerList = [];
  const loadPartners = async () => {
    try { partnerList = (await sharedDb.collection('partners').get()).docs.map(d => d.data()); } catch { return; }
    gate.querySelector('.gate-count').textContent = partnerList.length;
  };
  // 응답된 기도: 첫 화면에서 모두 본다
  let answerList = [];
  const loadAnswers = async () => {
    try { answerList = (await sharedDb.collection('answers').get()).docs.map(d => d.data()); } catch { return; }
    gate.querySelector('.answer-count').textContent = answerList.length;
  };
  gate.querySelector('.gate-answers').addEventListener('click', async () => {
    await loadAnswers();
    const ul = element('ul', '', 'mine-list');
    ul.append(...(answerList.length ? answerList.sort((a, b) => b.at - a.at).map(r => {
      const li = element('li', '', 'answer-item');
      const d = new Date(r.at);
      li.append(element('strong', '🙌 ' + r.name + (r.job ? ' ' + r.job : '')), element('p', r.text), element('small', (d.getMonth() + 1) + '월 ' + d.getDate() + '일 응답'));
      return li;
    }) : [element('li', '아직 응답된 기도가 없어요.', 'together-empty')]));
    const close = element('button', '닫기', 'status-close');
    close.type = 'button';
    close.onclick = () => partnerDialog.close();
    partnerDialog.replaceChildren(element('h2', '응답된 기도 ' + answerList.length + '개'), ul, close);
    partnerDialog.showModal();
  });
  if (sharedDb) { loadPartners(); loadAnswers(); new MutationObserver(() => { if (!gate.hidden) loadAnswers(); }).observe(gate, { attributes: true, attributeFilter: ['hidden'] }); new MutationObserver(() => { if (!gate.hidden) loadPartners(); }).observe(gate, { attributes: true, attributeFilter: ['hidden'] }); }
  else gate.querySelector('.gate-partners').hidden = true;
  const partnerDialog = document.createElement('dialog');
  partnerDialog.className = 'status-dialog';
  document.body.append(partnerDialog);
  gate.querySelector('.gate-view').addEventListener('click', async () => {
    await loadPartners();
    const ul = element('ul', '', 'mine-list');
    ul.append(...(partnerList.length ? partnerList.sort((a, b) => a.name.localeCompare(b.name, 'ko')).map(r => {
      const li = element('li', '', 'partner-row');
      li.append(element('strong', r.name), element('span', r.job || ''));
      return li;
    }) : [element('li', '아직 등록한 분이 없어요.', 'together-empty')]));
    const close = element('button', '닫기', 'status-close');
    close.type = 'button';
    close.onclick = () => partnerDialog.close();
    partnerDialog.replaceChildren(element('h2', '기도의 동역자 ' + partnerList.length + '명'), ul, close);
    partnerDialog.showModal();
  });
  const VERSE = {
    master: '예루살렘으로 향한 창문을 열고<br>하루 세 번씩 무릎을 꿇고 기도하며<br>하나님께 감사하였더라<cite>다니엘 6:10</cite>',
    guest: '너희 중의 두 사람이 땅에서<br>합심하여 무엇이든지 구하면<br>하늘에 계신 내 아버지께서<br>그들을 위하여 이루게 하시리라<cite>마태복음 18:19</cite>',
  };
  for (const button of gate.querySelectorAll('[data-role]')) button.addEventListener('click', () => {
    role = button.dataset.role;
    gate.querySelector('.gate-icons').hidden = true;
    gate.querySelector('.gate-verse').innerHTML = VERSE[role];
    if (role === 'guest') { choice.hidden = false; return; }
    openForm();
  });
  for (const button of choice.querySelectorAll('[data-mode]')) button.addEventListener('click', () => {
    mode = button.dataset.mode;
    choice.hidden = true;
    openForm();
  });
  choice.querySelector('.gate-back2').addEventListener('click', () => {
    choice.hidden = true;
    gate.querySelector('.gate-icons').hidden = false;
    gate.querySelector('.gate-verse').innerHTML = VERSE.master;
  });
  function openForm() {
    gateForm.hidden = false;
    const guest = role === 'guest';
    const join = guest && mode === 'join';
    gateForm.querySelector('.gate-title').textContent = !guest ? '마스터 비밀번호' : join ? '기도의 동역자 등록하기' : '내 이름과 비번으로 들어가기';
    nameInput.hidden = !guest;
    jobInput.hidden = !join;
    jobInput.placeholder = '직분 (예: 집사, 권사, 청년)';
    input.placeholder = join ? '사용할 비밀번호 정하기' : '비밀번호';
    input.inputMode = guest ? 'text' : 'numeric';
    input.type = guest ? 'text' : 'password'; // 동역자는 비밀번호가 보이게
    gateForm.querySelector('[type=submit]').textContent = join ? '등록하고 들어가기' : '들어가기';
    gateForm.querySelector('.gate-error').hidden = true;
    input.value = nameInput.value = jobInput.value = '';
    (guest ? nameInput : input).focus();
  }
  gateForm.querySelector('.gate-back').addEventListener('click', () => {
    gateForm.hidden = true;
    if (role === 'guest') { choice.hidden = false; return; }
    gate.querySelector('.gate-icons').hidden = false;
    gate.querySelector('.gate-verse').innerHTML = VERSE.master;
  });
  gateForm.addEventListener('submit', async event => {
    event.preventDefault();
    const pw = input.value.trim();
    if (role === 'guest') {
      // 기도의 동역자: 처음이면 이름·직분·비밀번호로 등록, 다음부터는 이름+비밀번호로 입장.
      // shortcut: 마스터가 볼 수 있게 비밀번호를 그대로 공유 저장소에 둠(화면에서만 마스터 전용), 진짜 비밀이 필요하면 서버 확인으로 바꾼다.
      const name = nameInput.value.trim();
      if (!name || !pw) return gateError('이름과 비밀번호를 넣어 주세요.');
      if (!sharedDb) return gateError('인터넷 연결을 확인해 주세요.');
      const ref = sharedDb.doc('partners/' + docKey(personKey(name)));
      try {
        const saved = (await ref.get()).data();
        if (mode === 'join' && saved) return gateError('이미 등록된 이름이에요.\n뒤로 가서 「들어가기」를 눌러 주세요.');
        if (mode === 'login' && !saved) return gateError('등록된 이름이 없어요.\n뒤로 가서 「등록하기」를 먼저 해 주세요.');
        if (saved && saved.pw !== pw) { input.select(); return gateError('비밀번호가 맞지 않아요.\n잊으셨으면 마스터께 물어 주세요.'); }
        if (!saved) {
          if (!jobInput.value.trim()) return gateError('직분을 넣어 주세요.');
          await ref.set({ name, job: jobInput.value.trim(), pw, at: Date.now() });
        }
      } catch { return gateError('인터넷 연결을 확인하고 다시 눌러 주세요.'); }
      update(data => { data.name = name; });
      try { sessionStorage.setItem('my-prayer-notebook:partner', personKey(name)); } catch {}
    } else if (await sha(pw) !== HASH[role]) {
      gateError('비밀번호가 맞지 않아요.');
      input.select();
      return;
    }
    try {
      sessionStorage.setItem(ENTER_KEY, role); // 앱을 새로 열 때마다 입장 화면이 다시 나오게(같은 창 새로 고침은 유지)
      role === 'master' ? localStorage.setItem('my-prayer-notebook:master', '1') : localStorage.removeItem('my-prayer-notebook:master');
    } catch {}
    location.reload();
  });
  let entered = null;
  try { entered = sessionStorage.getItem(ENTER_KEY); localStorage.removeItem(ENTER_KEY); } catch {}
  gate.hidden = !!entered;
  // 휴대폰에서 앱을 닫지 않고 다른 앱으로 갔다가 5분 넘게 지나 돌아와도 입장 화면부터
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) {
      try { sessionStorage.removeItem(ENTER_KEY); } catch {}
      gateForm.hidden = true;
      gate.querySelector('.gate-icons').hidden = false; choice.hidden = true;
      gate.hidden = false;
    }
  });
  // 왼쪽 위 ✦ 를 누르면 입장 화면을 다시 띄워 마스터/일반을 바꿀 수 있다.
  document.querySelector('.brand-mark')?.addEventListener('click', event => {
    event.stopPropagation();
    gateForm.hidden = true;
    gate.querySelector('.gate-icons').hidden = false; choice.hidden = true;
    gate.hidden = false;
  });
}

// 아래 메뉴를 누르면 잠깐 네온 빛
for (const link of document.querySelectorAll('.navigation a')) link.addEventListener('pointerdown', () => {
  link.classList.add('neon');
  setTimeout(() => link.classList.remove('neon'), 600);
});

// 일반 입장한 사람의 오늘 아침·점심·저녁 기도 진행을 공유 저장소에 남긴다(마스터 현황 창용).
function reportProgress(date) {
  if (!sharedDb || masterMode || !state.name) return;
  const total = state.people.length;
  const doc = { name: state.name, date, total, at: Date.now() };
  for (const key of periodNames) doc[key] = checkedFor(state, date, key).length;
  sharedDb.doc('checkins/' + date + '_' + docKey(personKey(state.name))).set(doc).catch(() => {});
}

// 마스터 전용: 일반 입장한 분들의 오늘 기도 현황
if (masterMode && sharedDb) {
  const box = document.createElement('dialog');
  box.className = 'status-dialog';
  document.body.append(box);
  const show = async () => {
    const { date } = notebookClock();
    box.innerHTML = '<h2>오늘 기도 현황</h2><p class="status-date">' + date + '</p><p>불러오는 중…</p>';
    if (!box.open) box.showModal();
    let rows = [], partners = [];
    try { partners = (await sharedDb.collection('partners').get()).docs.map(d => d.data()); } catch {}
    try { rows = (await sharedDb.collection('checkins').get()).docs.map(d => d.data()).filter(r => r.date === date); } catch {}
    const mark = (n, t) => n >= t && t ? '<b class="ok">✔</b>' : n ? '<span class="part">' + n + '/' + t + '</span>' : '<span class="no">–</span>';
    box.innerHTML = '<h2>오늘 기도 현황</h2><p class="status-date">' + date + ' · ' + rows.length + '명</p>' +
      (rows.length ? '<table><tr><th>이름</th><th>아침</th><th>점심</th><th>저녁</th></tr>' +
        rows.sort((a, b) => a.name.localeCompare(b.name, 'ko')).map(r => '<tr><td>' + element('span', r.name).outerHTML + '</td>' +
          periodNames.map(k => '<td>' + mark(r[k] || 0, r.total) + '</td>').join('') + '</tr>').join('') + '</table>'
        : '<p>아직 오늘 기도한 분이 없어요.</p>') +
      '<p class="status-help">✔ 모두 기도 · 숫자 = 기도한 사람 수</p>' +
      '<h2 class="status-sub">기도의 동역자 ' + partners.length + '명</h2>' +
      (partners.length ? '<table><tr><th>이름</th><th>직분</th><th>비번</th><th></th></tr>' +
        partners.sort((a, b) => a.name.localeCompare(b.name, 'ko')).map(r => '<tr>' +
          [r.name, r.job, r.pw].map(v => '<td>' + element('span', v || '').outerHTML + '</td>').join('') +
          '<td><button type="button" class="text-button partner-del" data-name="' + element('span', r.name).innerHTML.replace(/"/g, '&quot;') + '">삭제</button></td></tr>').join('') + '</table>'
        : '<p>아직 등록한 분이 없어요.</p>') +
      '<p class="status-help">비밀번호는 마스터 화면에만 보여요.</p><button type="button" class="status-close">닫기</button>';
    box.querySelector('.status-close').onclick = () => box.close();
    // 마스터: 기도의 동역자 삭제(등록 정보만 지움, 올린 중보 글은 남음)
    for (const del of box.querySelectorAll('.partner-del')) del.onclick = async () => {
      const name = del.dataset.name;
      if (!confirm(name + ' 님을 기도의 동역자 목록에서 삭제할까요?\n삭제하면 이 이름으로 들어올 수 없고, 올린 중보 기도도 모두 지워져요.')) return;
      try {
        await sharedDb.doc('partners/' + docKey(personKey(name))).delete();
        // 그 동역자가 올린 중보 기도·개인 기도 내용도 모두의 화면에서 지운다
        for (const col of ['requests', 'notes']) {
          const docs = (await sharedDb.collection(col).get()).docs.filter(d => personKey(d.data().name ?? '') === personKey(name));
          await Promise.all(docs.map(d => sharedDb.doc(col + '/' + d.id).delete()));
        }
      } catch { alert('삭제하지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
      window.loadTogether?.();
      show();
    };
  };
  const link = element('a', '', 'nav-add nav-status');
  link.href = '#';
  link.innerHTML = '<span aria-hidden="true">✔</span> 기도 현황';
  link.addEventListener('click', event => { event.preventDefault(); show(); });
  document.querySelector('.navigation').append(link);
}

// 오른쪽 확인 창(?edit=N)에서만 몇 번째 수정인지 표시
{
  const n = new URLSearchParams(location.search).get('edit');
  if (/^\d+$/.test(n ?? '')) {
    const tag = element('div', '[수정중 ' + n + ' ^^]', 'edit-badge');
    document.body.append(tag);
  }
}

// 함께 기도해 주세요: 동역자가 올린 기도제목을 마스터·동역자 모두 본다.
if (sharedDb) {
  const card = document.createElement('section');
  card.className = 'card together';
  card.innerHTML = `<div class="card-heading"><span class="card-icon heart-icon" aria-hidden="true">🙏</span><h2>함께 중보하기</h2></div>
    <form class="together-form"><textarea maxlength="300" rows="3" placeholder="함께 기도할 제목을 적어 주세요"></textarea>
    <button type="submit" class="primary-button">올리기</button></form><ul class="together-list"></ul>`;
  // 아침 기도 화면에는 두지 않고, 메뉴 「중보 기도」를 누르면 창으로 연다
  const prayBox = document.createElement('dialog');
  prayBox.className = 'status-dialog pray-dialog';
  const closePray = element('button', '닫기', 'status-close mine-close');
  closePray.type = 'button';
  closePray.onclick = () => prayBox.close();
  prayBox.append(card, closePray);
  document.body.append(prayBox);
  const list = card.querySelector('.together-list');
  const form = card.querySelector('.together-form');
  const load = async () => {
    let rows;
    try { rows = (await sharedDb.collection('requests').get()).docs.map(d => ({ ...d.data(), id: d.id })); } catch { return; }
    // 글을 누르면 녹색 ✔ (오늘 날짜로 휴대폰에 저장), 모두 체크하면 축포 + 메뉴 「중보 기도」 완료 표시
    const doneKey = 'my-prayer-notebook:together:' + notebookClock().date;
    let checked = new Set();
    try { checked = new Set(JSON.parse(localStorage.getItem(doneKey)) ?? []); } catch {}
    const allDone = () => rows.length > 0 && rows.every(r => checked.has(r.id));
    const markNav = () => {
      const nav = document.querySelector('.nav-pray');
      if (!nav) return;
      nav.classList.toggle('pray-complete', allDone());
      nav.innerHTML = allDone() ? '<span aria-hidden="true">✓</span> 중보 완료' : '<span aria-hidden="true">🙏</span> 중보 기도';
    };
    markNav();
    list.replaceChildren(...rows.sort((a, b) => b.at - a.at).map(r => {
      const li = element('li');
      li.classList.toggle('prayed', checked.has(r.id));
      li.addEventListener('click', event => {
        if (event.target.closest('button')) return;
        const was = allDone();
        checked.has(r.id) ? checked.delete(r.id) : checked.add(r.id);
        try { localStorage.setItem(doneKey, JSON.stringify([...checked])); } catch {}
        li.classList.toggle('prayed', checked.has(r.id));
        markNav();
        if (!was && allDone()) { fireworks('🎉 모두 중보했어요! 🎉'); playDrop(true); }
      });
      li.append(element('strong', r.name + (r.job ? ' ' + r.job : '')), element('p', r.text));
      // 함께 기도합니다: 누른 사람 이름을 모아 수를 보여 준다
      const prayed = r.prayed ?? [];
      const me = state.name || (masterMode ? '마스터' : '');
      const done = prayed.includes(me);
      const pray = element('button', (done ? '🙏 함께 기도했어요 · ' : '🙏 함께 기도합니다 · ') + prayed.length, 'together-pray' + (done ? ' done' : ''));
      pray.type = 'button';
      pray.title = prayed.join(', ');
      pray.onclick = async () => {
        if (!me || done) return;
        const { id, ...doc } = r;
        try { await sharedDb.doc('requests/' + id).set({ ...doc, prayed: [...prayed, me] }); } catch {}
        load();
      };
      li.append(pray);
      if (masterMode || (state.name && personKey(state.name) === personKey(r.name))) {
        const del = element('button', '삭제', 'together-del');
        del.type = 'button';
        del.onclick = async () => { if (!confirm('이 기도제목을 지울까요?')) return; try { await sharedDb.doc('requests/' + r.id).delete(); } catch {} load(); };
        li.append(del);
      }
      return li;
    }));
    if (!rows.length) list.append(element('li', '아직 올라온 기도제목이 없어요.', 'together-empty'));
  };
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = form.querySelector('textarea').value.trim();
    if (!text) return;
    if (!state.name) { alert('먼저 왼쪽 위 제목을 눌러 내 이름을 넣어 주세요.'); return; }
    let job = '';
    try { job = (await sharedDb.doc('partners/' + docKey(personKey(state.name))).get()).data()?.job ?? ''; } catch {}
    try { await sharedDb.collection('requests').add({ name: state.name, job, text, at: Date.now() }); }
    catch { alert('올리지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
    form.querySelector('textarea').value = '';
    load();
  });
  // 메뉴 「내 기도제목」 옆 중보 기도 버튼: 누르면 함께 중보하기 상자로 이동
  const go = element('a', '', 'nav-add nav-pray');
  go.href = '#';
  go.innerHTML = '<span aria-hidden="true">🙏</span> 중보 기도';
  go.addEventListener('click', event => { event.preventDefault(); load(); prayBox.showModal(); });
  (document.querySelector('.navigation .nav-add') ?? document.querySelector('.navigation').lastElementChild).after(go);
  load();
  window.loadTogether = load;
  setInterval(load, 60_000);
}

// 동역자: 「내 기도」를 누르면 내가 입력한 기도제목 목록부터 보여 준다.
const mineDialog = document.createElement('dialog');
mineDialog.className = 'status-dialog';
document.body.append(mineDialog);
let mineRun = 0;
async function openMine() {
  if (!state.name) { openEditor(); return; }
  const run = ++mineRun; // 두 번 눌려도 마지막 한 번만 그린다(중복 방지)
  if (!mineDialog.open) { mineDialog.replaceChildren(element('h2', '내 기도제목'), element('p', '불러오는 중…', 'together-empty')); mineDialog.showModal(); }
  const me = state.people.find(isMine);
  let notes = [], posts = [];
  try {
    const [n, r] = await Promise.all([sharedDb.collection('notes').get(), sharedDb.collection('requests').get()]);
    const mine = d => personKey(d.name) === personKey(state.name);
    notes = n.docs.map(d => ({ ...d.data(), id: d.id, _col: 'notes' })).filter(mine);
    posts = r.docs.map(d => ({ ...d.data(), id: d.id, _col: 'requests' })).filter(mine);
  } catch {}
  if (run !== mineRun) return;
  const list = (items, empty) => {
    const ul = element('ul', '', 'mine-list');
    ul.append(...(items.length ? items.map(t => element('li', t)) : [element('li', empty, 'together-empty')]));
    return ul;
  };
  // 내가 적은 기도·중보 글: 「응답받았어요」를 누르면 첫 화면 응답된 기도에 모두와 공유
  const answerable = (items, empty) => {
    const ul = element('ul', '', 'mine-list');
    ul.append(...(items.length ? items.map(item => {
      const li = element('li', item.text);
      if (item.answered) li.append(element('span', '🙌 응답됨', 'answered-badge'));
      else {
        const b = element('button', '🙌 응답받았어요', 'answer-btn');
        b.type = 'button';
        b.onclick = event => { event.stopPropagation(); markAnswered(item); };
        li.append(b);
      }
      return li;
    }) : empty ? [element('li', empty, 'together-empty')] : []));
    return ul;
  };
  const btn = (text, cls, onclick) => { const b = element('button', text, 'status-close ' + cls); b.type = 'button'; b.onclick = onclick; return b; };
  mineDialog.replaceChildren(
    element('h2', '내 기도제목'),
    ...(me?.topics?.length ? [list(me.topics, '')] : []),
    answerable(notes.filter(n => !n.shared).sort((a, b) => b.at - a.at), me?.topics?.length ? '' : '아직 입력한 기도제목이 없어요.'),
    btn('＋ 기도 내용 입력', '', () => { mineDialog.close(); openNote(false); }),
    btn('✎ 내 기도제목 수정하기', 'note-edit', () => {
      const own = notes.filter(n => !n.shared).sort((a, b) => b.at - a.at);
      if (!own.length && !me) { alert('아직 입력한 기도제목이 없어요.'); return; }
      if (!own.length) { mineDialog.close(); openEditor(me); return; }
      // 고칠 기도제목을 고른다
      mineDialog.replaceChildren(element('h2', '수정할 기도제목을 골라 주세요'),
        ...(me?.topics?.length ? [btn('✎ 기도제목 ' + me.topics.length + '개 (함께 고치기)', 'note-pick', () => { mineDialog.close(); openEditor(me); })] : []),
        ...own.map(n => btn(n.text, 'note-pick', () => { mineDialog.close(); openNote('edit', n); })),
        btn('뒤로', 'mine-close', openMine));
    }),
    btn('🙏 중보 기도로 올리기', 'note-share', () => { mineDialog.close(); openNote(true); }),
    btn('✎ 중보 기도 수정하기', 'note-edit', () => {
      if (!posts.length) { alert('아직 올린 중보 기도가 없어요.'); return; }
      if (posts.length === 1) { mineDialog.close(); openNote('edit', posts[0]); return; }
      // 여러 개면 고칠 글을 고른다
      mineDialog.replaceChildren(element('h2', '수정할 중보 기도를 골라 주세요'),
        ...posts.sort((a, b) => b.at - a.at).map(r => btn(r.text, 'note-pick', () => { mineDialog.close(); openNote('edit', r); })),
        btn('뒤로', 'mine-close', openMine));
    }),
    element('h2', '중보 기도로 올린 글', 'status-sub'),
    answerable(posts.sort((a, b) => b.at - a.at), '아직 올린 글이 없어요.'),
    btn('닫기', 'mine-close', () => mineDialog.close()));
  if (!mineDialog.open) mineDialog.showModal();
}

// 기도 내용 입력 창: 저장하기(내 목록에만) / 함께 중보하기(모두의 「함께 중보하기」 상자에도)
const noteDialog = document.createElement('dialog');
noteDialog.className = 'status-dialog';
noteDialog.innerHTML = `<h2>기도 내용 입력</h2>
  <textarea class="note-text" maxlength="300" rows="5" placeholder="기도 내용을 적어 주세요"></textarea>
  <div class="note-actions"><button type="button" class="status-close note-save">저장하기</button>
  <button type="button" class="status-close note-share">🙏 함께 중보하기</button></div>
  <button type="button" class="status-close mine-close note-cancel">취소</button>`;
document.body.append(noteDialog);
let editingPost = null;
function openNote(share, post) {
  editingPost = share === 'edit' ? post : null;
  if (editingPost) {
    noteDialog.querySelector('h2').textContent = post._col === 'notes' ? '내 기도제목 수정하기' : '중보 기도 수정하기';
    noteDialog.querySelector('.note-save').hidden = false;
    noteDialog.querySelector('.note-share').hidden = true;
    noteDialog.querySelector('.note-actions').style.gridTemplateColumns = '1fr';
    noteDialog.querySelector('.note-text').value = post.text;
    noteDialog.showModal();
    return;
  }
  noteDialog.querySelector('.note-share').hidden = false;
  noteDialog.querySelector('h2').textContent = share ? '중보 기도로 올리기' : '기도 내용 입력';
  noteDialog.querySelector('.note-save').hidden = share;
  noteDialog.querySelector('.note-share').textContent = share ? '🙏 올리기 (모두와 함께 기도)' : '🙏 함께 중보하기';
  noteDialog.querySelector('.note-actions').style.gridTemplateColumns = share ? '1fr' : '';
  noteDialog.querySelector('.note-text').value = '';
  noteDialog.showModal();
  noteDialog.querySelector('.note-text').focus();
}
noteDialog.querySelector('.note-cancel').onclick = () => { noteDialog.close(); openMine(); };
for (const [cls, share] of [['.note-save', false], ['.note-share', true]]) noteDialog.querySelector(cls).onclick = async () => {
  const text = noteDialog.querySelector('.note-text').value.trim();
  if (!text) return;
  if (!sharedDb || !state.name) { alert('먼저 이름을 넣고 들어와 주세요.'); return; }
  if (editingPost) {
    const { id, _col = 'requests', ...doc } = editingPost;
    try { await sharedDb.doc(_col + '/' + id).set({ ...doc, text, edited: Date.now() }); }
    catch { alert('저장하지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
    noteDialog.close();
    window.loadTogether?.();
    openMine();
    return;
  }
  try {
    await sharedDb.collection('notes').add({ name: state.name, text, shared: share, at: Date.now() });
    if (share) {
      let job = '';
      try { job = (await sharedDb.doc('partners/' + docKey(personKey(state.name))).get()).data()?.job ?? ''; } catch {}
      await sharedDb.collection('requests').add({ name: state.name, job, text, at: Date.now(), prayed: [] });
      window.loadTogether?.();
    }
  } catch { alert('저장하지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
  noteDialog.close();
  if (share) alert('함께 중보하기에 올렸어요. 모두가 함께 기도해요.');
  openMine();
};

// 모든 버튼: 누르면 녹색 ✔ 가 잠깐 떠오른다(눌렸다는 표시)
document.addEventListener('click', event => {
  // 상자(기도제목 카드·중보 글)를 눌러도 물방울 소리
  if (!event.target.closest('button, a, [role=button]') && event.target.closest('.people-list .card, .together-list li')) { playDrop(); return; }
  const target = event.target.closest('button, a, [role=button]');
  if (!target) return;
  playDrop(); // 모든 버튼: 물방울 소리
  const box = target.getBoundingClientRect();
  const tick = element('span', '✔', 'tap-check');
  tick.style.left = Math.min(innerWidth - 34, box.right - 16) + 'px';
  tick.style.top = Math.max(4, box.top - 14) + 'px';
  (target.closest('dialog[open]') ?? document.querySelector('dialog[open]') ?? document.body).append(tick); // 열린 창 위에도 보이게
  setTimeout(() => tick.remove(), 900);
}, true);

// 모두 기도하면 축포
function fireworks(text = '🎉 모두 기도했어요! 🎉') {
  const colors = ['#ff4f8b', '#ffd84f', '#4fffb0', '#4fc3ff', '#c39bff', '#ff9f43'];
  for (let burst = 0; burst < 3; burst++) setTimeout(() => {
    const x = innerWidth * (0.2 + 0.3 * burst), y = innerHeight * (0.3 + 0.1 * (burst % 2));
    for (let i = 0; i < 40; i++) {
      const p = element('span', '', 'firework');
      const angle = Math.random() * Math.PI * 2, dist = 80 + Math.random() * 160;
      p.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % colors.length]};--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist}px`;
      document.body.append(p);
      setTimeout(() => p.remove(), 1600);
    }
  }, burst * 350);
  const msg = element('div', text, 'firework-msg');
  document.body.append(msg);
  setTimeout(() => msg.remove(), 2600);
}

// 메뉴 맨 끝 「홈으로」: 처음 입장 화면으로
{
  const home = element('a', '', 'nav-add nav-home');
  home.href = '#';
  home.innerHTML = '<span aria-hidden="true">⌂</span> 홈으로';
  home.addEventListener('click', event => { event.preventDefault(); scrollTo(0, 0); document.querySelector('.brand-mark')?.click(); });
  document.querySelector('.navigation').append(home);
}

async function markAnswered(item) {
  if (!confirm('이 기도가 응답되었나요?\n첫 화면 「응답된 기도」에 올려 모두와 함께 감사해요.')) return;
  let job = item.job ?? '';
  try { if (!job) job = (await sharedDb.doc('partners/' + docKey(personKey(state.name))).get()).data()?.job ?? ''; } catch {}
  const { id, _col, ...doc } = item;
  try {
    await sharedDb.collection('answers').add({ name: state.name, job, text: item.text, at: Date.now() });
    await sharedDb.doc(_col + '/' + id).set({ ...doc, answered: Date.now() });
  } catch { alert('저장하지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
  fireworks('🙌 응답받았어요! 함께 감사해요 🙌');
  playDrop(true);
  window.loadTogether?.();
  openMine();
}
