import { DataTable, DataRow } from '../types/orange';

/**
 * Built-in Korean reflective poetry / essay sample corpus for Text Mining practice
 * (mirrors textbook p.81 workflow: Corpus -> Corpus Viewer -> Preprocess Text -> Word Cloud)
 */
export function createKoreanPoetryCorpus(): DataTable {
  const docs: [string, string, string][] = [
    ['하늘과 바람 1', '자아성찰', '오늘도 나는 푸른 하늘 아래 서서 바람 소리를 듣는다 내 마음 깊은 곳의 그림자를 조용히 바라본다'],
    ['별 헤는 밤의 기억', '자연과 삶', '가을 밤 하늘 위로 별 하나 빛나고 어머니 부르던 이름들이 바람 속에 조용히 흘러간다 나는 다시 하늘을 올려다본다'],
    ['우물 속 얼굴', '자아성찰', '산모퉁이 외딴 우물 안에 푸른 하늘과 구름과 바람이 비치고 그 속에 한 사나이가 서 있다 나는 그 사나이를 가만히 들여다본다'],
    ['새로운 길 위에서', '희망', '내를 건너서 숲으로 고개를 넘어서 마을로 어제도 가고 오늘도 갈 나의 길 위에 민들레가 피고 까치가 날아오른다'],
    ['길 잃은 저녁', '자아성찰', '어느 골목 어귀에서 나는 나의 그림자를 잃어버렸다 돌담 너머 하늘을 바라보며 오늘도 천천히 발걸음을 옮긴다'],
    ['봄의 창가', '자연과 삶', '창문 너머 봄바람이 불어오면 겨울 내내 잠들었던 나무들이 초록빛 잎을 띄운다 나는 조용히 창문을 열어 하늘을 맞는다'],
    ['어머니의 등불', '가족과 기억', '어두운 밤 길목을 비추던 어머니의 작은 등불은 아직도 내 가슴 속에서 따뜻하게 빛나고 있다 바람이 불어도 꺼지지 않는 빛이다'],
    ['쉽게 쓰여진 편지', '자아성찰', '창밖에 밤비가 속살거리는 저녁 나는 책상 앞에 앉아 나의 시와 나의 삶을 가만히 적어 내려간다 등불을 밝혀 어둠을 조금 내몰아 본다'],
    ['십자가의 언덕', '자연과 삶', '쫓아오던 햇빛이 높은 첨탑에 걸려 빛날 때 나는 고개를 들어 하늘과 구름 사이로 흐르는 바람을 느낀다'],
    ['가을 들판의 노래', '자연과 삶', '황금빛 들판 위로 가을 바람이 지나가고 하늘은 더없이 높아진다 나는 들길을 걸으며 계절의 고요한 숨결을 듣는다'],
    ['슬픈 초상화', '자아성찰', '거울 속 나를 마주하면 알 수 없는 슬픔이 밀려오지만 다시 마음을 다잡고 내일의 하늘을 기다린다 나의 작은 용기를 믿으며'],
    ['새벽 기차역', '희망', '안개 낀 새벽 기차역에서 나는 멀리 떠나는 기적 소리를 듣는다 어둠이 걷히고 동쪽 하늘에 붉은 빛이 번져온다'],
    ['겨울 나무의 꿈', '자연과 삶', '잎을 모두 내려놓은 겨울 나무는 차가운 바람 속에서도 뿌리 깊이 봄을 품고 있다 나도 그런 기다림을 배운다'],
    ['강변의 산책', '자연과 삶', '흐르는 강물 위에 저녁 노을이 내려앉고 나의 그림자가 길게 뻗어 나간다 바람이 잔물결을 일으키며 하루를 닫는다'],
    ['별빛과 어머니', '가족과 기억', '밤하늘에 별이 유난히 밝은 날이면 멀리 계신 어머니 생각이 난다 나는 별을 세며 고향의 하늘과 바람을 떠올린다'],
    ['나의 작은 방', '자아성찰', '조용한 나의 방 안에서 책장을 넘길 때마다 오래된 기억들이 살아난다 나는 오늘도 나를 돌아보며 한 줄의 글을 쓴다'],
    ['소나기 지난 뒤', '자연과 삶', '여름 소나기가 지나간 하늘에는 맑은 무지개가 뜨고 젖은 풀잎마다 햇살이 반짝인다 바람은 한결 시원해졌다'],
    ['고향의 골목길', '가족과 기억', '어릴 적 뛰놀던 고향의 좁은 골목길에는 저녁 연기 냄새와 어머니의 부름 소리가 여전히 남아 있는 듯하다'],
    ['흰 그림자의 춤', '자아성찰', '저녁 어스름 골목 벽에 비친 나의 흰 그림자는 말없이 나를 따라온다 나는 그림자에게 오늘 하루를 조용히 물어본다'],
    ['하늘로 가는 시', '희망', '한 점 부끄럼 없이 살아가고 싶은 마음으로 오늘도 푸른 하늘을 우러른다 바람에 흔들리는 작은 잎새에도 마음을 기울인다'],
    ['달빛 아래 서서', '자연과 삶', '고요한 밤 달빛이 마당을 가득 채우면 나는 마루에 걸터앉아 멀리 산 능선과 밤바람 소리를 가만히 듣는다'],
    ['기억의 서랍', '가족과 기억', '오래된 사진 한 장을 꺼내면 그때의 하늘과 바람과 웃음소리가 선명하게 되살아난다 나의 어린 시절이 거기 있다'],
    ['내일의 아침', '희망', '긴 밤이 지나면 반드시 아침이 온다 나는 창문을 열고 새로운 햇살과 바람을 맞이하며 오늘의 첫 발을 내딛는다'],
    ['숲속의 오솔길', '자연과 삶', '울창한 숲속 오솔길을 따라 걸으면 나뭇잎 사이로 햇빛이 쏟아지고 바람이 나의 어깨를 부드럽게 스쳐 지나간다'],
    ['고요한 성찰', '자아성찰', '바쁜 하루 끝에 잠시 멈춰 서서 나는 내가 걸어온 길을 되돌아본다 내 안의 작은 목소리에 귀를 기울이는 시간이다'],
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
 * Built-in English book-excerpts style corpus (mirrors Orange3 Text Mining default book-excerpts.tab)
 */
export function createBookExcerptsCorpus(): DataTable {
  const docs: [string, string, string][] = [
    ['The Starlit Forest', 'Children', 'A little fox wandered through the quiet pine forest chasing a glowing firefly across the mossy stones and gentle stream.'],
    ['Paper Boat Voyage', 'Children', 'Maya folded a bright yellow paper boat and watched it sail down the rainwater stream past tiny pebbles and green clover leaves.'],
    ['The Clockwork Owl', 'Children', 'Inside the old attic a small brass owl blinked its amber eyes and whispered secrets about the midnight stars to the sleepy child.'],
    ['Baking Cloud Bread', 'Children', 'Every Sunday morning grandmother mixed warm flour honey and laughter in her sunny kitchen while the playful kitten watched from the stool.'],
    ['The Garden Dragon', 'Children', 'Behind the raspberry bushes lived a friendly tiny dragon who loved watering tulips and warming cold morning tea with gentle puffs.'],
    ['Rainy Day Treehouse', 'Children', 'Listening to soft raindrops tapping on the wooden roof the three friends drew treasure maps with colorful crayons and shared warm cocoa.'],
    ['The Lost Compass', 'Young Adult', 'Standing at the cliff edge above the foggy harbor Lena checked her grandfather compass knowing the island mystery was finally beginning.'],
    ['Signals in Orbit', 'Young Adult', 'The station radar picked up a repeating mathematical pattern from beyond Jupiter forcing the young cadet crew to decode the message quickly.'],
    ['Echoes of the Library', 'Young Adult', 'Between towering shelves of forgotten journals Marcus discovered an unmarked corridor leading beneath the academy courtyard into ancient archives.'],
    ['The Glass Runner', 'Young Adult', 'Racing across neon rooftops before sunrise Sora carried the encrypted memory chip that could expose the city energy council.'],
    ['Winter at Northwatch', 'Young Adult', 'Snowstorms isolated the mountain outpost for weeks while two rival apprentices learned to trust each other to keep the beacon burning.'],
    ['The Cartographer Map', 'Young Adult', 'Every time the ink dried on the parchment map a new coastline shifted reminding the travelers that the sea never stayed still.'],
    ['Reflections on Time', 'Adult', 'Walking along the quiet autumn boulevard he considered how memory reshapes distant conversations into softer and clearer melodies over decades.'],
    ['The Architect Ledger', 'Adult', 'Sunlight slanted across the drafting table illuminating careful geometric notes on limestone arches urban resilience and civic harmony.'],
    ['Letters from the Coast', 'Adult', 'Over twenty winters the lighthouse keeper recorded shifting tides migrating seabirds and quiet observations about solitude and endurance.'],
    ['A Study in Tea and Clay', 'Adult', 'The potter shaped wet stoneware with steady patient hands explaining how subtle kiln temperatures transform ordinary earth into lasting art.'],
    ['Markets of the Old Port', 'Adult', 'At dawn wooden crates of citrus spices and roasted coffee filled the harbor square while merchants negotiated prices in calm practiced tones.'],
    ['The Quiet Observatory', 'Adult', 'High in the dry plateau astronomers calibrated glass mirrors through the freezing night cataloging faint galaxies millions of light years away.'],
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
 */
export function createFablesCorpus(): DataTable {
  const docs: [string, string, string][] = [
    ['The Wind and the Sun', 'Nature', 'The north wind and the warm sun argued about strength until gentle warmth easily persuaded the traveler to remove his heavy coat.'],
    ['The Clever Crow', 'Animals', 'A thirsty crow dropped smooth pebbles one by one into a tall pitcher until the clear water rose high enough to drink.'],
    ['The Tortoise Pace', 'Animals', 'While the swift hare rested beneath a shady tree the steady tortoise walked forward without stopping and crossed the finish line first.'],
    ['The Ant and the Cricket', 'Seasons', 'All summer the busy ants gathered grain for winter while the cheerful cricket sang in the grass until the first cold frost arrived.'],
    ['The Mountain Echo', 'Nature', 'A young boy shouted unkind words toward the valley and heard anger return until his grandfather taught him to shout kindness instead.'],
    ['The Fisherman Net', 'Wisdom', 'An old fisherman mended every small tear in his net each evening saying that patient care today prevents lost catch tomorrow.'],
    ['The Bridge of Stones', 'Wisdom', 'Two neighboring villages shared timber and river stones to build a sturdy bridge discovering that cooperation enriched both sides.'],
    ['The Lantern Maker', 'Wisdom', 'Even on moonless nights the lantern maker hung a bright paper lamp outside his door so passing travelers could safely find the road.'],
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
