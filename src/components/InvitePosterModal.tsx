import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Eye, EyeOff, QrCode, X } from 'lucide-react';
import { isMobileDevice, isWeChatBrowser } from '../utils/imageProcess';

interface InvitePosterModalProps {
  open: boolean;
  familyTitle: string;
  passcode: string;
  photoCount: number;
  cities: string[];
  onClose: () => void;
}

export function InvitePosterModal({
  open,
  familyTitle,
  passcode,
  photoCount,
  cities,
  onClose,
}: InvitePosterModalProps) {
  const [showPasscode, setShowPasscode] = useState(true);
  const [customNote, setCustomNote] = useState('微信扫码 → 拍一张照片 → 全家一起生成同框全家福');
  const [posterUrl, setPosterUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const baseUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const shareUrl = showPasscode && passcode ? `${baseUrl}?code=${encodeURIComponent(passcode)}` : baseUrl;

  useEffect(() => {
    if (!open || !shareUrl) return;
    let cancelled = false;

    async function renderInvitePoster() {
      const W = 1080;
      const H = 1520;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d')!;

      // Festive red gradient background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#B5221B');
      bg.addColorStop(0.55, '#921813');
      bg.addColorStop(1, '#5D0E0B');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Double gold frame
      ctx.strokeStyle = '#F2CE7A';
      ctx.lineWidth = 6;
      ctx.strokeRect(36, 36, W - 72, H - 72);
      ctx.strokeStyle = 'rgba(242, 206, 122, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(52, 52, W - 104, H - 104);

      // Top 福 seal
      ctx.fillStyle = '#7A130F';
      ctx.strokeStyle = '#F2CE7A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(W / 2, 162, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FDE7B2';
      ctx.textAlign = 'center';
      ctx.font = '900 66px serif';
      ctx.fillText('福', W / 2, 185);

      // Title
      ctx.fillStyle = '#FFF7E8';
      ctx.font = '900 62px -apple-system, "PingFang SC", serif';
      ctx.fillText(familyTitle, W / 2, 316);

      ctx.fillStyle = '#FDE7B2';
      ctx.font = '600 30px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(customNote.slice(0, 30), W / 2, 378);

      // Inner Cream Card holding QR Code
      const cardX = 110;
      const cardY = 435;
      const cardW = W - 220;
      const cardH = 820;
      ctx.save();
      ctx.shadowColor = 'rgba(30, 8, 6, 0.38)';
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = '#FDF8F2';
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 36);
      ctx.fill();
      ctx.restore();

      // Generate real QR canvas
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, shareUrl, {
        width: 440,
        margin: 2,
        color: { dark: '#231A16', light: '#FFFFFF' },
      });

      const qrSize = 440;
      const qrX = (W - qrSize) / 2;
      const qrY = cardY + 64;
      ctx.strokeStyle = '#E7BC66';
      ctx.lineWidth = 5;
      ctx.strokeRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
      ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

      // Passcode pill
      const pillY = qrY + qrSize + 72;
      ctx.fillStyle = '#FFF1E8';
      ctx.strokeStyle = '#D96452';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cardX + 90, pillY - 46, cardW - 180, 92, 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#9F1D18';
      ctx.font = '800 34px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(
        showPasscode ? `✨ 扫码免输暗号直达（暗号：${passcode}）` : '🔑 家族进门暗号：请见微信群内通知',
        W / 2,
        pillY + 12
      );

      // 3-step easy elder guide
      ctx.fillStyle = '#5C4539';
      ctx.font = '700 28px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(
        showPasscode
          ? '① 微信长按识别直接进墙   ② 拍一张照片   ③ 合成全家福'
          : '① 微信长按识别二维码   ② 输入暗号传照片   ③ 合成全家福',
        W / 2,
        pillY + 114
      );

      ctx.fillStyle = '#8C7062';
      ctx.font = '500 24px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText('零注册 · 零下载 · 手机拍完直接入画', W / 2, pillY + 162);

      // Bottom footer stats
      ctx.fillStyle = '#FDE7B2';
      ctx.font = '700 28px -apple-system, "PingFang SC", sans-serif';
      const cityLine = cities.length > 0 ? `已有 ${cities.join(' · ')} 等地 ${photoCount} 位家人打卡` : '快来贴上咱们家的第一张新春照片';
      ctx.fillText(cityLine, W / 2, 1360);

      ctx.fillStyle = 'rgba(253, 231, 178, 0.72)';
      ctx.font = '500 22px ui-monospace, monospace';
      ctx.fillText(shareUrl.slice(0, 56), W / 2, 1418);

      if (!cancelled) setPosterUrl(canvas.toDataURL('image/png'));
    }

    renderInvitePoster();
    return () => {
      cancelled = true;
    };
  }, [open, shareUrl, familyTitle, passcode, showPasscode, customNote, photoCount, cities]);

  if (!open) return null;

  const wechatOrMobile = isWeChatBrowser() || isMobileDevice();

  const handleCopyText = async () => {
    const codePart = showPasscode ? `家族暗号「${passcode}」` : '家族暗号';
    const text = `🏮【${familyTitle}】大家快来云合拍全家福啦！\n点开链接输入${codePart}，随手拍一张或选一张照片上传，最后一键生成我们全家的团圆全家福：\n${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleDownloadPoster = () => {
    if (!posterUrl) return;
    const a = document.createElement('a');
    a.href = posterUrl;
    a.download = `${familyTitle}-微信邀请海报.png`;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231A16]/75 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-[#FDF8F2] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EAD9C8] bg-[#B8251E] px-5 py-3.5 text-[#FFF7E8]">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-[#F6D380]" />
            <h2 className="text-base font-black">微信家族群扫码邀请海报</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* Preview Poster */}
          <div className="flex justify-center rounded-2xl bg-[#2A1411] p-3">
            {posterUrl ? (
              <img
                src={posterUrl}
                alt="家族微信邀请海报"
                className="max-h-[48vh] rounded-xl shadow-xl"
              />
            ) : (
              <div className="py-20 text-sm text-[#FDE7B2]">正在绘制二维码邀请海报...</div>
            )}
          </div>

          {/* Options */}
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-[#EAD9C8] bg-white px-3.5 py-2.5">
              <div>
                <span className="text-xs font-bold text-[#3D2B24]">扫码免输暗号直达（推荐给长辈）</span>
                <p className="text-[11px] text-[#7D665B]">
                  {showPasscode ? `二维码已内置暗号 ${passcode}，长辈一扫即进` : '已隐藏暗号，扫码后需手动输入暗号'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPasscode((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  showPasscode ? 'bg-[#B8251E] text-white' : 'bg-[#EFE5DA] text-[#5B473C]'
                }`}
              >
                {showPasscode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {showPasscode ? '免输直达' : '需输暗号'}
              </button>
            </div>

            <input
              type="text"
              maxLength={32}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="自定义海报邀请语..."
              className="w-full rounded-xl border border-[#EAD9C8] bg-white px-3.5 py-2 text-xs font-semibold outline-none focus:border-[#B8251E]"
            />

            {wechatOrMobile && (
              <div className="rounded-xl border border-[#E7BC66] bg-[#FFF8E7] px-3 py-2 text-center text-xs font-bold text-[#8A5610]">
                📱 手机端直接【长按上方海报】即可保存或发给微信家族群！
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-2.5 border-t border-[#EAD9C8] bg-white px-4 py-3 pb-safe">
          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#EAD9C8] bg-[#FDF8F2] py-3 text-xs font-black text-[#4A3830] sm:text-sm"
          >
            {copied ? <Check className="h-4 w-4 text-green-700" /> : <Copy className="h-4 w-4" />}
            {copied ? '文案已复制' : '复制邀请文案'}
          </button>
          <button
            type="button"
            onClick={handleDownloadPoster}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#B8251E] py-3 text-xs font-black text-white sm:text-sm"
          >
            <Download className="h-4 w-4" />
            保存二维码海报
          </button>
        </div>
      </div>
    </div>
  );
}
