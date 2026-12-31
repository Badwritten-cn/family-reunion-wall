import { useRef, useState } from 'react';
import { Camera, Check, Dices, ImagePlus, MapPin, RotateCw, Sparkles, User, X } from 'lucide-react';
import { CATEGORY_META, type PhotoCategory } from '../types/family';
import { ALL_KNOWN_CITIES } from '../utils/cityDistance';
import { compressPhotoFile, rotateImageDataUrl } from '../utils/imageProcess';
import type { UploadPhotoInput } from '../services/storage';

const PROFILE_STORAGE_KEY = 'family-reunion-profile-v1';

function loadSavedProfile(): { memberName: string; relation: string; city: string } {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        memberName: typeof p.memberName === 'string' ? p.memberName : '',
        relation: typeof p.relation === 'string' ? p.relation : '家人',
        city: typeof p.city === 'string' ? p.city : '',
      };
    }
  } catch {
    // ignore
  }
  return { memberName: '', relation: '家人', city: '' };
}

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: UploadPhotoInput) => Promise<void>;
}

const QUICK_RELATIONS = ['爸爸', '妈妈', '爷爷', '奶奶', '外公', '外婆', '儿子', '女儿', '姐姐', '弟弟', '亲友'];
const QUICK_CITIES = ['老家', '北京', '上海', '广州', '深圳', '杭州', '成都', '重庆', '武汉', '西安', '南京', '海外'];

const GOAT_BLESSING_GROUPS: { label: string; items: string[] }[] = [
  {
    label: '🐑 羊年大吉',
    items: [
      '喜气洋洋迎新春，祝全家人 2027 丁未羊年安康顺遂！',
      '三阳开泰福满门，愿新的一年扬眉吐气、万事顺心！',
      '2027 羊年大吉，福气“羊”溢，天天都有好心情！',
      '岁次丁未，吉羊送福，祝咱家红红火火、笑口常开！',
    ],
  },
  {
    label: '👴 祝长辈',
    items: [
      '三阳启泰暖新春，祝爸妈爷爷奶奶身体健康、松鹤延年！',
      '羊年福寿双全，愿家里长辈吃嘛嘛香、平安喜乐每一天！',
      '春风送暖入屠苏，愿长辈们少操心、多享福，岁岁常安康！',
    ],
  },
  {
    label: '🏡 异地团圆',
    items: [
      '虽隔山海，心在一起就是团圆！羊年咱们云端同框干杯！',
      '饺子热气腾腾，虽然今年没赶回老家，祝福先飞到饭桌上！',
      '愿新岁三阳开泰，山海不远，早日围坐一起吃顿团圆饭！',
    ],
  },
  {
    label: '🌟 事业学业',
    items: [
      '祝全家人羊年“羊”帆起航，事业步步高升、学业节节攀登！',
      '2027 羊年发大财，顺风顺水顺财神，洋洋得意一整年！',
      '祝家里小朋友聪明伶俐、茁壮成长，大朋友升职加薪不加班！',
    ],
  },
];

const ALL_GOAT_BLESSINGS = GOAT_BLESSING_GROUPS.flatMap((g) => g.items);

export function UploadModal({ open, onClose, onSubmit }: UploadModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const initialProfile = loadSavedProfile();
  const [memberName, setMemberName] = useState(initialProfile.memberName);
  const [relation, setRelation] = useState(initialProfile.relation);
  const [city, setCity] = useState(initialProfile.city);
  const [blessing, setBlessing] = useState('');
  const [blessingTab, setBlessingTab] = useState(0);
  const [category, setCategory] = useState<PhotoCategory>('portrait');
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setCompressing(true);
    try {
      const compressed = await compressPhotoFile(file, 1400, 0.86);
      setPreviewDataUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片处理失败，请重试');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const handleRotatePreview = async () => {
    if (!previewDataUrl || compressing) return;
    setCompressing(true);
    try {
      const rotated = await rotateImageDataUrl(previewDataUrl, 90);
      setPreviewDataUrl(rotated);
    } catch {
      setError('旋转失败，请重试');
    } finally {
      setCompressing(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewDataUrl) {
      setError('请先拍一张照或从相册选一张照片');
      return;
    }
    if (!memberName.trim()) {
      setError('请写上你的名字或称谓（比如：爸爸、小宇）');
      return;
    }
    if (!city.trim()) {
      setError('请写上你现在所在的城市（比如：老家、上海）');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      // Save profile for frictionless multi-photo uploads
      try {
        localStorage.setItem(
          PROFILE_STORAGE_KEY,
          JSON.stringify({
            memberName: memberName.trim(),
            relation: relation.trim() || '家人',
            city: city.trim(),
          })
        );
      } catch {
        // ignore
      }

      await onSubmit({
        memberName: memberName.trim(),
        relation: relation.trim() || '家人',
        city: city.trim(),
        blessing: blessing.trim() || ALL_GOAT_BLESSINGS[0],
        category,
        imageDataUrl: previewDataUrl,
      });
      // Reset photo & blessing while keeping name + city remembered!
      setPreviewDataUrl('');
      setBlessing('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '上传失败，请检查网络后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#231A16]/70 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#FDF8F2] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAD9C8] bg-[#B8251E] px-5 py-4 text-[#FFF7E8]">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-[#F6D380]" />
            <h2 className="text-lg font-black">拍照上传 · 加入全家福</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
            aria-label="关闭"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleFormSubmit} className="flex-1 space-y-5 overflow-y-auto p-5 pb-safe">
          {/* 1. Photo Picker (WeChat & multi-OS safe) */}
          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            {previewDataUrl ? (
              <div className="relative overflow-hidden rounded-2xl border-2 border-[#E3CEB9] bg-[#231A16]">
                <img
                  src={previewDataUrl}
                  alt="已选照片预览"
                  className="mx-auto max-h-64 w-full object-contain"
                />
                <div className="absolute bottom-3 right-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRotatePreview}
                    disabled={compressing}
                    className="inline-flex items-center gap-1 rounded-full bg-[#231A16]/85 px-3 py-1.5 text-xs font-bold text-[#FDE7B2]"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    旋转 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="rounded-full bg-[#231A16]/85 px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    换一张
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={compressing}
                className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#C98A7A] bg-white px-4 py-8 text-center transition active:bg-[#FFF3EE]"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEECEB] text-[#B8251E]">
                  <ImagePlus className="h-7 w-7" />
                </div>
                <span className="mt-3 text-base font-black text-[#231A16]">
                  {compressing ? '正在优化照片清晰度与方向...' : '点这里拍照 或 从手机相册选图'}
                </span>
                <span className="mt-1 text-xs text-[#7D665B]">
                  支持微信内直接拍照/选图 · 建议拍清晰正面半身照，合成全家福最自然
                </span>
              </button>
            )}
          </div>

          {/* 2. Category Task Chips */}
          <div>
            <label className="mb-2 block text-sm font-bold text-[#3D2B24]">这张照片属于哪种瞬间？</label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(CATEGORY_META) as PhotoCategory[]).map((key) => {
                const m = CATEGORY_META[key];
                const active = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-[#B8251E] bg-[#FFF0EE] text-[#9F1D18]'
                        : 'border-[#EAD9C8] bg-white text-[#4A3830]'
                    }`}
                  >
                    <div className="text-sm font-bold">
                      {m.emoji} {m.label}
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-75">{m.tip}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Name & Relation */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-[#3D2B24]">
              <User className="h-4 w-4 text-[#B8251E]" />
              你的称谓 / 名字
            </label>
            <input
              type="text"
              maxLength={14}
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="例如：爸爸、妈妈、小宇、二姑"
              className="w-full rounded-xl border-2 border-[#EAD9C8] bg-white px-3.5 py-3 text-base font-semibold outline-none focus:border-[#B8251E]"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_RELATIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setMemberName(r);
                    setRelation(r);
                  }}
                  className="rounded-full border border-[#E5D3C0] bg-white px-2.5 py-1 text-xs font-semibold text-[#5E473D] active:bg-[#FEECEB]"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* 4. City */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-[#3D2B24]">
              <MapPin className="h-4 w-4 text-[#B8251E]" />
              我现在所在的城市
            </label>
            <input
              type="text"
              list="known-city-datalist"
              maxLength={16}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="输入任意城市或老家地名（支持 180+ 城市自动算距离）"
              className="w-full rounded-xl border-2 border-[#EAD9C8] bg-white px-3.5 py-3 text-base font-semibold outline-none focus:border-[#B8251E]"
            />
            <datalist id="known-city-datalist">
              {ALL_KNOWN_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_CITIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCity(c)}
                  className="rounded-full border border-[#E5D3C0] bg-white px-2.5 py-1 text-xs font-semibold text-[#5E473D] active:bg-[#FEECEB]"
                >
                  📍 {c}
                </button>
              ))}
            </div>
          </div>

          {/* 5. 2027 Year of the Goat New Year Blessings */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-sm font-bold text-[#3D2B24]">
                <Sparkles className="h-4 w-4 text-[#B8251E]" />
                2027 羊年新春贺词
              </label>
              <button
                type="button"
                onClick={() => {
                  const next =
                    ALL_GOAT_BLESSINGS[Math.floor(Math.random() * ALL_GOAT_BLESSINGS.length)];
                  setBlessing(next);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#FFF2D8] px-2.5 py-1 text-[11px] font-black text-[#9F1D18]"
              >
                <Dices className="h-3.5 w-3.5" />
                随机换一句
              </button>
            </div>
            <textarea
              rows={2}
              maxLength={70}
              value={blessing}
              onChange={(e) => setBlessing(e.target.value)}
              placeholder="写一句羊年祝福，或点下方一键选贺词..."
              className="w-full resize-none rounded-xl border-2 border-[#EAD9C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B8251E]"
            />

            {/* Blessing Category Tabs */}
            <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
              {GOAT_BLESSING_GROUPS.map((grp, idx) => (
                <button
                  key={grp.label}
                  type="button"
                  onClick={() => setBlessingTab(idx)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    blessingTab === idx
                      ? 'bg-[#B8251E] text-white'
                      : 'bg-[#F3E9DC] text-[#5B473C]'
                  }`}
                >
                  {grp.label}
                </button>
              ))}
            </div>

            <div className="mt-1.5 space-y-1.5">
              {GOAT_BLESSING_GROUPS[blessingTab].items.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBlessing(b)}
                  className="block w-full rounded-xl border border-[#EFE0CE] bg-[#FFF9F0] px-3 py-2 text-left text-xs font-medium text-[#5A3D2B] transition hover:border-[#B8251E] hover:bg-[#FFF0EE]"
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-[#FEECEB] px-3.5 py-2.5 text-xs font-bold text-[#B8251E]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || compressing}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#B8251E] py-4 text-base font-black text-[#FFF7E8] shadow-lg transition active:scale-[0.98] disabled:opacity-50"
          >
            <Check className="h-5 w-5" />
            {submitting ? '正在上传到家庭照片墙...' : '确认贴上团圆照片墙'}
          </button>
        </form>
      </div>
    </div>
  );
}
