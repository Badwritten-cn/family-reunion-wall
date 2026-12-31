export type PhotoCategory = 'portrait' | 'dinner' | 'festive' | 'moment';

export interface FamilyPhoto {
  id: string;
  memberName: string;
  relation: string;
  city: string;
  blessing: string;
  category: PhotoCategory;
  imageUrl: string;
  createdAt: string;
  isSample?: boolean;
}

export type PortraitCutStyle = 'smart-cutout' | 'soft-halo' | 'gold-medallion' | 'polaroid-card';

export type SceneThemeId =
  | 'courtyard'
  | 'studio-red'
  | 'fireworks'
  | 'reunion-feast'
  | 'guochao-ink'
  | 'snow-plum';

export type PosterThemeId =
  | 'magazine-red'
  | 'warm-polaroid'
  | 'calendar-2027'
  | 'cinema-film'
  | 'paper-cut';

export interface StudioLayer {
  photoId: string;
  x: number; // normalized 0..1 on canvas width
  y: number; // normalized 0..1 on canvas height
  scale: number; // 0.45..1.65
  zIndex: number;
  style: PortraitCutStyle;
  tolerance: number; // 15..75 for smart-cutout edge sensitivity
  visible: boolean;
}

export type StickerKind =
  | 'fu-goat'
  | 'red-scarf'
  | 'lantern'
  | 'gold-fu'
  | 'firecracker'
  | 'sparkle'
  | 'cheers';

export interface StudioSticker {
  id: string;
  kind: StickerKind;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  scale: number; // 0.5..1.8
  rotation: number; // degrees -30..30
}

export const STICKER_META: Record<StickerKind, { emoji: string; label: string }> = {
  'fu-goat': { emoji: '🐑', label: '丁未福羊' },
  'red-scarf': { emoji: '🧣', label: '喜庆红围巾' },
  lantern: { emoji: '🏮', label: '大红灯笼' },
  'gold-fu': { emoji: '🧧', label: '鎏金福字' },
  firecracker: { emoji: '🧨', label: '新春爆竹' },
  sparkle: { emoji: '🎆', label: '金色烟花' },
  cheers: { emoji: '🥂', label: '团圆干杯' },
};

export const CATEGORY_META: Record<PhotoCategory, { emoji: string; label: string; tip: string }> = {
  portrait: { emoji: '😄', label: '自拍入画', tip: '最适合用来合成同框全家福' },
  dinner: { emoji: '🥢', label: '年夜饭 C 位', tip: '晒晒你那边的过年硬菜' },
  festive: { emoji: '🧨', label: '年味一角', tip: '春联、灯笼、烟花与家里布置' },
  moment: { emoji: '🐾', label: '暖心瞬间', tip: '长辈笑脸、萌娃或家里的毛孩子' },
};
