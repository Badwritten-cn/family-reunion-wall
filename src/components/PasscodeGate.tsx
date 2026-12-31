import { useState } from 'react';
import { KeyRound, Lock, Sparkles } from 'lucide-react';

interface PasscodeGateProps {
  familyTitle: string;
  mode: 'supabase' | 'local';
  onVerify: (passcode: string) => Promise<boolean>;
}

export function PasscodeGate({ familyTitle, mode, onVerify }: PasscodeGateProps) {
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('请输入家族暗号');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const ok = await onVerify(code.trim());
      if (!ok) setError('暗号不对哦，可以问一下发链接的家人');
    } catch {
      setError('网络有点慢，请再试一次');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#9F1D18] via-[#B8251E] to-[#7D1410] p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#E7BC66]/60 bg-[#FDF8F2] shadow-2xl">
        {/* Red Envelope Top */}
        <div className="relative bg-gradient-to-b from-[#B8251E] to-[#981B16] px-6 pb-8 pt-9 text-center text-[#FFF6E5]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#F2CE7A] bg-[#861511] text-3xl font-black text-[#F8DB90] shadow-lg">
            福
          </div>
          <h1 className="mt-4 text-2xl font-black tracking-wide">{familyTitle}</h1>
          <p className="mt-1.5 text-sm text-[#FCE5C2]">
            天南地北，一家人在这里拍一张团圆全家福
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8">
          <label className="block text-sm font-bold text-[#3D2B24]">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-[#B8251E]" />
              请输入家族私密暗号
            </span>
          </label>
          <p className="mt-1 text-xs text-[#7D665B]">
            为保护家人照片隐私，仅持有暗号的亲友可以查看和上传。
          </p>

          <div className="relative mt-4">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#A88D80]" />
            <input
              type="text"
              inputMode="text"
              autoComplete="off"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="输入家族暗号（如 2027）"
              className="w-full rounded-2xl border-2 border-[#E4D3C3] bg-white py-3.5 pl-11 pr-4 text-lg font-bold tracking-widest text-[#231A16] outline-none transition focus:border-[#B8251E]"
            />
          </div>

          {error && (
            <p className="mt-2.5 rounded-xl bg-[#FEECEB] px-3 py-2 text-xs font-semibold text-[#B8251E]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#B8251E] py-3.5 text-base font-black text-[#FFF7E8] shadow-md transition active:scale-[0.98] disabled:opacity-60"
          >
            <Sparkles className="h-5 w-5" />
            {submitting ? '正在开门...' : '推门进入团圆照片墙'}
          </button>

          {mode === 'local' && (
            <div className="mt-5 rounded-xl border border-[#E7BC66]/60 bg-[#FFF8E7] px-3.5 py-2.5 text-center text-xs text-[#7A5616]">
              本地体验默认暗号：<strong className="font-mono text-sm">2027</strong>（发起人管理口令：<strong className="font-mono">202788</strong>）
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
