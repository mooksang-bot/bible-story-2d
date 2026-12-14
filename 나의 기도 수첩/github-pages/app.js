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
  const list = window.DAILY_VERSES;
  if (!list?.length) return undefined;
  const day = Math.floor(Date.parse(date + 'T00:00:00Z') / 86400000);
  const [reference, text] = list[(day * 3 + periodNames.indexOf(key)) % list.length];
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

function renderPeople() {
  const cards = state.people.map(person => {
    const card = element('li', '', 'card');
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
  byId('new-person').hidden = false;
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
  if (added) playDrop(complete);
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

// 아래 메뉴(저녁 기도·기도제목) 옆 이름 추가 버튼: 마스터·일반 모두
{
  const add = element('a', '', 'nav-add');
  add.href = '#';
  add.innerHTML = masterMode ? '<span aria-hidden="true">＋</span> 이름 추가' : '<span aria-hidden="true">✎</span> 내 기도';
  add.addEventListener('click', event => { event.preventDefault(); openEditor(); });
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
    <div class="gate-icons">
      <button type="button" data-role="master"><span>👑</span>마스터 모드</button>
      <button type="button" data-role="guest"><span>🙏</span>일반 입장</button>
    </div>
    <form class="gate-form" hidden>
      <p class="gate-title"></p>
      <input type="password" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="비밀번호">
      <p class="gate-error" hidden>비밀번호가 맞지 않아요.</p>
      <div class="gate-actions"><button type="button" class="gate-back">뒤로</button><button type="submit" class="primary-button">들어가기</button></div>
    </form></div>`;
  document.body.append(gate);
  const gateForm = gate.querySelector('.gate-form');
  const input = gateForm.querySelector('input');
  let role;
  for (const button of gate.querySelectorAll('[data-role]')) button.addEventListener('click', () => {
    role = button.dataset.role;
    gate.querySelector('.gate-icons').hidden = true;
    gateForm.hidden = false;
    gateForm.querySelector('.gate-title').textContent = button.textContent.trim() + ' 비밀번호';
    gateForm.querySelector('.gate-error').hidden = true;
    input.value = '';
    input.focus();
  });
  gateForm.querySelector('.gate-back').addEventListener('click', () => {
    gateForm.hidden = true;
    gate.querySelector('.gate-icons').hidden = false;
  });
  gateForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (await sha(input.value.trim()) !== HASH[role]) {
      gateForm.querySelector('.gate-error').hidden = false;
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
      gate.querySelector('.gate-icons').hidden = false;
      gate.hidden = false;
    }
  });
  // 왼쪽 위 ✦ 를 누르면 입장 화면을 다시 띄워 마스터/일반을 바꿀 수 있다.
  document.querySelector('.brand-mark')?.addEventListener('click', event => {
    event.stopPropagation();
    gateForm.hidden = true;
    gate.querySelector('.gate-icons').hidden = false;
    gate.hidden = false;
  });
}

// 아래 메뉴를 누르면 잠깐 네온 빛
for (const link of document.querySelectorAll('.navigation a')) link.addEventListener('pointerdown', () => {
  link.classList.add('neon');
  setTimeout(() => link.classList.remove('neon'), 600);
});
