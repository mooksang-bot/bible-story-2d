/* 화면 동작 */
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1600); };

  /* ---------- 탭 ---------- */
  function showTab(name) {
    document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
    $('#tab-read').hidden = name !== 'read';
    $('#tab-board').hidden = name !== 'board';
    if (name !== 'read') stopSpeak();
  }
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => showTab(b.dataset.tab));

  /* ---------- 이야기 보기 ---------- */
  const shelf = $('#shelf');
  shelf.innerHTML = STORIES.map((s, i) => `<button class="book" data-i="${i}"><span class="still">${ART.render(s.scenes[s.cover || 0].art)}</span>
    <b>${esc(s.title)}</b><em>${esc(s.sub || '')}</em><small>${esc(s.ref)} · ${s.scenes.length}장면</small></button>`).join('');
  shelf.querySelectorAll('.book').forEach(b => b.onclick = () => openStory(+b.dataset.i));

  let story = null, page = 0, playing = false;
  function openStory(i) {
    story = STORIES[i]; page = 0;
    $('#r-title').textContent = story.title; $('#r-ref').textContent = story.ref;
    shelf.hidden = true; $('#reader').hidden = false; drawPage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  /* 마지막 쪽은 '오늘의 가르침' */
  const pages = () => story.scenes.length + (story.lesson ? 1 : 0);
  const isLesson = () => page === story.scenes.length;
  const pageText = () => isLesson() ? `오늘의 가르침. ${story.lesson}` : story.scenes[page].text;
  function drawPage() {
    const art = $('#r-art'), lesson = isLesson();
    const sc = lesson ? story.scenes[story.cover || 0] : story.scenes[page];
    art.classList.remove('fade'); art.innerHTML = ART.render(sc.art); void art.offsetWidth; art.classList.add('fade');
    const t = $('#r-text');
    t.classList.toggle('lesson', lesson);
    t.innerHTML = lesson ? `<span class="lesson-seal">가르침</span>${esc(story.lesson)}<small>${esc(story.ref)}</small>` : esc(sc.text);
    $('#r-page').textContent = lesson ? '마무리' : `${page + 1} / ${story.scenes.length}`;
    $('#prev').disabled = page === 0; $('#next').disabled = page === pages() - 1;
  }
  function go(d) { const n = page + d; if (n < 0 || n >= pages()) return; page = n; drawPage(); if (playing) speak(); }
  $('#prev').onclick = () => go(-1);
  $('#next').onclick = () => go(1);
  $('#back').onclick = () => { stopSpeak(); $('#reader').hidden = true; shelf.hidden = false; };
  document.addEventListener('keydown', e => {
    if ($('#reader').hidden || $('#tab-read').hidden || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
  });

  /* 글씨 크기 */
  const SIZES = [17, 19, 22, 25];
  let fs = 1;
  try { const v = +localStorage.getItem('fs'); if (v >= 0 && v < SIZES.length && localStorage.getItem('fs') !== null) fs = v; } catch (e) {}
  function applyFs() { document.documentElement.style.fontSize = SIZES[fs] + 'px'; try { localStorage.setItem('fs', fs); } catch (e) {} }
  $('#fsDown').onclick = () => { if (fs > 0) { fs--; applyFs(); } };
  $('#fsUp').onclick = () => { if (fs < SIZES.length - 1) { fs++; applyFs(); } };
  applyFs();

  /* 읽어 주기 (브라우저 음성) */
  const synth = window.speechSynthesis;
  function koVoice() { return (synth.getVoices() || []).find(v => /^ko/i.test(v.lang)); }
  function speak() {
    if (!synth) { toast('이 브라우저는 읽어 주기를 지원하지 않습니다'); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(pageText());
    u.lang = 'ko-KR'; u.rate = .8; const v = koVoice(); if (v) u.voice = v;
    u.onend = () => { if (!playing) return; if (page < pages() - 1) setTimeout(() => playing && go(1), 700); else stopSpeak(); };
    synth.speak(u);
  }
  function stopSpeak() { playing = false; if (synth) synth.cancel(); $('#play').textContent = '▶ 읽어 주기'; }
  $('#play').onclick = () => { if (playing) return stopSpeak(); playing = true; $('#play').textContent = '■ 멈추기'; speak(); };

  $('#toBoard').onclick = () => {
    stopSpeak(); loadSample(STORIES.indexOf(story)); showTab('board'); generate();
  };

  /* ---------- 스토리보드 ---------- */
  const sample = $('#sample');
  sample.innerHTML += STORIES.map((s, i) => `<option value="${i}">${esc(s.title)}</option>`).join('');
  function loadSample(i) {
    const s = STORIES[i]; sample.value = i;
    $('#btitle').value = s.title; $('#script').value = s.scenes.map(x => x.text).join('\n\n');
  }
  sample.onchange = () => { if (sample.value !== '') loadSample(+sample.value); };
  $('#styleText').textContent = BOARD.STYLE;

  let scenes = [];
  const opt = () => ({ sec: $('#sec').value, cps: $('#cps').value });
  function generate() {
    const text = $('#script').value.trim();
    if (!text) { toast('대본을 먼저 넣어 주세요'); $('#script').focus(); return; }
    scenes = BOARD.build(text, opt()); renderBoard();
  }
  $('#gen').onclick = generate;

  const tc = s => { const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r.toFixed(1).padStart(4, '0')}`; };
  function renderStats() {
    const total = scenes.reduce((a, s) => a + s.dur, 0);
    $('#stats').textContent = `장면 ${scenes.length}개 · 나레이션 약 ${Math.floor(total / 60)}분 ${Math.round(total % 60)}초`;
    const cast = {}; scenes.forEach(s => s.chars.forEach(c => cast[c] = (cast[c] || 0) + 1));
    $('#cast').innerHTML = Object.keys(cast).length
      ? '<span><b>등장인물</b>모든 장면에서 같은 모습으로 묘사됩니다</span>' + Object.entries(cast).map(([c, n]) => `<span title="${esc(ART.CHARS[c].en)}"><b>${esc(ART.CHARS[c].name)}</b>${n}장면</span>`).join('')
      : '';
    scenes.forEach((s, i) => { const m = document.querySelector(`#sc${i} .meta`); if (m) m.innerHTML = metaHTML(s, i); });
  }
  const metaHTML = (s, i) => `<span class="no">#${i + 1}</span>${tc(s.start)} – ${tc(s.start + s.dur)} (${s.dur}초)`;
  function sceneHTML(s, i) {
    return `<div><div class="thumb">${ART.render(s.spec)}</div><div class="meta">${metaHTML(s, i)}</div></div>
      <div><textarea class="txt" rows="3" aria-label="장면 ${i + 1} 나레이션">${esc(s.text)}</textarea>
      <div class="p"><header>이미지 프롬프트<button data-copy="image">복사</button></header><pre>${esc(s.image)}</pre></div>
      <div class="p"><header>영상 프롬프트<button data-copy="video">복사</button></header><pre>${esc(s.video)}</pre></div></div>`;
  }
  function renderBoard() {
    $('#result').hidden = false;
    $('#scenes').innerHTML = scenes.map((s, i) => `<li class="scene" id="sc${i}">${sceneHTML(s, i)}</li>`).join('');
    renderStats();
    $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#scenes').addEventListener('click', e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const i = +b.closest('.scene').id.slice(2); copy(scenes[i][b.dataset.copy]);
  });
  $('#scenes').addEventListener('change', e => {
    if (!e.target.classList.contains('txt')) return;
    const li = e.target.closest('.scene'), i = +li.id.slice(2);
    BOARD.rebuildScene(scenes, i, e.target.value.trim(), opt());
    li.innerHTML = sceneHTML(scenes[i], i); renderStats();
  });

  function copy(text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
      .then(() => toast('복사했습니다'))
      .catch(() => { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); toast('복사했습니다'); });
  }
  $('#copyAllImg').onclick = () => copy(scenes.map((s, i) => `[장면 ${i + 1}]\n${s.image}`).join('\n\n'));

  const srtTime = s => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
  const csvCell = v => `"${String(v).replace(/"/g, '""')}"`;
  const EXPORT = {
    txt: () => [`# ${title()}`, `그림체: ${BOARD.STYLE}`, ''].concat(scenes.map((s, i) =>
      `[장면 ${i + 1}] ${tc(s.start)} – ${tc(s.start + s.dur)}\n나레이션: ${s.text}\n\n이미지 프롬프트:\n${s.image}\n\n영상 프롬프트:\n${s.video}\n`)).join('\n'),
    csv: () => '﻿' + [['장면', '시작', '끝', '길이(초)', '나레이션', '등장인물', '이미지 프롬프트', '영상 프롬프트']].concat(scenes.map((s, i) =>
      [i + 1, tc(s.start), tc(s.start + s.dur), s.dur, s.text, s.chars.map(c => ART.CHARS[c].name).join(' '), s.image, s.video])).map(r => r.map(csvCell).join(',')).join('\r\n'),
    srt: () => scenes.map((s, i) => `${i + 1}\n${srtTime(s.start)} --> ${srtTime(s.start + s.dur)}\n${s.text}\n`).join('\n'),
    json: () => JSON.stringify({ title: title(), style: BOARD.STYLE, scenes: scenes.map((s, i) => ({ no: i + 1, start: s.start, duration: s.dur, narration: s.text, characters: s.chars.map(c => ART.CHARS[c].name), imagePrompt: s.image, videoPrompt: s.video })) }, null, 2)
  };
  const title = () => $('#btitle').value.trim() || '스토리보드';
  document.querySelectorAll('[data-dl]').forEach(b => b.onclick = () => {
    const k = b.dataset.dl, type = { txt: 'text/plain', csv: 'text/csv', srt: 'application/x-subrip', json: 'application/json' }[k];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([EXPORT[k]()], { type: type + ';charset=utf-8' }));
    a.download = `${title()}.${k}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
})();
