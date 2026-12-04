/* 내장 이야기 — 성경 이야기를 한국 고전소설 말투로 다시 엮은 글과 장면 그림 정보
   원칙: 온 가족이 함께 볼 수 있는 내용만 담는다. 선정적·잔혹한 묘사는 넣지 않는다. */
const JOSEPH_RULER = { robe: '#d9a62e', hair: 'gat', en: 'Joseph as a noble minister in a golden robe and gat hat' };
const KING_EGYPT = { robe: '#b8372b', hair: 'crown', beard: '#1d1a17' };

window.STORIES = [
  {
    id: 'joseph', title: '요셉전', sub: '형제 우애 이야기', ref: '창세기 37–50장', cover: 6,
    lesson: '미움을 용서로 갚으니 흩어졌던 집안이 다시 하나가 되었더라.',
    scenes: [
      { text: '옛날 가나안 땅에 야곱이라 하는 늙은 아비가 열두 아들을 두었는데, 그중 열한째 요셉을 유난히 아끼어 고운 색동옷을 지어 입혔더라.',
        art: { sky: 'day', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'hut', x: 720 }], pines: [[100, 500, 1.1]],
          figs: [{ c: 'jacob', x: 330, y: 490, s: 1.3, pose: 'sit' }, { c: 'joseph', x: 450, y: 490, s: 1.2, flip: true }] } },
      { text: '하루는 요셉이 꿈을 꾸니, 해와 달과 열한 별이 저에게 절을 하더라. 이 꿈 이야기를 들은 형들이 시기하여 미워하는 마음이 날로 깊어지더라.',
        art: { sky: 'night', sun: 'both', stars: true, mountains: true, ground: 'grass', items: [{ t: 'sheaves', x: 640 }],
          figs: [{ c: 'joseph', x: 330, y: 490, s: 1.3, pose: 'raise' }] } },
      { text: '형들이 들에서 양을 치다가 요셉이 오는 것을 보고, 색동옷을 벗기어 빈 구덩이에 넣었다가 지나가던 장사꾼에게 은 스무 냥을 받고 팔아 버렸더라.',
        art: { sky: 'dusk', ground: 'desert', mountains: true, items: [{ t: 'pit', x: 480, y: 490 }, { t: 'donkey', x: 790, y: 490 }, { t: 'sheep', x: 120, y: 500 }],
          figs: [{ c: 'brother', x: 300, y: 480 }, { c: 'brother', x: 380, y: 485 }, { c: 'joseph', x: 620, y: 490, s: 1.05, pose: 'pray', flip: true }] } },
      { text: '애굽 땅에 끌려간 요셉은 억울한 누명을 쓰고 옥에 갇혔으나, 하늘을 원망하지 아니하고 하나님을 의지하며 묵묵히 제 할 일을 하였더라.',
        art: { sky: 'night', sun: 'moon', clouds: 1, ground: 'desert', items: [{ t: 'bars' }],
          figs: [{ c: 'joseph', x: 480, y: 480, s: 1.4, pose: 'kneel' }] } },
      { text: '그 무렵 애굽 임금이 기이한 꿈을 꾸매, 요셉이 이를 풀어 "일곱 해 풍년 뒤에 일곱 해 흉년이 오리니 곡식을 미리 쌓아 두소서" 하니, 임금이 크게 기뻐하여 요셉을 나라의 재상으로 삼았더라.',
        art: { sky: 'day', sun: 'sun', ground: 'desert', items: [{ t: 'city', x: 720, y: 400 }, { t: 'sheaves', x: 250, y: 500, s: .8 }],
          figs: [{ c: KING_EGYPT, x: 640, y: 490, s: 1.3, flip: true }, { c: JOSEPH_RULER, x: 430, y: 490, s: 1.3, pose: 'raise' }] } },
      { text: '과연 흉년이 들어 온 세상이 굶주리니, 가나안의 형들도 곡식을 구하러 애굽에 내려와 재상 앞에 엎드려 절하였으나, 그가 요셉인 줄은 꿈에도 알지 못하였더라.',
        art: { sky: 'day', ground: 'desert', items: [{ t: 'city', x: 780, y: 400, s: .8 }, { t: 'sacks', x: 520 }],
          figs: [{ c: JOSEPH_RULER, x: 650, y: 490, s: 1.3, flip: true }, { c: 'brother', x: 240, y: 490, pose: 'kneel' }, { c: 'brother', x: 320, y: 495, pose: 'kneel' }, { c: 'brother', x: 400, y: 490, pose: 'kneel' }] } },
      { text: '요셉이 더는 참지 못하고 소리 내어 울며 "내가 형님들이 팔았던 아우 요셉이오. 근심하지 마시오. 하나님께서 많은 생명을 살리시려고 나를 먼저 보내셨나이다" 하고 형들을 끌어안았더라.',
        art: { sky: 'dawn', sun: 'sun', ground: 'desert', items: [{ t: 'rays', x: 480 }],
          figs: [{ c: 'brother', x: 340, y: 490, s: 1.2, pose: 'hug' }, { c: JOSEPH_RULER, x: 430, y: 490, s: 1.25, pose: 'hug', flip: true }, { c: 'brother', x: 540, y: 490, s: 1.2, pose: 'pray', flip: true }, { c: 'brother', x: 630, y: 495, s: 1.2, pose: 'pray', flip: true }] } },
      { text: '늙은 아비 야곱이 죽은 줄만 알았던 아들을 다시 만나 목을 안고 오래도록 울었으니, 온 집안에 웃음꽃이 다시 피어나더라.',
        art: { sky: 'dusk', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'house', x: 760 }], pines: [[110, 500, 1.1]],
          figs: [{ c: 'jacob', x: 400, y: 490, s: 1.35, pose: 'hug' }, { c: JOSEPH_RULER, x: 485, y: 490, s: 1.35, pose: 'hug', flip: true }] } }
    ]
  },
  {
    id: 'ruth', title: '효부 룻', sub: '시어머니를 섬긴 며느리 이야기', ref: '룻기 1–4장', cover: 4,
    lesson: '지극한 효성은 하늘도 감동시켜 큰 복의 문을 열었더라.',
    scenes: [
      { text: '옛날 베들레헴 고을에 큰 흉년이 들매, 나오미라 하는 여인이 남편과 두 아들을 데리고 이웃 나라 모압 땅으로 건너가 살았더라.',
        art: { sky: 'dusk', sun: 'sun', mountains: true, ground: 'desert', items: [{ t: 'donkey', x: 600 }],
          figs: [{ c: 'elkanah', x: 300, y: 490, s: 1.15, pose: 'staff' }, { c: 'naomi', x: 400, y: 490, s: 1.15 }, { c: 'son', x: 480, y: 495, s: .95 }] } },
      { text: '세월이 흘러 두 아들은 모압 처녀 룻과 오르바를 아내로 맞았으나, 남편과 두 아들이 모두 세상을 떠나니 집안에는 세 과부만 남았더라.',
        art: { sky: 'dusk', ground: 'grass', mountains: true, items: [{ t: 'hut', x: 740 }],
          figs: [{ c: 'naomi', x: 300, y: 490, s: 1.2, pose: 'kneel' }, { c: 'ruth', x: 390, y: 492, s: 1.15, pose: 'kneel' }, { c: { robe: '#5f9b8c', hair: 'bun' }, x: 470, y: 490, s: 1.15, pose: 'kneel' }] } },
      { text: '나오미가 "너희는 친정으로 돌아가 새 삶을 찾으라" 하니, 오르바는 울며 떠났으나 룻은 시어머니를 붙들고 "어머님 가시는 곳에 저도 가고, 어머님의 하나님이 저의 하나님이시니이다" 하였더라.',
        art: { sky: 'day', mountains: true, ground: 'desert', pines: [[860, 500, 1]],
          figs: [{ c: 'naomi', x: 380, y: 490, s: 1.3, pose: 'hug' }, { c: 'ruth', x: 455, y: 492, s: 1.25, pose: 'hug', flip: true }, { c: { robe: '#5f9b8c', hair: 'bun' }, x: 720, y: 470, s: .8, flip: true }] } },
      { text: '두 사람이 베들레헴에 이르니 마침 보리 거두는 때라. 룻은 늙은 시어머니를 봉양하려고 남의 밭에서 떨어진 이삭을 하루 종일 주웠더라.',
        art: { sky: 'day', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'field', y: 470 }],
          figs: [{ c: 'ruth', x: 420, y: 500, s: 1.3, pose: 'kneel' }, { c: 'people', x: 720, y: 490, s: .9 }] } },
      { text: '밭 주인 보아스가 룻의 효성을 전해 듣고 "그대가 시어머니께 한 일을 내가 다 들었노라" 하며, 일꾼들에게 이삭을 넉넉히 흘려 주라 일렀더라.',
        art: { sky: 'day', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'field', y: 470 }, { t: 'sheaves', x: 760, y: 500, s: .8 }],
          figs: [{ c: 'boaz', x: 560, y: 495, s: 1.35, pose: 'raise', flip: true }, { c: 'ruth', x: 400, y: 498, s: 1.25, pose: 'pray' }] } },
      { text: '룻이 주운 보리를 머리에 이고 돌아오니, 나오미가 크게 기뻐하며 "우리를 버리지 않으신 하나님께 복을 받을지어다" 하고 감사하였더라.',
        art: { sky: 'dusk', ground: 'grass', mountains: true, items: [{ t: 'hut', x: 700 }],
          figs: [{ c: 'ruth', x: 360, y: 490, s: 1.3, pose: 'sack' }, { c: 'naomi', x: 480, y: 490, s: 1.3, pose: 'raise', flip: true }] } },
      { text: '보아스가 마을 어른들 앞에서 예를 갖추어 룻을 아내로 맞으니, 아들 오벳이 태어났더라. 나오미가 손자를 품에 안고 기뻐하였으니, 이 아이가 훗날 다윗 임금의 할아버지가 되었느니라.',
        art: { sky: 'dawn', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'house', x: 760 }],
          figs: [{ c: 'boaz', x: 260, y: 490, s: 1.2 }, { c: 'ruth', x: 350, y: 492, s: 1.15 }, { c: 'naomi', x: 460, y: 490, s: 1.25, pose: 'carry', flip: true }] } }
    ]
  },
  {
    id: 'prodigal', title: '돌아온 아들', sub: '아버지의 사랑 이야기', ref: '누가복음 15장', cover: 4,
    lesson: '아무리 멀리 떠났어도 돌아오기만 하면 아버지의 품은 언제나 열려 있더라.',
    scenes: [
      { text: '어느 고을 부잣집에 두 아들이 있었는데, 작은아들이 "아버님, 제 몫의 재산을 미리 나누어 주소서" 하더니, 그것을 다 챙겨 먼 고을로 길을 떠났더라.',
        art: { sky: 'day', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'house', x: 720 }],
          figs: [{ c: 'father', x: 520, y: 490, s: 1.3, flip: true }, { c: 'son', x: 280, y: 490, s: 1.2, pose: 'sack' }] } },
      { text: '작은아들이 먼 고을에서 흥청망청 재물을 다 써 버리니, 곁에 모여들던 벗들도 하나둘 떠나가고 빈털터리 신세가 되었더라.',
        art: { sky: 'dusk', ground: 'desert', items: [{ t: 'city', x: 720 }],
          figs: [{ c: 'son', x: 360, y: 490, s: 1.3, pose: 'sit' }, { c: 'people', x: 560, y: 470, s: .8, flip: true }, { c: 'people', x: 620, y: 466, s: .8, flip: true }] } },
      { text: '마침 그 땅에 큰 흉년이 드니, 작은아들은 남의 집 돼지 치는 일을 하며 돼지 먹는 쥐엄 열매로라도 배를 채우고 싶을 만큼 굶주렸더라.',
        art: { sky: 'storm', clouds: 3, ground: 'desert', items: [{ t: 'pigs', x: 520 }],
          figs: [{ c: 'son', x: 330, y: 490, s: 1.3, pose: 'kneel' }] } },
      { text: '그제야 정신을 차린 아들이 "아버지 집 품꾼들도 먹을 것이 넉넉한데 나는 여기서 굶어 죽는구나. 돌아가 아버지께 용서를 빌리라" 하고 일어섰더라.',
        art: { sky: 'dawn', sun: 'sun', mountains: true, ground: 'desert', pines: [[820, 500, 1]],
          figs: [{ c: 'son', x: 420, y: 490, s: 1.35, pose: 'pray' }] } },
      { text: '아버지는 날마다 동구 밖을 내다보며 아들을 기다리다가, 멀리서 오는 아들을 알아보고 버선발로 달려 나가 목을 끌어안았더라.',
        art: { sky: 'dusk', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'house', x: 790, s: .8 }], pines: [[100, 500, 1.2]],
          figs: [{ c: 'son', x: 400, y: 495, s: 1.3, pose: 'kneel' }, { c: 'father', x: 480, y: 490, s: 1.35, pose: 'hug', flip: true }] } },
      { text: '아버지가 종들에게 "가장 좋은 옷을 입히고 가락지를 끼우고 잔치를 열라. 죽었던 내 아들이 살아 돌아왔노라" 하니, 온 집안이 기뻐하며 풍악을 울렸더라.',
        art: { sky: 'night', sun: 'moon', ground: 'grass', items: [{ t: 'house', x: 760, s: .9 }, { t: 'table', x: 460 }],
          figs: [{ c: 'father', x: 300, y: 490, s: 1.25, pose: 'raise' }, { c: { robe: '#f2ece0', hair: 'topknot', saekdong: false }, x: 380, y: 492, s: 1.15 }, { c: 'people', x: 600, y: 492, s: 1 }, { c: 'people', x: 660, y: 488, s: 1, flip: true }] } },
      { text: '밭에서 돌아온 큰아들이 서운해하자, 아버지가 "얘야, 너는 늘 나와 함께 있고 내 것이 다 네 것이다. 잃었던 네 아우를 다시 찾았으니 함께 기뻐하자" 하며 다정히 달래었더라.',
        art: { sky: 'dusk', ground: 'grass', mountains: true, items: [{ t: 'house', x: 760 }],
          figs: [{ c: 'elder', x: 330, y: 490, s: 1.3 }, { c: 'father', x: 440, y: 490, s: 1.3, pose: 'raise', flip: true }] } }
    ]
  },
  {
    id: 'hannah', title: '한나의 기도', sub: '눈물로 기도한 어머니 이야기', ref: '사무엘상 1–2장', cover: 2,
    lesson: '눈물로 드린 어머니의 기도는 결코 헛되이 땅에 떨어지지 않더라.',
    scenes: [
      { text: '옛날 에브라임 산골에 엘가나라는 사람이 살았는데, 그 아내 한나는 오래도록 자식이 없어 남몰래 눈물짓는 날이 많았더라.',
        art: { sky: 'dusk', mountains: true, ground: 'grass', items: [{ t: 'hut', x: 700 }], pines: [[110, 500, 1.2]],
          figs: [{ c: 'hannah', x: 400, y: 490, s: 1.35, pose: 'sit' }] } },
      { text: '해마다 실로의 성전에 제사를 드리러 갈 때면 한나는 음식도 먹지 못하고 슬피 울었더라. 남편 엘가나가 "내가 당신에게 열 아들보다 낫지 아니하오" 하며 다정히 위로하였더라.',
        art: { sky: 'day', mountains: true, ground: 'grass', items: [{ t: 'table', x: 640, s: .8 }],
          figs: [{ c: 'hannah', x: 330, y: 490, s: 1.3, pose: 'pray' }, { c: 'elkanah', x: 440, y: 490, s: 1.3, pose: 'raise', flip: true }] } },
      { text: '한나가 성전에 나아가 소리도 없이 입술만 움직이며 "아들을 주시면 평생 하나님께 바치겠나이다" 하고 온 마음을 쏟아 기도하였더라.',
        art: { sky: 'light', ground: 'grass', items: [{ t: 'city', x: 720, y: 400 }, { t: 'rays', x: 420 }],
          figs: [{ c: 'hannah', x: 400, y: 490, s: 1.4, pose: 'kneel' }] } },
      { text: '제사장 엘리가 그 사연을 듣고 "평안히 가라. 하나님께서 그대가 구한 것을 들어주시리라" 하고 축복하니, 한나의 얼굴에 다시는 근심이 없었더라.',
        art: { sky: 'day', ground: 'grass', items: [{ t: 'city', x: 760, y: 400, s: .9 }],
          figs: [{ c: 'hannah', x: 330, y: 490, s: 1.3, pose: 'pray' }, { c: 'eli', x: 470, y: 490, s: 1.35, pose: 'raise', flip: true }] } },
      { text: '과연 한나가 아들을 낳으니 "하나님께 구하여 얻었다" 하여 이름을 사무엘이라 지었더라.',
        art: { sky: 'dawn', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'hut', x: 720 }, { t: 'rays', x: 790 }],
          figs: [{ c: 'hannah', x: 380, y: 490, s: 1.4, pose: 'carry' }, { c: 'elkanah', x: 480, y: 490, s: 1.3, flip: true }] } },
      { text: '아이가 젖을 떼자 한나는 약속대로 사무엘을 성전에 데려가 엘리에게 맡기고, 해마다 손수 지은 작은 겉옷을 가져다 입혔더라.',
        art: { sky: 'day', ground: 'grass', items: [{ t: 'city', x: 760, y: 400, s: .9 }],
          figs: [{ c: 'hannah', x: 300, y: 490, s: 1.3, pose: 'gift' }, { c: 'samuel', x: 400, y: 490, s: 1.2 }, { c: 'eli', x: 520, y: 490, s: 1.3, flip: true }] } },
      { text: '사무엘은 자라서 온 백성을 바르게 이끄는 큰 선지자가 되었고, 하나님은 한나에게 아들 셋과 딸 둘을 더 주시어 그 집에 복이 넘쳤더라.',
        art: { sky: 'light', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'rays', x: 480 }],
          figs: [{ c: { robe: '#f7f2e6', hair: 'gat', beard: '#3a2a1d' }, x: 480, y: 480, s: 1.4, pose: 'raise' }, { c: 'people', x: 270, y: 495, pose: 'kneel' }, { c: 'people', x: 690, y: 495, pose: 'kneel', flip: true }] } }
    ]
  },
  {
    id: 'samaritan', title: '길 위의 은인', sub: '선한 사마리아 사람 이야기', ref: '누가복음 10장', cover: 3,
    lesson: '참된 이웃이란 묻지 않고 먼저 손을 내미는 사람이더라.',
    scenes: [
      { text: '한 나그네가 예루살렘에서 여리고로 내려가는 험한 고갯길에서 강도를 만나, 가진 것을 다 빼앗기고 다쳐서 길가에 쓰러졌더라.',
        art: { sky: 'dusk', mountains: true, ground: 'desert', figs: [{ c: 'traveler', x: 480, y: 500, s: 1.3, pose: 'fallen' }] } },
      { text: '마침 제사장 한 사람이 그 길로 내려오다가 쓰러진 나그네를 보고도 못 본 체 길 건너편으로 피하여 지나가더라.',
        art: { sky: 'day', mountains: true, ground: 'desert', figs: [{ c: 'traveler', x: 300, y: 505, s: 1.2, pose: 'fallen' }, { c: 'eli', x: 660, y: 480, s: 1.2, flip: false }] } },
      { text: '그 뒤에 성전 일을 맡은 레위 사람도 그곳에 이르러 그를 보았으나, 역시 피하여 지나가 버렸더라.',
        art: { sky: 'day', mountains: true, ground: 'desert', figs: [{ c: 'traveler', x: 300, y: 505, s: 1.2, pose: 'fallen' }, { c: { robe: '#3e5f7a', hair: 'priest' }, x: 680, y: 480, s: 1.15 }] } },
      { text: '그런데 평소 업신여김을 받던 사마리아 사람 하나가 그를 보고 불쌍히 여겨, 상처에 기름과 포도주를 붓고 정성껏 싸매어 주었더라.',
        art: { sky: 'dusk', sun: 'sun', mountains: true, ground: 'desert', items: [{ t: 'donkey', x: 640 }],
          figs: [{ c: 'traveler', x: 360, y: 505, s: 1.25, pose: 'fallen' }, { c: 'samaritan', x: 470, y: 495, s: 1.3, pose: 'kneel', flip: true }] } },
      { text: '사마리아 사람은 그를 나귀에 태워 주막으로 데려가 밤새 돌보고, 이튿날 주막 주인에게 은전 두 닢을 내주며 "이 사람을 돌보아 주시오. 비용이 더 들면 돌아올 때 갚으리다" 하였더라.',
        art: { sky: 'night', sun: 'moon', ground: 'grass', items: [{ t: 'hut', x: 700 }],
          figs: [{ c: 'samaritan', x: 330, y: 490, s: 1.3, pose: 'gift' }, { c: { robe: '#9c8b6a', hair: 'band', beard: '#3a3028' }, x: 450, y: 490, s: 1.25, flip: true }] } },
      { text: '예수께서 이 이야기를 들려주시고 "이 셋 중에 누가 강도 만난 이의 이웃이 되겠느냐" 물으시며 "너도 가서 이와 같이 하라" 하셨느니라.',
        art: { sky: 'day', sun: 'sun', mountains: true, ground: 'grass', pines: [[120, 500, 1.2], [860, 500, 1.1]],
          figs: [{ c: 'jesus', x: 480, y: 480, s: 1.4, pose: 'raise' }, { c: 'people', x: 300, y: 500, pose: 'sit' }, { c: 'people', x: 640, y: 500, pose: 'sit', flip: true }] } }
    ]
  },
  {
    id: 'noah', title: '노아의 방주', sub: '말씀을 따른 의인 이야기', ref: '창세기 6–9장', cover: 5,
    lesson: '남들이 비웃어도 바른 길을 지킨 사람에게 하늘은 무지개로 약속하였더라.',
    scenes: [
      { text: '옛날 옛적 세상 사람들의 마음이 모두 악하여졌으나, 오직 노아만은 바르고 정직하여 하나님과 동행하였더라.',
        art: { sky: 'day', mountains: true, ground: 'grass', pines: [[760, 490, 1.2]], figs: [{ c: 'noah', x: 460, y: 480, s: 1.5, pose: 'pray' }] } },
      { text: '하나님이 노아에게 "잣나무로 큰 배를 지으라" 이르시매, 이웃들이 마른 땅에 웬 배냐고 비웃었으나 노아는 말씀대로 묵묵히 방주를 지었더라.',
        art: { sky: 'day', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'ark', x: 580, y: 420 }], figs: [{ c: 'noah', x: 230, y: 490, s: 1.3, pose: 'raise' }] } },
      { text: '온갖 짐승이 암수 한 쌍씩 방주로 들어오고, 노아의 식구들도 함께 들어갔느니라.',
        art: { sky: 'dusk', mountains: true, ground: 'grass', items: [{ t: 'ark', x: 620, y: 410 }, { t: 'animals', x: 120, y: 500 }, { t: 'sheep', x: 420, y: 500 }], figs: [{ c: 'noah', x: 400, y: 470, s: 1.1, pose: 'staff' }] } },
      { text: '큰 비가 사십 일 밤낮으로 쏟아지니 물이 온 땅을 덮고 높은 산들도 잠기었더라.',
        art: { sky: 'storm', clouds: 4, water: 'storm', items: [{ t: 'ark', x: 480, y: 390, cls: 'sway' }] } },
      { text: '비가 그치고 노아가 비둘기를 내보내니, 비둘기가 감람나무 새 잎사귀를 물고 돌아왔더라.',
        art: { sky: 'day', sun: 'sun', water: 'calm', items: [{ t: 'ark', x: 420, y: 400, cls: 'bob' }, { t: 'dove', x: 700, y: 210 }], figs: [{ c: 'noah', x: 440, y: 342, s: .8, pose: 'raise' }] } },
      { text: '노아가 방주에서 나와 제단을 쌓으니, 하나님이 구름 사이에 무지개를 두시며 다시는 물로 세상을 멸하지 않겠다 약속하셨더라.',
        art: { sky: 'day', mountains: true, ground: 'grass', items: [{ t: 'rainbow' }, { t: 'altar', x: 640 }, { t: 'ark', x: 220, y: 420, s: .6 }], figs: [{ c: 'noah', x: 520, y: 490, s: 1.3, pose: 'kneel' }] } }
    ]
  },
  {
    id: 'david', title: '다윗과 골리앗', sub: '믿음으로 이긴 소년 이야기', ref: '사무엘상 16–17장', cover: 0,
    lesson: '몸집이 크고 작음이 아니라 마음에 품은 믿음이 싸움을 이기더라.',
    scenes: [
      { text: '베들레헴 들판에서 양을 치던 막내 다윗은 거문고를 타며 하나님을 찬양하는 착한 소년이었더라.',
        art: { sky: 'day', sun: 'sun', mountains: true, ground: 'grass', pines: [[110, 500, 1.2]], items: [{ t: 'sheep', x: 660 }, { t: 'harp', x: 430, y: 500, s: .7 }], figs: [{ c: 'david', x: 380, y: 480, s: 1.3, pose: 'sit' }] } },
      { text: '그때 블레셋의 거인 장수 골리앗이 나와 이스라엘 군대를 업신여기니, 장수들이 모두 두려워 떨기만 하였더라.',
        art: { sky: 'storm', mountains: true, ground: 'desert', figs: [{ c: 'goliath', x: 620, y: 500, s: 2.4, pose: 'spear', flip: true }, { c: 'people', x: 160, y: 500, s: .9 }, { c: 'people', x: 230, y: 505, s: .9 }, { c: 'people', x: 300, y: 500, s: .9 }] } },
      { text: '형들에게 도시락을 전하러 왔던 다윗이 "살아 계신 하나님의 이름으로 나아가겠나이다" 하고, 시냇가에서 매끄러운 돌 다섯 개를 골랐더라.',
        art: { sky: 'day', mountains: true, ground: 'grass', water: 'stream', items: [{ t: 'stones', x: 520, y: 470 }], figs: [{ c: 'david', x: 440, y: 470, s: 1.4, pose: 'kneel' }] } },
      { text: '다윗이 물매를 힘껏 돌려 돌을 던지니, 돌이 골리앗의 이마에 맞아 거인이 땅에 쓰러졌더라.',
        art: { sky: 'day', mountains: true, ground: 'desert', figs: [{ c: 'david', x: 260, y: 500, s: 1.4, pose: 'sling' }, { c: 'goliath', x: 600, y: 470, s: 1.8, pose: 'fallen' }] } },
      { text: '이스라엘이 큰 승리를 거두었고, 다윗은 훗날 하나님을 섬기며 백성을 돌보는 어진 임금이 되었더라.',
        art: { sky: 'dawn', sun: 'sun', mountains: true, ground: 'grass', items: [{ t: 'city', x: 700, y: 400 }], figs: [{ c: { robe: '#b8372b', hair: 'crown' }, x: 340, y: 490, s: 1.4, pose: 'raise' }] } }
    ]
  }
];
