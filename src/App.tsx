import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera,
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
import { HOMETOWN_PRESETS, summarizeFamilyDistances } from './utils/cityDistance';
import { PasscodeGate } from './components/PasscodeGate';
import { UploadModal } from './components/UploadModal';
import { PortraitStudioModal } from './components/PortraitStudioModal';
import { TvSlideshowModal } from './components/TvSlideshowModal';
import { InvitePosterModal } from './components/InvitePosterModal';

const SESSION_CODE_KEY = 'family-reunion-passcode-v1';
const HOMETOWN_STORAGE_KEY = 'family-reunion-hometown-v1';

export default function App() {
  const [familyTitle, setFamilyTitle] = useState('2027 我们的家 · 云团圆');
  const [storageMode, setStorageMode] = useState<'supabase' | 'local'>('local');
  const [passcode, setPasscode] = useState<string>(() => sessionStorage.getItem(SESSION_CODE_KEY) || '');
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
  const [lightboxPhoto, setLightboxPhoto] = useState<FamilyPhoto | null>(null);

  const [hometown, setHometown] = useState<string>(
    () => localStorage.getItem(HOMETOWN_STORAGE_KEY) || '成都'
  );
  const [manageMode, setManageMode] = useState(false);
  const [adminInput, setAdminInput] = useState('');
  const [toast, setToast] = useState('');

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

  const refreshPhotos = useCallback(async (code: string) => {
    setLoadingPhotos(true);
    try {
      const list = await listFamilyPhotos(code);
      setPhotos(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '加载照片失败');
    } finally {
      setLoadingPhotos(false);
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
          setUnlocked(true);
          setIsAdmin(res.isAdmin);
          if (res.isAdmin) setAdminInput(passcode);
          await refreshPhotos(passcode);
        } else {
          sessionStorage.removeItem(SESSION_CODE_KEY);
          setPasscode('');
        }
      }
      setBooting(false);
    }
    init();
  }, [passcode, refreshPhotos]);

  const handleVerify = async (code: string): Promise<boolean> => {
    const res = await verifyPasscode(code);
    if (!res.ok) return false;
    sessionStorage.setItem(SESSION_CODE_KEY, code);
    setPasscode(code);
    setUnlocked(true);
    setIsAdmin(res.isAdmin);
    if (res.isAdmin) setAdminInput(code);
    await refreshPhotos(code);
    return true;
  };

  const handleUpload = async (input: UploadPhotoInput) => {
    const saved = await uploadFamilyPhoto(passcode, input);
    setPhotos((prev) => [saved, ...prev]);
    showToast(`🎉 ${saved.memberName}（${saved.city}）已成功贴上团圆墙！`);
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

              <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4D0BA] bg-white px-3 py-1.5 text-xs font-bold text-[#5B473C]">
                <span>老家坐标：</span>
                <select
                  value={hometown}
                  onChange={(e) => setHometown(e.target.value)}
                  className="bg-transparent font-black text-[#B8251E] outline-none"
                >
                  {HOMETOWN_PRESETS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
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
          <div className="rounded-3xl border-2 border-dashed border-[#DFCBB7] bg-white/80 p-10 text-center">
            <p className="text-base font-bold text-[#5B473C]">这一类还没有家人上传照片</p>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-[#B8251E] px-5 py-3 text-sm font-black text-white"
            >
              <Camera className="h-4 w-4" />
              我来发第一张
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPhotos.map((photo) => {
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
                    onClick={() => setLightboxPhoto(photo)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setLightboxPhoto(photo);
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

      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-lg overflow-hidden rounded-3xl bg-[#FDF8F2] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxPhoto.imageUrl}
              alt={lightboxPhoto.memberName}
              className="max-h-[64vh] w-full bg-[#231A16] object-contain"
            />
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
            </div>
          </div>
        </div>
      )}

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

      <TvSlideshowModal
        open={tvOpen}
        familyTitle={familyTitle}
        photos={photos}
        onClose={() => setTvOpen(false)}
      />
    </div>
  );
}
