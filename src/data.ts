export const LINKS = {
  x: 'https://x.com/ogabdullah7',
  youtube: 'https://www.youtube.com/@ogabdullah70',
  kick: 'https://kick.com/ogabdullah',
  store: 'https://ogabdullah.net',
  creator: 'https://x.com/3_zhh3',
} as const

export const NAV = [
  { id: 'البداية', label: 'البداية' },
  { id: 'المصعد', label: 'المصعد' },
  { id: 'بطاقة', label: 'بطاقة 99' },
  { id: 'النهاية', label: 'THE END' },
] as const

export type StageId = 'spark' | 'kick' | 'falcons' | 'records'

export interface StageClip {
  id: string
  title: string
  views: string
}

export const STAGES: {
  id: StageId
  num: string
  title: string
  years: string
  floor: string
  kicker: string
  points: string[]
  clips: StageClip[]
  kickLink?: boolean
  sarab?: boolean
}[] = [
  {
    id: 'spark',
    num: '01',
    title: 'الشرارة والبدايات',
    years: '2023 – 2024',
    floor: '▲ الدور 01 · البدايات (2023)',
    kicker: 'أول صوت، وأول جمهور',
    points: [
      'انطلاقة حساب @ogabdullah7 في 15 أغسطس 2023.',
      'بداية بثوث فيفا وEA Sports FC، والسوالف العفوية اللي قرّبت شخصيته من المتابعين.',
      'من هنا ثبت اللقب القريب: بو عابد، الستريمر اللي يتكلم مع جمهوره كأنه قاعد معهم.',
    ],
    clips: [
      { id: '6CWiasv9WNY', title: 'أول مقطع تعريفي في القناة', views: '75 ألف مشاهدة' },
    ],
    kickLink: true,
  },
  {
    id: 'kick',
    num: '02',
    title: 'الانفجار على كيك واللقطات الأيقونية',
    years: '2025',
    floor: '▲ الدور 02 · الانفجار (2025)',
    kicker: 'البث اليومي يصير عادة',
    points: [
      'تصاعد البثوث اليومية على Kick عبر kick.com/ogabdullah مع EA FC 25 ثم FC 26.',
      'مقاطع ولحظات عفوية صنعت مجتمعاً ضخماً: المطنقرة، الخرشة، وسهرات البث الليلية.',
      'حضور ثابت في الساحة، وصوت معروف قبل ما توصل الأرقام الكبيرة.',
    ],
    clips: [
      { id: 'KVaLCoxKLag', title: 'بث الأوجي تقييم سيت أب المتابعين', views: '416 ألف مشاهدة' },
      { id: 'zLpy5o-vfgw', title: 'حضرت نهائي النخبة بالمنصة · فلوق 01', views: '379 ألف مشاهدة' },
      { id: 'Wk80LCMdKVc', title: 'Fears to Fathom · سهرات ألعاب الرعب', views: '405 ألف مشاهدة' },
    ],
  },
  {
    id: 'falcons',
    num: '03',
    title: 'الأوجي فلكناوي واليوتيوب',
    years: 'يونيو – سبتمبر 2026',
    floor: '▲ الدور 03 · فلكناوي (2026)',
    kicker: 'من القناة إلى العائلة',
    points: [
      '13 يونيو 2026: الإعلان الرسمي «الأوجي فلكناوي 💚🦅» وانضمامه لعائلة Team Falcons كستريمر رسمي، في فيديو «قصة بيوع».',
      'انطلاقة قوية لقناة يوتيوب ogabdullah | اوجي (@ogabdullah70)، والقناة اليوم عند 170 ألف مشترك.',
      'سلسلة «بدون بيوع»: الحلقة الأولى تجاوزت 629 ألف مشاهدة. تحدي الملابس العشوائية في باريس وصل إلى مليون مشاهدة.',
      'فلوق نهائي النخبة بالمنصة، وبث تقييم سيت أب المتابعين، وألعاب الرعب مثل Hushed وFears to Fathom، وبثوث Respect RP، وبودكاست #OG_Cast.',
      'عودة متجره الرسمي ogabdullah.net.',
    ],
    clips: [
      { id: 'rvzmRoJByYU', title: 'الأوجي فلكناوي · إعلان الانضمام وقصة بيوع', views: 'إعلان فالكونز' },
      { id: 'ceAPgeMB-3Q', title: 'بدون بيوع 1', views: '630 ألف مشاهدة' },
      { id: '06PsPZh-mgk', title: 'تحدي الملابس العشوائية في باريس', views: '1 مليون مشاهدة' },
    ],
  },
  {
    id: 'records',
    num: '04',
    title: 'الأرقام القياسية وخيمة سراب فالكونز',
    years: 'أكتوبر – ديسمبر 2026',
    floor: '▲ الدور 04 · القمة (الآن)',
    kicker: 'الذروة اللي انكتبت بالأرقام',
    points: [
      '26 أكتوبر 2026: رقم قياسي على Kick بوصول البث إلى 83,622 مشاهد مباشر في وقت واحد.',
      'أكتوبر 2026: المركز 23 عالمياً على Kick حسب ساعات المشاهدة، بذروة 83,622 مشاهد.',
      '26 ديسمبر 2026: أول ظهور رسمي له كصانع محتوى في قناة فالكونز، بإعلان خيمة الأوجي في #سراب_فالكونز ⛺️.',
    ],
    clips: [
      { id: '4ytnCcKDu5c', title: 'بدون بيوع 9', views: '307 ألف مشاهدة' },
      { id: 'MZOoZo-nTYs', title: 'ممنوع نتكلم بالقصر المهجور · Hushed', views: 'حلقة الرعب' },
      { id: 'VO_fiGV8O2M', title: '#OG_Cast · سوالف مع ثامر', views: 'بودكاست' },
    ],
    sarab: true,
  },
]

