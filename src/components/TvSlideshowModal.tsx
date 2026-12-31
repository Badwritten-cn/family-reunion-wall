import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin, Pause, Play, X } from 'lucide-react';
import type { FamilyPhoto } from '../types/family';

interface TvSlideshowModalProps {
  open: boolean;
  familyTitle: string;
  photos: FamilyPhoto[];
  onClose: () => void;
}

export function TvSlideshowModal({ open, familyTitle, photos, onClose }: TvSlideshowModalProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!open || !playing || photos.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % photos.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [open, playing, photos.length]);

  useEffect(() => {
    if (index >= photos.length) setIndex(0);
  }, [photos.length, index]);

  if (!open || photos.length === 0) return null;

  const current = photos[index] || photos[0];

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-br from-[#2B0B09] via-[#591310] to-[#1D0706] text-[#FFF7E8]">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F2CE7A] bg-[#9F1D18] text-lg font-black text-[#F8DB90]">
            福
          </span>
          <div>
            <div className="text-base font-black tracking-wide sm:text-xl">{familyTitle}</div>
            <div className="text-xs text-[#F2CE7A]/80">
              客厅大屏展播模式 · 第 {index + 1} / {photos.length} 位家人
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{playing ? '暂停轮播' : '继续轮播'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/25 bg-white/10 p-2 hover:bg-white/20"
            aria-label="退出展播"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Stage */}
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-8 lg:flex-row lg:gap-12 lg:px-14">
        <div className="relative max-h-[58vh] w-full max-w-xl overflow-hidden rounded-3xl border-4 border-[#F2CE7A]/70 bg-[#1B0807] shadow-2xl lg:max-h-[72vh]">
          <img
            src={current.imageUrl}
            alt={current.memberName}
            className="h-full max-h-[58vh] w-full object-contain lg:max-h-[72vh]"
          />
        </div>

        <div className="max-w-lg text-center lg:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F2CE7A]/50 bg-[#9F1D18]/80 px-4 py-1.5 text-sm font-bold text-[#FDE8B7]">
            <MapPin className="h-4 w-4" />
            <span>来自 {current.city}</span>
          </div>
          <h2 className="mt-4 text-4xl font-black tracking-wide text-[#FFF7E8] sm:text-5xl">
            {current.memberName}
          </h2>
          <p className="mt-5 text-xl leading-relaxed text-[#FDEBC8] sm:text-2xl">
            “{current.blessing}”
          </p>

          <div className="mt-8 flex items-center justify-center gap-3 lg:justify-start">
            <button
              type="button"
              onClick={() => setIndex((i) => (i - 1 + photos.length) % photos.length)}
              className="rounded-full border border-white/25 bg-white/10 p-3 hover:bg-white/20"
              aria-label="上一张"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % photos.length)}
              className="rounded-full border border-white/25 bg-white/10 p-3 hover:bg-white/20"
              aria-label="下一张"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
