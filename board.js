/* 스토리보드 엔진 — 대본을 장면으로 나누고, 장면마다 그림 정보와 Flow용 이미지·영상 프롬프트를 만든다 */
(function () {
  const STYLE = '2D Korean traditional minhwa folk painting, flat obangsaek colors (red, blue, yellow, white, black), ' +
    'confident ink-brush outlines, aged hanji paper texture, stylized scroll clouds and rounded five-peak mountains, ' +
    'warm and dignified storybook mood for a family audience, characters in modest fully-covering hanbok-like robes, wholesome, no text, no letters, 16:9';

  /* 낱말 → 그림 요소 + 영어 묘사 */
  const KEYS = [
    { k: ['폭풍', '풍랑', '홍수', '큰 비', '비가 쏟', '비가 내'], en: 'a raging storm with towering curled waves', set: s => { s.sky = 'storm'; s.water = 'storm'; s.clouds = 4; } },
    { k: ['갈라지', '갈라져'], en: 'the sea split into two walls of water with a dry path between', set: s => { s.water = 'parted'; } },
    { k: ['시냇', '강가', '강물', '시내 '], en: 'a small winding stream', set: s => { s.water = s.water || 'stream'; } },
    { k: ['바다', '홍해', '물 위', '바닷'], en: 'a wide sea with patterned waves', set: s => { s.water = s.water || 'calm'; } },
    { k: ['밤', '어둠', '캄캄', '별들'], en: 'a deep indigo night sky with stars', set: s => { if (s.sky !== 'storm') s.sky = 'night'; s.sun = s.sun || 'moon'; } },
    { k: ['태초', '혼돈'], en: 'primordial darkness over the deep waters', set: s => { s.sky = 'void'; s.clouds = 0; s.water = s.water || 'calm'; } },
    { k: ['새벽', '아침'], en: 'soft dawn light', set: s => { s.sky = s.sky || 'dawn'; } },
    { k: ['저녁', '해 질'], en: 'warm sunset glow', set: s => { s.sky = s.sky || 'dusk'; } },
    { k: ['해와 달', '해는', '달은'], en: 'a red sun and a white moon together in the sky', set: s => { s.sun = 'both'; } },
    { k: ['빛', '영광', '음성'], en: 'radiant golden rays of divine light from above', item: 'rays', set: s => { s.sky = s.sky || 'light'; } },
    { k: ['산이', '산에', '산들', '산을', '높은 산', '시내산'], en: 'rounded layered mountains', set: s => { s.mountains = true; } },
    { k: ['광야', '사막', '애굽', '모래'], en: 'a sandy wilderness', set: s => { s.ground = 'desert'; } },
    { k: ['들판', '동산', '풀', '땅'], en: 'green rolling fields', set: s => { s.ground = s.ground || 'grass'; } },
    { k: ['방주'], en: 'a huge wooden ark with a Korean tiled-roof cabin', item: 'ark' },
    { k: ['배에 올', '배를 타', '배가', '배에서', '배를 '], en: 'a small wooden sailing boat', item: 'boat', set: s => { s.water = s.water || 'calm'; } },
    { k: ['비둘기', '새가', '새들'], en: 'a white dove carrying an olive leaf', item: 'dove' },
    { k: ['무지개'], en: 'a bright rainbow arching across the sky', item: 'rainbow' },
    { k: ['돌판', '계명'], en: 'two stone tablets engraved with commandments', item: 'tablets' },
    { k: ['떨기', '불이', '불꽃'], en: 'a bush burning with bright flames that does not burn up', item: 'bush' },
    { k: ['나무', '열매'], en: 'a fruit tree with red fruits', item: 'tree' },
    { k: ['뱀'], en: 'a green serpent', item: 'snake' },
    { k: ['큰 물고기', '고래'], en: 'an enormous fish in the sea', item: 'fish', set: s => { s.water = s.water || 'calm'; } },
    { k: ['물고기'], en: 'small red fish', item: 'smallfish' },
    { k: ['성문', '성읍', '성에', '도시', '왕궁', '니느웨', '예루살렘', '성전'], en: 'a walled city with a Korean palace gate pavilion', item: 'city' },
    { k: ['마구간', '구유'], en: 'a thatched-roof stable with a baby in a manger', item: 'stable' },
    { k: ['큰 별', '별을 따라'], en: 'a great shining guiding star', item: 'bigstar', set: s => { s.sky = 'night'; } },
    { k: ['양을', '양 떼', '양들', '어린 양'], en: 'fluffy white sheep', item: 'sheep' },
    { k: ['짐승', '동물'], en: 'pairs of animals: a minhwa tiger, a deer and a crane', item: 'animals' },
    { k: ['나귀'], en: 'a gray donkey', item: 'donkey' },
    { k: ['돌 다섯', '돌을', '매끄러운 돌'], en: 'smooth stones', item: 'stones' },
    { k: ['거문고', '수금', '찬양'], en: 'a geomungo zither', item: 'harp' },
    { k: ['황금', '예물', '유향', '몰약'], en: 'treasure boxes of gold, frankincense and myrrh', item: 'gifts' },
    { k: ['박넝쿨', '넝쿨'], en: 'a leafy gourd vine giving shade', item: 'plant' },
    { k: ['보리', '이삭', '밭에서', '밭 주인'], en: 'a golden barley field at harvest', item: 'field' },
    { k: ['곡식단', '볏단'], en: 'bundled sheaves of grain', item: 'sheaves' },
    { k: ['곡식을 구', '자루', '양식'], en: 'sacks of grain', item: 'sacks' },
    { k: ['구덩이', '웅덩이'], en: 'a deep empty pit in the ground', item: 'pit' },
    { k: ['옥에', '감옥', '갇히', '갇혔'], en: 'a dim prison cell seen through wooden bars', item: 'bars', set: s => { s.sky = 'night'; } },
    { k: ['잔치', '잔칫상', '풍악'], en: 'a festive table laden with Korean dishes', item: 'table' },
    { k: ['돼지'], en: 'a few pigs in a dusty pen', item: 'pigs' },
    { k: ['기와집', '부잣집', '아버지 집', '대궐'], en: 'a traditional Korean tiled-roof hanok house', item: 'house' },
    { k: ['주막', '초가'], en: 'a thatched-roof roadside inn', item: 'hut' },
    { k: ['제단'], en: 'a stone altar with a small fire', item: 'altar' },
    { k: ['소나무', '숲'], en: 'pine trees', set: s => { s.pines = [[110, 510, 1.2], [870, 505, 1.1]]; } }
  ];
  const POSE = [
    { k: ['물매', '던지'], p: 'sling' }, { k: ['지팡이'], p: 'staff' }, { k: ['창을', '창 '], p: 'spear' },
    { k: ['무릎', '엎드', '회개', '경배'], p: 'kneel' }, { k: ['기도', '찬양', '동행'], p: 'pray' },
    { k: ['외치', '손을 들', '내밀', '이르시'], p: 'raise' }, { k: ['앉', '쉬'], p: 'sit' }, { k: ['드리'], p: 'gift' }, { k: ['쓰러'], p: 'fallen' }, { k: ['끌어안', '목을 안', '붙들고'], p: 'hug' }, { k: ['품에 안'], p: 'carry' }, { k: ['이고'], p: 'sack' }
  ];
  const MOOD = { storm: 'dramatic and tense', night: 'quiet and holy', void: 'mysterious and still', light: 'awe-filled and radiant', dawn: 'peaceful and hopeful', dusk: 'warm and reflective', day: 'bright and gentle' };

  const has = (t, arr) => arr.some(w => t.includes(w));

  function findChars(text) {
    const out = [];
    for (const [id, ch] of Object.entries(ART.CHARS)) if (has(text, ch.alias)) out.push(id);
    return out.filter(id => !(id === 'people' && out.length > 1)).slice(0, 4);
  }

  function sceneSpec(text, prev) {
    const s = { items: [], figs: [] }, en = [];
    KEYS.forEach(r => {
      if (!has(text, r.k)) return;
      if (r.item && s.items.some(i => i.t === r.item)) return;
      if (r.item === 'smallfish' && s.items.some(i => i.t === 'fish')) return;
      if (r.item === 'boat' && s.items.some(i => i.t === 'ark')) return;
      if (r.set) r.set(s);
      if (r.item) s.items.push({ t: r.item });
      en.push(r.en);
    });
    if (!s.sky) s.sky = prev && prev.sky !== 'void' && prev.sky !== 'light' && !en.length ? prev.sky : 'day';
    if (s.sky === 'day' && !s.sun && !s.water) s.sun = 'sun';
    if (!s.water && !s.ground) s.ground = 'grass';
    if (!s.mountains && s.sky !== 'void' && s.water !== 'storm' && s.water !== 'parted') s.mountains = !s.items.some(i => i.t === 'city');
    const chars = findChars(text);
    const pose = (POSE.find(p => has(text, p.k)) || {}).p || 'stand';
    const onWater = s.water && s.water !== 'stream' && s.water !== 'parted';
    if (chars.length && onWater && s.water !== 'storm') s.ground = 'shore';
    const big = s.items.find(i => ['city', 'hut', 'stable', 'house', 'ark', 'tree', 'bush', 'tablets', 'plant', 'pigs', 'table'].includes(i.t));
    const x0 = onWater ? 90 : big ? 170 : 300, x1 = onWater ? 300 : big ? 420 : 660;
    const drawable = s.water === 'storm' ? [] : chars;
    drawable.forEach((c, i) => {
      const x = drawable.length === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (drawable.length - 1);
      const sc = c === 'goliath' ? 2 : drawable.length > 2 ? 1 : 1.25;
      s.figs.push({ c, x, y: onWater ? 505 : 490, s: sc, pose: i === 0 ? pose : (pose === 'sling' || pose === 'fallen' ? 'stand' : pose), flip: i > 0 && i === drawable.length - 1 });
    });
    return { spec: s, en, chars };
  }

  function splitScript(text, maxChars) {
    const paras = text.replace(/\r/g, '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    const out = [];
    paras.forEach(p => {
      const sents = p.replace(/\n/g, ' ').match(/[^.!?。]+[.!?。]+["'”’」)]*|[^.!?。]+$/g) || [p];
      let cur = '';
      sents.map(x => x.trim()).filter(Boolean).forEach(x => {
        if (cur && (cur + ' ' + x).replace(/\s/g, '').length > maxChars) { out.push(cur); cur = x; }
        else cur = cur ? cur + ' ' + x : x;
      });
      if (cur) out.push(cur);
    });
    return out;
  }

  const CAMERAS = ['slow cinematic pan from left to right', 'gentle slow zoom in', 'slow upward tilt revealing the sky', 'gentle slow zoom out', 'slow pan from right to left'];

  function prompts(scene, i, total, sec) {
    const { spec, en, chars, text } = scene;
    const charDesc = chars.map(c => `${ART.CHARS[c].name}(${ART.CHARS[c].en})`);
    const subject = en.length ? en.join(', ') : 'a quiet landscape of hills and pine trees';
    const image = `${STYLE}. Scene ${i + 1} of ${total}: ${subject}.` +
      (charDesc.length ? ` Characters: ${charDesc.join('; ')}.` : '') +
      ` Mood: ${MOOD[spec.sky] || MOOD.day}. Story context (Korean): "${text}"`;
    const motion = [];
    if (spec.clouds !== 0 && spec.sky !== 'void') motion.push('clouds drift slowly');
    if (spec.water === 'storm') motion.push('waves crash and the boat rocks');
    else if (spec.water === 'parted') motion.push('water walls ripple while people walk through');
    else if (spec.water) motion.push('waves ripple softly');
    if (spec.items.some(i => i.t === 'rays' || i.t === 'bigstar')) motion.push('golden light glows and pulses');
    if (spec.items.some(i => i.t === 'bush' || i.t === 'altar')) motion.push('flames flicker');
    if (spec.items.some(i => i.t === 'dove')) motion.push('the dove flaps its wings');
    if (chars.length) motion.push('characters move subtly with small natural gestures');
    const cam = spec.water === 'storm' ? 'slow swaying camera like a rocking boat' : spec.sky === 'void' ? 'very slow push-in from darkness' : CAMERAS[i % CAMERAS.length];
    const video = `Animate this Korean minhwa-style 2D illustration. Camera: ${cam}. Motion: ${motion.join(', ') || 'subtle parallax between layers'}. ` +
      `Keep the flat painted hanji look and ink outlines, keep characters consistent, no new characters, no text. Duration ${sec}s.`;
    return { image, video };
  }

  function build(text, opt) {
    const sec = +opt.sec || 8, cps = +opt.cps || 6;
    const parts = splitScript(text, Math.max(10, Math.round(sec * cps)));
    let prev = null, t = 0;
    const scenes = parts.map(p => {
      const r = sceneSpec(p, prev); prev = r.spec;
      const dur = Math.max(2, Math.round(p.replace(/\s/g, '').length / cps * 10) / 10);
      const sc = { text: p, ...r, start: t, dur }; t += dur; return sc;
    });
    scenes.forEach((s, i) => Object.assign(s, prompts(s, i, scenes.length, sec)));
    return scenes;
  }

  function rebuildScene(scenes, i, text, opt) {
    const r = sceneSpec(text, i ? scenes[i - 1].spec : null);
    Object.assign(scenes[i], { text, ...r });
    Object.assign(scenes[i], prompts(scenes[i], i, scenes.length, +opt.sec || 8));
    let t = 0;
    scenes.forEach(s => { s.dur = Math.max(2, Math.round(s.text.replace(/\s/g, '').length / (+opt.cps || 6) * 10) / 10); s.start = t; t += s.dur; });
  }

  window.BOARD = { build, rebuildScene, STYLE };
})();
