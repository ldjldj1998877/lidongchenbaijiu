// 바이주 정보 사전 (앱 안의 "📚 사전" 탭에 보이는 데이터)
// - 술을 추가하거나 고치고 싶으면 이 파일의 BAIJIU_DB 목록만 수정하면 돼요.
// - priceLow/priceHigh 는 대략적인 참고가(위안, 2025~2026년 기준 추정)예요.
//   시세는 자주 바뀌니 AI 판별에서는 웹 검색 결과를 우선해요. 모르면 null.

export type AromaId =
  | "jiang" | "nong" | "qing" | "mi" | "feng" | "jian"
  | "dong" | "zhima" | "chi" | "te" | "laobaigan" | "fuyu";

export interface AromaType {
  id: AromaId;
  zh: string; // 중국어
  ko: string; // 한국어 읽기/뜻
  short: string; // 한 줄 설명
  examples: string; // 대표 술
}

export const AROMA_TYPES: AromaType[] = [
  { id: "jiang", zh: "酱香型", ko: "장향형", short: "간장·볶은 곡물 같은 깊고 묵직한 향. 오래 숙성하며 여운이 길어요.", examples: "마오타이, 랑주, 시주" },
  { id: "nong", zh: "浓香型", ko: "농향형", short: "과일·파인애플 같은 진하고 달큰한 향. 가장 많이 팔리는 스타일이에요.", examples: "우량예, 루저우라오자오, 양허" },
  { id: "qing", zh: "清香型", ko: "청향형", short: "깔끔하고 맑은 향, 가볍고 산뜻한 맛.", examples: "펀주, 얼궈터우, 장샤오바이" },
  { id: "mi", zh: "米香型", ko: "미향형", short: "쌀로 빚어 은은한 꿀·꽃 향, 부드러운 단맛.", examples: "구이린 싼화주" },
  { id: "feng", zh: "凤香型", ko: "봉향형", short: "청향과 농향의 중간. 나무통 숙성 향이 특징.", examples: "시펑주" },
  { id: "jian", zh: "兼香型", ko: "겸향형", short: "장향과 농향을 함께 가진 스타일.", examples: "바이윈볜, 커우쯔자오" },
  { id: "dong", zh: "董香型", ko: "동향형", short: "한약재가 들어간 누룩으로 만들어 약초 향이 나요.", examples: "둥주" },
  { id: "zhima", zh: "芝麻香型", ko: "지마향형", short: "볶은 참깨 같은 고소한 향.", examples: "징즈" },
  { id: "chi", zh: "豉香型", ko: "시향형", short: "돼지비계에 담가 숙성. 도수가 낮고 독특한 향.", examples: "위빙사오" },
  { id: "te", zh: "特香型", ko: "특향형", short: "쌀을 쓰는 장시성 스타일. 농·청·장향이 섞인 느낌.", examples: "쓰터주" },
  { id: "laobaigan", zh: "老白干香型", ko: "노백간향형", short: "고도수, 맑고 진한 곡물 향.", examples: "헝수이 라오바이간" },
  { id: "fuyu", zh: "馥郁香型", ko: "복욱향형", short: "여러 향이 겹겹이 느껴지는 복합적인 향.", examples: "주구이주" },
];

export interface BaijiuInfo {
  id: string;
  zh: string; // 중국어 제품명
  ko: string; // 한국어 이름
  brand: string; // 브랜드(회사)
  aroma: AromaId;
  region: string; // 산지
  abv: string; // 대표 도수
  volume: string; // 대표 용량
  priceLow: number | null; // 참고가 (위안)
  priceHigh: number | null;
  desc: string; // 한두 줄 설명
}

export const BAIJIU_DB: BaijiuInfo[] = [
  { id: "maotai-feitian", zh: "贵州茅台酒 (飞天)", ko: "구이저우 마오타이 페이톈", brand: "贵州茅台", aroma: "jiang", region: "구이저우 런화이 마오타이진", abv: "53%", volume: "500ml", priceLow: 1499, priceHigh: 2300, desc: "중국 국주(國酒)로 불리는 가장 유명한 바이주. 공식 지도가 1499위안이지만 시중가는 더 높게 형성돼요. 가품이 많으니 너무 싸면 주의." },
  { id: "maotai-wangzi", zh: "茅台王子酒", ko: "마오타이 왕자주", brand: "贵州茅台", aroma: "jiang", region: "구이저우 런화이", abv: "53%", volume: "500ml", priceLow: 120, priceHigh: 220, desc: "마오타이 그룹의 대중용 장향주. 부담 없는 가격의 입문용." },
  { id: "maotai-yingbin", zh: "茅台迎宾酒", ko: "마오타이 잉빈주", brand: "贵州茅台", aroma: "jiang", region: "구이저우 런화이", abv: "53%", volume: "500ml", priceLow: null, priceHigh: null, desc: "마오타이 그룹의 저가 라인." },
  { id: "wuliangye-8", zh: "五粮液 (第八代普五)", ko: "우량예 8세대 푸우", brand: "五粮液", aroma: "nong", region: "쓰촨 이빈", abv: "52%", volume: "500ml", priceLow: 850, priceHigh: 1100, desc: "다섯 가지 곡물(수수·쌀·찹쌀·밀·옥수수)로 빚는 농향형의 대표." },
  { id: "wuliangchun", zh: "五粮春", ko: "우량춘", brand: "五粮液", aroma: "nong", region: "쓰촨 이빈", abv: "45%", volume: "500ml", priceLow: null, priceHigh: null, desc: "우량예 그룹의 중저가 제품." },
  { id: "guojiao-1573", zh: "国窖1573", ko: "궈자오 1573", brand: "泸州老窖", aroma: "nong", region: "쓰촨 루저우", abv: "52%", volume: "500ml", priceLow: 800, priceHigh: 1050, desc: "1573년부터 쓰였다는 오래된 발효 구덩이(窖池)에서 나온 루저우라오자오의 최고급 라인." },
  { id: "luzhou-tequ", zh: "泸州老窖特曲", ko: "루저우라오자오 터취", brand: "泸州老窖", aroma: "nong", region: "쓰촨 루저우", abv: "52%", volume: "500ml", priceLow: null, priceHigh: null, desc: "루저우라오자오의 오랜 대표 제품." },
  { id: "jiannanchun", zh: "剑南春 (水晶剑)", ko: "젠난춘 수정검", brand: "剑南春", aroma: "nong", region: "쓰촨 멘주", abv: "52%", volume: "500ml", priceLow: 380, priceHigh: 480, desc: "수정 모양 병의 인기 농향주. 연회용으로 많이 쓰여요." },
  { id: "yanghe-m6plus", zh: "洋河 梦之蓝 M6+", ko: "양허 멍즈란 M6+", brand: "洋河", aroma: "nong", region: "장쑤 쑤첸", abv: "52%", volume: "550ml", priceLow: 550, priceHigh: 700, desc: "부드러운 '면유형(绵柔型)' 스타일로 유명한 양허의 고급 라인. 파란 병." },
  { id: "yanghe-haizhilan", zh: "洋河 海之蓝", ko: "양허 하이즈란", brand: "洋河", aroma: "nong", region: "장쑤 쑤첸", abv: "42%", volume: "480ml", priceLow: null, priceHigh: null, desc: "양허 '란써(蓝色) 시리즈'의 입문 제품. 대중적으로 많이 마셔요." },
  { id: "jinshiyuan", zh: "今世缘", ko: "진스위안", brand: "今世缘", aroma: "nong", region: "장쑤 롄수이", abv: "42%", volume: "500ml", priceLow: null, priceHigh: null, desc: "결혼식 등 경사에 자주 쓰이는 장쑤 술." },
  { id: "shede", zh: "舍得", ko: "서더", brand: "舍得酒业", aroma: "nong", region: "쓰촨 서훙", abv: "52%", volume: "500ml", priceLow: null, priceHigh: null, desc: "'버려야 얻는다'는 뜻의 이름. 노주(老酒) 숙성을 강조해요." },
  { id: "shuijingfang", zh: "水井坊", ko: "수이징팡", brand: "水井坊", aroma: "nong", region: "쓰촨 청두", abv: "52%", volume: "500ml", priceLow: null, priceHigh: null, desc: "오래된 양조 유적으로 유명한 청두의 고급 농향주." },
  { id: "gujing-gongjiu", zh: "古井贡酒 年份原浆", ko: "구징궁주 녠펀위안장", brand: "古井贡酒", aroma: "nong", region: "안후이 보저우", abv: "40~52% (제품별)", volume: "500ml", priceLow: null, priceHigh: null, desc: "황실에 바치던 '공주(贡酒)'로 유명한 안후이 술. 古8, 古16, 古20 등 숫자가 높을수록 고급." },
  { id: "fenjiu-qinghua20", zh: "汾酒 青花20", ko: "펀주 칭화20", brand: "汾酒", aroma: "qing", region: "산시(山西) 펀양 싱화춘", abv: "53%", volume: "500ml", priceLow: 330, priceHigh: 450, desc: "청향형의 원조 펀주의 인기 고급 제품. 청화자기 스타일 병." },
  { id: "fenjiu-bofen", zh: "汾酒 玻汾", ko: "펀주 보펀", brand: "汾酒", aroma: "qing", region: "산시(山西) 펀양", abv: "53%", volume: "475ml", priceLow: null, priceHigh: null, desc: "투명 유리병의 저렴한 펀주. 가성비 술로 인기." },
  { id: "erguotou-hongxing", zh: "红星二锅头", ko: "훙싱 얼궈터우", brand: "红星", aroma: "qing", region: "베이징", abv: "56%", volume: "500ml", priceLow: 15, priceHigh: 30, desc: "베이징 서민 술의 대명사. 싸고 독해요." },
  { id: "niulanshan", zh: "牛栏山 二锅头 陈酿", ko: "뉴란산 얼궈터우 천냥", brand: "牛栏山", aroma: "qing", region: "베이징", abv: "42%", volume: "500ml", priceLow: 10, priceHigh: 20, desc: "아주 싼 가격으로 유명한 베이징 얼궈터우. (제품에 따라 향형 표기가 다를 수 있어요)" },
  { id: "jiangxiaobai", zh: "江小白", ko: "장샤오바이", brand: "江小白", aroma: "qing", region: "충칭", abv: "40%", volume: "100ml", priceLow: 15, priceHigh: 25, desc: "젊은 층을 겨냥한 작은 병 바이주. 병에 짧은 문구가 적혀 있어요." },
  { id: "langjiu-qinghualang", zh: "郎酒 青花郎", ko: "랑주 칭화랑", brand: "郎酒", aroma: "jiang", region: "쓰촨 구린 얼랑진", abv: "53%", volume: "500ml", priceLow: null, priceHigh: null, desc: "랑주의 최고급 장향주. 마오타이와 강 하나를 사이에 둔 지역에서 만들어요." },
  { id: "langjiu-honghualang", zh: "郎酒 红花郎", ko: "랑주 훙화랑", brand: "郎酒", aroma: "jiang", region: "쓰촨 구린 얼랑진", abv: "53%", volume: "500ml", priceLow: null, priceHigh: null, desc: "빨간 병의 랑주 중고급 장향주." },
  { id: "xijiu-1988", zh: "习酒 窖藏1988", ko: "시주 자오창 1988", brand: "习酒", aroma: "jiang", region: "구이저우 시수이", abv: "53%", volume: "500ml", priceLow: null, priceHigh: null, desc: "구이저우 장향주의 인기 제품." },
  { id: "zhenjiu", zh: "珍酒", ko: "전주", brand: "珍酒", aroma: "jiang", region: "구이저우 쭌이", abv: "53%", volume: "500ml", priceLow: null, priceHigh: null, desc: "쭌이 지역의 장향주 브랜드." },
  { id: "guotai", zh: "国台", ko: "궈타이", brand: "国台", aroma: "jiang", region: "구이저우 런화이", abv: "53%", volume: "500ml", priceLow: null, priceHigh: null, desc: "마오타이진 인근에서 만드는 장향주." },
  { id: "jinsha", zh: "金沙 摘要", ko: "진사 자이야오", brand: "金沙", aroma: "jiang", region: "구이저우 진사", abv: "53%", volume: "500ml", priceLow: null, priceHigh: null, desc: "구이저우 진사현의 장향주." },
  { id: "xifeng", zh: "西凤酒", ko: "시펑주", brand: "西凤", aroma: "feng", region: "산시(陕西) 바오지 펑샹", abv: "45~55% (제품별)", volume: "500ml", priceLow: null, priceHigh: null, desc: "봉향형의 유일한 대표. 등나무 바구니(酒海)에서 숙성해요." },
  { id: "baiyunbian", zh: "白云边", ko: "바이윈볜", brand: "白云边", aroma: "jian", region: "후베이 쑹쯔", abv: "42%", volume: "500ml", priceLow: null, priceHigh: null, desc: "장향과 농향을 겸한 겸향형의 대표 술." },
  { id: "kouzijiao", zh: "口子窖", ko: "커우쯔자오", brand: "口子窖", aroma: "jian", region: "안후이 화이베이", abv: "41%", volume: "500ml", priceLow: null, priceHigh: null, desc: "안후이의 겸향형 술. 5년·6년 등 연수로 등급을 나눠요." },
  { id: "dongjiu", zh: "董酒", ko: "둥주", brand: "董酒", aroma: "dong", region: "구이저우 쭌이", abv: "54%", volume: "500ml", priceLow: null, priceHigh: null, desc: "한약재를 넣은 누룩으로 빚는 독특한 동향형. 제조법이 국가 기밀로 관리된 적도 있어요." },
  { id: "jingzhi", zh: "景芝 一品景芝", ko: "징즈 이핀징즈", brand: "景芝", aroma: "zhima", region: "산둥 안추", abv: "52% 등", volume: "500ml", priceLow: null, priceHigh: null, desc: "고소한 참깨향(지마향)의 대표 브랜드." },
  { id: "sanhua", zh: "桂林三花酒", ko: "구이린 싼화주", brand: "桂林三花", aroma: "mi", region: "광시 구이린", abv: "52%", volume: "480ml", priceLow: null, priceHigh: null, desc: "쌀로 빚는 미향형의 대표. 동굴에서 숙성하는 것으로 유명해요." },
  { id: "yubingshao", zh: "石湾 玉冰烧", ko: "스완 위빙사오", brand: "石湾", aroma: "chi", region: "광둥 포산", abv: "29%", volume: "610ml", priceLow: null, priceHigh: null, desc: "돼지비계에 담가 숙성하는 시향형. 도수가 낮아 광둥 요리와 잘 어울려요." },
  { id: "site", zh: "四特酒", ko: "쓰터주", brand: "四特", aroma: "te", region: "장시 장수", abv: "52% 등", volume: "500ml", priceLow: null, priceHigh: null, desc: "특향형의 대표. 쌀을 원료로 쓰는 장시 술." },
  { id: "laobaigan", zh: "衡水老白干", ko: "헝수이 라오바이간", brand: "衡水老白干", aroma: "laobaigan", region: "허베이 헝수이", abv: "40~67% (제품별)", volume: "500ml", priceLow: null, priceHigh: null, desc: "67도짜리 고도주로도 유명한 허베이 술." },
  { id: "jiugui", zh: "酒鬼酒", ko: "주구이주", brand: "酒鬼", aroma: "fuyu", region: "후난 샹시", abv: "52%", volume: "500ml", priceLow: null, priceHigh: null, desc: "삼베 자루 모양 도자기 병으로 유명한 복욱향형 술." },
];

export function aromaById(id: string): AromaType | undefined {
  return AROMA_TYPES.find((a) => a.id === id);
}

// AI 판별 요청에 힌트로 넣는 참고 시세표 (가격이 있는 것만)
export function referenceTableText(): string {
  return BAIJIU_DB.filter((b) => b.priceLow !== null)
    .map((b) => `- ${b.zh} (${b.abv} ${b.volume}): 약 ${b.priceLow}~${b.priceHigh} 위안`)
    .join("\n");
}
