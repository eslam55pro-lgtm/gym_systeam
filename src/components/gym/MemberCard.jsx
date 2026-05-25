import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, MessageCircle, QrCode, Download, Calendar } from 'lucide-react';
import { SUBSCRIPTION_TYPES, getSettings, getAttendance } from '@/lib/gymStorage';
import AttendanceHistoryModal from '@/components/gym/AttendanceHistoryModal';

export default function MemberCard({ open, onOpenChange, member, onUpdate }) {
  const qrCanvasRef = useRef(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [attendanceOpen, setAttendanceOpen] = useState(false);
  const [sessionsUsed, setSessionsUsed] = useState(0);

  useEffect(() => {
    if (open && member) {
      const records = getAttendance().filter(a => a.memberId === member.id);
      setSessionsUsed(records.length);
    }
  }, [open, member]);

  useEffect(() => {
    if (!open || !member) return;
    // Build full card image on canvas
    buildCardCanvas();
  }, [open, member]);

  if (!member) return null;

  const settings = getSettings();
  const subType = SUBSCRIPTION_TYPES.find(s => s.value === member.subscriptionType);
  const isActive = member.endDate && new Date(member.endDate) >= new Date();

  const getQrUrl = (size = 200) =>
    `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(member.id)}&bgcolor=ffffff&color=000000&format=png`;

  const buildCardCanvas = () => {
    // We draw: gym name + member name + QR on a canvas, then export as PNG
    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 700;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#0f0f1e';
    ctx.fillRect(0, 0, 500, 700);

    // Purple border
    ctx.strokeStyle = 'rgba(139,92,246,0.6)';
    ctx.lineWidth = 3;
    ctx.roundRect?.(10, 10, 480, 680, 20);
    ctx.stroke();

    // Gym name
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🏋️ ${settings.gymName || 'PowerFit Gym'}`, 250, 60);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '14px sans-serif';
    ctx.fillText('بطاقة عضوية رسمية', 250, 90);

    // Member name
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(member.name, 250, 160);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px sans-serif';
    ctx.fillText(`ID: ${member.id}`, 250, 185);

    // Info lines
    const gymName = settings.gymName || 'PowerFit Gym';
    const lines = [
      [`📞 الهاتف:`, member.phone || '-'],
      [`📋 الاشتراك:`, subType?.label || '-'],
      [`📅 البداية:`, member.startDate || '-'],
      [`📅 الانتهاء:`, member.endDate || '-'],
    ];
    ctx.textAlign = 'right';
    lines.forEach(([label, value], i) => {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '14px sans-serif';
      ctx.fillText(label, 350, 230 + i * 32);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(value, 150, 230 + i * 32);
    });

    // Status badge
    ctx.textAlign = 'center';
    ctx.fillStyle = isActive ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)';
    ctx.beginPath();
    ctx.roundRect?.(150, 375, 200, 35, 10);
    ctx.fill();
    ctx.fillStyle = isActive ? '#34d399' : '#f87171';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(isActive ? '✓ اشتراك نشط' : '✗ اشتراك منتهي', 250, 398);

    // Load QR image and draw it
    const qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.src = getQrUrl(200);
    qrImg.onload = () => {
      // White bg for QR
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect?.(175, 430, 150, 150, 10);
      ctx.fill();
      ctx.drawImage(qrImg, 180, 435, 140, 140);

      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.fillText('امسح الكود لتسجيل الحضور', 250, 600);

      setQrDataUrl(canvas.toDataURL('image/png'));
    };
    qrImg.onerror = () => {
      setQrDataUrl(canvas.toDataURL('image/png'));
    };
  };

  const handlePrint = () => {
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(member.id)}&bgcolor=1a0a2e&color=a78bfa&format=png`;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl">
      <head>
        <meta charset="UTF-8">
        <title>بطاقة عضوية - ${member.name}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
          body { font-family: 'Cairo', sans-serif; background: #0a0a1a; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; }
          .card { width: 420px; background: linear-gradient(135deg, #1a0a2e, #0a1a2e); border-radius: 20px; padding: 30px; color: white; border: 2px solid rgba(139,92,246,0.4); box-shadow: 0 0 40px rgba(139,92,246,0.3); }
          .header { text-align: center; margin-bottom: 20px; }
          .gym-name { font-size: 22px; font-weight: 700; background: linear-gradient(to left, #a78bfa, #60a5fa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
          .photo { width: 80px; height: 80px; border-radius: 50%; border: 3px solid #8b5cf6; margin: 10px auto; object-fit: cover; display: block; }
          .name { font-size: 18px; font-weight: 700; text-align: center; margin: 5px 0; }
          .member-id { font-size: 11px; color: #9ca3af; text-align: center; }
          .info { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 12px; margin-top: 15px; }
          .info-label { color: #9ca3af; margin-bottom: 2px; }
          .info-value { font-weight: 600; }
          .status { text-align: center; padding: 8px; border-radius: 10px; margin-top: 15px; font-weight: 700; font-size: 13px; }
          .active { background: rgba(16,185,129,0.2); color: #34d399; }
          .expired { background: rgba(239,68,68,0.2); color: #f87171; }
          .qr-section { text-align: center; margin-top: 20px; padding-top: 15px; border-top: 1px solid rgba(139,92,246,0.2); }
          .qr-section p { font-size: 10px; color: #9ca3af; margin-top: 8px; }
          @media print { body { background: white; } .card { box-shadow: 0 0 10px rgba(0,0,0,0.2); } }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <div class="gym-name">🏋️ ${settings.gymName || 'PowerFit Gym'}</div>
            <p style="font-size: 10px; color: #9ca3af; margin: 0;">بطاقة عضوية رسمية</p>
          </div>
          ${member.photo ? `<img src="${member.photo}" class="photo" />` : '<div class="photo" style="background:#1f2937;display:flex;align-items:center;justify-content:center;font-size:30px;border-radius:50%;">👤</div>'}
          <div class="name">${member.name}</div>
          <div class="member-id">ID: ${member.id}</div>
          <div class="info">
            <div><div class="info-label">الهاتف</div><div class="info-value">${member.phone || '-'}</div></div>
            <div><div class="info-label">الاشتراك</div><div class="info-value">${subType?.label || '-'}</div></div>
            <div><div class="info-label">البداية</div><div class="info-value">${member.startDate || '-'}</div></div>
            <div><div class="info-label">النهاية</div><div class="info-value">${member.endDate || '-'}</div></div>
          </div>
          <div class="status ${isActive ? 'active' : 'expired'}">${isActive ? '✓ اشتراك نشط' : '✗ اشتراك منتهي'}</div>
          <div class="qr-section">
            <img src="${qrUrl}" width="120" height="120" />
            <p>امسح الكود لتسجيل الحضور</p>
          </div>
        </div>
        <script>
          document.querySelector('img.photo') && (document.querySelector('img.photo').onerror = function(){ this.style.display='none'; });
          setTimeout(() => window.print(), 1200);
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleWhatsApp = () => {
    // Open share window — user downloads card image then sends on WhatsApp
    setShareOpen(true);
  };

  const openWhatsAppDirect = () => {
    const phone = member.phone?.replace(/\D/g, '');
    if (!phone) return;
    const gymName = settings.gymName || 'PowerFit Gym';
    const msg = `🏋️ *${gymName}* - بطاقة عضويتك\n\n👤 *الاسم:* ${member.name}\n🆔 *رقم العضوية:* ${member.id}\n📋 *الاشتراك:* ${subType?.label || '-'}\n📅 *الانتهاء:* ${member.endDate || '-'}\n${isActive ? '✅ الحالة: نشط' : '❌ الحالة: منتهي'}\n\nشكراً لانضمامك إلينا! 💪`;
    const waPhone = phone.startsWith('0') ? '2' + phone : phone;
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleDownloadCard = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${member.name}-membership-card.png`;
    a.click();
  };

  const qrUrl = getQrUrl();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong border-purple-500/20 max-w-sm">
        <DialogHeader>
          <DialogTitle className="neon-text text-center">بطاقة العضوية</DialogTitle>
        </DialogHeader>

        <div className="bg-gradient-to-br from-purple-900/40 to-blue-900/40 rounded-2xl p-5 border border-purple-500/20 neon-glow">
          {/* Header */}
          <div className="text-center mb-4">
            <h3 className="font-bold bg-gradient-to-l from-purple-400 to-blue-400 bg-clip-text text-transparent">
              🏋️ {settings.gymName || 'PowerFit Gym'}
            </h3>
            <p className="text-[10px] text-muted-foreground">بطاقة عضوية رسمية</p>
          </div>

          {/* Photo & Name */}
          <div className="flex flex-col items-center mb-4">
            <div className="w-20 h-20 rounded-full border-2 border-purple-500 overflow-hidden bg-muted/50 mb-2">
              {member.photo
                ? <img src={member.photo} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-3xl">👤</div>}
            </div>
            <h4 className="text-lg font-bold">{member.name}</h4>
            <p className="text-xs text-muted-foreground">ID: {member.id}</p>
          </div>

          {/* Info */}
          <div className="grid grid-cols-2 gap-3 text-sm mb-4">
            <div>
              <p className="text-xs text-muted-foreground">الهاتف</p>
              <p className="font-medium">{member.phone || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">الاشتراك</p>
              <p className="font-medium text-xs">{subType?.label || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">البداية</p>
              <p className="font-medium">{member.startDate || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">النهاية</p>
              <p className="font-medium">{member.endDate || '-'}</p>
            </div>
          </div>

          {/* Status */}
          <div className={`text-center py-2 rounded-xl mb-4 font-bold text-sm ${isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            {isActive ? '✓ اشتراك نشط' : '✗ اشتراك منتهي'}
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center border-t border-purple-500/20 pt-4">
            <QrCode className="w-4 h-4 text-purple-400 mb-2" />
            <img
              src={qrUrl}
              alt="QR Code"
              className="w-28 h-28 rounded-xl"
              style={{ imageRendering: 'pixelated' }}
            />
            <p className="text-[10px] text-muted-foreground mt-1">امسح الكود لتسجيل الحضور</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 flex-wrap">
          <Button onClick={handlePrint} className="flex-1 bg-gradient-to-l from-purple-600 to-blue-600 rounded-xl">
            <Printer className="w-4 h-4 ml-1" /> طباعة
          </Button>
          {member.phone && (
            <Button onClick={handleWhatsApp} className="flex-1 bg-green-600 hover:bg-green-500 rounded-xl">
              <MessageCircle className="w-4 h-4 ml-1" /> واتساب
            </Button>
          )}
        </div>
        <Button
          onClick={() => setAttendanceOpen(true)}
          variant="outline"
          className="w-full border-purple-500/30 hover:bg-purple-500/10 rounded-xl"
        >
          <Calendar className="w-4 h-4 ml-2 text-purple-400" />
          سجل التمرينات ({sessionsUsed} تمرينة)
        </Button>
      </DialogContent>

      <AttendanceHistoryModal
        open={attendanceOpen}
        onOpenChange={setAttendanceOpen}
        member={member}
        onUpdate={() => {
          const records = getAttendance().filter(a => a.memberId === member.id);
          setSessionsUsed(records.length);
          onUpdate?.();
        }}
      />

      {/* Share Dialog */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="glass-strong border-green-500/20 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-green-400 text-center flex items-center justify-center gap-2">
              <MessageCircle className="w-5 h-5" /> إرسال على واتساب
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-1">
            {/* Preview Card Image */}
            {qrDataUrl ? (
              <div className="rounded-xl overflow-hidden border border-border/30">
                <img src={qrDataUrl} alt="بطاقة العضوية" className="w-full" />
              </div>
            ) : (
              <div className="h-40 rounded-xl bg-muted/30 flex items-center justify-center text-muted-foreground text-sm">
                جاري إنشاء البطاقة...
              </div>
            )}

            <div className="glass rounded-xl p-3 border border-border/30 text-sm text-muted-foreground space-y-1">
              <p className="text-xs font-bold text-foreground mb-2">خطوات الإرسال:</p>
              <p>1️⃣ اضغط <strong className="text-green-400">"حفظ البطاقة"</strong> لتنزيل الصورة</p>
              <p>2️⃣ اضغط <strong className="text-green-400">"فتح واتساب"</strong> لإرسال الرسالة</p>
              <p>3️⃣ أرفق الصورة المحفوظة مع الرسالة</p>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleDownloadCard}
                disabled={!qrDataUrl}
                className="flex-1 bg-purple-600 hover:bg-purple-500 rounded-xl"
              >
                <Download className="w-4 h-4 ml-1" /> حفظ البطاقة
              </Button>
              <Button
                onClick={openWhatsAppDirect}
                className="flex-1 bg-green-600 hover:bg-green-500 rounded-xl"
              >
                <MessageCircle className="w-4 h-4 ml-1" /> فتح واتساب
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}