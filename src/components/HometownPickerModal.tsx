import { useMemo, useState } from 'react';
import { Check, MapPin, Search, X } from 'lucide-react';
import { ALL_KNOWN_CITIES, REGION_CITY_GROUPS } from '../utils/cityDistance';

interface HometownPickerModalProps {
  open: boolean;
  currentHometown: string;
  onSelect: (city: string) => void;
  onClose: () => void;
}

export function HometownPickerModal({
  open,
  currentHometown,
  onSelect,
  onClose,
}: HometownPickerModalProps) {
  const [query, setQuery] = useState('');

  const matchedCities = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return ALL_KNOWN_CITIES.filter((c) => c.includes(q)).slice(0, 24);
  }, [query]);

  if (!open) return null;

  const trimmed = query.trim();

  const choose = (city: string) => {
    const clean = city.trim();
    if (!clean) return;
    onSelect(clean);
    setQuery('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#231A16]/70 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-[#FDF8F2] shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-[#EAD9C8] bg-[#B8251E] px-5 py-3.5 text-[#FFF7E8]">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#F6D380]" />
            <h2 className="text-base font-black">选择或输入老家坐标（支持 180+ 城市与自定义地名）</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#EAD9C8] bg-white p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B8578]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && trimmed) {
                  e.preventDefault();
                  choose(trimmed);
                }
              }}
              placeholder="搜索全国城市（如：扬州、洛阳、赣州、桂林、大连…）或直接输入老家地名"
              className="w-full rounded-xl border-2 border-[#EAD9C8] bg-[#FDF8F2] py-2.5 pl-10 pr-4 text-sm font-semibold outline-none focus:border-[#B8251E] focus:bg-white"
            />
          </div>

          {trimmed && (
            <button
              type="button"
              onClick={() => choose(trimmed)}
              className="mt-2.5 flex w-full items-center justify-between rounded-xl border border-[#E7BC66] bg-[#FFF8E7] px-3.5 py-2.5 text-xs font-black text-[#8A500E]"
            >
              <span>直接使用「{trimmed}」作为老家坐标</span>
              <Check className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 pb-safe">
          {trimmed ? (
            <div>
              <div className="mb-2 text-xs font-bold text-[#7D665B]">
                匹配到的内置坐标城市（{matchedCities.length}）
              </div>
              {matchedCities.length === 0 ? (
                <p className="text-xs text-[#8C7062]">
                  没在内置列表里也没关系，点上方黄色按钮即可直接用「{trimmed}」作为老家名。
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {matchedCities.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => choose(c)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                        c === currentHometown
                          ? 'border-[#B8251E] bg-[#B8251E] text-white'
                          : 'border-[#E5D3C0] bg-white text-[#3D2B24] hover:border-[#B8251E]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            REGION_CITY_GROUPS.map((grp) => (
              <div key={grp.region}>
                <div className="mb-2 text-xs font-black text-[#8A500E]">{grp.region}</div>
                <div className="flex flex-wrap gap-1.5">
                  {grp.cities.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => choose(c)}
                      className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                        c === currentHometown
                          ? 'border-[#B8251E] bg-[#B8251E] text-white'
                          : 'border-[#E5D3C0] bg-white text-[#3D2B24] hover:border-[#B8251E] hover:bg-[#FFF0EE]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
