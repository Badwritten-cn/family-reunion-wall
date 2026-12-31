import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  LayoutGrid,
  Move,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  STICKER_META,
  type FamilyPhoto,
  type PortraitCutStyle,
  type PosterThemeId,
  type SceneThemeId,
  type StickerKind,
  type StudioLayer,
  type StudioSticker,
} from '../types/family';
import { compressDataUrlToJpeg, isMobileDevice, isWeChatBrowser } from '../utils/imageProcess';
import {
  buildAiPortraitPrompt,
  renderGroupPortraitCanvas,
  renderReunionPosterCanvas,
} from '../utils/posterRender';

interface PortraitStudioModalProps {
  open: boolean;
  familyTitle: string;
  photos: FamilyPhoto[];
  distanceNote?: string;
  onPostToWall?: (jpegDataUrl: string, modeLabel: string) => Promise<void>;
  onClose: () => void;
}

const SCENE_OPTIONS: { id: SceneThemeId; name: string; desc: string; swatch: string }[] = [
  { id: 'courtyard', name: '🏮 红灯笼小院', desc: '暖光灯笼与木廊', swatch: 'from-[#8E1B17] to-[#E09B4B]' },
  { id: 'reunion-feast', name: '🥟 年夜饭圆桌', desc: '围坐红桌热气团圆', swatch: 'from-[#6D1812] to-[#D94B2B]' },
  { id: 'guochao-ink', name: '🏔️ 国潮山水', desc: '青绿江山鎏金祥云', swatch: 'from-[#EFE0C2] to-[#2B665F]' },
  { id: 'snow-plum', name: '❄️ 瑞雪梅花窗', desc: '冬日飞雪红梅暖灯', swatch: 'from-[#223650] to-[#C83B35]' },
  { id: 'studio-red', name: '📸 复古中国红', desc: '经典影楼烫金红幕', swatch: 'from-[#B8251E] to-[#F2CE7A]' },
  { id: 'fireworks', name: '🎆 除夕烟花夜', desc: '跨年烟花浪漫露台', swatch: 'from-[#1B1C3A] to-[#FF9B54]' },
];

const POSTER_OPTIONS: { id: PosterThemeId; name: string; desc: string; swatch: string }[] = [
  { id: 'magazine-red', name: '📖 红金杂志封面', desc: '大红烫金贺岁特刊', swatch: 'from-[#A51D17] to-[#E8BE67]' },
  { id: 'calendar-2027', name: '🗓️ 2027 传家挂历', desc: '内置丁未春节正月历', swatch: 'from-[#B3211A] to-[#FFF2D4]' },
  { id: 'cinema-film', name: '🎬 复古电影胶片', desc: '黑金齿孔影院台词风', swatch: 'from-[#161413] to-[#D8AE5E]' },
  { id: 'paper-cut', name: '🧧 新春剪纸窗花', desc: '宣纸红纹圆窗花相框', swatch: 'from-[#FBF2E3] to-[#C3211B]' },
  { id: 'warm-polaroid', name: '🎞️ 暖光拍立得墙', desc: '温馨米白倾角相片墙', swatch: 'from-[#FAF2E6] to-[#C9963B]' },
];

const GOAT_SUBTITLE_PRESETS = [
  '丁未羊年 · 三阳开泰，阖家团圆',
  '2027 喜气洋洋 · 跨越山海，此刻同框',
  '吉羊送福 · 扬眉吐气，岁岁长安',
  '三阳启泰 · 一家人整整齐齐过新年',
  '羊年大吉 · 愿山河无恙，家人常安',
  '祥羊纳福 · 虽隔千里，心聚一堂',
];

const STYLE_OPTIONS: { id: PortraitCutStyle; label: string }[] = [
  { id: 'smart-cutout', label: '✨ 智能去背' },
  { id: 'soft-halo', label: '🏮 柔光融入' },
  { id: 'gold-medallion', label: '🟡 鎏金圆框' },
  { id: 'polaroid-card', label: '📷 拍立得卡' },
];

function createDefaultLayers(photos: FamilyPhoto[]): StudioLayer[] {
  const candidates = photos.slice(0, 8);
  const count = candidates.length;
  return candidates.map((p, idx) => {
    // Spread nicely in 1 or 2 staggered rows so nobody overlaps awkwardly
    const twoRows = count > 4;
    const topCount = twoRows ? Math.ceil(count / 2) : count;
    const isTop = idx < topCount;
    const rowIdx = isTop ? idx : idx - topCount;
    const rowTotal = isTop ? topCount : count - topCount;
    const spacing = 0.72 / Math.max(1, rowTotal);
    const x = 0.14 + spacing * (rowIdx + 0.5);
    const y = twoRows ? (isTop ? 0.44 : 0.67) : 0.56;
    const scale = count <= 3 ? 1.1 : count <= 5 ? 0.94 : 0.8;
    return {
      photoId: p.id,
      x,
      y,
      scale,
      zIndex: idx + 1,
      style: p.category === 'portrait' ? 'smart-cutout' : 'polaroid-card',
      tolerance: 36,
      visible: true,
    };
  });
}

export function PortraitStudioModal({
  open,
  familyTitle,
  photos,
  distanceNote,
  onPostToWall,
  onClose,
}: PortraitStudioModalProps) {
  const [tab, setTab] = useState<'group' | 'poster' | 'ai'>('group');
  const [scene, setScene] = useState<SceneThemeId>('courtyard');
  const [posterTheme, setPosterTheme] = useState<PosterThemeId>('magazine-red');
  const [subtitle, setSubtitle] = useState(GOAT_SUBTITLE_PRESETS[0]);
  const [layers, setLayers] = useState<StudioLayer[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [stickers, setStickers] = useState<StudioSticker[]>([]);
  const [selectedStickerId, setSelectedStickerId] = useState<string>('');

  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState(false);
  const [resultImageUrl, setResultImageUrl] = useState<string>('');
  const [postingBack, setPostingBack] = useState(false);
  const [postedBackDone, setPostedBackDone] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    targetType: 'layer' | 'sticker';
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Sync layers when modal opens or photos change
  useEffect(() => {
    if (!open) return;
    setLayers((prev) => {
      if (prev.length === 0) {
        const init = createDefaultLayers(photos);
        if (init[0]) setSelectedId(init[0].photoId);
        return init;
      }
      const existingIds = new Set(prev.map((l) => l.photoId));
      const validPrev = prev.filter((l) => photos.some((p) => p.id === l.photoId));
      const additions = photos
        .filter((p) => !existingIds.has(p.id))
        .map((p, i) => ({
          photoId: p.id,
          x: 0.5 + (i % 2 === 0 ? -0.15 : 0.15),
          y: 0.58,
          scale: 0.9,
          zIndex: validPrev.length + i + 1,
          style: 'smart-cutout' as PortraitCutStyle,
          tolerance: 36,
          visible: true,
        }));
      return [...validPrev, ...additions];
    });
  }, [open, photos]);

  // Live lightweight preview rendering (debounced)
  useEffect(() => {
    if (!open || photos.length === 0 || tab === 'ai') return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setRendering(true);
      try {
        if (tab === 'group') {
          const canvas = await renderGroupPortraitCanvas({
            photos,
            layers,
            stickers,
            scene,
            familyTitle,
            subtitle,
            distanceNote,
            width: 1200,
            height: 800,
          });
          if (!cancelled) setPreviewUrl(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          const canvas = await renderReunionPosterCanvas({
            photos,
            theme: posterTheme,
            familyTitle,
            subtitle,
            distanceNote,
          });
          if (!cancelled) setPreviewUrl(canvas.toDataURL('image/jpeg', 0.82));
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, tab, scene, posterTheme, subtitle, layers, stickers, photos, familyTitle, distanceNote]);

  const selectedLayer = useMemo(
    () => layers.find((l) => l.photoId === selectedId) || layers[0] || null,
    [layers, selectedId]
  );

  const selectedSticker = useMemo(
    () => stickers.find((s) => s.id === selectedStickerId) || null,
    [stickers, selectedStickerId]
  );

  const photoMap = useMemo(() => new Map(photos.map((p) => [p.id, p])), [photos]);
  const aiPrompt = useMemo(() => buildAiPortraitPrompt(photos, familyTitle), [photos, familyTitle]);
  const wechatOrMobile = isWeChatBrowser() || isMobileDevice();

  if (!open) return null;

  const updateLayer = (photoId: string, patch: Partial<StudioLayer>) => {
    setLayers((prev) => prev.map((l) => (l.photoId === photoId ? { ...l, ...patch } : l)));
  };

  const addSticker = (kind: StickerKind) => {
    const id = `stk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const offset = (stickers.length % 4) * 0.05;
    const newSticker: StudioSticker = {
      id,
      kind,
      x: Math.min(0.84, 0.36 + offset),
      y: kind === 'red-scarf' ? 0.62 : 0.32 + offset,
      scale: kind === 'red-scarf' ? 0.95 : 0.9,
      rotation: 0,
    };
    setStickers((prev) => [...prev, newSticker]);
    setSelectedStickerId(id);
  };

  const updateSticker = (id: string, patch: Partial<StudioSticker>) => {
    setStickers((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeSticker = (id: string) => {
    setStickers((prev) => prev.filter((s) => s.id !== id));
    if (selectedStickerId === id) setSelectedStickerId('');
  };

  const applyAllStyle = (style: PortraitCutStyle) => {
    setLayers((prev) => prev.map((l) => ({ ...l, style })));
  };

  const dressAllWithRedScarf = () => {
    const visible = layers.filter((l) => l.visible);
    const nonAuto = stickers.filter((s) => !s.id.startsWith('auto-scarf-'));
    const scarves: StudioSticker[] = visible.map((l) => ({
      id: `auto-scarf-${l.photoId}`,
      kind: 'red-scarf',
      x: l.x,
      y: Math.min(0.86, l.y + 0.08 * l.scale),
      scale: Number((0.76 * l.scale).toFixed(2)),
      rotation: 0,
    }));
    setStickers([...nonAuto, ...scarves]);
    if (scarves[0]) setSelectedStickerId(scarves[0].id);
  };

  const nudgeLayer = (photoId: string, dx: number, dy: number) => {
    setLayers((prev) =>
      prev.map((l) =>
        l.photoId === photoId
          ? {
              ...l,
              x: Math.max(0.06, Math.min(0.94, l.x + dx)),
              y: Math.max(0.18, Math.min(0.88, l.y + dy)),
            }
          : l
      )
    );
  };

  const handlePostBackToWall = async () => {
    if (!resultImageUrl || !onPostToWall || postingBack) return;
    setPostingBack(true);
    try {
      const jpeg = await compressDataUrlToJpeg(resultImageUrl, 1600, 0.88);
      await onPostToWall(jpeg, tab === 'poster' ? '新春团圆海报' : '同框全家福成品');
      setPostedBackDone(true);
    } finally {
      setPostingBack(false);
    }
  };

  const handlePointerDown = (e: React.PointerEvent, layer: StudioLayer) => {
    if (tab !== 'group') return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedId(layer.photoId);
    setSelectedStickerId('');
    dragRef.current = {
      targetType: 'layer',
      id: layer.photoId,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
    };
  };

  const handleStickerPointerDown = (e: React.PointerEvent, sticker: StudioSticker) => {
    if (tab !== 'group') return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedStickerId(sticker.id);
    dragRef.current = {
      targetType: 'sticker',
      id: sticker.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: sticker.x,
      origY: sticker.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragRef.current.startX) / rect.width;
    const dy = (e.clientY - dragRef.current.startY) / rect.height;
    const nx = Math.max(0.06, Math.min(0.94, dragRef.current.origX + dx));
    const ny = Math.max(0.12, Math.min(0.9, dragRef.current.origY + dy));
    if (dragRef.current.targetType === 'layer') {
      updateLayer(dragRef.current.id, { x: nx, y: ny });
    } else {
      updateSticker(dragRef.current.id, { x: nx, y: ny });
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleExportHighRes = async () => {
    setRendering(true);
    try {
      const canvas =
        tab === 'poster'
          ? await renderReunionPosterCanvas({
              photos,
              theme: posterTheme,
              familyTitle,
              subtitle,
              distanceNote,
            })
          : await renderGroupPortraitCanvas({
              photos,
              layers,
              stickers,
              scene,
              familyTitle,
              subtitle,
              distanceNote,
              width: 2400,
              height: 1600,
            });
      setPostedBackDone(false);
      setResultImageUrl(canvas.toDataURL('image/png'));
    } finally {
      setRendering(false);
    }
  };

  const handleDirectDownload = () => {
    if (!resultImageUrl) return;
    const a = document.createElement('a');
    a.href = resultImageUrl;
    a.download = `${familyTitle}-全家福.png`;
    a.click();
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(aiPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#FDF8F2] text-[#231A16]">
      {/* Studio Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAD9C8] bg-[#9F1D18] px-4 py-3 text-[#FFF7E8]">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#F6D380]" />
          <h2 className="text-base font-black sm:text-lg">全家福合拍工坊</h2>
        </div>

        {/* Mode Tabs */}
        <div className="flex rounded-xl bg-[#7A130F] p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('group')}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
              tab === 'group' ? 'bg-[#FDF8F2] text-[#9F1D18]' : 'text-[#FCE5C2]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            真实同框
          </button>
          <button
            type="button"
            onClick={() => setTab('poster')}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
              tab === 'poster' ? 'bg-[#FDF8F2] text-[#9F1D18]' : 'text-[#FCE5C2]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            团圆海报
          </button>
          <button
            type="button"
            onClick={() => setTab('ai')}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
              tab === 'ai' ? 'bg-[#FDF8F2] text-[#9F1D18]' : 'text-[#FCE5C2]'
            }`}
          >
            <Wand2 className="h-3.5 w-3.5" />
            AI 大片
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
          aria-label="关闭工坊"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Main Studio Body */}
      {tab === 'ai' ? (
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 overflow-y-auto p-5 pb-safe">
          <div className="rounded-2xl border-2 border-[#E7BC66] bg-[#FFF9EB] p-5">
            <h3 className="flex items-center gap-2 text-lg font-black text-[#8B530E]">
              <Wand2 className="h-5 w-5 text-[#B8251E]" />
              AI 影楼级大片融合（预留进阶入口）
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4435]">
              如果你想把各地家人进一步融合成“统一中式新装、统一影楼光影”的大片，先点下方按钮导出
              <strong>「站位构图参考图」</strong>并复制这套已自动整理好每位家人信息的提示词，直接丢给任意多图生图模型即可；后续配置{' '}
              <code className="rounded bg-white px-1.5 py-0.5 text-xs">VITE_AI_PORTRAIT_ENDPOINT</code>{' '}
              后可直接在站内一键生成。
            </p>
          </div>

          <div className="rounded-2xl border border-[#EAD9C8] bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-[#7D665B]">自动生成的 AI 全家福融图提示词</span>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1 rounded-lg bg-[#B8251E] px-3 py-1.5 text-xs font-bold text-white"
              >
                {copiedPrompt ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedPrompt ? '已复制' : '复制提示词'}
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-[#FAF4EC] p-3.5 text-xs leading-relaxed text-[#231A16]">
              {aiPrompt}
            </pre>
          </div>

          <button
            type="button"
            onClick={handleExportHighRes}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#B8251E] py-3.5 text-sm font-black text-[#FFF7E8]"
          >
            <Download className="h-4 w-4" />
            导出当前同框构图作为 AI 参考底图
          </button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
          {/* Left / Top Live Interactive Stage */}
          <div className="flex flex-1 flex-col items-center justify-center bg-[#281612] p-3 sm:p-5">
            <div
              ref={stageRef}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`relative overflow-hidden rounded-2xl border-2 border-[#E7BC66]/60 bg-[#1B0D0B] shadow-2xl ${
                tab === 'group' ? 'aspect-[3/2] w-full max-w-3xl touch-none' : 'aspect-[3/4] h-[52vh] max-h-[680px] sm:h-[65vh]'
              }`}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="全家福实时预览"
                  draggable={false}
                  className="h-full w-full select-none object-contain"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm text-[#F2CE7A]">
                  正在合成预览...
                </div>
              )}

              {/* Interactive Draggable Handles in Group Mode */}
              {tab === 'group' &&
                layers
                  .filter((l) => l.visible)
                  .map((layer) => {
                    const p = photoMap.get(layer.photoId);
                    if (!p) return null;
                    const isSelected = selectedLayer?.photoId === layer.photoId;
                    return (
                      <div
                        key={layer.photoId}
                        onPointerDown={(e) => handlePointerDown(e, layer)}
                        style={{
                          left: `${layer.x * 100}%`,
                          top: `${layer.y * 100}%`,
                          width: `${21 * layer.scale}%`,
                          height: `${36 * layer.scale}%`,
                          zIndex: layer.zIndex + 10,
                        }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-xl transition-colors active:cursor-grabbing ${
                          isSelected
                            ? 'border-2 border-dashed border-[#FFE082] bg-[#FFE082]/10'
                            : 'border border-transparent hover:border-white/40'
                        }`}
                        title={`拖动调整 ${p.memberName} 的位置`}
                      >
                        {isSelected && (
                          <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#FFE082] px-2 py-0.5 text-[10px] font-black text-[#231A16]">
                            <Move className="mr-0.5 inline h-2.5 w-2.5" />
                            拖动 {p.memberName}
                          </span>
                        )}
                      </div>
                    );
                  })}

              {/* Interactive Draggable Sticker Handles */}
              {tab === 'group' &&
                stickers.map((stk) => {
                  const isSel = selectedStickerId === stk.id;
                  return (
                    <div
                      key={stk.id}
                      onPointerDown={(e) => handleStickerPointerDown(e, stk)}
                      style={{
                        left: `${stk.x * 100}%`,
                        top: `${stk.y * 100}%`,
                        width: `${11 * stk.scale}%`,
                        height: `${16 * stk.scale}%`,
                        zIndex: 60,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-xl active:cursor-grabbing ${
                        isSel
                          ? 'border-2 border-dashed border-[#C9F04B] bg-[#C9F04B]/15'
                          : 'border border-transparent hover:border-white/50'
                      }`}
                      title={`拖动 ${STICKER_META[stk.kind].label}`}
                    />
                  );
                })}

              {rendering && (
                <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-bold text-[#FDE7B2]">
                  更新中...
                </div>
              )}
            </div>

            {tab === 'group' && (
              <p className="mt-2 text-center text-xs text-[#E8D5C5]">
                👆 直接用手指（或鼠标）拖动画面里的家人调整站位，右侧可换背景、调大小与抠图样式
              </p>
            )}
          </div>

          {/* Right / Bottom Controls Panel */}
          <aside className="flex max-h-[46vh] flex-col overflow-y-auto border-t border-[#EAD9C8] bg-[#FDF8F2] p-4 pb-safe lg:max-h-none lg:w-96 lg:border-l lg:border-t-0">
            <div className="space-y-4">
              {/* Subtitle + 2027 Goat Year Presets */}
              <div>
                <label className="mb-1 block text-xs font-bold text-[#7D665B]">
                  全家福羊年贺词题字（可自定义或点下方一键套用）
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full rounded-xl border border-[#DFCBB7] bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-[#B8251E]"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {GOAT_SUBTITLE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSubtitle(preset)}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                        subtitle === preset
                          ? 'border-[#B8251E] bg-[#B8251E] text-white'
                          : 'border-[#E6D3BF] bg-white text-[#6B5549] hover:border-[#B8251E]'
                      }`}
                    >
                      {preset.split(' · ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {tab === 'group' ? (
                <>
                  {/* Scene Selector */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#7D665B]">1. 选择新春同框场景</span>
                      <button
                        type="button"
                        onClick={() => setLayers(createDefaultLayers(photos))}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#B8251E]"
                      >
                        <RefreshCw className="h-3 w-3" />
                        自动排位
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
                      {SCENE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setScene(opt.id)}
                          className={`rounded-xl border-2 p-2 text-left transition ${
                            scene === opt.id
                              ? 'border-[#B8251E] bg-[#FFF0EE] text-[#9F1D18]'
                              : 'border-[#EAD9C8] bg-white text-[#4A3830]'
                          }`}
                        >
                          <div className={`mb-1.5 h-2.5 w-full rounded-full bg-gradient-to-r ${opt.swatch}`} />
                          <div className="text-xs font-black">{opt.name}</div>
                          <div className="mt-0.5 text-[10px] opacity-75">{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* One-Click Magic Presets */}
                  <div>
                    <span className="mb-1.5 block text-xs font-bold text-[#7D665B]">
                      ⚡ 一键快捷魔法（长辈最省心）
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={dressAllWithRedScarf}
                        className="rounded-xl border border-[#E7BC66] bg-[#FFF7E2] px-2 py-2 text-xs font-black text-[#9F1D18] transition hover:bg-[#FFEBB8]"
                      >
                        🧣 全员戴红围巾
                      </button>
                      <button
                        type="button"
                        onClick={() => applyAllStyle('soft-halo')}
                        className="rounded-xl border border-[#EAD9C8] bg-white px-2 py-2 text-xs font-bold text-[#4A3830] hover:border-[#B8251E]"
                      >
                        🏮 全员柔光融入
                      </button>
                      <button
                        type="button"
                        onClick={() => applyAllStyle('gold-medallion')}
                        className="rounded-xl border border-[#EAD9C8] bg-white px-2 py-2 text-xs font-bold text-[#4A3830] hover:border-[#B8251E]"
                      >
                        🟡 全员鎏金圆框
                      </button>
                    </div>
                  </div>

                  {/* Family Members Strip */}
                  <div>
                    <span className="mb-1.5 block text-xs font-bold text-[#7D665B]">
                      2. 点选家人进行微调（共 {layers.filter((l) => l.visible).length} 人入画）
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {layers.map((layer) => {
                        const p = photoMap.get(layer.photoId);
                        if (!p) return null;
                        const active = selectedLayer?.photoId === layer.photoId;
                        return (
                          <button
                            key={layer.photoId}
                            type="button"
                            onClick={() => setSelectedId(layer.photoId)}
                            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${
                              active
                                ? 'border-[#B8251E] bg-[#B8251E] text-white'
                                : layer.visible
                                ? 'border-[#DFCBB7] bg-white text-[#3D2B24]'
                                : 'border-dashed border-[#DFCBB7] bg-white/50 text-[#9B8578] line-through'
                            }`}
                          >
                            <span>{p.memberName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selected Member Controls */}
                  {selectedLayer && photoMap.get(selectedLayer.photoId) && (
                    <div className="space-y-3 rounded-2xl border border-[#EAD9C8] bg-white p-3.5">
                      <div className="flex items-center justify-between">
                        <strong className="text-sm">
                          正在调整：{photoMap.get(selectedLayer.photoId)!.memberName}
                        </strong>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateLayer(selectedLayer.photoId, {
                                zIndex: selectedLayer.zIndex + 1,
                              })
                            }
                            className="rounded-lg border border-[#EAD9C8] p-1.5 text-xs hover:bg-[#FAF4EC]"
                            title="移到前排"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateLayer(selectedLayer.photoId, {
                                zIndex: Math.max(1, selectedLayer.zIndex - 1),
                              })
                            }
                            className="rounded-lg border border-[#EAD9C8] p-1.5 text-xs hover:bg-[#FAF4EC]"
                            title="移到后排"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateLayer(selectedLayer.photoId, {
                                visible: !selectedLayer.visible,
                              })
                            }
                            className="rounded-lg border border-[#EAD9C8] p-1.5 text-xs hover:bg-[#FAF4EC]"
                            title={selectedLayer.visible ? '暂时隐藏' : '恢复入画'}
                          >
                            {selectedLayer.visible ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5 text-[#B8251E]" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Cutout / Frame Style */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {STYLE_OPTIONS.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() =>
                              updateLayer(selectedLayer.photoId, { style: st.id })
                            }
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                              selectedLayer.style === st.id
                                ? 'border-[#B8251E] bg-[#FFF0EE] text-[#9F1D18]'
                                : 'border-[#EAD9C8] bg-[#FAF6F0] text-[#5B473C]'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>

                      {/* Touch-Friendly Fine Position Nudge */}
                      <div className="flex items-center justify-between rounded-xl bg-[#FAF6F0] px-2.5 py-2">
                        <span className="text-[11px] font-bold text-[#6B5549]">手机防误触微调站位</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => nudgeLayer(selectedLayer.photoId, -0.025, 0)}
                            className="rounded-md border border-[#DFCBB7] bg-white p-1.5 active:bg-[#FEECEB]"
                            title="左移"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => nudgeLayer(selectedLayer.photoId, 0, -0.025)}
                            className="rounded-md border border-[#DFCBB7] bg-white p-1.5 active:bg-[#FEECEB]"
                            title="上移"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => nudgeLayer(selectedLayer.photoId, 0, 0.025)}
                            className="rounded-md border border-[#DFCBB7] bg-white p-1.5 active:bg-[#FEECEB]"
                            title="下移"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => nudgeLayer(selectedLayer.photoId, 0.025, 0)}
                            className="rounded-md border border-[#DFCBB7] bg-white p-1.5 active:bg-[#FEECEB]"
                            title="右移"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Scale Slider */}
                      <div>
                        <div className="mb-1 flex justify-between text-xs text-[#6B5549]">
                          <span>人像大小</span>
                          <strong>{Math.round(selectedLayer.scale * 100)}%</strong>
                        </div>
                        <input
                          type="range"
                          min="0.5"
                          max="1.5"
                          step="0.04"
                          value={selectedLayer.scale}
                          onChange={(e) =>
                            updateLayer(selectedLayer.photoId, {
                              scale: Number(e.target.value),
                            })
                          }
                          className="w-full accent-[#B8251E]"
                        />
                      </div>

                      {selectedLayer.style === 'smart-cutout' && (
                        <div>
                          <div className="mb-1 flex justify-between text-xs text-[#6B5549]">
                            <span>去背边缘敏感度（复杂背景可切“柔光融入”）</span>
                            <strong>{selectedLayer.tolerance}</strong>
                          </div>
                          <input
                            type="range"
                            min="16"
                            max="72"
                            step="2"
                            value={selectedLayer.tolerance}
                            onChange={(e) =>
                              updateLayer(selectedLayer.photoId, {
                                tolerance: Number(e.target.value),
                              })
                            }
                            className="w-full accent-[#B8251E]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Festive Stickers Picker */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#7D665B]">
                        3. 贴点年味饰品（可拖到家人身上）
                      </span>
                      {stickers.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setStickers([]);
                            setSelectedStickerId('');
                          }}
                          className="text-[11px] font-bold text-[#B8251E]"
                        >
                          清空饰品 ({stickers.length})
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(STICKER_META) as StickerKind[]).map((kind) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => addSticker(kind)}
                          className="rounded-xl border border-[#EAD9C8] bg-white px-2 py-2 text-xs font-bold text-[#3D2B24] transition hover:border-[#B8251E] hover:bg-[#FFF0EE]"
                        >
                          {STICKER_META[kind].emoji} {STICKER_META[kind].label}
                        </button>
                      ))}
                    </div>

                    {selectedSticker && (
                      <div className="mt-2.5 space-y-2 rounded-xl border border-[#E7BC66] bg-[#FFF9EB] p-3">
                        <div className="flex items-center justify-between text-xs">
                          <strong className="text-[#8A5610]">
                            已选饰品：{STICKER_META[selectedSticker.kind].emoji}{' '}
                            {STICKER_META[selectedSticker.kind].label}
                          </strong>
                          <button
                            type="button"
                            onClick={() => removeSticker(selectedSticker.id)}
                            className="inline-flex items-center gap-0.5 font-bold text-[#B8251E]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            删除
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="flex justify-between text-[11px] text-[#6B5549]">
                              <span>大小</span>
                              <strong>{Math.round(selectedSticker.scale * 100)}%</strong>
                            </div>
                            <input
                              type="range"
                              min="0.45"
                              max="1.8"
                              step="0.05"
                              value={selectedSticker.scale}
                              onChange={(e) =>
                                updateSticker(selectedSticker.id, { scale: Number(e.target.value) })
                              }
                              className="w-full accent-[#B8251E]"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px] text-[#6B5549]">
                              <span>角度</span>
                              <strong>{selectedSticker.rotation}°</strong>
                            </div>
                            <input
                              type="range"
                              min="-35"
                              max="35"
                              step="1"
                              value={selectedSticker.rotation}
                              onChange={(e) =>
                                updateSticker(selectedSticker.id, {
                                  rotation: Number(e.target.value),
                                })
                              }
                              className="w-full accent-[#B8251E]"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div>
                  <span className="mb-2 block text-xs font-bold text-[#7D665B]">
                    选择团圆照片墙海报版式（共 5 套 · 1 秒免排版）
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {POSTER_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPosterTheme(opt.id)}
                        className={`rounded-xl border-2 p-2.5 text-left transition ${
                          posterTheme === opt.id
                            ? 'border-[#B8251E] bg-[#FFF0EE] text-[#9F1D18]'
                            : 'border-[#EAD9C8] bg-white text-[#3D2B24]'
                        }`}
                      >
                        <div className={`mb-1.5 h-2.5 w-full rounded-full bg-gradient-to-r ${opt.swatch}`} />
                        <div className="text-xs font-black sm:text-sm">{opt.name}</div>
                        <div className="mt-0.5 text-[11px] opacity-75">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleExportHighRes}
                disabled={rendering}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#B8251E] py-3.5 text-base font-black text-[#FFF7E8] shadow-md transition active:scale-[0.98]"
              >
                <Sparkles className="h-5 w-5 text-[#F6D380]" />
                {rendering ? '正在渲染高清全家福...' : '生成高清全家福大图'}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* High-Res Result Modal (WeChat Long-Press Friendly!) */}
      {resultImageUrl && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/85 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResultImageUrl('');
          }}
        >
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-[#FDF8F2] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EAD9C8] px-5 py-3.5">
              <strong className="text-base font-black text-[#9F1D18]">
                🎉 全家福高清原图已生成！
              </strong>
              <button
                type="button"
                onClick={() => setResultImageUrl('')}
                className="rounded-full bg-[#EFE5DA] p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-[#231512] p-4 text-center">
              <img
                src={resultImageUrl}
                alt="最终生成全家福"
                className="mx-auto max-h-[62vh] rounded-xl shadow-2xl"
              />
            </div>

            <div className="space-y-2.5 p-4 text-center pb-safe">
              <div className="rounded-xl border border-[#E7BC66] bg-[#FFF8E7] px-3.5 py-2 text-xs font-bold text-[#8A5610]">
                {wechatOrMobile
                  ? '📱 微信 / 手机端：直接【长按上方图片】即可保存到手机相册或转发给家族群！'
                  : '💻 电脑端点击下方按钮直接下载打印级高清 PNG；手机端可直接长按图片保存。'}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setResultImageUrl('')}
                  className="rounded-xl border-2 border-[#EAD9C8] bg-white px-4 py-3 text-xs font-bold text-[#4A3830] sm:text-sm"
                >
                  返回微调
                </button>
                {onPostToWall && (
                  <button
                    type="button"
                    onClick={handlePostBackToWall}
                    disabled={postingBack || postedBackDone}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#E7BC66] bg-[#FFF5DF] px-3 py-3 text-xs font-black text-[#8A4D0D] disabled:opacity-60 sm:text-sm"
                  >
                    {postedBackDone ? <Check className="h-4 w-4 text-green-700" /> : <Send className="h-4 w-4" />}
                    {postedBackDone ? '已贴回照片墙' : postingBack ? '正在贴回...' : '贴回照片墙共享'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDirectDownload}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#B8251E] px-3 py-3 text-xs font-black text-white sm:text-sm"
                >
                  <Download className="h-4 w-4" />
                  保存高清 PNG
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
