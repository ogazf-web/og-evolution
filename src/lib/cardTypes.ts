export type CardStyle = 'classic' | 'ice'
export type CardPosition = 'OG' | 'FLC' | 'VIP' | 'CAP'
export type CardEra = 'dayone' | 'kick' | 'nosales' | 'falcon'
export type CardContent = 'nosales' | 'kick' | 'horror' | 'respect' | 'vlogs'

export const POSITIONS: CardPosition[] = ['OG', 'FLC', 'VIP', 'CAP']

export const ERAS: { id: CardEra; label: string; ribbon: string }[] = [
  { id: 'dayone', label: 'البدايات 2023', ribbon: 'DAY ONE · 2023' },
  { id: 'kick', label: 'أيام كيك 2025', ribbon: 'KICK ERA · 2025' },
  { id: 'nosales', label: 'بدون بيوع', ribbon: 'NO SALES ERA' },
  { id: 'falcon', label: 'بعد فالكونز', ribbon: 'FALCON ERA · 2026' },
]

export const CONTENTS: { id: CardContent; label: string }[] = [
  { id: 'nosales', label: 'بدون بيوع' },
  { id: 'kick', label: 'بثوث كيك' },
  { id: 'horror', label: 'الرعب' },
  { id: 'respect', label: 'ريسبكت' },
  { id: 'vlogs', label: 'الفلوقات' },
]

export const CARD_STATS = [
  { value: '99', label: 'الولاء' },
  { value: '99', label: 'الحماس' },
  { value: '99', label: 'البثوث' },
  { value: '99', label: 'بيوع' },
  { value: '99', label: 'التفاعل' },
  { value: '99', label: 'فالكون' },
] as const

export interface CardModel {
  name: string
  avatar: HTMLImageElement | null
  zoom: number
  offsetX: number
  offsetY: number
  position: CardPosition
  era: CardEra
  content: CardContent
  style: CardStyle
}

export const CARD_W = 1080
export const CARD_H = 1440
