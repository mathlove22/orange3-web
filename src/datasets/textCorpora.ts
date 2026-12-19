import { DataTable, DataRow } from '../types/orange';

/**
 * Built-in Korean reflective poetry / essay sample corpus for Text Mining practice
 * (mirrors textbook p.81 workflow: Corpus -> Corpus Viewer -> Preprocess Text -> Bag of Words -> Word Cloud)
 * 60 multi-sentence original documents across 4 themes.
 */
export function createKoreanPoetryCorpus(): DataTable {
  const docs: [string, string, string][] = [
    // 자아성찰 (15)
    ['하늘과 바람 1', '자아성찰', '오늘도 나는 푸른 하늘 아래 서서 바람 소리를 듣는다. 내 마음 깊은 곳의 그림자를 조용히 바라보며 지나온 시간의 의미를 천천히 되새긴다. 작은 바람 한 줄기에도 마음은 잔잔한 물결처럼 흔들린다.'],
    ['우물 속 얼굴', '자아성찰', '산모퉁이 외딴 우물 안에 푸른 하늘과 구름과 바람이 비치고 그 속에 한 사나이가 서 있다. 나는 그 사나이를 가만히 들여다보며 왜 이토록 마음이 머뭇거리는지 스스로 물어본다. 맑은 물결이 잠시 흔들리다 다시 고요해진다.'],
    ['길 잃은 저녁', '자아성찰', '어느 골목 어귀에서 나는 나의 그림자를 잠시 잃어버렸다. 돌담 너머 하늘을 바라보며 오늘도 천천히 발걸음을 옮긴다. 낯선 길에서도 마음을 차분히 가라앉히면 돌아갈 방향이 조금씩 보인다.'],
    ['쉽게 쓰여진 편지', '자아성찰', '창밖에 밤비가 속살거리는 저녁 나는 책상 앞에 앉아 나의 시와 나의 삶을 가만히 적어 내려간다. 작은 등불을 밝혀 어둠을 조금 내몰아 보면 종이 위에 진솔한 마음이 또렷하게 남는다.'],
    ['슬픈 초상화', '자아성찰', '거울 속 나를 마주하면 알 수 없는 슬픔과 망설임이 밀려오지만 다시 마음을 다잡고 내일의 하늘을 기다린다. 어제의 부족함을 인정하는 일이 결국 나의 작은 용기가 된다.'],
    ['나의 작은 방', '자아성찰', '조용한 나의 방 안에서 책장을 넘길 때마다 오래된 기억들이 천천히 살아난다. 나는 오늘도 나를 돌아보며 한 줄의 글을 쓴다. 좁은 방 안이지만 생각과 성찰은 먼 하늘까지 뻗어 나간다.'],
    ['흰 그림자의 춤', '자아성찰', '저녁 어스름 골목 벽에 비친 나의 흰 그림자는 말없이 나를 따라온다. 나는 그림자에게 오늘 하루는 어땠는지 조용히 물어본다. 말없는 그림자 덕분에 내 안의 솔직한 목소리를 듣게 된다.'],
    ['고요한 성찰', '자아성찰', '바쁜 하루 끝에 잠시 멈춰 서서 나는 내가 걸어온 길을 되돌아본다. 내 안의 작은 목소리에 귀를 기울이는 시간이다. 서두르지 않고 걸을 때 비로소 놓쳤던 마음의 결이 보인다.'],
    ['비 오는 오후의 노트', '자아성찰', '유리창을 두드리는 빗소리를 들으며 오래된 공책을 펼쳤다. 몇 해 전 내가 적어 둔 다짐과 고민들이 아직도 선명하게 남아 있다. 변한 것과 변하지 않은 마음을 나란히 놓고 조용히 생각해 본다.'],
    ['밤길의 질문', '자아성찰', '가로등 불빛 아래 길게 뻗은 그림자를 밟으며 집으로 돌아오는 길이다. 나는 왜 다른 사람의 시선을 의식하느라 나의 진짜 생각을 감추었는지 돌아본다. 내일은 조금 더 솔직하게 마음을 표현하고 싶다.'],
    ['창가의 거울', '자아성찰', '아침 햇살이 비치는 작은 거울 앞에 서서 깊은 숨을 들이쉰다. 바쁘게 흘러가는 시간 속에서도 나를 잃지 않기 위해 잠시 멈춤을 연습한다. 잔잔한 마음으로 오늘을 시작하려 한다.'],
    ['오래된 일기장', '자아성찰', '서랍 깊은 곳에서 꺼낸 오래된 일기장에는 서툴렀던 나의 계절이 그대로 담겨 있다. 그 시절의 걱정을 지금 읽어 보니 작은 미소가 번진다. 그때의 나를 따뜻하게 안아 주고 싶은 저녁이다.'],
    ['침묵의 시간', '자아성찰', '세상의 소음이 잠시 잦아든 늦은 밤 방 안에는 시계 초침 소리만 흐른다. 말없이 앉아 호흡을 고르며 어지러운 생각들을 하나씩 내려놓는다. 비로소 맑은 하늘 같은 고요가 찾아온다.'],
    ['흔들리는 나침반', '자아성찰', '인생의 갈림길에 설 때마다 마음속 나침반은 쉽게 멈추지 않고 흔들린다. 하지만 흔들림 자체가 내가 치열하게 고민하고 있다는 증거인지도 모른다. 천천히 나만의 방향을 찾아 걸어간다.'],
    ['종이 위의 고백', '자아성찰', '누구에게도 쉽게 털어놓지 못한 이야기를 빈 종이 위에 조심스럽게 적어 본다. 글자로 옮긴 감정은 생각보다 가벼워지고 명료해진다. 글을 쓰는 시간은 나를 가장 정직하게 만나는 순간이다.'],

    // 자연과 삶 (15)
    ['별 헤는 밤의 기억', '자연과 삶', '가을 밤 하늘 위로 별 하나 빛나고 어머니 부르던 이름들이 바람 속에 조용히 흘러간다. 나는 다시 하늘을 올려다보며 지나간 계절의 향기를 떠올린다. 별빛은 멀지만 마음에는 가까이 닿는다.'],
    ['봄의 창가', '자연과 삶', '창문 너머 봄바람이 불어오면 겨울 내내 잠들었던 나무들이 초록빛 잎을 띄운다. 나는 조용히 창문을 열어 따뜻한 하늘을 맞는다. 작은 새싹 하나에도 계절의 힘이 가득 담겨 있다.'],
    ['십자가의 언덕', '자연과 삶', '쫓아오던 햇빛이 높은 언덕 위에 걸려 빛날 때 나는 고개를 들어 하늘과 구름 사이로 흐르는 바람을 느낀다. 바람은 어디서 와서 어디로 가는지 묻지 않고 조용히 스쳐 지나간다.'],
    ['가을 들판의 노래', '자연과 삶', '황금빛 들판 위로 가을 바람이 지나가고 하늘은 더없이 높아진다. 나는 들길을 걸으며 계절의 고요한 숨결을 듣는다. 익어 가는 벼 이삭 사이로 햇살이 부드럽게 부서진다.'],
    ['겨울 나무의 꿈', '자연과 삶', '잎을 모두 내려놓은 겨울 나무는 차가운 바람 속에서도 뿌리 깊이 봄을 품고 있다. 나도 그런 묵묵한 기다림을 배운다. 매서운 추위 뒤에는 반드시 따뜻한 계절이 돌아온다.'],
    ['강변의 산책', '자연과 삶', '흐르는 강물 위에 저녁 노을이 내려앉고 나의 그림자가 길게 뻗어 나간다. 바람이 잔물결을 일으키며 하루를 닫는다. 붉은 하늘이 물속에 비쳐 한 폭의 수채화처럼 번진다.'],
    ['소나기 지난 뒤', '자연과 삶', '여름 소나기가 지나간 하늘에는 맑은 무지개가 뜨고 젖은 풀잎마다 햇살이 반짝인다. 바람은 한결 시원해지고 거리의 공기가 맑아졌다. 잠시 쏟아진 비가 세상을 깨끗하게 씻어 주었다.'],
    ['달빛 아래 서서', '자연과 삶', '고요한 밤 달빛이 마당을 가득 채우면 나는 마루에 걸터앉아 멀리 산 능선과 밤바람 소리를 가만히 듣는다. 은은한 달빛 아래서는 작은 돌멩이도 부드러운 빛을 머금는다.'],
    ['숲속의 오솔길', '자연과 삶', '울창한 숲속 오솔길을 따라 걸으면 나뭇잎 사이로 햇빛이 쏟아지고 바람이 나의 어깨를 부드럽게 스쳐 지나간다. 흙냄새와 새소리가 복잡한 머릿속을 맑게 비워 준다.'],
    ['바다의 수평선', '자연과 삶', '끝없이 펼쳐진 푸른 바다 앞에서 파도 소리를 들으며 시간을 잊는다. 밀려왔다가 사라지는 흰 파도처럼 마음의 근심도 천천히 흩어진다. 수평선 너머로 갈매기가 조용히 날아오른다.'],
    ['안개 낀 아침 호수', '자연과 삶', '해 뜨기 전 호수 위에는 하얀 안개가 낮게 피어오르고 주변 산 그림자가 물결 위에 어렴풋이 잠겨 있다. 이른 아침의 서늘한 공기를 마시며 하루를 차분하게 준비한다.'],
    ['단풍 물든 산길', '자연과 삶', '붉고 노란 단풍잎이 산길 위로 수북이 쌓여 걸을 때마다 바스락거리는 소리가 난다. 가을 햇살을 머금은 나뭇잎은 마지막까지 선명한 빛을 남기며 계절의 인사를 건넨다.'],
    ['첫눈 내리는 저녁', '자연과 삶', '하늘에서 조용히 내려오는 첫눈이 어두운 지붕과 가로수 가지를 하얗게 덮어 간다. 세상이 온통 고요해지고 사람들의 발걸음도 한결 느려진다. 차가운 눈송이 사이로 따뜻한 불빛이 번진다.'],
    ['들꽃의 자리', '자연과 삶', '길가 돌 틈 사이에 피어난 작은 들꽃은 누구에게 잘 보이려 애쓰지 않고 햇빛과 바람을 받아들이며 살아간다. 그 소박한 생명력을 바라보며 삶이란 결국 자기 자리를 지키는 일임을 느낀다.'],
    ['구름의 여행', '자연과 삶', '푸른 하늘 위를 떠가는 구름은 잠시도 같은 모양으로 머물지 않고 바람에 따라 천천히 흩어지고 모인다. 나도 욕심을 조금 내려놓고 자연의 흐름처럼 유연하게 살아가고 싶다.'],

    // 가족과 기억 (15)
    ['어머니의 등불', '가족과 기억', '어두운 밤 길목을 비추던 어머니의 작은 등불은 아직도 내 가슴 속에서 따뜻하게 빛나고 있다. 찬 바람이 불어도 꺼지지 않는 그 빛이 나를 오래도록 지켜 주었다. 그리움은 기억 속에서 더욱 선명해진다.'],
    ['별빛과 어머니', '가족과 기억', '밤하늘에 별이 유난히 밝은 날이면 멀리 계신 어머니 생각이 난다. 나는 별을 세며 고향의 하늘과 바람과 따뜻한 밥상을 떠올린다. 다정한 목소리가 귓가에 들리는 듯하다.'],
    ['고향의 골목길', '가족과 기억', '어릴 적 뛰놀던 고향의 좁은 골목길에는 저녁 연기 냄새와 어머니의 부름 소리가 여전히 남아 있는 듯하다. 해가 질 때까지 친구들과 웃고 달리던 기억이 마음 한켠을 데운다.'],
    ['기억의 서랍', '가족과 기억', '오래된 사진 한 장을 꺼내면 그때의 하늘과 바람과 웃음소리가 선명하게 되살아난다. 나의 어린 시절이 거기 그대로 숨 쉬고 있다. 빛바랜 종이 속에 가장 밝은 기억이 담겨 있다.'],
    ['할아버지의 텃밭', '가족과 기억', '여름방학마다 찾았던 할아버지의 작은 텃밭에는 빨간 방울토마토와 초록 고추가 주렁주렁 열렸다. 땀을 닦으며 건네주시던 시원한 물 한 컵의 기억을 나는 아직도 잊지 못한다.'],
    ['아버지의 구두', '가족과 기억', '현관 한켠에 가지런히 놓인 아버지의 낡은 구두를 바라보며 말없이 걸어오신 긴 세월을 떠올린다. 닳아 버린 구두 굽마다 가족을 향한 묵묵한 사랑과 책임감이 새겨져 있다.'],
    ['저녁 식탁의 웃음', '가족과 기억', '하루를 마치고 가족들이 둥근 식탁에 모여 앉아 시시콜콜한 이야기를 나눈다. 따뜻한 국물 냄새와 소소한 농담이 오가는 그 시간이 내게는 가장 든든한 기억이자 쉼터이다.'],
    ['비 오는 날의 우산', '가족과 기억', '갑자기 소나기가 쏟아지던 하굣길 교문 앞에 작은 우산을 들고 서 계시던 어머니가 떠오른다. 한쪽 어깨가 젖는 줄도 모르고 웃으시던 그 모습은 시간이 흘러도 바래지 않는다.'],
    ['할머니의 손수건', '가족과 기억', '주머니 속에서 꺼낸 곱게 접힌 손수건에는 늘 은은한 비누 냄새가 배어 있었다. 넘어져 우는 아이의 눈물을 닦아 주던 다정한 손길이 아직도 따뜻하게 느껴진다.'],
    ['오래된 편지 묶음', '가족과 기억', '이사 준비를 하다가 옷장 위에서 빛바랜 편지 묶음을 발견했다. 서툰 글씨로 안부를 주고받던 가족과 친구들의 문장이 오늘의 나를 조용히 위로해 준다.'],
    ['명절 밤의 마당', '가족과 기억', '오랜만에 온 가족이 모인 명절 밤 마당에는 웃음소리와 달빛이 가득했다. 마루에 둘러앉아 밤하늘을 바라보며 지나간 이야기를 나누던 기억은 오래도록 사라지지 않는다.'],
    ['어린 시절의 운동장', '가족과 기억', '노을이 붉게 물들던 학교 운동장에서 친구들과 공을 차며 뛰어놀던 날들을 떠올린다. 신발 가득 들어찬 모래와 웃음으로 붉어진 얼굴이 아직도 생생하게 기억난다.'],
    ['부엌의 온기', '가족과 기억', '이른 아침 부엌에서 들리던 도마 소리와 구수한 된장찌개 냄새로 하루를 열었다. 잠이 덜 깬 눈으로 식탁에 앉으면 늘 따뜻한 밥과 반찬이 나를 기다리고 있었다.'],
    ['작은 책장의 흔적', '가족과 기억', '어릴 때부터 읽었던 동화책과 만화책이 나란히 꽂힌 책장은 내 성장의 기록이다. 페이지마다 남아 있는 연필 자국과 접힌 모서리가 소중한 시간을 증명해 준다.'],
    ['함께 걸었던 봄길', '가족과 기억', '벚꽃이 흩날리던 주말 오후 가족들과 천천히 걸었던 산책길이 문득 그리워진다. 꽃잎이 떨어지는 하늘 아래 찍어 둔 사진 한 장이 지친 하루에 미소를 건넨다.'],

    // 희망 (15)
    ['새로운 길 위에서', '희망', '내를 건너서 숲으로 고개를 넘어서 마을로 어제도 가고 오늘도 갈 나의 길 위에 민들레가 피고 까치가 날아오른다. 낯선 모퉁이를 돌아설 때마다 새로운 빛과 희망이 기다리고 있다.'],
    ['새벽 기차역', '희망', '안개 낀 새벽 기차역에서 나는 멀리 떠나는 기적 소리를 듣는다. 어둠이 걷히고 동쪽 하늘에 붉은 빛이 번져온다. 오늘의 출발이 내일의 넓은 세상으로 이어지기를 바란다.'],
    ['하늘로 가는 시', '희망', '한 점 부끄럼 없이 살아가고 싶은 마음으로 오늘도 푸른 하늘을 우러른다. 바람에 흔들리는 작은 잎새에도 마음을 기울이며 더 나은 내일을 향해 조용히 발걸음을 옮긴다.'],
    ['내일의 아침', '희망', '긴 밤이 지나면 반드시 아침이 온다. 나는 창문을 열고 새로운 햇살과 바람을 맞이하며 오늘의 첫 발을 내딛는다. 어제의 실패는 오늘의 배움이 되어 나를 단단하게 만든다.'],
    ['작은 씨앗의 약속', '희망', '마른 흙 속에 묻힌 작은 씨앗은 어둠 속에서도 빛을 향해 싹을 틔울 준비를 한다. 당장은 아무 변화가 보이지 않아도 꾸준한 기다림 끝에 반드시 초록빛 희망이 피어난다.'],
    ['비 온 뒤의 하늘', '희망', '먹구름이 하늘을 오래 가려도 바람이 불면 결국 맑은 하늘이 열린다. 힘든 시간 속에서도 웃음을 잃지 않는다면 다시 푸른 하늘을 마주할 날이 곧 찾아온다.'],
    ['등대의 불빛', '희망', '거친 파도가 밀려오는 어두운 바다에서도 멀리 등대의 불빛은 한결같이 방향을 비춘다. 길을 헤매는 순간에도 누군가의 응원과 작은 희망의 빛이 우리를 안전하게 이끈다.'],
    ['첫 발자국', '희망', '아무도 걷지 않은 하얀 눈길 위에 조심스럽게 첫 발자국을 남긴다. 처음에는 두렵고 막막하지만 한 걸음씩 내딛다 보면 나만의 새로운 길이 또렷하게 만들어진다.'],
    ['다시 피어나는 꽃', '희망', '긴 겨울을 버텨 낸 가지 끝에서 다시 연분홍 꽃봉오리가 조용히 열린다. 시련이 깊을수록 봄의 빛깔은 더욱 곱고 감사하게 다가온다. 우리는 언제든 다시 시작할 수 있다.'],
    ['열린 창문', '희망', '답답한 마음을 안고 닫혀 있던 창문을 활짝 열자 시원한 바람과 햇살이 한꺼번에 쏟아져 들어온다. 작은 용기 하나가 하루의 공기를 완전히 바꿀 수 있음을 깨닫는다.'],
    ['함께 부르는 노래', '희망', '혼자 걷는 길은 멀고 지치지만 서로 발맞추어 걸으면 오르막길도 가볍게 넘을 수 있다. 따뜻한 격려와 믿음이 모여 우리 모두의 내일을 밝게 비춘다.'],
    ['새벽의 붓질', '희망', '어두웠던 하늘이 동쪽부터 주황빛과 분홍빛으로 천천히 물들어 간다. 매일 아침 새로 펼쳐지는 하늘은 우리에게 다시 그려 볼 수 있는 희망의 도화지 같다.'],
    ['건너가는 다리', '희망', '깊은 강물 때문에 막혀 있다고 생각했던 곳에 튼튼한 다리가 놓여 있다. 두려움을 넘어 한 걸음만 건너가면 바라던 풍경이 바로 눈앞에 펼쳐진다.'],
    ['푸른 잎의 응원', '희망', '도심 보도블록 틈새에서도 작은 풀잎이 햇빛을 향해 고개를 든다. 어떤 환경에서도 포기하지 않고 자라나는 모습에서 조용하고 단단한 희망을 배운다.'],
    ['내일의 약속', '희망', '오늘 내가 심은 작은 노력과 친절이 언젠가 따뜻한 열매로 돌아올 것이라 믿는다. 조급해하지 않고 하루하루 성실히 걸어가며 밝은 내일을 기다린다.'],
  ];

  const rows: DataRow[] = docs.map(([title, theme, content], idx) => ({
    id: idx + 1,
    title,
    theme,
    content,
  }));

  return {
    name: 'korean-poems-sample.csv',
    isCorpus: true,
    language: 'Korean',
    titleColumn: 'title',
    textColumns: ['content'],
    columns: [
      { name: 'id', type: 'numeric', role: 'meta' },
      { name: 'title', type: 'text', role: 'meta' },
      { name: 'theme', type: 'categorical', role: 'target', values: ['자아성찰', '자연과 삶', '가족과 기억', '희망'] },
      { name: 'content', type: 'text', role: 'meta' },
    ],
    rows,
  };
}

/**
 * Built-in Korean news & essay corpus for TF-IDF, Stopwords, and Text Classification practice.
 * 48 multi-sentence original articles across 4 categories (과학기술 / 환경기후 / 교육사회 / 문화예술).
 */
export function createKoreanNewsCorpus(): DataTable {
  const docs: [string, string, string][] = [
    // 과학기술 (12)
    ['인공지능 모델의 경량화 연구', '과학기술', '최근 연구진은 스마트폰과 소형 기기에서도 빠르게 동작하는 경량 인공지능 모델을 개발했다. 대규모 데이터와 연산 자원이 필요했던 기존 알고리즘과 달리 압축 기술을 활용해 전력 소모를 절반 이하로 줄였다. 현장에서는 실시간 번역과 음성 인식 서비스의 효율이 크게 높아질 것으로 기대한다.'],
    ['자율주행 센서 융합 기술', '과학기술', '자율주행 자동차는 카메라, 라이다, 레이더 센서에서 수집한 데이터를 실시간으로 융합해 도로 상황을 판단한다. 비나 안개처럼 시야가 흐린 환경에서도 알고리즘이 보행자와 신호등을 정확하게 인식하도록 학습 데이터를 보강하고 있다. 안전성 검증을 위한 시뮬레이션 기술도 함께 발전 중이다.'],
    ['양자 컴퓨터 오류 보정 돌파구', '과학기술', '양자 컴퓨터 상용화의 가장 큰 과제였던 연산 오류를 줄이는 새로운 보정 기술이 발표됐다. 연구팀은 여러 개의 물리 큐비트를 묶어 안정적인 논리 큐비트를 구현하는 알고리즘을 실험으로 검증했다. 앞으로 신약 개발과 암호학 분야에서 획기적인 계산 성능이 기대된다.'],
    ['로봇 팔 정밀 제어 알고리즘', '과학기술', '공장과 연구실에서 쓰이는 협동 로봇이 강화 학습 알고리즘을 통해 물체를 부드럽게 잡는 기술을 익혔다. 이전에는 정해진 좌표와 규칙만 따랐지만 이제는 카메라로 물체의 모양과 무게를 추정해 힘을 조절한다. 사람과 로봇이 안전하게 협업하는 작업 환경이 확산되고 있다.'],
    ['데이터 암호화와 개인정보 보호', '과학기술', '클라우드 서비스 사용이 늘어나면서 개인정보를 안전하게 지키는 비대칭 암호화 기술이 중요해지고 있다. 해시 함수와 전자 서명을 활용하면 전송 과정에서 데이터 변조 여부를 즉시 확인할 수 있다. 전문가들은 보안 알고리즘 업데이트와 사용자 인증 관리를 강조한다.'],
    ['의료 영상 판독 인공지능', '과학기술', '병원의 엑스레이와 CT 영상 데이터를 분석해 질환의 초기 신호를 찾아내는 인공지능 보조 시스템이 도입되고 있다. 수만 장의 의료 이미지를 학습한 모델이 의사의 판독 시간을 줄이고 정확도를 높이는 역할을 한다. 최종 진단은 항상 전문의가 환자의 상태를 종합해 결정한다.'],
    ['저전력 반도체 설계 혁신', '과학기술', '데이터 센터의 전력 소비를 줄이기 위한 차세대 저전력 반도체 연구가 활발하다. 연산과 저장 기능을 한 칩 안에서 처리하는 뉴로모픽 구조가 기존 방식의 병목 현상을 크게 완화한다. AI 학습 비용 절감과 친환경 컴퓨팅 환경 구축에 도움이 될 전망이다.'],
    ['음성 합성 기술과 자연어 처리', '과학기술', '자연어 처리 모델이 문맥과 억양을 정교하게 이해하면서 사람과 비슷한 자연스러운 음성 합성이 가능해졌다. 전자책 낭독, 시각 장애인 안내, 다국어 고객 상담 등 다양한 분야에서 활용이 늘고 있다. 다만 음성 복제 오용을 막기 위한 기술적 검증 장치도 필요하다.'],
    ['위성 이미지 기반 지형 분석', '과학기술', '지구 관측 위성이 매일 촬영하는 고해상도 이미지 데이터를 인공지능으로 분석해 도시 변화와 산림 면적을 파악한다. 사람이 직접 확인하기 어려운 넓은 지역도 알고리즘이 빠르게 분류하고 이상 징후를 탐지한다. 재난 대응과 농업 생산량 예측에 적극 활용된다.'],
    ['무손실 데이터 압축 기술 발전', '과학기술', '방대한 로그와 텍스트 데이터를 효율적으로 보관하기 위해 사전 기반 무손실 압축 알고리즘이 고도화되고 있다. 중복 패턴을 자동으로 찾아 짧은 코드로 변환하면 저장 공간과 네트워크 전송 시간을 동시에 절약할 수 있다. 데이터 센터 운영 비용 절감 효과도 크다.'],
    ['웨어러블 센서 건강 모니터링', '과학기술', '스마트 워치에 탑재된 심박수와 체온 센서가 사용자의 활동 데이터를 지속적으로 기록한다. 수집된 시계열 데이터를 기계학습 모델로 분석하면 수면 패턴과 운동 강도에 맞는 개인화 조언을 제공할 수 있다. 일상 속 예방 건강 관리 도구로 주목받고 있다.'],
    ['사물인터넷 스마트 팩토리', '과학기술', '제조 현장의 기계마다 설치된 센서가 진동과 온도 데이터를 실시간으로 전송한다. 이상치 탐지 알고리즘이 고장 징후를 미리 발견해 정비 시점을 안내함으로써 생산 중단을 줄인다. 데이터 기반 예측 유지보수가 스마트 팩토리의 핵심 경쟁력으로 자리 잡았다.'],

    // 환경기후 (12)
    ['도시 미세먼지 농도 예측 모델', '환경기후', '기상청과 환경 연구팀은 기온, 풍속, 습도, 기압 데이터를 결합해 다음 날 초미세먼지 농도를 예측하는 회귀 모델을 개선했다. 대기 정체가 심한 겨울철에도 예측 정확도가 눈에 띄게 높아졌다. 시민들이 외출 전 공기질 예보를 신뢰하고 대비하는 데 큰 도움이 된다.'],
    ['친환경 데이터 센터 냉각 기술', '환경기후', '전력 소비가 큰 데이터 센터의 탄소 배출을 줄이기 위해 바닷물과 외부 찬 공기를 활용하는 자연 냉각 시스템이 확산되고 있다. 태양광과 풍력 같은 재생 에너지를 함께 도입해 탄소 중립 목표를 달성하려는 노력이 이어진다. 효율적인 데이터 관리가 기후 대응과 직결된다.'],
    ['태양광 발전량 변동성 대응', '환경기후', '날씨와 구름량에 따라 크게 달라지는 태양광 발전량을 정확히 예측하기 위해 일사량과 습도 데이터를 분석한다. 에너지 저장 장치와 결합하면 낮에 생산한 전력을 저녁 시간에도 안정적으로 공급할 수 있다. 지속 가능한 재생 에너지 비중 확대의 필수 기술이다.'],
    ['해양 생태계와 불법 조업 감시', '환경기후', '해양 보호 구역에서 위치 송신 장치를 끄고 조업하는 선박을 찾기 위해 위성 데이터와 군집 분석 알고리즘이 활용된다. 선박의 이동 경로와 정박 패턴을 분석해 불법 조업 의심 구역을 집중적으로 관리한다. 멸종 위기 어종과 바다 생태계 보전에 기여한다.'],
    ['기후 변화와 도시 열섬 현상', '환경기후', '여름철 도심의 기온이 외곽보다 크게 오르는 열섬 현상을 완화하기 위해 도시 숲과 옥상 녹화 사업이 늘고 있다. 위성 열화상 데이터 분석 결과 녹지 비율이 높은 동네는 한낮 평균 기온이 눈에 띄게 낮았다. 바람길 설계와 친환경 건축이 해법으로 제시된다.'],
    ['플라스틱 재활용 선별 자동화', '환경기후', '재활용 선별장에 카메라와 이미지 분류 인공지능을 도입해 페트병, 유리, 캔을 빠르게 구분한다. 오염된 폐기물이나 혼합 재질을 자동으로 걸러내어 재활용 품질을 높이는 효과가 있다. 자원 순환 사회를 실현하기 위한 기술적 지원이 확대되고 있다.'],
    ['산불 위험 지역 조기 경보', '환경기후', '건조한 바람과 높은 기온이 이어지는 봄철 산불 피해를 줄이기 위해 기상 데이터 기반 위험 등급 시스템이 운영된다. 과거 산불 발생 위치와 식생 정보를 학습해 취약 지역에 예방 인력을 미리 배치한다. 초기 진화 속도가 빨라져 산림 피해를 크게 줄였다.'],
    ['전기차 충전망과 전력 수요 예측', '환경기후', '전기차 보급이 늘면서 시간대별 충전 전력 수요를 예측하는 데이터 분석이 중요해졌다. 퇴근 시간대 집중되는 부하를 분산하기 위해 요금 할인과 스마트 충전 기술이 도입되고 있다. 화석 연료 감축과 대기질 개선에 긍정적인 영향을 미친다.'],
    ['하천 수질 센서 실시간 관측', '환경기후', '전국 주요 하천에 설치된 수질 센서가 산소 농도, 탁도, 온도를 10분마다 측정해 공공 데이터로 공개한다. 이상 수치나 녹조 징후가 감지되면 즉시 현장을 점검해 식수 안전을 확보한다. 시민 누구나 환경 변화를 투명하게 확인할 수 있게 되었다.'],
    ['탄소 중립을 위한 대중교통 분석', '환경기후', '버스와 지하철 탑승 기록 데이터를 분석해 혼잡 구간과 환승 수요가 높은 노선을 최적화한다. 배차 간격을 효율적으로 조정하면 승용차 이용이 줄고 도시 전체의 탄소 배출량이 감소한다. 데이터 기반 교통 정책이 친환경 도시의 기반이 된다.'],
    ['생물 다양성 모니터링 프로젝트', '환경기후', '국립공원에 설치된 무인 카메라와 음향 센서가 멸종 위기 동물의 활동 데이터를 조용히 기록한다. 기계학습 모델이 새소리와 발자국 사진을 자동으로 분류해 생태 변화를 장기적으로 추적한다. 기후 변화로 서식지가 이동하는 양상도 한눈에 파악된다.'],
    ['빗물 재활용과 도시 물 관리', '환경기후', '집중 호우와 가뭄이 반복되는 기후 변화에 대응하기 위해 도시의 빗물 저장 시설과 배수 시스템을 데이터로 관리한다. 강수량 예측과 하수관 수위 센서를 연동해 침수 위험을 미리 알리고 모은 빗물은 조경과 청소 용수로 재활용한다.'],

    // 교육사회 (12)
    ['고등학교 데이터 과학 실습 확대', '교육사회', '2022 개정 교육과정 도입에 따라 학교 현장에서 공공 데이터를 직접 탐색하고 시각화하는 수업이 늘고 있다. 학생들은 설치 없이 웹에서 분석 도구를 활용해 산점도, 박스 플롯, 의사결정트리를 만들며 문제를 해결한다. 단순 암기를 넘어 데이터 문해력을 기르는 데 초점이 맞춰진다.'],
    ['인공지능 윤리와 편향성 교육', '교육사회', '인공지능 모델이 학습 데이터의 편향을 그대로 반영할 수 있다는 점이 알려지면서 학교에서 윤리 교육이 강화되고 있다. 학생들은 데이터 수집 단계에서 개인정보 보호와 공정성을 점검하는 실습을 진행한다. 기술의 편리함뿐 아니라 사회적 책임을 함께 배우는 것이 목표다.'],
    ['공공 데이터 포털 활용 수업', '교육사회', '학생들이 우리 동네의 미세먼지, 교통안전, 도서관 이용 데이터를 공공 데이터 포털에서 내려받아 분석하는 프로젝트가 활발하다. 지역 사회의 실제 문제를 수치와 그래프로 표현하며 해결 방안을 제안한다. 협력적 소통과 공동체 역량이 자연스럽게 길러진다.'],
    ['디지털 교과서와 맞춤형 학습', '교육사회', '학습자의 이해 속도와 오답 패턴을 분석해 알맞은 보충 문제와 심화 활동을 안내하는 맞춤형 학습 도구가 확산되고 있다. 교사는 학습 데이터를 참고해 도움이 필요한 학생에게 더 세심한 피드백을 제공할 수 있다. 기술은 교사의 교육 활동을 지원하는 도구로 활용된다.'],
    ['지역 안전사고 예방 프로젝트', '교육사회', '학생 모둠이 여름철 물놀이 사고와 어린이 보호 구역 교통사고 통계를 시각화해 안전 지도를 제작했다. 사고가 자주 발생하는 시간대와 장소를 분석해 학교 게시판과 지역 안내문에 공유했다. 데이터 기반 의사 결정이 일상의 안전을 지키는 사례다.'],
    ['청소년 운동량과 건강 데이터', '교육사회', '최근 조사에서 청소년의 신체 활동 시간이 줄어든 반면 비만율은 꾸준히 상승한 것으로 나타났다. 학교는 체육 수업과 동아리 활동을 확대하고 개인의 운동 기록을 시각화해 건강한 생활 습관을 응원한다. 규칙적인 운동과 균형 잡힌 식습관이 강조된다.'],
    ['독서 토론과 비판적 사고력', '교육사회', '정보가 넘쳐나는 디지털 시대에 학생들은 기사나 온라인 자료의 출처와 신뢰성을 스스로 확인하는 비판적 읽기 능력을 길러야 한다. 도서관 독서 토론 활동에서는 서로 다른 관점을 비교하고 근거를 들어 자신의 의견을 발표한다.'],
    ['오픈소스 소프트웨어와 공유 문화', '교육사회', '전 세계 개발자와 연구자들이 코드와 데이터를 자유롭게 공유하고 개선하는 오픈소스 문화가 교육 현장에도 퍼지고 있다. 학생들은 공개된 학습 자료를 활용해 직접 프로젝트를 만들고 결과를 나누며 협력의 가치를 경험한다.'],
    ['고령층 디지털 리터러시 교육', '교육사회', '무인 주문 기기와 모바일 금융 서비스가 일상이 되면서 지역 도서관과 복지관에서 고령층을 위한 디지털 실습 강좌가 인기를 끌고 있다. 스마트폰 기본 사용법과 보이스피싱 예방 교육이 함께 진행되어 세대 간 디지털 격차를 줄이고 있다.'],
    ['진로 탐색과 데이터 마이너', '교육사회', '수많은 데이터에서 의미 있는 패턴을 찾아내 의사 결정을 돕는 데이터 분석가와 데이터 마이너에 대한 청소년의 관심이 높아졌다. 수리력과 논리력뿐 아니라 사회 현상을 바라보는 통찰과 협업 능력이 중요한 역량으로 꼽힌다.'],
    ['학교 에너지 절약 데이터 캠페인', '교육사회', '한 고등학교 학생회가 교실별 전력 사용량 데이터를 한 달간 기록하고 그래프로 시각화해 공개했다. 점심시간 소등과 냉난방 적정 온도 지키기를 실천한 결과 전기 사용량이 크게 줄었다. 작은 데이터가 행동 변화를 이끌어 낸 좋은 사례다.'],
    ['온라인 협업 도구와 프로젝트 학습', '교육사회', '학생들이 팀을 이루어 문제 정의, 데이터 수집, 전처리, 시각화, 발표까지 역할을 나누어 프로젝트를 수행한다. 온라인 공유 문서로 진행 상황을 실시간 기록하면 모든 구성원이 주도적으로 참여할 수 있다.'],

    // 문화예술 (12)
    ['텍스트 마이닝으로 읽는 한국 시', '문화예술', '문학 연구자들이 한국 근현대 시집의 텍스트 데이터를 분석해 작가별로 자주 쓰이는 단어와 상징을 시각화했다. 워드 클라우드와 단어 빈도 분석을 활용하면 작품 속 자아성찰과 자연의 이미지를 한눈에 비교할 수 있다. 인문학과 데이터 과학의 만남이 신선한 통찰을 준다.'],
    ['박물관 디지털 아카이브 전시', '문화예술', '국립박물관이 소장 유물을 고해상도 이미지와 설명 데이터로 구축해 온라인 전시관에 무료로 공개했다. 관람객은 집에서도 도자기와 회화의 세밀한 질감을 확대해 감상할 수 있다. 전통 문화 유산을 안전하게 보존하고 널리 알리는 새로운 방법이다.'],
    ['인공지능 작곡과 음악 창작', '문화예술', '방대한 악보 데이터를 학습한 인공지능이 영화 배경 음악과 짧은 멜로디 초안을 제안하는 사례가 늘고 있다. 작곡가는 인공지능의 아이디어를 바탕으로 감성과 서사를 더해 최종 곡을 완성한다. 인간과 기술의 협력이 음악 창작의 폭을 넓힌다.'],
    ['독립 영화와 관객 취향 분석', '문화예술', '지역 독립 영화관이 예매 기록과 관람 후기 텍스트를 분석해 관객들이 선호하는 장르와 상영 시간대를 파악했다. 이를 바탕으로 감독과의 대화 행사를 기획하자 재방문율이 크게 높아졌다. 문화 공간 운영에도 데이터 기반 소통이 빛을 발한다.'],
    ['K-컬처 세계적 인기도 분석', '문화예술', '음악, 드라마, 영화, 음식, 전통 한복 등 다양한 한류 콘텐츠의 해외 검색량과 게시글 데이터를 분석해 지역별 관심 추이를 파악한다. 국가마다 좋아하는 요소가 달라 맞춤형 번역과 행사 기획이 가능해졌다. 디지털 소통이 한국 문화를 세계에 전하고 있다.'],
    ['가상현실 미술관 체험 프로그램', '문화예술', '거리와 시간의 제약으로 미술관을 찾기 어려운 사람들을 위해 가상현실 전시 체험이 도입됐다. 관람객은 화면 속에서 작품을 감상하며 큐레이터의 음성 해설을 듣고 인상 깊은 그림의 색채 구성을 살펴볼 수 있다.'],
    ['고서적 디지털 복원과 보존', '문화예술', '오래되어 훼손된 옛 책의 문자 이미지를 복원하고 검색 가능한 텍스트로 변환하는 작업이 진행 중이다. 역사 자료를 무손실 형식으로 압축 보관하면 미래 세대도 원본의 가치를 그대로 연구할 수 있다.'],
    ['공연 예술의 조명과 음향 설계', '문화예술', '대형 공연장에서는 무대 구조와 객석 위치에 따른 음향 반사 데이터를 시뮬레이션해 모든 관객이 균일한 소리를 듣도록 설계한다. 음악의 흐름에 맞춰 색온도를 조절하는 스마트 조명이 무대의 몰입감을 높인다.'],
    ['지역 축제와 관광객 동선 시각화', '문화예술', '지방 자치 단체가 축제 기간 방문객 위치 데이터를 지도에 시각화해 혼잡 구역과 인기 체험 부스를 파악했다. 안내 표지판과 휴식 공간을 효율적으로 재배치해 관람객의 만족도와 안전을 동시에 높였다.'],
    ['도서관 대출 기록 기반 추천', '문화예술', '공공 도서관이 비식별 처리된 대출 기록을 군집 분석해 비슷한 관심사를 가진 독자들을 위한 테마 서가를 운영한다. 평소 접하지 못했던 책과 만나는 기회가 늘어나며 지역 독서 문화가 활성화되고 있다.'],
    ['웹툰 번역과 자연어 처리 활용', '문화예술', '한국 웹툰의 해외 연재가 늘면서 말풍선 텍스트를 빠르게 번역하고 자연스러운 구어체로 다듬는 인공지능 보조 도구가 쓰인다. 최종 뉘앙스와 문화적 맥락은 전문 번역가가 세심하게 검수해 작품의 매력을 살린다.'],
    ['전통 공예와 디지털 디자인', '문화예술', '도자기와 한지 공예 장인들이 전통 문양을 디지털 데이터로 기록해 현대적 제품 디자인과 결합하고 있다. 오래된 아름다움이 새로운 기술과 만나 젊은 세대에게도 친숙한 문화 상품으로 다시 태어난다.'],
  ];

  const rows: DataRow[] = docs.map(([title, category, content], idx) => ({
    id: idx + 1,
    title,
    category,
    content,
  }));

  return {
    name: 'korean-news-essays.csv',
    isCorpus: true,
    language: 'Korean',
    titleColumn: 'title',
    textColumns: ['content'],
    columns: [
      { name: 'id', type: 'numeric', role: 'meta' },
      { name: 'title', type: 'text', role: 'meta' },
      { name: 'category', type: 'categorical', role: 'target', values: ['과학기술', '환경기후', '교육사회', '문화예술'] },
      { name: 'content', type: 'text', role: 'meta' },
    ],
    rows,
  };
}

/**
 * Built-in English book-excerpts style corpus (mirrors Orange3 Text Mining default book-excerpts.tab)
 * 60 rich multi-sentence excerpts across Children, Young Adult, and Adult.
 */
export function createBookExcerptsCorpus(): DataTable {
  const docs: [string, string, string][] = [
    // Children (20)
    ['The Starlit Forest', 'Children', 'A little fox wandered through the quiet pine forest chasing a glowing firefly across the mossy stones and gentle stream. The tiny light danced between the branches until it landed right beside a hollow oak tree. Laughing softly, the fox curled up with its new friend under the sparkling stars.'],
    ['Paper Boat Voyage', 'Children', 'Maya folded a bright yellow paper boat and watched it sail down the rainwater stream past tiny pebbles and green clover leaves. Whenever a twig blocked the way, she giggled and tapped it clear with her small wooden stick. By afternoon her boat reached the duck pond where three curious ducklings swam beside it.'],
    ['The Clockwork Owl', 'Children', 'Inside the old attic a small brass owl blinked its amber eyes and whispered secrets about the midnight stars to the sleepy child. Every time the grandfather clock chimed, the owl flapped its tiny wings and scattered golden dust across the blankets. The child smiled and dreamed of flying above the quiet town rooftops.'],
    ['Baking Cloud Bread', 'Children', 'Every Sunday morning grandmother mixed warm flour, sweet honey, and laughter in her sunny kitchen while the playful kitten watched from the stool. When the oven bell rang, the golden loaves smelled like vanilla and summer sunshine. They spread berry jam on warm slices and shared breakfast by the open window.'],
    ['The Garden Dragon', 'Children', 'Behind the raspberry bushes lived a friendly tiny dragon who loved watering tulips and warming cold morning tea with gentle puffs of smoke. The children brought him shiny marbles and sweet apples in exchange for rides across the picnic blanket. Together they kept the garden bright and colorful all summer long.'],
    ['Rainy Day Treehouse', 'Children', 'Listening to soft raindrops tapping on the wooden roof, the three friends drew treasure maps with colorful crayons and shared warm cocoa. They built a pillow fort in the corner and took turns reading funny animal stories with a flashlight. Before they knew it, a bright rainbow arched across the garden sky.'],
    ['The Singing Frog', 'Children', 'Every evening beside the lily pond, a cheerful green frog practiced cheerful songs for the fireflies and turtles. His voice echoed gently over the water, making the sleepy tadpoles wiggle with delight. Soon all the creatures in the meadow joined together in a joyful moonlight concert.'],
    ['Balloons Over the Hill', 'Children', 'Sam painted big red smiles on five birthday balloons and carried them up the grassy hill behind his cottage. The playful spring breeze tugged gently at the ribbons while puppies chased their floating shadows across the clover. It felt as though the whole bright afternoon was dancing along with them.'],
    ['The Lost Red Mitten', 'Children', 'After building a tall snowman in the backyard, Ben noticed one of his warm red mittens was missing in the fluffy white snow. His friendly golden puppy sniffed around the wooden fence and barked happily when he dug it out beside the sled. Ben hugged his puppy and hurried inside for hot soup.'],
    ['Pancake Parade', 'Children', 'On Saturday morning dad stacked fluffy round pancakes like a giant wobbly tower and placed fresh strawberries on top. The twins carefully poured maple syrup down the sides while giggling at the sticky waterfall. Even the sleepy cat jumped onto the bench hoping for a tiny crumb.'],
    ['The Magic Paintbrush', 'Children', 'Whenever Mina dipped her favorite round brush into blue paint, little paper butterflies fluttered off the page and landed on her desk. She painted sunny clouds, smiling whales, and cozy wooden cottages for all her classmates. Everyone cheered because her pictures made the rainy classroom feel cheerful and warm.'],
    ['Sleepy Bear Lullaby', 'Children', 'As crisp autumn leaves drifted onto the soft forest floor, a chubby brown bear yawned and gathered dry moss inside his cozy cave. Mother bear hummed a gentle lullaby about winter snowflakes and sweet honey dreams. Soon both bears were peacefully asleep until the warm sunshine of spring returned.'],
    ['The Little Train Engine', 'Children', 'Chugging cheerfully past green meadows and blooming apple trees, the bright blue toy train carried colorful blocks to the living room station. Leo arranged wooden bridges and paper towns along the carpet tracks for his teddy bear passengers. Every stop ended with a happy toot-toot whistle.'],
    ['Shells by the Tide Pool', 'Children', 'During the warm family picnic at the beach, Chloe collected smooth pink seashells and tiny spotted pebbles inside her yellow bucket. She knelt beside a clear tide pool to watch a shy little crab scurry sideways beneath the seaweed. The salty breeze filled the bright afternoon with wonder.'],
    ['The Friendly Scarecrow', 'Children', 'Standing tall in the sunny pumpkin patch, Barnaby the scarecrow wore a floppy straw hat and a bright patchwork scarf. Instead of frightening the crows away, he quietly shared sunflower seeds and listened to their silly traveling stories. The farmer laughed when he saw the birds resting peacefully on Barnaby shoulders.'],
    ['Acorn Rocket Ship', 'Children', 'Using cardboard boxes, silver foil, and shiny bottle caps, Nora built a tiny pretend rocket ship in the quiet garage. She packed peanut butter sandwiches and a stuffed bunny for her brave journey to the cheese moon. Counting down from ten, she laughed loudly as her imagination blasted into the starry night.'],
    ['The Puddle Jumpers', 'Children', 'After the spring shower ended, Leo and his sister pulled on bright yellow rubber boots and raced down the wet sidewalk. They jumped into every sparkling puddle, sending tiny rainbows of splashing water into the air. Their mother waited on the porch with dry fluffy towels and warm giggles.'],
    ['Midnight Cookie Club', 'Children', 'Tiptoeing softly down the wooden stairs in matching starry pajamas, the two cousins peeked at the kitchen cookie jar. They left a neat thank-you drawing beside the empty plate and carried two warm milk cups back upstairs. Whispering silly jokes under the blanket, they felt like clever tiny explorers.'],
    ['The Kite Festival', 'Children', 'Dozens of colorful diamond kites soared high above the green park meadow like playful painted birds dancing in the wind. Toby ran fast across the soft grass holding his string tightly while his orange dragon kite dipped and swooped. Families clapped and cheered as the bright sky filled with color.'],
    ['The Whispering Seashell', 'Children', 'Grandpa handed Hannah a large spiral seashell and told her to hold it gently against her ear. Inside the pearly curve she heard the soft rushing sound of distant ocean waves and laughing seagulls. Whenever she missed the beach, the magical little shell brought the sunny shore right back to her room.'],

    // Young Adult (20)
    ['The Lost Compass', 'Young Adult', 'Standing at the cliff edge above the foggy harbor, Lena checked her grandfather brass compass knowing the island mystery was finally beginning. The needle refused to point north, trembling instead toward the abandoned lighthouse hidden behind jagged rocks. With her backpack zipped tight, she started down the narrow coastal trail before dusk.'],
    ['Signals in Orbit', 'Young Adult', 'The station radar picked up a repeating mathematical pattern from beyond Jupiter, forcing the young cadet crew to decode the message quickly. None of the standard satellite manuals explained a pulse that adjusted itself whenever the ship changed speed. Commander Park lowered the cabin lights and called the science team to the main console.'],
    ['Echoes of the Library', 'Young Adult', 'Between towering shelves of forgotten journals, Marcus discovered an unmarked corridor leading beneath the academy courtyard into ancient archives. Dust drifted through beams from his lantern as he traced symbols carved into the stone doorframe. Whatever the founders had hidden underground was clearly meant to remain secret for generations.'],
    ['The Glass Runner', 'Young Adult', 'Racing across neon rooftops before sunrise, Sora carried the encrypted memory chip that could expose the city energy council. Drones swept the misty alleyways below while her communicator crackled with urgent warnings from her brother. One clean leap across the skybridge stood between her and the rebel broadcast tower.'],
    ['Winter at Northwatch', 'Young Adult', 'Snowstorms isolated the mountain outpost for weeks while two rival apprentices learned to trust each other to keep the beacon burning. When the radio tower snapped under freezing wind, they climbed together into the blizzard carrying spare coils and lanterns. Survival demanded setting old arguments aside before the temperature dropped further.'],
    ['The Cartographer Map', 'Young Adult', 'Every time the ink dried on the parchment map, a new coastline shifted reminding the travelers that the sea never stayed still. Kai compared the moving lines with the stars overhead until he realized the chart was recording currents across time. Following it meant risking everything on a voyage no fleet had completed.'],
    ['Beneath the Clocktower', 'Young Adult', 'On the last Friday of summer break, three high school friends snuck past the rusty gate to investigate why the old town clock stopped at midnight. Inside the brass chamber they found dozens of folded letters tied with faded blue ribbon. Each envelope carried a date from fifty years ago and a clue pointing toward the river bridge.'],
    ['Ashes of the Tournament', 'Young Adult', 'After losing the regional fencing qualifier, Eli spent every dawn practicing footwork alone in the empty gymnasium. His coach challenged him to study his opponent timing instead of relying purely on speed. By the autumn championship, calm strategy finally helped him turn pressure into focus.'],
    ['Starlight Train to Busan', 'Young Adult', 'Riding the late night express train toward the coastal science camp, Jihoon sketched circuit diagrams across his foggy window seat. Two rows back, a stranger noticed his badge and offered a spare microcontroller for the robotics challenge. What began as a nervous solo trip quickly turned into an unexpected rivalry and friendship.'],
    ['Shadow of the Lantern', 'Young Adult', 'During the city autumn festival, masked couriers slipped coded invitations between paper lantern stalls along the crowded canal. Ava caught a ribbon fluttering off the bridge and found a silver key stitched inside the seam. Her detective instincts told her the festival celebration was only a clever cover.'],
    ['Codebreakers Club', 'Young Adult', 'Every Wednesday after final bell, the computer club gathered around flickering monitors to crack historical ciphers and build encryption challenges. When an anonymous message appeared on the school bulletin board, the students raced to decode its layered substitution key. The final line revealed a hidden trophy locked inside the trophy case.'],
    ['The Desert Solar Array', 'Young Adult', 'Engineering interns arrived at the red canyon station tasked with repairing cracked mirror panels before the summer heatwave peaked. Dust storms wiped out their wireless link twice, forcing the teens to calibrate the tracking motors manually with notebook calculations. Watching the power output climb past target felt like a shared victory.'],
    ['Across the Suspended Bridge', 'Young Adult', 'The hikers paused before the swaying rope bridge spanning a roaring canyon river beneath low silver clouds. Though Mia heart hammered against her ribs, she fastened her harness and stepped steadily onto the first wooden plank. Reaching the opposite ridge together taught the whole expedition what quiet courage really looked like.'],
    ['Secrets of the Greenhouse', 'Young Adult', 'Behind the foggy glass panels of the botanical academy, a rare silver fern began glowing faintly after midnight. Jonas recorded temperature and soil humidity readings every hour hoping to explain the biological mystery. Before morning, he realized the plant responded directly to gentle sound vibrations in the room.'],
    ['The Last Radio Broadcast', 'Young Adult', 'When the coastal storm knocked out cellular towers across the peninsula, the student radio team fired up their emergency shortwave transmitter. Reading weather advisories and community messages through steady static, they kept isolated neighborhoods connected all night. By sunrise the harbor crew thanked them over the crackling channel.'],
    ['Parallel City', 'Young Adult', 'Stepping through the subway turnstile during a brief power flicker, Elena emerged onto a bustling avenue where every street sign was printed in mirror script. Skytrains floated silently between glass towers covered in vertical gardens. To find her way home, she had to trace the same power grid anomaly back to central station.'],
    ['The Dive Team', 'Young Adult', 'Equipped with underwater cameras and waterproof tablets, the marine biology students descended along the coral ridge to map bleached reefs. Careful measurements showed that sheltered currents supported healthier fish populations than warmer open channels. Their final report inspired the coastal council to expand protection zones.'],
    ['Paper Wings', 'Young Adult', 'Determined to win the county glider competition, Devon rebuilt his balsa wood wing frame eleven times after frustrating test crashes. Logging wind speed and launch angle after every flight revealed a tiny balance flaw near the tail. On competition day his sleek aircraft glided quietly across the entire football field.'],
    ['The Unmarked Trail', 'Young Adult', 'Ignoring the faded shortcut sign, two classmates followed an overgrown stone path winding behind the historic observatory. Halfway up the ridge they discovered brass survey plaques dating back to the earliest mountain weather station. Taking careful photographs, they decided to document the forgotten site for their history project.'],
    ['Storm over the Archipelago', 'Young Adult', 'Dark clouds rolled swiftly across the outer islands as the sailing club hurried to secure mooring lines before gale winds arrived. Working side by side on the slippery deck, they lowered the heavy canvas sails and stowed loose gear safely below. Safe inside the harbor cabin, everyone finally exhaled over warm noodles.'],

    // Adult (20)
    ['Reflections on Time', 'Adult', 'Walking along the quiet autumn boulevard, he considered how memory reshapes distant conversations into softer and clearer melodies over decades. Events that once felt urgent gradually settle into perspective beside ordinary mornings shared with family. Maturity arrives quietly when urgency gives way to gratitude and patience.'],
    ['The Architect Ledger', 'Adult', 'Sunlight slanted across the drafting table illuminating careful geometric notes on limestone arches, urban resilience, and civic harmony. Designing public libraries required balancing acoustic stillness with generous natural daylight throughout changing seasons. Every durable building begins by respecting how ordinary people move and gather within space.'],
    ['Letters from the Coast', 'Adult', 'Over twenty winters the lighthouse keeper recorded shifting tides, migrating seabirds, and quiet observations about solitude and endurance. Her handwritten weather journals later proved invaluable to coastal climatologists tracking long term sea level variations. Patient daily attention often outlasts dramatic grand gestures.'],
    ['A Study in Tea and Clay', 'Adult', 'The potter shaped wet stoneware with steady patient hands, explaining how subtle kiln temperatures transform ordinary earth into lasting art. Slight variations in mineral glaze yield unique surfaces that resist mechanical uniformity. True craftsmanship honors imperfection as the visible signature of human care.'],
    ['Markets of the Old Port', 'Adult', 'At dawn wooden crates of citrus, spices, and roasted coffee filled the harbor square while merchants negotiated prices in calm practiced tones. Generations of maritime trade had woven distant languages and culinary customs into the rhythm of the neighborhood. Economic history remains vividly alive in everyday exchanges.'],
    ['The Quiet Observatory', 'Adult', 'High in the dry plateau astronomers calibrated glass mirrors through the freezing night cataloging faint galaxies millions of light years away. Careful statistical filtering separated subtle stellar signals from atmospheric distortion and instrumental noise. Discovery depends equally on bold hypotheses and disciplined verification.'],
    ['Essays on Urban Mobility', 'Adult', 'Modern metropolitan transit systems succeed when scheduling data, pedestrian design, and fare integration serve diverse commuters seamlessly. Reducing reliance on private automobiles requires dependable bus corridors and safe cycling infrastructure connecting outer neighborhoods. Thoughtful civic engineering directly elevates daily quality of life.'],
    ['Chronicles of the Foundry', 'Adult', 'Archival photographs documented the transition from manual iron casting to automated precision manufacturing across three industrial decades. Workers adapted repeatedly by acquiring diagnostic skills while preserving hard earned intuition for material behavior. Technological transformation reshapes labor without diminishing human judgment.'],
    ['The Botanist Notebook', 'Adult', 'Traveling along misty mountain ridges, the botanist sketched leaf venation patterns and documented soil acidity beside each alpine specimen. Comparing decades of field notebooks exposed gradual upward shifts in flowering elevation driven by warming temperatures. Careful taxonomy anchors reliable ecological science.'],
    ['Symphony in Concrete', 'Adult', 'Acoustic engineers tested curved timber baffles inside the renovated concert hall to scatter reverberation evenly across balcony rows. Measured impulse responses guided subtle millimeter adjustments until string quartets sounded intimate even from the back gallery. Architecture and physics converge wherever sound matters.'],
    ['The Translator Dilemma', 'Adult', 'Translating classic poetry demands weighing literal meaning against rhythm, cadence, and unspoken cultural resonance. Automated tools offer helpful rough drafts, yet nuanced irony and historical allusion still rely on deeply read human judgment. Every faithful translation builds a fragile bridge between worlds.'],
    ['Economics of Water', 'Adult', 'Regional planners examined multiyear reservoir telemetry alongside agricultural irrigation demand to prepare equitable drought contingency policies. Modest pricing incentives paired with leak detection sensors conserved millions of liters without harming crop yields. Sustainable resource governance requires transparent shared metrics.'],
    ['Winter Correspondence', 'Adult', 'Letters exchanged between two retired professors explored philosophy of science, civic ethics, and the quiet discipline of lifelong curiosity. Disagreements stayed generous because both writers valued clarity over winning an argument. Slow reflective correspondence offers relief from reactive digital chatter.'],
    ['The Harbor Restoration', 'Adult', 'Environmental engineers collaborated with local fisheries to rebuild tidal marshes along the polluted industrial estuary. Native reed beds gradually trapped sediment and restored oxygen levels, drawing migratory herons back within five seasons. Ecological recovery remains achievable when policy aligns with patient stewardship.'],
    ['Notes on Algorithmic Fairness', 'Adult', 'Legal scholars and computer scientists reviewed how historical sampling biases propagate silently into automated lending and hiring scores. Transparency audits and representative validation datasets help institutions catch disparate impacts before deployment. Ethical accountability belongs at every stage of software design.'],
    ['Restoring the Old Print Shop', 'Adult', 'Volunteers cleaned heavy cast iron letterpress rollers and cataloged drawers of wooden movable type salvaged from a shuttered newspaper office. Preserving analog printing crafts reminds younger visitors how public information once moved by ink, paper, and manual labor. Tangible history deepens media literacy.'],
    ['The Mountain Weather Log', 'Adult', 'Meteorologists operating the ridge station verified barometric sensors before comparing winter wind gusts against forty year regional baselines. Sudden pressure drops reliably preceded heavy snowfall across the valley corridors below. Long continuous records remain the bedrock of trustworthy forecasting.'],
    ['Gardens of Kyoto', 'Adult', 'Traditional courtyard designers arranged mossy boulders, raked gravel, and seasonal maples to invite unhurried contemplation through narrow veranda frames. Subtle shifts in afternoon shadow constantly reinvent a modest plot of ground. Restraint often communicates deeper serenity than ornament.'],
    ['Maritime Insurance Ledgers', 'Adult', 'Economic historians analyzed nineteenth century shipping manifests to reconstruct trade routes, commodity volatility, and seasonal storm losses. Quantitative archival datasets illuminate how merchants managed risk long before satellite weather updates existed. Patterns in paper ledgers echo modern supply chain dynamics.'],
    ['The Ethics of Longevity', 'Adult', 'Medical researchers and bioethicists debated how preventive diagnostics and personalized medicine should prioritize equitable access across aging societies. Extending healthy years matters far more than merely prolonging clinical intervention. Scientific progress thrives best when paired with compassionate civic policy.'],
  ];

  const rows: DataRow[] = docs.map(([title, category, text]) => ({
    title,
    category,
    text,
  }));

  return {
    name: 'book-excerpts.tab',
    isCorpus: true,
    language: 'English',
    titleColumn: 'title',
    textColumns: ['text'],
    columns: [
      { name: 'title', type: 'text', role: 'meta' },
      { name: 'category', type: 'categorical', role: 'target', values: ['Children', 'Young Adult', 'Adult'] },
      { name: 'text', type: 'text', role: 'meta' },
    ],
    rows,
  };
}

/**
 * Built-in short stories / fables corpus (mirrors Orange3 Text Mining fairy tales practice)
 * 32 multi-sentence classic-style original fables across Nature, Animals, Seasons, and Wisdom.
 */
export function createFablesCorpus(): DataTable {
  const docs: [string, string, string][] = [
    // Nature (8)
    ['The Wind and the Sun', 'Nature', 'The north wind and the warm sun argued about which of them was truly stronger. The wind blew fiercely, yet the traveler only wrapped his heavy coat tighter around himself. When the sun shone with gentle warmth, the traveler smiled and gladly removed his coat.'],
    ['The Mountain Echo', 'Nature', 'A young boy shouted unkind words toward the rocky valley and heard angry echoes come crashing back to him. Frightened, he ran to his grandfather, who smiled and told him to shout friendly words instead. Soon the valley filled with warm greetings, teaching the boy that kindness returns.'],
    ['The Reed and the Oak', 'Nature', 'A proud oak tree laughed at the slender river reed for bending easily whenever the breeze passed by. When a furious winter storm swept across the meadow, the rigid oak snapped straight in half. The humble reed bowed low to the water and stood tall again once calm returned.'],
    ['The Pebble in the Stream', 'Nature', 'A sharp jagged rock complained loudly because the rushing stream constantly pushed and tumbled it downstream. Over many seasons the gentle water smoothed away its harsh edges until it gleamed like a polished jewel. Patience turns steady pressure into quiet beauty.'],
    ['The Cloud and the Seed', 'Nature', 'A small desert seed begged a passing white cloud for just a few drops of cool rainwater. Though the cloud was nearly empty, it shared everything it carried over the cracked ground. Weeks later a bright yellow flower bloomed to greet the drifting sky.'],
    ['The River Fork', 'Nature', 'A young river wondered whether to rush down the steep rocky gorge or wind patiently around the green hills. The winding path nourished farms, orchards, and sleepy villages along every curve. Quiet generosity reaches further than impatient speed.'],
    ['The Lighthouse Wave', 'Nature', 'Every night the restless ocean wave threw itself against the granite cliff expecting the stones to crumble. Instead, the steadfast lighthouse above kept shining calmly to guide passing ships home. Consistency often outlasts noisy force.'],
    ['The Morning Dew', 'Nature', 'A tiny drop of dew wished it were as mighty as the deep sea stretching toward the horizon. At sunrise it slipped off a blade of grass to refresh a thirsty violet opening its petals. Even the smallest gift matters when given at the right moment.'],

    // Animals (8)
    ['The Clever Crow', 'Animals', 'A thirsty crow found a tall narrow pitcher with only a little cool water resting at the bottom. Unable to reach it with her beak, she dropped smooth pebbles inside one by one. Slowly the water rose to the brim, rewarding patient thought over frustration.'],
    ['The Tortoise Pace', 'Animals', 'While the swift hare boasted about his speed and napped beneath a shady tree, the steady tortoise never stopped walking. Step by quiet step the tortoise climbed the hill and crossed the finish line first. Steady effort defeats careless talent.'],
    ['The Fox and the Grapes', 'Animals', 'After leaping repeatedly toward a high bunch of purple grapes, a hungry fox grew tired and walked away. He muttered aloud that the grapes were surely sour anyway to hide his disappointment. Honesty helps us improve far more than excuses.'],
    ['The Lion and the Mouse', 'Animals', 'A mighty lion once spared a trembling little mouse who promised to repay his mercy someday. Months later the lion was trapped inside a heavy hunter net, and the tiny mouse gnawed cleanly through the ropes. No friend is ever too small to matter.'],
    ['The Two Goats on the Bridge', 'Animals', 'Two stubborn goats met at the center of a narrow wooden log bridge above a swift canyon river. Neither wanted to step backward, so their shouting and pushing tumbled both into the splashing water. Cooperation always carries travelers farther than pride.'],
    ['The Honest Sparrow', 'Animals', 'When a shiny brass button fell beside the barn, the sparrow carried it carefully back to the tailor windowsill. Impressed by her honesty, the tailor scattered sweet breadcrumbs along the porch every morning afterward. Trust builds lasting rewards.'],
    ['The Owl Watch', 'Animals', 'While noisy crows argued all afternoon about who owned the tallest branch, the quiet owl watched the meadow below. At dusk he spotted the shadow of a sneaking fox and warned the flock in time. Listening carefully teaches more than boasting.'],
    ['The Helpful Beaver', 'Animals', 'After spring floods washed away part of the forest bank, a hardworking beaver gathered fallen branches before sunset. Seeing his steady focus, two young muskrats joined in to pack mud and stones tightly together. Shared work turns heavy tasks light.'],

    // Seasons (8)
    ['The Ant and the Cricket', 'Seasons', 'All warm summer the busy ants gathered grain for winter while the cheerful cricket sang happily in the tall grass. When the first cold frost arrived, the cricket knocked shivering at the anthill door for shelter. Planning ahead during easy seasons protects you through hard ones.'],
    ['The Patient Apple Tree', 'Seasons', 'In early spring the young apple tree worried because it held only pale blossoms instead of ripe sweet fruit. Warm summer sunshine and gentle autumn rain quietly matured every branch in turn. Good results require trusting each season of growth.'],
    ['The Swallow Return', 'Seasons', 'Before autumn chill darkened the orchard, the wise swallow gathered her flock and flew southward across the wide sea. When spring melted snow from the valley rooftops, she returned straight to her familiar wooden eave. Timing turns long journeys into safe homecomings.'],
    ['The Winter Blanket', 'Seasons', 'Little tulips cried beneath the frozen garden soil fearing the heavy white snow would crush them forever. The old gardener smiled because snow actually sheltered the bulbs from bitter howling winds. Appearances sometimes hide quiet protection.'],
    ['The Summer Well', 'Seasons', 'During rainy spring weeks nobody bothered to clear dead leaves from the hillside stone well. When a dry scorching summer arrived, the villagers eagerly repaired it to reach cool refreshing water. Care offered before crisis saves everyone later.'],
    ['The Autumn Squirrel', 'Seasons', 'A forgetful young squirrel buried acorns carelessly without noticing landmarks while his elder marked each spot carefully. When snowy months buried the forest floor, the mindful squirrel shared his pantry generously with his shivering friend. Attention today creates kindness tomorrow.'],
    ['The First Frost Lantern', 'Seasons', 'Two neighboring farmers waited for the first chilly night of October to protect their greenhouse herbs. One checked his weather log and lit warming lamps early, preserving the entire harvest until market morning. Preparation quietly defeats surprise.'],
    ['The Spring Stream', 'Seasons', 'Frozen stiff throughout January, the tiny brook listened patiently to the sun growing brighter week by week. By March its clear ribbons melted free and watered every thirsty sprout down the valley. No winter lasts forever.'],

    // Wisdom (8)
    ['The Fisherman Net', 'Wisdom', 'An old fisherman mended every small tear in his net each evening beneath the harbor lamp. His impatient apprentice wondered why he wasted time fixing tiny holes before sailing out. The master smiled and said that patient care today prevents lost catch tomorrow.'],
    ['The Bridge of Stones', 'Wisdom', 'Two neighboring villages across a muddy river used to argue over ferry tolls every market day. Finally they shared timber and river stones to construct a sturdy arched bridge together. Cooperation enriched both banks far more than rivalry ever could.'],
    ['The Lantern Maker', 'Wisdom', 'Even on moonless nights the lantern maker hung a bright paper lamp outside his workshop door. A neighbor asked why he lit the street when nobody was paying him for the oil. He replied that guiding passing travelers kept the entire town safe and kind.'],
    ['The Cracked Water Jar', 'Wisdom', 'A carrier walked daily with one spotless jar and one slightly cracked jar that leaked water along the path. Embarrassed, the cracked jar apologized until the carrier pointed out colorful wildflowers blooming solely along its side of the road. Our flaws can nurture unexpected beauty.'],
    ['The Empty Bowl', 'Wisdom', 'A proud student asked a wise teacher to explain everything about the world in a single hurried afternoon. The teacher poured tea until the cup overflowed onto the table, explaining that a full mind cannot accept fresh wisdom. Curiosity begins with humility.'],
    ['The Borrowed Seed', 'Wisdom', 'A merchant lent clean wheat seed to three farmers without charging interest for the coming season. Each returned twice as much grain and donated a spare sack to families who had lost crops to hail. Generosity circulates further when shared wisely.'],
    ['The Clockmaker Key', 'Wisdom', 'When the town square clock stopped ticking, young mechanics shook the heavy frame hoping to force the gears moving. The quiet clockmaker simply cleaned a speck of dust from the smallest spring with a soft brush. Small precise fixes often solve big problems.'],
    ['The Traveler Map', 'Wisdom', 'A hasty traveler scribbled complaints on every signpost whenever a road curved unexpectedly away from town. Later he learned that the curve kept carts safe from hidden marshland beside the valley. Understanding context turns frustration into gratitude.'],
  ];

  const rows: DataRow[] = docs.map(([title, motif, text]) => ({ title, motif, text }));
  return {
    name: 'fables-selected.tab',
    isCorpus: true,
    language: 'English',
    titleColumn: 'title',
    textColumns: ['text'],
    columns: [
      { name: 'title', type: 'text', role: 'meta' },
      { name: 'motif', type: 'categorical', role: 'target', values: ['Nature', 'Animals', 'Seasons', 'Wisdom'] },
      { name: 'text', type: 'text', role: 'meta' },
    ],
    rows,
  };
}

/**
 * Built-in English news & science corpus for TF-IDF, Stopwords, and Text Classification practice.
 * 48 rich multi-sentence original articles across Technology, Environment, Education, and Health.
 */
export function createEnglishNewsCorpus(): DataTable {
  const docs: [string, string, string][] = [
    // Technology (12)
    ['Compact Neural Networks on Phones', 'Technology', 'Engineers have designed compact neural networks that perform real time speech translation directly on mobile phones without cloud servers. By applying model quantization and pruning techniques, memory usage dropped sharply while accuracy stayed high. Local inference also improves user privacy and reduces energy consumption across data centers.'],
    ['Sensor Fusion for Autonomous Vehicles', 'Technology', 'Self driving cars combine optical cameras, radar, and lidar data to map pedestrians, cyclists, and road signs in challenging weather. Machine learning models continuously cross check conflicting sensor inputs before steering or braking decisions occur. Simulation testing helps engineers validate rare edge cases safely before public trials.'],
    ['Advances in Quantum Error Correction', 'Technology', 'Researchers achieved a milestone in quantum computing by encoding stable logical qubits across arrays of noisy physical qubits. Improved error correction algorithms detect slight phase drift before calculations collapse into random noise. Scientists expect chemistry simulation and cryptography research to benefit first from reliable hardware.'],
    ['Public Key Cryptography Basics', 'Technology', 'Modern web security relies on asymmetric encryption where a public key locks sensitive messages and a private key unlocks them safely. Cryptographic hash functions verify software integrity so tampered downloads trigger immediate browser warnings. Together these algorithms protect online banking, email, and digital identity worldwide.'],
    ['Collaborative Robots in Factories', 'Technology', 'Lightweight robotic arms guided by computer vision cameras now assemble delicate electronic parts alongside human technicians. Force sensors halt motion instantly if unexpected contact occurs, improving shop floor safety and flexibility. Adaptive software lets factories switch product lines rapidly without costly mechanical retooling.'],
    ['Satellite Imagery and Urban Mapping', 'Technology', 'High resolution satellite images processed through classification algorithms let planners measure urban growth, road networks, and deforestation over time. Automated labeling accelerates disaster assessment after severe storms or coastal flooding. Open geospatial datasets empower both researchers and local communities to track change transparently.'],
    ['Lossless Compression in Cloud Storage', 'Technology', 'Cloud platforms rely on dictionary and entropy coding algorithms to shrink vast archives of logs, documents, and code without losing a single bit. Shorter stored files lower hardware expenses and reduce network transfer delays across global servers. Efficient compression supports sustainable digital infrastructure as data volume surges.'],
    ['Natural Language Processing Tools', 'Technology', 'Modern language models tokenize text, filter noisy stopwords, and compute TF-IDF weights to highlight central themes inside massive document collections. Journalists, historians, and educators use visual word clouds and topic clusters to explore thousands of pages quickly. Automated pipelines complement careful human reading rather than replacing it.'],
    ['Low Power Edge Chips', 'Technology', 'Semiconductor designers are introducing specialized edge processors optimized for continuous machine learning inference at minimal wattage. Keeping routine analytics near sensors avoids constantly streaming raw video across wireless networks. Battery powered cameras and industrial monitors can operate months longer on a single charge.'],
    ['Automated Software Testing Pipelines', 'Technology', 'Engineering teams integrate automated unit tests and continuous deployment workflows directly into version control repositories. Every code commit triggers fresh builds and browser checks so regressions are spotted before users encounter bugs. Reliable automation keeps collaborative software projects stable and maintainable.'],
    ['Assistive Speech Synthesis', 'Technology', 'Expressive speech synthesis systems transform typed text into natural sounding voices for audiobooks, navigation alerts, and accessibility tools. Fine tuned prosody models pause logically at punctuation and adapt tone to context. Researchers also develop watermarking methods to prevent unauthorized audio impersonation.'],
    ['Anomaly Detection in Smart Grids', 'Technology', 'Utility operators monitor voltage, load, and temperature telemetry across thousands of neighborhood transformers in real time. Unsupervised clustering and outlier detection algorithms highlight unusual spikes before equipment failures cause blackouts. Predictive maintenance keeps electricity delivery reliable during peak summer and winter demand.'],

    // Environment (12)
    ['Predicting Fine Dust Concentrations', 'Environment', 'Atmospheric scientists combine wind speed, humidity, barometric pressure, and pollutant telemetry inside regression models to forecast daily PM2.5 levels. Accurate morning alerts give schools and commuters time to plan indoor activities and protective measures. Long term datasets reveal steady seasonal patterns linked to stagnant winter air.'],
    ['Solar Power Forecasting with Weather Data', 'Environment', 'Grid engineers analyze solar irradiance, cloud cover, and ambient temperature to anticipate sharp swings in rooftop solar generation. Pairing accurate forecasting with utility scale battery storage smooths evening electricity demand smoothly. Renewable energy grows more dependable when data science bridges weather variability.'],
    ['Protecting Marine Habitats with AIS', 'Environment', 'Conservation analysts examine vessel tracking signals to detect fishing boats disabling transmitters near protected ocean sanctuaries. Spatial clustering algorithms group suspicious hotspots so patrol agencies can focus limited resources efficiently. Open maritime data helps protect endangered species and sustain healthy fisheries.'],
    ['Green Cooling for Data Centers', 'Environment', 'To curb surging electricity demand, modern cloud facilities deploy evaporative cooling, outside airflow channels, and heat recovery loops that warm nearby buildings. Operators pair efficient server utilization with renewable power contracts to move toward carbon neutrality. Smart data management directly lowers environmental impact.'],
    ['Cooling Urban Heat Islands', 'Environment', 'Thermal satellite maps demonstrate that tree lined streets, permeable sidewalks, and rooftop gardens significantly lower summer temperatures across dense cities. Planners use spatial visualizations to prioritize shade trees in neighborhoods with limited park access. Urban forestry improves public comfort while cutting air conditioning loads.'],
    ['Automated Recycling Sorting', 'Environment', 'Optical scanners and image classification models identify glass, aluminum, cardboard, and plastic resin types along fast moving conveyor belts. Removing contaminated items early increases the purity and market value of recycled materials. Cleaner waste streams help municipalities shrink landfill volume sustainably.'],
    ['Early Wildfire Risk Mapping', 'Environment', 'Forestry teams blend dry wind speed, relative humidity, terrain slope, and vegetation maps into daily wildfire risk indices. Visual dashboards help rangers pre-position firefighting crews near vulnerable ridges during prolonged dry spells. Faster initial response saves fragile ecosystems and rural homes.'],
    ['Smart Rainwater Management', 'Environment', 'Cities experiencing heavier seasonal storms connect rainfall forecasts with drainage pipe sensors to manage runoff dynamically. Retention basins absorb sudden surges before low streets flood, while stored rainwater later irrigates parks and gardens. Data driven water planning builds resilience against climate extremes.'],
    ['Tracking Wildlife Migration', 'Environment', 'Acoustic recorders and motion triggered cameras stationed across national parks capture millions of hours of subtle wildlife activity. Machine learning classifiers sort bird calls and mammal sightings automatically, freeing biologists to study long term habitat shifts. Continuous monitoring supports timely conservation decisions.'],
    ['Electric Transit Route Optimization', 'Environment', 'Municipal transit planners analyze anonymized boarding counts and traffic delays to schedule electric buses efficiently along busy corridors. Shorter wait times encourage commuters to leave personal cars at home, lowering both congestion and exhaust emissions. Clean public mobility benefits the entire region.'],
    ['Monitoring River Water Quality', 'Environment', 'Automated buoys anchored along major rivers transmit dissolved oxygen, turbidity, and temperature measurements every few minutes to public portals. Sudden spikes trigger rapid sampling to trace upstream runoff before ecosystems suffer damage. Transparent environmental data builds community trust.'],
    ['Restoring Coastal Wetlands', 'Environment', 'Ecological teams replant native reeds and salt grasses along eroded estuaries to stabilize shorelines naturally against storm waves. Sensor logs confirm rising biodiversity as crabs, fish, and migratory birds return each spring. Healthy wetlands store carbon while buffering coastal communities.'],

    // Education (12)
    ['Visual Data Mining in Classrooms', 'Education', 'High school informatics classes increasingly use visual workflow tools so students explore datasets, handle missing values, and build classifiers without memorizing complex syntax first. Interactive scatter plots, box plots, and confusion matrices reveal how algorithmic choices affect real predictions. Hands on practice nurtures lasting data literacy.'],
    ['Teaching AI Ethics and Fairness', 'Education', 'Educators design classroom case studies showing how skewed or incomplete training data can introduce unintended bias into automated decisions. Students practice auditing sample datasets for representation, privacy risks, and transparency. Technical fluency grows stronger when paired with thoughtful ethical judgment.'],
    ['Student Civic Data Projects', 'Education', 'Teams of teenagers downloaded public datasets covering neighborhood crosswalks, library usage, and park facilities to diagnose local safety concerns. Presenting clear charts and evidence based proposals to town officials taught students how numbers inform real civic dialogue. Authentic projects boost motivation across subjects.'],
    ['Adaptive Feedback in Digital Workbooks', 'Education', 'Interactive study platforms adjust practice hints and pacing according to each learner response patterns rather than treating an entire room identically. Teachers review summary dashboards to spot common misconceptions early and offer timely personal support. Digital tools work best as partners to caring instruction.'],
    ['Building Critical Reading Habits', 'Education', 'In an era of rapid online sharing, schools emphasize checking primary sources, sample sizes, and persuasive framing behind everyday headlines. Classroom debates teach students to distinguish correlation from causation before drawing conclusions. Thoughtful skepticism protects learners from misinformation.'],
    ['Collaborative Project Roles', 'Education', 'During team machine learning projects, students rotate through roles including planner, data collector, analyst, model builder, and presenter. Clear division of responsibility ensures every classmate contributes meaningfully while practicing communication. Reflection journals help teams evaluate what worked well together.'],
    ['Open Educational Datasets', 'Education', 'Public repositories offering clean CSV files on weather, transit, health, and literature allow teachers anywhere to craft engaging statistics lessons at zero cost. Students learn to clean messy headers, document assumptions, and share reproducible workflows with peers.'],
    ['Digital Literacy for Seniors', 'Education', 'Community libraries host friendly weekend workshops teaching older adults to navigate mobile banking, transit schedules, and scam warnings confidently. Paired teen volunteers provide patient one on one guidance while building meaningful intergenerational friendships.'],
    ['Energy Saving School Campaigns', 'Education', 'After logging daily classroom electricity readings on a shared dashboard, students noticed steep spikes during lunch breaks and empty afternoons. Simple visual posters encouraging lights off habits cut monthly school energy consumption noticeably within one semester.'],
    ['Careers in Data Analysis', 'Education', 'Guidance counselors note rising student interest in careers combining mathematics, programming, visualization, and domain expertise across science, media, and policy. Exploring real datasets early helps teenagers discover how quantitative thinking solves problems they genuinely care about.'],
    ['Interactive Literature Visualization', 'Education', 'Literature teachers pair classic novels with corpus viewers and word clouds to let students examine recurring imagery and shifting vocabulary across chapters. Seeing thematic frequencies visually sparks fresh classroom discussion about character voice and style.'],
    ['Hands On Robotics Clubs', 'Education', 'After school engineering clubs guide students through wiring distance sensors, calibrating motors, and logging trial runs inside simple spreadsheets. Comparing repeated experiments reinforces iterative problem solving, teamwork, and joyful curiosity.'],

    // Health (12)
    ['Wearable Activity Tracking Insights', 'Health', 'Everyday wearable sensors record step counts, resting heart rate, and sleep duration to reveal gradual personal wellness trends over months. Visualizing weekly averages helps people set realistic movement goals rather than chasing extreme single day targets. Consistent habits drive sustainable health benefits.'],
    ['Medical Imaging Support Systems', 'Health', 'Hospitals evaluate machine learning models trained on thousands of anonymized X-ray and MRI scans to flag subtle anomalies for rapid specialist review. Automated triage reduces wait times during busy clinic hours while keeping physicians firmly in charge of final diagnosis and patient care.'],
    ['Youth Exercise and Wellness Surveys', 'Health', 'Longitudinal health surveys highlight rising sedentary time among students alongside increased screen use after school. Community programs expand accessible sports clubs, safe walking paths, and nutrition education to support active daily routines. Early habits shape lifelong cardiovascular wellness.'],
    ['Sleep Quality and Memory', 'Health', 'Clinical sleep studies consistently link steady eight hour rest schedules with sharper focus, emotional balance, and stronger memory consolidation before exams. Reducing bright screen exposure before bedtime helps the brain transition smoothly into restorative deep sleep cycles.'],
    ['Telemedicine Access for Rural Towns', 'Health', 'Secure video clinics paired with home blood pressure monitors let patients in remote communities consult specialists without long mountain drives. Digital symptom logs help doctors track chronic conditions proactively between annual in person checkups.'],
    ['Balanced Nutrition and Energy', 'Health', 'Dietitians encourage pairing whole grains, leafy vegetables, protein, and hydration evenly throughout the day to stabilize energy and concentration. Tracking simple meal logs helps individuals spot skipped breakfasts or late night snacking patterns without restrictive stress.'],
    ['Preventive Screening Analytics', 'Health', 'Public health agencies analyze anonymized regional screening rates to identify communities facing travel or scheduling barriers to routine checkups. Mobile clinic vans and clear multilingual reminders expand early detection where it makes the greatest difference.'],
    ['Physical Therapy Motion Sensors', 'Health', 'Lightweight joint sensors worn during rehabilitation sessions display real time posture angles and range of motion charts on a tablet screen. Immediate visual feedback motivates patients recovering from sports injuries to complete exercises accurately and safely.'],
    ['Mental Wellness and Mindful Breaks', 'Health', 'Campus counselors recommend short screen free walks, steady breathing exercises, and quiet journaling during high stress exam weeks. Brief pauses lower muscle tension and restore clarity far more effectively than endless multitasking.'],
    ['Seasonal Flu Surveillance Data', 'Health', 'Epidemiologists combine anonymous clinic visit counts with regional pharmacy trends to detect seasonal respiratory spikes weeks earlier than paper reporting alone. Timely public advisories support vaccination campaigns and hospital readiness across crowded cities.'],
    ['Indoor Air Quality in Schools', 'Health', 'Installing compact carbon dioxide and fine dust monitors inside classrooms alerts teachers when stuffy rooms need brief cross ventilation. Fresher indoor air measurably boosts student alertness and comfort throughout long afternoon lessons.'],
    ['Ergonomics for Digital Study', 'Health', 'Physiotherapists remind students using laptops and tablets to raise screen height toward eye level and stretch shoulders every forty minutes. Simple desk posture adjustments prevent neck strain and eye fatigue during extended coding or reading sessions.'],
  ];

  const rows: DataRow[] = docs.map(([title, category, text]) => ({
    title,
    category,
    text,
  }));

  return {
    name: 'english-news-topics.tab',
    isCorpus: true,
    language: 'English',
    titleColumn: 'title',
    textColumns: ['text'],
    columns: [
      { name: 'title', type: 'text', role: 'meta' },
      { name: 'category', type: 'categorical', role: 'target', values: ['Technology', 'Environment', 'Education', 'Health'] },
      { name: 'text', type: 'text', role: 'meta' },
    ],
    rows,
  };
}
