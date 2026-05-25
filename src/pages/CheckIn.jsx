import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getMembers, getAttendance, recordAttendance, getSettings, sendWhatsAppMessage, SUBSCRIPTION_TYPES } from '@/lib/gymStorage';
import { CheckCircle, XCircle, Camera, CameraOff, Scan, Users, Calendar, Hash } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export default function CheckIn() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const detectorRef = useRef(null); // BarcodeDetector if available
  const scanIntervalRef = useRef(null);
  const jsQRRef = useRef(null); // jsQR lib

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [members, setMembers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [result, setResult] = useState(null);
  const [todayCount, setTodayCount] = useState(0);
  const [lastScannedId, setLastScannedId] = useState(null);
  const [manualCode, setManualCode] = useState('');

  const loadData = useCallback(() => {
    const m = getMembers();
    const a = getAttendance();
    setMembers(m);
    setAttendance(a);
    const today = new Date().toISOString().split('T')[0];
    setTodayCount(a.filter(x => x.date === today).length);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Load jsQR dynamically as fallback
  useEffect(() => {
    if (!('BarcodeDetector' in window)) {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';
      script.onload = () => { jsQRRef.current = window.jsQR; };
      document.head.appendChild(script);
    }
  }, []);

  const playSound = (type) => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      if (type === 'success') {
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.start(); osc.stop(ctx.currentTime + 0.4);
      } else {
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc.start(); osc.stop(ctx.currentTime + 0.3);
      }
    } catch (_) {}
  };

  const processCode = useCallback((code) => {
    if (!code || code === lastScannedId) return;
    setLastScannedId(code);
    setTimeout(() => setLastScannedId(null), 3000);

    const allMembers = getMembers();
    const member = allMembers.find(m => m.id === code || m.phone === code || m.name === code);

    if (!member) {
      setResult({ type: 'error', message: 'لم يتم العثور على المشترك', member: null });
      playSound('error');
      setTimeout(() => setResult(null), 3000);
      return;
    }

    const res = recordAttendance(member.id);
    loadData();

    if (res.success) {
      setResult({ type: 'success', member, message: 'تم تسجيل الحضور بنجاح!' });
      playSound('success');
      // Send WhatsApp notification
      if (member.phone) {
        const settings = getSettings();
        const gymName = settings.gymName || 'PowerFit Gym';
        const subType = SUBSCRIPTION_TYPES.find(s => s.value === member.subscriptionType);
        const sessionsLeft = subType ? Math.max(0, subType.sessions - ((member.sessionsUsed || 0) + 1)) : null;
        const sessionsMsg = sessionsLeft !== null ? `\n📊 الحصص المتبقية: ${sessionsLeft}` : '';
        const msg = `🏋️ *${gymName}*\n\n✅ تم تسجيل حضورك بـ QR!\n\n👤 ${member.name}\n📅 ${new Date().toLocaleDateString('ar-EG')}\n🕐 ${new Date().toLocaleTimeString('ar-EG')}${sessionsMsg}\n\nاستمر في التمرين! 💪`;
        sendWhatsAppMessage(member.phone, msg);
      }
    } else {
      setResult({ type: 'warning', member, message: res.message });
      playSound('error');
    }
    setTimeout(() => setResult(null), 4000);
  }, [lastScannedId, loadData]);

  // Scanning loop — uses BarcodeDetector or jsQR
  const startScanning = useCallback(() => {
    clearInterval(scanIntervalRef.current);
    scanIntervalRef.current = setInterval(async () => {
      if (!videoRef.current || videoRef.current.readyState < 2) return;

      // Method 1: BarcodeDetector (Chrome/Edge)
      if (detectorRef.current) {
        try {
          const codes = await detectorRef.current.detect(videoRef.current);
          if (codes.length > 0) { processCode(codes[0].rawValue); }
        } catch (_) {}
        return;
      }

      // Method 2: jsQR fallback (all browsers)
      if (jsQRRef.current && canvasRef.current) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQRRef.current(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' });
        if (code) { processCode(code.data); }
      }
    }, 400);
  }, [processCode]);

  const startCamera = async () => {
    setCameraError('');
    try {
      // Init detector
      if ('BarcodeDetector' in window) {
        detectorRef.current = new window.BarcodeDetector({ formats: ['qr_code'] });
      } else {
        detectorRef.current = null; // will use jsQR
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          setTimeout(startScanning, 500);
        };
      }
      setCameraActive(true);
    } catch (err) {
      setCameraError('تعذر الوصول للكاميرا. تأكد من منح الإذن واستخدام HTTPS.');
    }
  };

  const stopCamera = () => {
    clearInterval(scanIntervalRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  };

  useEffect(() => () => {
    clearInterval(scanIntervalRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
  }, []);

  const handleManual = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    processCode(manualCode.trim());
    setManualCode('');
  };

  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = attendance.filter(a => a.date === today);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold neon-text">
          تسجيل الحضور
        </motion.h2>
        <div className="flex items-center gap-2 glass rounded-xl px-4 py-2 border border-purple-500/20">
          <Calendar className="w-4 h-4 text-purple-400" />
          <span className="text-sm">حضور اليوم:</span>
          <span className="text-2xl font-bold text-purple-400 neon-text">{todayCount}</span>
        </div>
      </div>

      {/* Camera */}
      <div className="glass rounded-2xl border border-border/50 overflow-hidden">
        <div className="relative bg-black" style={{ minHeight: 320 }}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-80 object-cover"
          />
          {/* Hidden canvas for jsQR */}
          <canvas ref={canvasRef} className="hidden" />

          {/* Scan overlay */}
          {cameraActive && !result && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-52 h-52">
                <div className="absolute inset-0 border-2 border-purple-500/30 rounded-2xl" />
                <div className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-purple-400 rounded-tr-xl" />
                <div className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-purple-400 rounded-tl-xl" />
                <div className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-purple-400 rounded-br-xl" />
                <div className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-purple-400 rounded-bl-xl" />
                <motion.div
                  className="absolute left-2 right-2 h-0.5 bg-gradient-to-l from-transparent via-purple-400 to-transparent shadow-[0_0_8px_rgba(167,139,250,0.8)]"
                  animate={{ top: ['8%', '88%', '8%'] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                />
                <p className="absolute -bottom-8 left-0 right-0 text-center text-xs text-purple-300 opacity-70">وجّه الكاميرا نحو QR Code</p>
              </div>
            </div>
          )}

          {/* Result overlay */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                className="absolute inset-0 flex items-center justify-center"
                style={{ background: result.type === 'success' ? 'rgba(16,185,129,0.9)' : result.type === 'warning' ? 'rgba(234,179,8,0.9)' : 'rgba(239,68,68,0.9)' }}
              >
                <div className="text-center text-white px-6">
                  {result.type === 'success'
                    ? <CheckCircle className="w-20 h-20 mx-auto mb-3 drop-shadow-lg" />
                    : <XCircle className="w-20 h-20 mx-auto mb-3 drop-shadow-lg" />}
                  {result.member && (
                    <div className="mb-3">
                      <div className="w-16 h-16 rounded-full bg-white/20 mx-auto mb-2 overflow-hidden flex items-center justify-center border-2 border-white/40">
                        {result.member.photo
                          ? <img src={result.member.photo} className="w-full h-full object-cover" alt="" />
                          : <span className="text-3xl">👤</span>}
                      </div>
                      <p className="text-2xl font-bold">{result.member.name}</p>
                      <p className="text-sm opacity-80">{result.member.phone}</p>
                    </div>
                  )}
                  <p className="text-lg font-bold">{result.message}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* No camera */}
          {!cameraActive && (
            <div className="absolute inset-0 flex items-center justify-center flex-col gap-3 bg-black/80">
              <Scan className="w-16 h-16 text-purple-400 opacity-40" />
              {cameraError
                ? <p className="text-red-400 text-sm text-center px-6">{cameraError}</p>
                : <p className="text-muted-foreground text-sm">اضغط لتشغيل الكاميرا</p>}
            </div>
          )}
        </div>

        <div className="p-4 flex gap-3">
          {!cameraActive ? (
            <button
              onClick={startCamera}
              className="flex-1 h-12 rounded-xl bg-gradient-to-l from-purple-600 to-blue-600 text-white font-bold flex items-center justify-center gap-2 neon-glow hover:opacity-90 transition-opacity text-base"
            >
              <Camera className="w-5 h-5" /> تشغيل الكاميرا
            </button>
          ) : (
            <button
              onClick={stopCamera}
              className="flex-1 h-12 rounded-xl bg-red-600/80 text-white font-bold flex items-center justify-center gap-2 hover:bg-red-600 transition-colors"
            >
              <CameraOff className="w-5 h-5" /> إيقاف الكاميرا
            </button>
          )}
        </div>
      </div>

      {/* Manual Entry */}
      <form onSubmit={handleManual} className="glass rounded-2xl p-4 border border-border/50">
        <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1"><Hash className="w-3 h-3" /> إدخال يدوي (اسم / هاتف / ID)</p>
        <div className="flex gap-2">
          <Input
            value={manualCode}
            onChange={e => setManualCode(e.target.value)}
            placeholder="أدخل الاسم أو رقم الهاتف أو ID..."
            className="flex-1 bg-muted/50 border-border/50 focus:border-purple-500/50 h-10 rounded-xl"
          />
          <button
            type="submit"
            className="px-5 h-10 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold transition-colors"
          >
            تسجيل
          </button>
        </div>
      </form>

      {/* Today List */}
      <div className="glass rounded-2xl p-5 border border-border/50">
        <h3 className="font-bold text-sm text-blue-400 flex items-center gap-2 mb-4">
          <Users className="w-4 h-4" /> الحاضرون اليوم ({todayAttendance.length})
        </h3>
        {todayAttendance.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <div className="text-4xl mb-2">📋</div>
            <p className="text-sm">لا يوجد حضور مسجل اليوم بعد</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {[...todayAttendance].reverse().map(a => {
              const member = members.find(m => m.id === a.memberId);
              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border/30 hover:bg-white/5"
                >
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 overflow-hidden flex items-center justify-center flex-shrink-0">
                    {member?.photo ? <img src={member.photo} className="w-full h-full object-cover" alt="" /> : <span>👤</span>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{member?.name || 'غير معروف'}</p>
                    <p className="text-xs text-muted-foreground">{member?.phone}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-[10px]">
                      <CheckCircle className="w-3 h-3 ml-1" /> {a.time}
                    </Badge>
                    {a.exerciseType && (
                      <span className="text-[10px] bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">{a.exerciseType}</span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}