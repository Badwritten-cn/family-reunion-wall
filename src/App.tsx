import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Compass,
  MapPin,
  QrCode,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  Tv,
  Users,
  X,
} from 'lucide-react';
import { CATEGORY_META, type FamilyPhoto, type PhotoCategory } from './types/family';
import {
  clearSamplePhotos,
  deleteFamilyPhoto,
  getRoomMeta,
  listFamilyPhotos,
  uploadFamilyPhoto,
  verifyPasscode,
  type UploadPhotoInput,
} from './services/storage';
import { summarizeFamilyDistances } from './utils/cityDistance';
import { PasscodeGate } from './components/PasscodeGate';
import { UploadModal } from './components/UploadModal';
import { PortraitStudioModal } from './components/PortraitStudioModal';
import { TvSlideshowModal } from './components/TvSlideshowModal';
import { InvitePosterModal } from './components/InvitePosterModal';
import { CelebrationBurst } from './components/CelebrationBurst';
import { HometownPickerModal } from './components/HometownPickerModal';

const PASSCODE_STORAGE_KEY = 'family-reunion-passcode-v1';
const HOMETOWN_STORAGE_KEY = 'family-reunion-hometown-v1';

function readInitialPasscode(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlCode = params.get('code')?.trim();
    if (urlCode) return urlCode;
    return localStorage.getItem(PASSCODE_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export default function App() {
  const [familyTitle, setFamilyTitle] = useState('2027 我们的家 · 云团圆');
  const [storageMode, setStorageMode] = useState<'supabase' | 'local'>('local');
  const [passcode, setPasscode] = useState<string>(() => readInitialPasscode());
  const [unlocked, setUnlocked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [booting, setBooting] = useState(true);

  const [photos, setPhotos] = useState<FamilyPhoto[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [filterCat, setFilterCat] = useState<'all' | PhotoCategory>('all');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [tvOpen, setTvOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [hometownPickerOpen, setHometownPickerOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [celebrateTick, setCelebrateTick] = useState(0);

  const [hometown, setHometown] = useState<string>(
    () => localStorage.getItem(HOMETOWN_STORAGE_KEY) || '成都'
  );
  const [manageMode, setManageMode] = useState(false);
  const [adminInput, setAdminInput] = useState('');
  const [toast, setToast] = useState('');
  const touchStartXRef = useRef<number | null>(null);
  const knownIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      localStorage.setItem(HOMETOWN_STORAGE_KEY, hometown);
    } catch {
      // ignore
    }
  }, [hometown]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const refreshPhotos = useCallback(async (code: string, silent = false) => {
    if (!silent) setLoadingPhotos(true);
    try {
      const list = await listFamilyPhotos(code);
      if (silent && knownIdsRef.current.size > 0) {
        const hasNew = list.some((p) => !knownIdsRef.current.has(p.id));
        if (hasNew) showToast('✨ 刚刚有新家人入画啦！');
      }
      knownIdsRef.current = new Set(list.map((p) => p.id));
      setPhotos(list);
    } catch (err) {
      if (!silent) showToast(err instanceof Error ? err.message : '加载照片失败');
    } finally {
      if (!silent) setLoadingPhotos(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      const meta = await getRoomMeta();
      setFamilyTitle(meta.familyTitle);
      setStorageMode(meta.mode);

      if (passcode) {
        const res = await verifyPasscode(passcode);
        if (res.ok) {
          try {
            localStorage.setItem(PASSCODE_STORAGE_KEY, passcode);
          } catch {
            // ignore
          }
          // Strip ?code= from URL after auto-unlock so address bar stays tidy
          const url = new URL(window.location.href);
          if (url.searchParams.has('code')) {
            url.searchParams.delete('code');
            window.history.replaceState({}, '', url.toString());
          }
          setUnlocked(true);
          setIsAdmin(res.isAdmin);
          if (res.isAdmin) setAdminInput(passcode);
          await refreshPhotos(passcode);
        } else {
          try {
            localStorage.removeItem(PASSCODE_STORAGE_KEY);
          } catch {
            // ignore
          }
          setPasscode('');
        }
      }
      setBooting(false);
    }
    init();
  }, [passcode, refreshPhotos]);

  // Silent auto-refresh every 15s + instant sync when switching back to WeChat tab
  useEffect(() => {
    if (!unlocked || !passcode) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshPhotos(passcode, true);
      }
    }, 15000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshPhotos(passcode, true);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [unlocked, passcode, refreshPhotos]);

  const handleVerify = async (code: string): Promise<boolean> => {
    const res = await verifyPasscode(code);
    if (!res.ok) return false;
    try {
      localStorage.setItem(PASSCODE_STORAGE_KEY, code);
    } catch {
      // ignore
    }
    setPasscode(code);
    setUnlocked(true);
    setIsAdmin(res.isAdmin);
    if (res.isAdmin) setAdminInput(code);
    await refreshPhotos(code);
    return true;
  };

  const handleUpload = async (input: UploadPhotoInput) => {
    const saved = await uploadFamilyPhoto(passcode, input);
    knownIdsRef.current.add(saved.id);
    setPhotos((prev) => [saved, ...prev]);
    setCelebrateTick((t) => t + 1);
    showToast(`🎉 ${saved.memberName}（${saved.city}）已成功贴上团圆墙！`);
  };

  const handlePostPortraitToWall = async (jpegDataUrl: string, modeLabel: string) => {
    const saved = await uploadFamilyPhoto(passcode, {
      memberName: modeLabel,
      relation: '全家福',
      city: hometown,
      blessing: distanceNote || '跨越山海，一家人整整齐齐过新年！',
      category: 'moment',
      imageDataUrl: jpegDataUrl,
    });
    knownIdsRef.current.add(saved.id);
    setPhotos((prev) => [saved, ...prev]);
    setCelebrateTick((t) => t + 1);
    showToast(`🎊 ${modeLabel}已置顶贴回照片墙，全家人打开就能保存！`);
  };

  const handleDelete = async (photo: FamilyPhoto) => {
    const key = adminInput || passcode;
    try {
      await deleteFamilyPhoto(passcode, key, photo.id);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      showToast(`已移除 ${photo.memberName} 的照片`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '需要管理口令才能删除');
    }
  };

  const handleClearSamples = async () => {
    const key = adminInput || passcode;
    try {
      await clearSamplePhotos(passcode, key);
      await refreshPhotos(passcode);
      showToast('已清空示例照片，等待家人们上传真实照片！');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '需要发起人管理口令');
    }
  };

  const cities = useMemo(() => Array.from(new Set(photos.map((p) => p.city))), [photos]);
  const distanceSummary = useMemo(
    () => summarizeFamilyDistances(photos.map((p) => p.city), hometown),
    [photos, hometown]
  );
  const distanceNote =
    distanceSummary.totalKm > 0
      ? `跨越 ${distanceSummary.totalKm.toLocaleString()} 公里奔赴团圆`
      : '';
  const hasSamples = useMemo(() => photos.some((p) => p.isSample), [photos]);
  const filteredPhotos = useMemo(() => {
    if (filterCat === 'all') return photos;
    return photos.filter((p) => p.category === filterCat);
  }, [photos, filterCat]);

  const lightboxPhoto =
    lightboxIndex !== null && filteredPhotos[lightboxIndex] ? filteredPhotos[lightboxIndex] : null;

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) =>
          i === null ? null : (i - 1 + filteredPhotos.length) % filteredPhotos.length
        );
      }
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % filteredPhotos.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, filteredPhotos.length]);

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#9F1D18] text-[#FDE8B7]">
        <span className="text-base font-bold">🏮 正在点亮家庭团圆墙...</span>
      </div>
    );
  }

  if (!unlocked) {
    return <PasscodeGate familyTitle={familyTitle} mode={storageMode} onVerify={handleVerify} />;
  }

  return (
    <div className="min-h-screen bg-[#FDF8F2] pb-28 text-[#231A16] sm:pb-12">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed left-1/2 top-4 z-60 -translate-x-1/2 rounded-full bg-[#231A16] px-4 py-2 text-xs font-bold text-[#FFF7E8] shadow-xl">
          {toast}
        </div>
      )}

      {/* Festive Top Header */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#A81E18] via-[#B8251E] to-[#981A15] text-[#FFF7E8]">
        <div className="mx-auto max-w-6xl px-4 pb-7 pt-5 sm:px-6 sm:pb-9 sm:pt-7">
          {/* Utility Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F3CE79]/50 bg-[#7E1410]/70 px-3 py-1 font-bold text-[#FDE7B2]">
              <Cloud className="h-3.5 w-3.5" />
              {storageMode === 'supabase' ? '云端异地同步已开启' : '局域网 / 本地实测模式'}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => refreshPhotos(passcode)}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 font-bold hover:bg-white/25"
                title="刷新看看有没有新家人上传"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingPhotos ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">刷新墙面</span>
              </button>
              <button
                type="button"
                onClick={() => setTvOpen(true)}
                disabled={photos.length === 0}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 font-bold hover:bg-white/25 disabled:opacity-40"
              >
                <Tv className="h-3.5 w-3.5" />
                <span>大屏展播</span>
              </button>
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-[#F5CE78] px-3 py-1.5 font-black text-[#6B130F] hover:brightness-105"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>扫码邀请</span>
              </button>
              <button
                type="button"
                onClick={() => setManageMode((m) => !m)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-bold ${
                  manageMode ? 'bg-white text-[#9F1D18]' : 'bg-white/15 hover:bg-white/25'
                }`}
                title="发起人管理"
              >
                <Shield className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Hero Title & Stats */}
          <div className="mt-5 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h1 className="text-2xl font-black tracking-wide sm:text-4xl">{familyTitle}</h1>
              <p className="mt-2 text-sm text-[#FCE5C2] sm:text-base">
                不管今年身在哪个城市，拍一张照片贴上墙，最后一起合拍一张团圆全家福。
              </p>

              {/* City Footprint Pills */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#7A130F] px-2.5 py-1 font-bold text-[#FDE7B2]">
                  <Users className="h-3.5 w-3.5" />
                  已入画 {photos.length} 份瞬间
                </span>
                {cities.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#F3CE79]/40 bg-white/10 px-2.5 py-1 font-semibold"
                  >
                    <MapPin className="h-3 w-3 text-[#F6D380]" />
                    {c}
                  </span>
                ))}
              </div>
            </div>

            {/* Desktop Primary Actions */}
            <div className="hidden shrink-0 items-center gap-3 sm:flex">
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#FFF7E8] px-5 py-3.5 text-sm font-black text-[#9F1D18] shadow-lg transition hover:-translate-y-0.5"
              >
                <Camera className="h-4 w-4" />
                拍照 / 上传我的照片
              </button>
              <button
                type="button"
                onClick={() => setStudioOpen(true)}
                disabled={photos.length === 0}
                className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#F5CE78] bg-[#7A130F] px-5 py-3.5 text-sm font-black text-[#FDE8B7] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-40"
              >
                <Sparkles className="h-4 w-4 text-[#F5CE78]" />
                生成全家福 ({photos.length})
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Admin Bar (Optional) */}
      {manageMode && (
        <div className="border-b border-[#E5D3C0] bg-[#FFF5E4]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-[#8A5610]">发起人管理模式：</span>
              {!isAdmin && (
                <input
                  type="password"
                  value={adminInput}
                  onChange={(e) => setAdminInput(e.target.value)}
                  placeholder="输入管理口令（默认 202788）"
                  className="rounded-lg border border-[#D8BE9F] bg-white px-2.5 py-1 text-xs outline-none"
                />
              )}
              <span className="text-[#7D665B]">点击照片右上角垃圾桶可移除重传/拍糊照片</span>
            </div>
            {hasSamples && (
              <button
                type="button"
                onClick={handleClearSamples}
                className="rounded-lg bg-[#B8251E] px-3 py-1.5 font-bold text-white"
              >
                一键清空示例照片
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Photo Wall */}
      <main className="festive-pattern mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* Heartwarming Family Distance Card */}
        {photos.length > 0 && (
          <section className="mb-6 overflow-hidden rounded-2xl border border-[#E7BC66]/70 bg-gradient-to-r from-[#FFF8EB] via-[#FFFDF8] to-[#FFF2E8] p-4 shadow-xs sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B8251E] text-[#FDE7B2]">
                  <Compass className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-black text-[#231A16] sm:text-base">
                    {distanceSummary.totalKm > 0 ? (
                      <>
                        全家人跨越{' '}
                        <span className="text-[#B8251E]">
                          {distanceSummary.totalKm.toLocaleString()} 公里
                        </span>
                        ，此刻心在一起！
                      </>
                    ) : (
                      '各地家人陆续打卡中，一起点亮今年的归乡里程'
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-[#7D665B]">
                    {distanceSummary.farthest
                      ? `最远的一份思念来自 ${distanceSummary.farthest.city}（距${hometown}约 ${distanceSummary.farthest.distanceKm.toLocaleString()} km）`
                      : `已汇总 ${cities.length} 座城市的新春问候`}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setHometownPickerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#E4D0BA] bg-white px-3 py-1.5 text-xs font-bold text-[#5B473C] transition hover:border-[#B8251E]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#B8251E]" />
                <span>老家坐标：</span>
                <strong className="text-[#B8251E]">{hometown}</strong>
                <span className="text-[10px] text-[#9B8578]">切换 ▾</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {distanceSummary.entries.map((entry) => (
                <span
                  key={entry.city}
                  className="inline-flex items-center gap-1 rounded-full border border-[#EAD9C8] bg-white px-3 py-1 text-xs font-semibold text-[#4A3830]"
                >
                  <span className="font-bold text-[#231A16]">{entry.city}</span>
                  <span className="text-[#8C7062]">({entry.count}人)</span>
                  <span className="font-bold text-[#B8251E]">
                    {entry.isHome
                      ? '· 守望老家'
                      : entry.distanceKm !== null
                      ? `· ${entry.distanceKm.toLocaleString()} km`
                      : '· 遥寄祝福'}
                  </span>
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Category Filter Tabs */}
        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterCat('all')}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
              filterCat === 'all'
                ? 'border-[#B8251E] bg-[#B8251E] text-white'
                : 'border-[#E5D3C0] bg-white text-[#5B473C]'
            }`}
          >
            全部 ({photos.length})
          </button>
          {(Object.keys(CATEGORY_META) as PhotoCategory[]).map((key) => {
            const m = CATEGORY_META[key];
            const cnt = photos.filter((p) => p.category === key).length;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilterCat(key)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  filterCat === key
                    ? 'border-[#B8251E] bg-[#B8251E] text-white'
                    : 'border-[#E5D3C0] bg-white text-[#5B473C]'
                }`}
              >
                {m.emoji} {m.label} ({cnt})
              </button>
            );
          })}
        </div>

        {/* Empty State */}
        {filteredPhotos.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-3xl border-2 border-dashed border-[#DFB99B] bg-gradient-to-b from-[#FFFDF9] to-[#FFF5E8] p-8 text-center shadow-xs sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FEECEB] text-3xl">
              🏮
            </div>
            <h3 className="mt-4 text-xl font-black text-[#231A16]">
              {photos.length === 0 ? '团圆照片墙虚位以待，快来点亮第一张！' : '这一类还没有家人上传照片'}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6B5549]">
              {photos.length === 0
                ? '你可以先拍一张自己的照片暖暖场，再把带二维码的邀请海报发进家族微信群，等各地家人传齐了就能一键生成同框全家福。'
                : '点下面按钮拍一张，或者切回「全部」看看其他家人的新春瞬间。'}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#B8251E] px-6 py-3.5 text-sm font-black text-white shadow-md"
              >
                <Camera className="h-4 w-4" />
                我来拍全家的第一张
              </button>
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#E7BC66] bg-[#FFF8E7] px-6 py-3.5 text-sm font-black text-[#8A500E]"
              >
                <QrCode className="h-4 w-4" />
                先发扫码海报叫家人
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPhotos.map((photo, idx) => {
              const cat = CATEGORY_META[photo.category] || CATEGORY_META.portrait;
              return (
                <article
                  key={photo.id}
                  className="polaroid-shadow group relative flex flex-col overflow-hidden rounded-2xl border border-[#EFE2D4] bg-white p-3 transition hover:-translate-y-1"
                >
                  {manageMode && (
                    <button
                      type="button"
                      onClick={() => handleDelete(photo)}
                      className="absolute right-5 top-5 z-10 rounded-full bg-[#B8251E] p-2 text-white shadow-md"
                      title="删除这张照片"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setLightboxIndex(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setLightboxIndex(idx);
                    }}
                    className="relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-xl bg-[#F4ECE2]"
                  >
                    <img
                      src={photo.imageUrl}
                      alt={`${photo.memberName} 的新春照片`}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-[#231A16]/75 px-2.5 py-0.5 text-[11px] font-bold text-[#FFF7E8] backdrop-blur-xs">
                      {cat.emoji} {cat.label}
                    </span>
                    {photo.isSample && (
                      <span className="absolute bottom-2 right-2 rounded-md bg-[#F5CE78] px-2 py-0.5 text-[10px] font-black text-[#6B130F]">
                        示例数据
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-1 flex-col px-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-black text-[#231A16]">{photo.memberName}</h3>
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-[#B8251E]">
                        <MapPin className="h-3 w-3" />
                        {photo.city}
                      </span>
                    </div>
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#5B473C]">
                      “{photo.blessing}”
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Fixed Bottom Action Bar for Mobile / WeChat Single-Hand Use */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EAD9C8] bg-[#FDF8F2]/95 px-4 pt-3 pb-safe backdrop-blur-md sm:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#B8251E] py-3.5 text-sm font-black text-[#FFF7E8] shadow-md active:scale-[0.98]"
          >
            <Camera className="h-4 w-4" />
            拍照上传
          </button>
          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            disabled={photos.length === 0}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border-2 border-[#B8251E] bg-[#FFF4E0] py-3.5 text-sm font-black text-[#9F1D18] active:scale-[0.98] disabled:opacity-40"
          >
            <Sparkles className="h-4 w-4" />
            生成全家福 ({photos.length})
          </button>
        </div>
      </div>

      {/* Swipeable & Navigable Photo Lightbox */}
      {lightboxPhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5"
          onClick={() => setLightboxIndex(null)}
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartXRef.current === null || filteredPhotos.length <= 1) return;
            const dx = e.changedTouches[0].clientX - touchStartXRef.current;
            touchStartXRef.current = null;
            if (Math.abs(dx) > 45) {
              setLightboxIndex((i) =>
                i === null
                  ? null
                  : dx > 0
                  ? (i - 1 + filteredPhotos.length) % filteredPhotos.length
                  : (i + 1) % filteredPhotos.length
              );
            }
          }}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-lg overflow-hidden rounded-3xl bg-[#FDF8F2] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute left-3 top-3 z-10 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white">
              {lightboxIndex + 1} / {filteredPhotos.length}
            </div>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative bg-[#231A16]">
              <img
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.memberName}
                className="max-h-[62vh] w-full object-contain"
              />
              {filteredPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + filteredPhotos.length) % filteredPhotos.length
                      )
                    }
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white hover:bg-black/75"
                    aria-label="上一张"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex + 1) % filteredPhotos.length)
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white hover:bg-black/75"
                    aria-label="下一张"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between">
                <strong className="text-xl font-black">{lightboxPhoto.memberName}</strong>
                <span className="rounded-full bg-[#FEECEB] px-3 py-1 text-xs font-bold text-[#B8251E]">
                  📍 {lightboxPhoto.city}
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[#4A3830]">
                “{lightboxPhoto.blessing}”
              </p>
              {filteredPhotos.length > 1 && (
                <p className="mt-2 text-[11px] text-[#8C7062]">左右滑动或点箭头可翻看其他家人照片</p>
              )}
            </div>
          </div>
        </div>
      )}

      <CelebrationBurst trigger={celebrateTick} />

      {/* Modals */}
      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSubmit={handleUpload}
      />

      <PortraitStudioModal
        open={studioOpen}
        familyTitle={familyTitle}
        photos={photos}
        distanceNote={distanceNote}
        onPostToWall={handlePostPortraitToWall}
        onClose={() => setStudioOpen(false)}
      />

      <InvitePosterModal
        open={inviteOpen}
        familyTitle={familyTitle}
        passcode={passcode}
        photoCount={photos.length}
        cities={cities}
        onClose={() => setInviteOpen(false)}
      />

      <HometownPickerModal
        open={hometownPickerOpen}
        currentHometown={hometown}
        onSelect={(city) => {
          setHometown(city);
          showToast(`📍 老家坐标已切换为「${city}」`);
        }}
        onClose={() => setHometownPickerOpen(false)}
      />

      <TvSlideshowModal
        open={tvOpen}
        familyTitle={familyTitle}
        photos={photos}
        onClose={() => setTvOpen(false)}
      />
    </div>
  );
}
