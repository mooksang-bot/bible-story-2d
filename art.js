/* 민화풍 2D 장면 그리기 엔진 — 장면 정보(spec)를 받아 SVG 문자열을 만든다 */
(function () {
  const W = 960, H = 540, HORIZON = 400;
  const C = {
    ink: '#2b2420', red: '#b8372b', blue: '#2f5d8a', green: '#4f7a4a', jade: '#5f9b8c',
    yellow: '#d9a62e', white: '#f7f0e1', skin: '#f0d2a6', brown: '#7a4e2d', sand: '#e2c98f',
    gray: '#8c877c', gold: '#e0b444', black: '#1d1a17'
  };
  const SKY = {
    day: ['#f3e7c9', '#e6d6ae'], dawn: ['#f6d9b8', '#ecc59a'], dusk: ['#e9b98a', '#c9825c'],
    night: ['#27304a', '#465071'], storm: ['#7f7f79', '#b3ad9e'], void: ['#15120f', '#2b2420'],
    light: ['#fff6dc', '#f3e2b0']
  };

  /* 등장인물 — 그림과 프롬프트가 같은 모습을 쓰도록 한곳에서 정의 */
  const CHARS = {
    adam: { name: '아담', alias: ['아담', '사람'], robe: '#8a6a3a', hair: 'long', en: 'a young man with long black hair in a simple woven-leaf garment' },
    eve: { name: '하와', alias: ['하와', '이브'], robe: '#6f8f5a', hair: 'longf', en: 'a young woman with long braided black hair in a simple woven-leaf garment' },
    noah: { name: '노아', alias: ['노아'], robe: '#3e5f7a', hair: 'topknot', beard: '#f2efe6', en: 'an elderly man with a long white beard and topknot, wearing a deep-blue hemp robe' },
    moses: { name: '모세', alias: ['모세'], robe: '#8a4a2f', hair: 'topknot', beard: '#bdb8ad', en: 'an old man with a gray beard holding a wooden staff, wearing a rust-brown robe' },
    pharaoh: { name: '바로', alias: ['바로', '파라오'], robe: C.yellow, hair: 'crown', en: 'a stern king with a golden crown and golden robe' },
    david: { name: '다윗', alias: ['다윗'], robe: C.red, hair: 'topknot', young: true, en: 'a shepherd boy with tied-up black hair in a short red robe' },
    goliath: { name: '골리앗', alias: ['골리앗', '거인'], robe: '#5a5a55', hair: 'helmet', beard: C.black, en: 'a giant warrior in dark bronze armor and helmet holding a long spear' },
    jonah: { name: '요나', alias: ['요나'], robe: C.jade, hair: 'topknot', beard: C.black, en: 'a middle-aged man with a black beard in a jade-green robe' },
    king: { name: '왕', alias: ['왕', '임금'], robe: C.red, hair: 'crown', beard: C.black, en: 'a king in a crimson dragon robe with a golden crown' },
    mary: { name: '마리아', alias: ['마리아'], robe: C.blue, hair: 'veil', en: 'a young woman with a white veil and an indigo-blue robe' },
    angel: { name: '천사', alias: ['천사'], robe: '#fbf7ee', hair: 'long', halo: true, wings: true, en: 'an angel in a flowing white robe with soft golden halo and white wings' },
    shepherd: { name: '목자', alias: ['목자', '목동'], robe: '#9c8b6a', hair: 'band', beard: '#5a4a3a', en: 'a humble shepherd with a headband and a straw-colored robe' },
    magi: { name: '동방박사', alias: ['박사', '동방박사'], robe: '#6a4a7a', hair: 'gat', beard: '#d9d4c8', en: 'a wise traveler from the east in a purple robe and tall black gat hat, carrying a treasure box' },
    jacob: { name: '야곱', alias: ['야곱'], robe: '#7a5a3a', hair: 'gat', beard: '#f2efe6', en: 'a frail old father with a long white beard, brown robe and black gat hat' },
    joseph: { name: '요셉', alias: ['요셉'], robe: C.red, hair: 'topknot', saekdong: true, en: 'Joseph, a handsome young man in a rainbow-striped saekdong robe' },
    brother: { name: '형들', alias: ['형들', '형님'], robe: '#8c7a5a', hair: 'band', beard: '#3a3028', en: 'Joseph\'s older brothers, bearded shepherds in plain brown robes with headbands' },
    ruth: { name: '룻', alias: ['룻'], robe: '#c9606a', hair: 'bun', en: 'Ruth, a modest young woman in a pink-red hanbok with her hair in a neat low bun' },
    naomi: { name: '나오미', alias: ['나오미', '시어머니'], robe: '#4a4a5a', hair: 'graybun', en: 'Naomi, an elderly woman with gray hair in a bun, wearing a dark gray hanbok' },
    boaz: { name: '보아스', alias: ['보아스'], robe: C.jade, hair: 'gat', beard: C.black, en: 'Boaz, a dignified landowner with a black beard, jade robe and gat hat' },
    father: { name: '아버지', alias: ['아버지', '아버님', '아비'], robe: '#f2ece0', hair: 'gat', beard: '#f2efe6', en: 'a kind elderly father with a white beard in a white scholar robe and black gat hat' },
    son: { name: '작은아들', alias: ['작은아들', '아들이', '아우'], robe: '#b07a3a', hair: 'topknot', en: 'a young son with a topknot in a worn ochre robe' },
    elder: { name: '큰아들', alias: ['큰아들'], robe: C.blue, hair: 'topknot', beard: C.black, en: 'the elder son, a hard-working man with a short black beard in an indigo robe' },
    hannah: { name: '한나', alias: ['한나'], robe: '#6a4a7a', hair: 'bun', en: 'Hannah, a gentle woman in a purple hanbok with her hair in a low bun' },
    elkanah: { name: '엘가나', alias: ['엘가나', '남편'], robe: '#3e5f7a', hair: 'gat', beard: C.black, en: 'Elkanah, a kind husband with a black beard, blue robe and gat hat' },
    eli: { name: '엘리', alias: ['엘리', '제사장'], robe: '#f7f2e6', hair: 'priest', beard: '#f2efe6', en: 'an old priest with a white beard in a white robe and tall ceremonial hat' },
    samuel: { name: '사무엘', alias: ['사무엘'], robe: '#f7f2e6', hair: 'topknot', young: true, en: 'the boy Samuel with a small topknot in a little white robe' },
    traveler: { name: '나그네', alias: ['나그네', '강도 만난'], robe: '#b9ab90', hair: 'topknot', beard: '#3a3028', en: 'an injured traveler in torn plain robes' },
    samaritan: { name: '사마리아 사람', alias: ['사마리아'], robe: '#8a4a2f', hair: 'band', beard: C.black, en: 'a compassionate Samaritan with a black beard, headband and rust-brown robe' },
    jesus: { name: '예수', alias: ['예수'], robe: '#f7f2e6', hair: 'long', beard: '#3a2a1d', halo: true, sash: true, en: 'Jesus with long dark hair and beard, white robe with a red sash and a soft golden halo' },
    people: { name: '백성', alias: ['백성', '사람들', '무리', '군대', '종들', '일꾼'], robe: '#c9b89a', hair: 'topknot', en: 'common villagers in plain undyed hanbok' }
  };

  let uid = 0;
  const wrap = (x, y, s, inner, cls, flip) =>
    `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><g${cls ? ` class="${cls}"` : ''}>${inner}</g></g>`;
  const ST = `stroke="${C.ink}" stroke-linejoin="round" stroke-linecap="round"`;

  function rng(seed) { let s = seed >>> 0 || 7; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  /* ---------- 배경 ---------- */
  function sunMoon(kind) {
    const sun = `<circle cx="790" cy="105" r="46" fill="${C.red}" ${ST} stroke-width="3"/>`;
    const moon = `<circle cx="170" cy="105" r="38" fill="${C.white}" ${ST} stroke-width="3"/>`;
    return kind === 'sun' ? sun : kind === 'moon' ? moon : kind === 'both' ? sun + moon : '';
  }
  function stars(seed) {
    const r = rng(seed); let s = '';
    for (let i = 0; i < 34; i++) {
      const x = r() * W, y = r() * 300, k = 2 + r() * 3;
      s += `<path d="M${x} ${y - k}L${x + k * .3} ${y - k * .3}L${x + k} ${y}L${x + k * .3} ${y + k * .3}L${x} ${y + k}L${x - k * .3} ${y + k * .3}L${x - k} ${y}L${x - k * .3} ${y - k * .3}Z" fill="#f3e2a0"/>`;
    }
    return `<g class="twinkle">${s}</g>`;
  }
  function cloud(x, y, s, fill) {
    return wrap(x, y, s, `<path d="M-60 10C-70-10-45-25-30-12C-25-35 10-38 15-15C25-30 55-25 52-5C70-5 72 15 55 18L-50 18C-62 18-64 12-60 10Z" fill="${fill}" ${ST} stroke-width="2.5"/>
      <path d="M-22 6c0-10 14-10 14-2c0 6-8 6-8 1M18 7c0-9 12-9 12-2c0 5-7 5-7 1" fill="none" ${ST} stroke-width="2"/>`, 'drift');
  }
  function peak(cx, base, w, h, fill) {
    return `<path d="M${cx - w} ${base}C${cx - w * .5} ${base} ${cx - w * .45} ${base - h} ${cx} ${base - h}C${cx + w * .45} ${base - h} ${cx + w * .5} ${base} ${cx + w} ${base}Z" fill="${fill}" ${ST} stroke-width="3"/>
      <path d="M${cx - w * .25} ${base - h * .7}q${w * .12} ${h * .15} ${w * .05} ${h * .4}M${cx + w * .15} ${base - h * .55}q${w * .1} ${h * .12} ${w * .02} ${h * .35}" fill="none" ${ST} stroke-width="2" opacity=".7"/>`;
  }
  function mountains() {
    return [[90, 120, 175], [330, 140, 215], [600, 150, 230], [860, 130, 185]].map(p => peak(p[0], HORIZON + 5, p[1], p[2], C.jade)).join('') +
      [[210, 110, 120], [470, 120, 140], [740, 115, 125]].map(p => peak(p[0], HORIZON + 8, p[1], p[2], C.green)).join('');
  }
  function waveRows(y0, rows, x0, x1, r, color) {
    let s = '';
    for (let i = 0; i < rows; i++) {
      const y = y0 + i * r * 1.6, off = i % 2 ? r : 0;
      let d = `M${x0 - r * 2 + off} ${y}`;
      for (let x = x0 - r * 2 + off; x < x1 + r * 2; x += r * 2) d += `a${r} ${r * .7} 0 0 1 ${r * 2} 0`;
      s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="3"/>`;
    }
    return s;
  }
  function water(kind) {
    if (kind === 'parted') {
      return `<path d="M0 ${HORIZON - 20}L400 ${HORIZON - 20}L300 ${H}L0 ${H}Z" fill="#3f6f97" ${ST} stroke-width="3"/>
        <path d="M560 ${HORIZON - 20}L${W} ${HORIZON - 20}L${W} ${H}L660 ${H}Z" fill="#3f6f97" ${ST} stroke-width="3"/>
        <path d="M400 ${HORIZON - 20}L560 ${HORIZON - 20}L660 ${H}L300 ${H}Z" fill="${C.sand}" ${ST} stroke-width="3"/>
        <g class="bob"><clipPath id="pl${uid}"><path d="M0 ${HORIZON - 20}L400 ${HORIZON - 20}L300 ${H}L0 ${H}Z"/></clipPath>
        <clipPath id="pr${uid}"><path d="M560 ${HORIZON - 20}L${W} ${HORIZON - 20}L${W} ${H}L660 ${H}Z"/></clipPath>
        <g clip-path="url(#pl${uid})">${waveRows(HORIZON, 6, 0, 420, 18, '#dfe9ee')}</g>
        <g clip-path="url(#pr${uid})">${waveRows(HORIZON, 6, 540, W, 18, '#dfe9ee')}</g></g>`;
    }
    if (kind === 'storm') {
      let curls = '';
      for (let x = -40; x < W; x += 170)
        curls += `<path d="M${x} 450C${x + 30} 360 ${x + 115} 355 ${x + 125} 405C${x + 105} 388 ${x + 82} 398 ${x + 92} 418" fill="none" stroke="#eef3f3" stroke-width="5" stroke-linecap="round"/>`;
      return `<rect y="${HORIZON - 30}" width="${W}" height="${H}" fill="#2f4f6f"/><g class="sway">${curls}${waveRows(470, 4, 0, W, 22, '#cfdde3')}</g>`;
    }
    if (kind === 'stream') {
      return `<path d="M0 470C200 440 300 500 520 470S820 440 ${W} 470L${W} 515C800 490 640 530 480 512S160 500 0 520Z" fill="#5b8bb0" ${ST} stroke-width="2.5"/>`;
    }
    return `<rect y="${HORIZON + 8}" width="${W}" height="${H}" fill="#3f6f97"/><g class="bob">${waveRows(HORIZON + 28, 5, 0, W, 20, '#dfe9ee')}</g>`;
  }
  function ground(kind) {
    if (kind === 'shore') return `<path d="M0 430Q140 420 260 450T420 ${H}L0 ${H}Z" fill="${C.sand}" ${ST} stroke-width="3"/>`;
    const fill = kind === 'desert' ? C.sand : '#9db37a';
    let tufts = '';
    if (kind !== 'desert') for (let x = 40; x < W; x += 110) tufts += `<path d="M${x} ${470 + (x % 3) * 18}l6-14l4 12l6-16l4 18" fill="none" ${ST} stroke-width="2"/>`;
    else tufts = `<path d="M60 470Q300 440 520 480M380 515Q640 480 900 505" fill="none" ${ST} stroke-width="2" opacity=".5"/>`;
    return `<path d="M0 ${HORIZON}Q240 382 480 398T${W} 392L${W} ${H}L0 ${H}Z" fill="${fill}" ${ST} stroke-width="3"/>${tufts}`;
  }
  function pine(x, y, s) {
    return wrap(x, y, s, `<path d="M0 0C-6-40 12-70-4-112" fill="none" stroke="${C.brown}" stroke-width="11" stroke-linecap="round"/>
      <path d="M0 0C-6-40 12-70-4-112" fill="none" ${ST} stroke-width="1.5"/>
      <ellipse cx="-20" cy="-80" rx="32" ry="10" fill="${C.green}" ${ST} stroke-width="2.5"/>
      <ellipse cx="16" cy="-58" rx="28" ry="9" fill="${C.green}" ${ST} stroke-width="2.5"/>
      <ellipse cx="-4" cy="-112" rx="42" ry="12" fill="${C.green}" ${ST} stroke-width="2.5"/>`);
  }

  /* ---------- 인물 ---------- */
  function figure(f) {
    const ch = typeof f.c === 'string' ? (CHARS[f.c] || CHARS.people) : f.c;
    const pose = f.pose || 'stand';
    const low = pose === 'kneel' || pose === 'sit';
    const T = low ? -50 : -70, up = low ? 22 : 0;
    const robe = ch.robe, sk = C.skin;
    let back = '', body = '', head = '', arms = '';
    if (ch.wings) back += `<path d="M-10-70C-60-110-70-60-40-30C-30-45-20-50-10-50Z M10-70C60-110 70-60 40-30C30-45 20-50 10-50Z" fill="#fffaf0" ${ST} stroke-width="2"/>`;
    if (ch.halo) back += `<circle cx="0" cy="-88" r="22" fill="none" stroke="${C.gold}" stroke-width="4"/>`;
    if (ch.hair === 'long' || ch.hair === 'longf') back += `<path d="M-15-92Q-20-70-16-56L16-56Q20-70 15-92Z" fill="${C.black}"/>`;
    if (ch.hair === 'veil') back += `<path d="M-19-86Q0-118 19-86L24-58L-24-58Z" fill="#f4efe4" ${ST} stroke-width="2.5"/>`;
    body = `<path d="M-22 0L-14 ${T}Q0 ${T - 8} 14 ${T}L22 0Z" fill="${robe}" ${ST} stroke-width="2.5"/>`;
    if (ch.saekdong) body += [C.yellow, C.green, C.blue, '#f2ece0', '#6a4a7a'].map((c, i) =>
      `<path d="M${-21 + i * 0.3} ${-6 - i * 12}H${21 - i * 0.3}" stroke="${c}" stroke-width="6"/>`).join('') + `<path d="M-22 0L-14 ${T}Q0 ${T - 8} 14 ${T}L22 0Z" fill="none" ${ST} stroke-width="2.5"/>`;
    if (ch.sash) body += `<path d="M-14 ${T + 4}L16-20" stroke="${C.red}" stroke-width="5"/>`;
    if (ch.hair === 'helmet') body += `<path d="M-14 ${T + 6}h28M-16 ${T + 24}h32M-18 ${T + 42}h36" ${ST} stroke-width="2" opacity=".6"/>`;
    const u = `translate(0 ${up})`;
    head += `<path d="M-8-72L0-60L8-72" fill="none" stroke="#fbf7ee" stroke-width="3"/>`;
    if (!low) head += `<path d="M-16-40H16" stroke="${C.ink}" stroke-width="4"/>`;
    head += `<circle cx="0" cy="-88" r="14" fill="${sk}" ${ST} stroke-width="2.5"/><path d="M-6-89h3M3-89h3" ${ST} stroke-width="2"/>`;
    if (ch.beard) head += `<path d="M-10-83Q0-58 10-83Q0-78-10-83Z" fill="${ch.beard}" ${ST} stroke-width="1.5"/>`;
    const cap = `<path d="M-14-90Q0-108 14-90Q0-97-14-90Z" fill="${C.black}"/>`;
    switch (ch.hair) {
      case 'topknot': head += cap + `<circle cx="0" cy="-104" r="5" fill="${C.black}"/>`; break;
      case 'long': case 'longf': head += cap; break;
      case 'crown': head += cap + `<path d="M-12-98V-112L-6-104L0-114L6-104L12-112V-98Z" fill="${C.gold}" ${ST} stroke-width="2"/>`; break;
      case 'helmet': head += `<path d="M-17-86Q0-116 17-86Z" fill="#6b6457" ${ST} stroke-width="2.5"/>`; break;
      case 'gat': head += cap + `<rect x="-8" y="-116" width="16" height="16" rx="2" fill="${C.black}"/><ellipse cx="0" cy="-100" rx="25" ry="4" fill="${C.black}"/>`; break;
      case 'band': head += cap + `<path d="M-14-95H14" stroke="${C.red}" stroke-width="3"/>`; break;
      case 'bun': head += `<path d="M-15-88Q-14-106 0-104Q14-106 15-88Q8-98 0-97Q-8-98-15-88Z" fill="${C.black}"/><ellipse cx="-13" cy="-80" rx="7" ry="5" fill="${C.black}"/><path d="M-22-81H-4" stroke="${C.gold}" stroke-width="2"/>`; break;
      case 'graybun': head += `<path d="M-15-88Q-14-106 0-104Q14-106 15-88Q8-98 0-97Q-8-98-15-88Z" fill="#a9a49a"/><ellipse cx="-13" cy="-80" rx="7" ry="5" fill="#a9a49a"/><path d="M-22-81H-4" stroke="${C.gold}" stroke-width="2"/><path d="M-6-82q3 2 6 0" fill="none" ${ST} stroke-width="1"/>`; break;
      case 'priest': head += cap + `<path d="M-11-98L-8-124H8L11-98Z" fill="#f7f2e6" ${ST} stroke-width="2"/><path d="M-9-110H9" stroke="${C.blue}" stroke-width="3"/>`; break;
    }
    const sleeve = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${robe}" stroke-width="10" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${C.ink}" stroke-width="1.2" opacity=".5"/><circle cx="${x2}" cy="${y2}" r="4.5" fill="${sk}" ${ST} stroke-width="1.5"/>`;
    switch (pose) {
      case 'pray': case 'kneel': arms = sleeve(-13, -64, -3, -50) + sleeve(13, -64, 3, -50); break;
      case 'raise': arms = sleeve(-13, -64, -20, -32) + sleeve(13, -64, 28, -112); break;
      case 'staff': arms = `<path d="M26-132V0" stroke="${C.brown}" stroke-width="5" stroke-linecap="round"/>` + sleeve(-13, -64, -20, -32) + sleeve(13, -64, 26, -62); break;
      case 'sling': arms = sleeve(-13, -64, -26, -50) + sleeve(13, -64, 30, -110) + `<path d="M30-110Q55-140 40-150" fill="none" ${ST} stroke-width="2"/><circle cx="40" cy="-152" r="5" fill="${C.gray}" ${ST} stroke-width="1.5"/>`; break;
      case 'spear': arms = `<path d="M30-160V0" stroke="${C.brown}" stroke-width="6"/><path d="M24-160L30-180L36-160Z" fill="#c9c3b5" ${ST} stroke-width="2"/>` + sleeve(-13, -64, -20, -32) + sleeve(13, -64, 30, -70); break;
      case 'gift': arms = sleeve(-13, -64, -4, -48) + sleeve(13, -64, 6, -48) + `<rect x="-10" y="-56" width="20" height="14" fill="${C.gold}" ${ST} stroke-width="2"/>`; break;
      case 'hug': arms = sleeve(-13, -64, 22, -56) + sleeve(13, -64, 30, -62); break;
      case 'carry': arms = sleeve(-13, -64, -4, -52) + sleeve(13, -64, 6, -54) + `<ellipse cx="0" cy="-58" rx="14" ry="8" fill="#fffaf0" ${ST} stroke-width="2"/><circle cx="-9" cy="-60" r="5" fill="${C.skin}" ${ST} stroke-width="1.5"/>`; break;
      case 'sack': arms = sleeve(-13, -64, -8, -100) + sleeve(13, -64, 8, -100) + `<path d="M-18-102Q0-126 18-102Q0-94-18-102Z" fill="#d9c08a" ${ST} stroke-width="2"/>`; break;
      case 'sit': arms = sleeve(-13, -64, -18, -36) + sleeve(13, -64, 18, -36); break;
      default: arms = sleeve(-13, -64, -20, -32) + sleeve(13, -64, 20, -32);
    }
    const s = (f.s || 1) * (ch.young ? .8 : 1);
    const inner = `<g transform="${u}">${back}</g>${body}<g transform="${u}">${arms}${head}</g>`;
    const rot = pose === 'fallen' ? ` rotate(-82)` : '';
    return `<g transform="translate(${f.x} ${f.y}) scale(${f.flip ? -s : s} ${s})${rot}"><g class="breathe">${inner}</g></g>`;
  }

  /* ---------- 사물 ---------- */
  function quad(color, stripes) {
    return `<ellipse cx="0" cy="-34" rx="34" ry="18" fill="${color}" ${ST} stroke-width="2.5"/>
      <path d="M-22-22V0M-10-20V0M12-20V0M24-22V0" ${ST} stroke-width="5"/>
      <circle cx="36" cy="-48" r="12" fill="${color}" ${ST} stroke-width="2.5"/><circle cx="40" cy="-50" r="2" fill="${C.ink}"/>
      <path d="M-34-38Q-50-50-46-64" fill="none" ${ST} stroke-width="3"/>${stripes ? `<path d="M-14-50l4 14M0-52l2 16M14-50l-2 14" ${ST} stroke-width="3"/>` : ''}`;
  }
  const ITEMS = {
    ark: { x: 520, y: 390, s: 1, d: () => `<path d="M-160 0L160 0L128 52L-128 52Z" fill="${C.brown}" ${ST} stroke-width="3"/>
      <path d="M-150 18H150M-140 36H140" ${ST} stroke-width="2" opacity=".6"/>
      <rect x="-90" y="-58" width="180" height="58" fill="#a87a4a" ${ST} stroke-width="3"/>
      <path d="M-120-52Q-60-60 0-60Q60-60 120-52L104-80Q0-92-104-80Z" fill="#4a4a48" ${ST} stroke-width="3"/>
      <rect x="-20" y="-40" width="40" height="40" fill="#5a3a20" ${ST} stroke-width="2"/>` },
    boat: { x: 560, y: 410, s: 1, d: () => `<path d="M-90 0L90 0L66 34L-66 34Z" fill="${C.brown}" ${ST} stroke-width="3"/>
      <path d="M0 0V-120" ${ST} stroke-width="4"/><path d="M4-116Q60-70 4-20Z" fill="${C.white}" ${ST} stroke-width="2.5"/>`, cls: 'sway' },
    dove: { x: 700, y: 180, s: 1, d: () => `<ellipse cx="0" cy="0" rx="26" ry="13" fill="#fffaf0" ${ST} stroke-width="2.5"/>
      <path d="M-6-4Q-20-40 12-34Q8-14 6-4Z" fill="#fffaf0" ${ST} stroke-width="2.5"/><circle cx="22" cy="-6" r="2" fill="${C.ink}"/>
      <path d="M26-2L36 0L26 4Z" fill="${C.yellow}"/><path d="M34 2q14 4 20 14" fill="none" stroke="${C.green}" stroke-width="3"/>
      <ellipse cx="46" cy="8" rx="6" ry="3" fill="${C.green}"/><ellipse cx="52" cy="14" rx="6" ry="3" fill="${C.green}"/>`, cls: 'flap' },
    rainbow: { x: 480, y: 420, s: 1, d: () => [C.red, C.yellow, C.green, C.blue, '#6a4a7a'].map((c, i) =>
      `<path d="M${-380 + i * 16} 0A${380 - i * 16} ${330 - i * 16} 0 0 1 ${380 - i * 16} 0" fill="none" stroke="${c}" stroke-width="16" opacity=".85"/>`).join('') },
    tablets: { x: 640, y: 330, s: 1, d: () => [-34, 34].map(x => `<path d="M${x - 30} 40V-30A30 30 0 0 1 ${x + 30}-30V40Z" fill="#b9b3a6" ${ST} stroke-width="3"/>
      <path d="M${x - 18}-20h36M${x - 18}-4h36M${x - 18} 12h36M${x - 18} 28h28" ${ST} stroke-width="2.5" opacity=".7"/>`).join('') },
    bush: { x: 640, y: 470, s: 1, d: () => `<ellipse cx="0" cy="-30" rx="60" ry="32" fill="${C.green}" ${ST} stroke-width="3"/>
      <g class="flicker"><path d="M-40-40Q-30-110 0-80Q10-130 30-70Q50-100 44-40Z" fill="${C.red}" ${ST} stroke-width="2.5"/>
      <path d="M-20-44Q-10-90 4-70Q16-100 24-46Z" fill="${C.yellow}"/></g>` },
    tree: { x: 640, y: 470, s: 1, d: () => `<path d="M-8 0Q-4-60 0-90M8 0Q4-60 0-90" fill="${C.brown}" stroke="${C.brown}" stroke-width="14"/>
      <circle cx="0" cy="-140" r="70" fill="${C.green}" ${ST} stroke-width="3"/>
      ${[[-30, -160], [20, -120], [34, -170], [-10, -110], [-40, -125]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="8" fill="${C.red}" ${ST} stroke-width="2"/>`).join('')}` },
    snake: { x: 700, y: 360, s: 1, d: () => `<path d="M0 0C20-20 40 0 30 20S-10 40 0 60S40 70 30 90" fill="none" stroke="${C.green}" stroke-width="9" stroke-linecap="round"/>
      <circle cx="0" cy="0" r="7" fill="${C.green}" ${ST} stroke-width="2"/><path d="M-6 0l-10-3m10 3l-10 3" stroke="${C.red}" stroke-width="2"/>` },
    fish: { x: 480, y: 460, s: 1, d: () => `<path d="M-200 0C-140-90 120-90 190 0C120 80-140 80-200 0Z" fill="#4f6f86" ${ST} stroke-width="3"/>
      <path d="M180 0L260-60L240 0L260 60Z" fill="#4f6f86" ${ST} stroke-width="3"/>
      <circle cx="-130" cy="-14" r="10" fill="${C.white}" ${ST} stroke-width="2.5"/><circle cx="-128" cy="-14" r="4" fill="${C.ink}"/>
      ${waveRows(-30, 3, -80, 140, 16, '#9fb7c7')}<path d="M-200 4Q-170 20-140 10" fill="none" ${ST} stroke-width="2.5"/>`, cls: 'bob' },
    smallfish: { x: 700, y: 470, s: 1, d: () => [[0, 0], [60, 20], [-50, 30]].map(p => `<path d="M${p[0] - 18} ${p[1]}q18-14 34 0q-16 14-34 0Zm34 0l12-9v18Z" fill="${C.red}" ${ST} stroke-width="2"/>`).join(''), cls: 'bob' },
    city: { x: 720, y: 400, s: 1, d: () => `<rect x="-170" y="-50" width="340" height="50" fill="#c9b08a" ${ST} stroke-width="3"/>
      <path d="M-170-34H170M-170-18H170" ${ST} stroke-width="1.5" opacity=".5"/><path d="M-26 0V-30A26 26 0 0 1 26-30V0Z" fill="#3a2a1d" ${ST} stroke-width="2.5"/>
      <rect x="-70" y="-110" width="140" height="60" fill="${C.red}" ${ST} stroke-width="3"/>
      <path d="M-110-104Q-60-112 0-112Q60-112 110-104L94-134Q0-146-94-134Z" fill="#4a4a48" ${ST} stroke-width="3"/>
      <path d="M-40-150Q0-156 40-150L30-170Q0-176-30-170Z" fill="#4a4a48" ${ST} stroke-width="2.5"/><rect x="-26" y="-150" width="52" height="16" fill="${C.green}" ${ST} stroke-width="2"/>` },
    hut: { x: 640, y: 470, s: 1, d: () => `<rect x="-110" y="-90" width="220" height="90" fill="#b88b5a" ${ST} stroke-width="3"/>
      <path d="M-140-84Q-130-160 0-165Q130-160 140-84Z" fill="#d6b25a" ${ST} stroke-width="3"/>
      <path d="M-120-100Q0-130 120-100M-110-120Q0-148 110-120" fill="none" ${ST} stroke-width="2" opacity=".6"/>
      <rect x="-24" y="-62" width="48" height="62" fill="#5a3a20" ${ST} stroke-width="2.5"/><rect x="58" y="-66" width="34" height="30" fill="#f2e6cc" ${ST} stroke-width="2"/><path d="M75-66v30M58-51h34" ${ST} stroke-width="1.5"/>` },
    bigstar: { x: 680, y: 90, s: 1, d: () => `<g class="glow">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M0 0L${Math.cos(a) * 110} ${Math.sin(a) * 110}" stroke="#f5dc8a" stroke-width="2" opacity=".6"/>`; }).join('')}</g>
      <path d="M0-34L8-8L34 0L8 8L0 34L-8 8L-34 0L-8-8Z" fill="#f8e7a6" ${ST} stroke-width="2"/>` },
    sheep: { x: 700, y: 480, s: 1, d: () => [[0, 0], [70, 10]].map(p => `<g transform="translate(${p[0]} ${p[1]})"><path d="M-14 0V-14M10 0V-14" ${ST} stroke-width="4"/>
      ${[[-18, -26], [-4, -32], [10, -28], [-10, -20], [6, -18]].map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="12" fill="#fbf7ee" ${ST} stroke-width="2"/>`).join('')}
      <ellipse cx="24" cy="-30" rx="8" ry="10" fill="#3a3530"/></g>`).join('') },
    rays: { x: 480, y: -10, s: 1, d: () => `<g class="glow">${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (.2 + i * .075); return `<path d="M0 0L${Math.cos(a) * 700} ${Math.sin(a) * 700}" stroke="#f6dc84" stroke-width="${14 - Math.abs(i - 4) * 2}" opacity=".45"/>`; }).join('')}</g>` },
    animals: { x: 300, y: 490, s: 1, d: () => `<g transform="translate(0 0)">${quad(C.yellow, true)}</g><g transform="translate(110 4) scale(.85)">${quad('#b0703c')}</g>
      <g transform="translate(210 0)"><path d="M-4 0V-40M6 0V-40" ${ST} stroke-width="3"/><ellipse cx="0" cy="-52" rx="22" ry="14" fill="#fffaf0" ${ST} stroke-width="2.5"/>
      <path d="M-22-52L-36-44L-20-44Z" fill="${C.black}"/><path d="M16-58Q22-90 30-96" fill="none" ${ST} stroke-width="3"/><circle cx="32" cy="-98" r="6" fill="#fffaf0" ${ST} stroke-width="2"/><circle cx="32" cy="-104" r="3" fill="${C.red}"/></g>` },
    donkey: { x: 330, y: 480, s: .9, d: () => quad('#9a948a') + `<path d="M32-60l-4-16M40-60l4-16" ${ST} stroke-width="4"/>` },
    stones: { x: 640, y: 490, s: 1, d: () => [[0, 0], [20, 4], [40, -2], [10, 14], [32, 14]].map(p => `<ellipse cx="${p[0]}" cy="${p[1]}" rx="9" ry="7" fill="#a49d90" ${ST} stroke-width="2"/>`).join('') },
    harp: { x: 600, y: 480, s: 1, d: () => `<path d="M-90 0L90-20L94-6L-86 14Z" fill="${C.brown}" ${ST} stroke-width="2.5"/>
      ${[-2, 2, 6].map(o => `<path d="M-80 ${4 + o}L84 ${-14 + o}" stroke="#f2e6c8" stroke-width="1.2"/>`).join('')}` },
    gifts: { x: 560, y: 480, s: 1, d: () => [[0, C.gold], [36, C.red], [72, '#6a4a7a']].map(([x, c]) => `<rect x="${x}" y="-26" width="28" height="26" fill="${c}" ${ST} stroke-width="2.5"/><path d="M${x + 14}-26V0" stroke="${C.white}" stroke-width="3"/>`).join('') },
    plant: { x: 560, y: 470, s: 1, d: () => `<path d="M-120 0Q-130-160 0-170Q120-170 110-40" fill="none" stroke="${C.green}" stroke-width="6"/>
      ${[[-110, -100], [-60, -165], [20, -170], [90, -120]].map(p => `<path d="M${p[0]} ${p[1]}q20-30 40 0q-20 30-40 0Z" fill="#6f9a5a" ${ST} stroke-width="2"/>`).join('')}
      <ellipse cx="104" cy="-30" rx="20" ry="16" fill="#fbf7ee" ${ST} stroke-width="2.5"/>` },
    stable: { x: 640, y: 470, s: 1, d: () => `<rect x="-110" y="-90" width="220" height="90" fill="#b88b5a" ${ST} stroke-width="3"/>
      <path d="M-140-84Q-130-160 0-165Q130-160 140-84Z" fill="#d6b25a" ${ST} stroke-width="3"/>
      <path d="M-120-100Q0-130 120-100M-110-120Q0-148 110-120" fill="none" ${ST} stroke-width="2" opacity=".6"/>
      <path d="M-50 0L-40-36H40L50 0Z" fill="#8a6a3a" ${ST} stroke-width="2.5"/><path d="M-40-36q10-8 20 0t20 0t20 0t20 0" fill="none" stroke="${C.yellow}" stroke-width="3"/>
      <ellipse cx="0" cy="-44" rx="22" ry="10" fill="#fffaf0" ${ST} stroke-width="2"/><circle cx="-14" cy="-46" r="7" fill="${C.skin}" ${ST} stroke-width="1.5"/>
      <circle cx="-14" cy="-46" r="12" fill="none" stroke="${C.gold}" stroke-width="2.5" class="glow"/>` },
    house: { x: 700, y: 460, s: 1, d: () => `<rect x="-150" y="-20" width="300" height="20" fill="#b9b3a6" ${ST} stroke-width="2.5"/>
      <rect x="-120" y="-100" width="240" height="80" fill="#f2e6cc" ${ST} stroke-width="3"/>
      ${[-120, -60, 0, 60, 120].map(x => `<path d="M${x}-100V-20" stroke="#8a5a32" stroke-width="7"/>`).join('')}
      <path d="M-70-90h40v60h-40zM30-90h40v60h-40z" fill="#fbf6ea" ${ST} stroke-width="2"/><path d="M-50-90v60M-70-60h40M50-90v60M30-60h40" ${ST} stroke-width="1.5"/>
      <path d="M-170-96Q-90-108 0-108Q90-108 170-96L150-136Q0-150-150-136Z" fill="#4a4a48" ${ST} stroke-width="3"/>
      <path d="M-150-136Q0-150 150-136" fill="none" stroke="#6b6b68" stroke-width="5"/>` },
    field: { x: 480, y: 470, s: 1, d: () => { let s = `<path d="M-480-40Q0-70 480-40L480 70L-480 70Z" fill="#d9b85a" ${ST} stroke-width="2.5"/>`;
      for (let x = -440; x < 480; x += 60) s += `<path d="M${x} 40V-20M${x + 10} 40L${x + 16}-16M${x - 10} 40L${x - 16}-16" stroke="#a8842e" stroke-width="2"/><ellipse cx="${x}" cy="-24" rx="4" ry="10" fill="#e8c766" ${ST} stroke-width="1.2"/>`;
      return s; } },
    sheaves: { x: 640, y: 480, s: 1, d: () => [[0, 0, 1.2], [-70, 6, 1], [70, 6, 1], [-36, 14, .9], [36, 14, .9]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-14 0L-6-50H6L14 0Z" fill="#e2c063" ${ST} stroke-width="2"/><path d="M-8-26H8" stroke="${C.brown}" stroke-width="3"/>
      <path d="M-6-50l-6-14M0-50v-16M6-50l6-14" stroke="#a8842e" stroke-width="2.5"/></g>`).join('') },
    sacks: { x: 640, y: 490, s: 1, d: () => [[0, 0], [40, 4], [20, -26]].map(([x, y]) => `<path d="M${x - 18} ${y}Q${x - 22} ${y - 30} ${x - 8} ${y - 34}L${x + 8} ${y - 34}Q${x + 22} ${y - 30} ${x + 18} ${y}Z" fill="#d9c08a" ${ST} stroke-width="2"/><path d="M${x - 8} ${y - 30}H${x + 8}" stroke="${C.brown}" stroke-width="3"/>`).join('') },
    pit: { x: 600, y: 470, s: 1, d: () => `<ellipse cx="0" cy="0" rx="80" ry="22" fill="#3a2a1d" ${ST} stroke-width="3"/><path d="M-80 0Q0 30 80 0" fill="none" stroke="#a08a6a" stroke-width="6"/>` },
    bars: { x: 480, y: 270, s: 1, d: () => `<rect x="-470" y="-260" width="940" height="520" fill="none"/>` + [-360, -240, -120, 0, 120, 240, 360].map(x => `<path d="M${x}-260V260" stroke="#3a3530" stroke-width="14" opacity=".75"/>`).join('') + `<path d="M-470-150H470" stroke="#3a3530" stroke-width="10" opacity=".7"/>` },
    table: { x: 520, y: 490, s: 1, d: () => `<path d="M-130-40H130L118-30H-118Z" fill="#8a4a2f" ${ST} stroke-width="2.5"/><path d="M-110-30V0M110-30V0M-60-30V-6M60-30V-6" ${ST} stroke-width="6"/>
      ${[[-90, C.red], [-45, '#f2ece0'], [0, C.yellow], [45, C.green], [90, '#f2ece0']].map(([x, c]) => `<ellipse cx="${x}" cy="-46" rx="18" ry="6" fill="#fffaf0" ${ST} stroke-width="1.5"/><path d="M${x - 12}-48Q${x}-66 ${x + 12}-48Z" fill="${c}" ${ST} stroke-width="1.5"/>`).join('')}` },
    pigs: { x: 600, y: 490, s: 1, d: () => [[0, 0], [80, 8], [160, 0]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.8)">${quad('#e3a9a0')}<circle cx="44" cy="-46" r="5" fill="#c9827a" ${ST} stroke-width="1.5"/></g>`).join('') },
    altar: { x: 680, y: 480, s: 1, d: () => `<rect x="-40" y="-30" width="80" height="30" fill="#a49d90" ${ST} stroke-width="2.5"/><rect x="-30" y="-50" width="60" height="20" fill="#b9b3a6" ${ST} stroke-width="2.5"/>
      <g class="flicker"><path d="M-20-50Q-10-100 6-70Q14-96 22-50Z" fill="${C.red}" ${ST} stroke-width="2"/></g>` }
  };

  /* spec: { sky, sun, stars, clouds, mountains, pines, water, ground, items:[{t,x,y,s,flip}], figs:[{c,x,y,s,pose,flip}] } */
  function render(spec) {
    spec = spec || {}; uid++;
    const sky = SKY[spec.sky] || SKY.day;
    const cloudFill = spec.sky === 'storm' ? '#8d8b84' : spec.sky === 'night' || spec.sky === 'void' ? '#4c5470' : C.white;
    let out = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img">
      <defs><linearGradient id="sk${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
      <filter id="pp${uid}"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="${uid % 9}"/><feColorMatrix values="0 0 0 0 .35 0 0 0 0 .28 0 0 0 0 .18 0 0 0 .22 0"/></filter></defs>
      <rect width="${W}" height="${H}" fill="url(#sk${uid})"/>`;
    if (spec.stars || spec.sky === 'night') out += stars(uid * 13);
    out += sunMoon(spec.sun);
    const nClouds = spec.clouds ?? (spec.sky === 'void' ? 0 : 2);
    [[200, 190, 1.1], [620, 150, .9], [860, 240, .8], [380, 90, .7]].slice(0, nClouds).forEach(c => out += cloud(c[0], c[1], c[2], cloudFill));
    const back = [], front = [], top = [];
    (spec.items || []).forEach(it => {
      const def = ITEMS[it.t]; if (!def) return;
      const g = wrap(it.x ?? def.x, it.y ?? def.y, it.s ?? def.s, def.d(), it.cls || def.cls, it.flip);
      (it.t === 'dove' || it.t === 'bars' ? top : ['rays', 'rainbow', 'bigstar'].includes(it.t) ? back : front).push(g);
    });
    out += back.join('');
    if (spec.mountains) out += mountains();
    if (spec.water && spec.water !== 'stream') out += water(spec.water);
    if (spec.ground && !(spec.water && spec.water !== 'stream' && spec.ground !== 'shore')) out += ground(spec.ground);
    if (spec.water === 'stream' && spec.ground) out += water('stream');
    (spec.pines || []).forEach(p => out += pine(p[0], p[1], p[2] || 1));
    out += front.join('');
    (spec.figs || []).forEach(f => out += figure(f));
    out += top.join('');
    out += `<rect width="${W}" height="${H}" filter="url(#pp${uid})"/>
      <rect x="10" y="10" width="${W - 20}" height="${H - 20}" fill="none" stroke="${C.ink}" stroke-width="4"/>
      <rect x="20" y="20" width="${W - 40}" height="${H - 40}" fill="none" stroke="${C.ink}" stroke-width="1.5"/></svg>`;
    return out;
  }

  window.ART = { render, CHARS, ITEMS, W, H };
})();
