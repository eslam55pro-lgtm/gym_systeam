import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { QrCode, Camera, CameraOff, CheckCircle, AlertCircle } from 'lucide-react';
import { getMembers, recordAttendance, SUBSCRIPTION_TYPES } from '@/lib/gymStorage';
import { useNeonToast } from './NeonToast';
import { base44 } from '@/api/base44Client';

// We'll use InvokeLLM to parse QR text to find a member ID or name
export default function QRScanner({ open, onOpenChange, onRecorded }) {
  const toast = useNeonToast();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [status, setStatus] = useState(null); // {type: 'success'|'error'|'info', message, member}
  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');

  // Start camera when modal opens
  useEffect(() => {
    if (open) {
      startCamera();
    } else {
      stopCamera();
      setStatus(null);
      setManualCode('');
    }
    return () => stopCamera();
  }, [open]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraOn(true);
      startScanning();
    } catch (err) {
      toast('تعذر الوصول للكاميرا. تأكد من منح الإذن.', 'error');
      setCameraOn(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (intervalRef.current) clearInterval(intervalRef.current);
    setCameraOn(false);
    setScanning(false);
  };

  const startScanning = () => {
    // Use BarcodeDetector if available (modern browsers)
    if ('BarcodeDetector' in window) {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      intervalRef.current = setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const barcodes = await detector.detect(videoRef.current);
          if (barcodes.length > 0) {
            clearInterval(intervalRef.current);
            handleQRResult(barcodes[0].rawValue);
          }
        } catch {}
      }, 500);
    } else {
      // Fallback: capture frame and use canvas (no external lib needed, just manual input)
      setScanning(false);
    }
  };

  const handleQRResult = (rawValue) => {
    const members = getMembers();
    // Try to match by member ID directly
    let member = members.find(m => m.id === rawValue || rawValue.includes(m.id));
    // Try to match by name or phone
    if (!member) {
      member = members.find(m =>
        m.phone === rawValue ||
        m.name === rawValue ||
        rawValue.toLowerCase().includes((m.name || '').toLowerCase()) ||
        rawValue.includes(m.phone || '')
      );
    }
    processAttendance(member, rawValue);
  };

  const processAttendance = (member, rawValue = '') => {
    if (!member) {
      setStatus({ type: 'error', message: `لم يتم العثور على مشترك. الكود: "${rawValue.substring(0, 30)}"` });
      // Restart scanning after 3s
      setTimeout(() => { setStatus(null); startScanning(); }, 3000);
      return;
    }
    const result = recordAttendance(member.id);
    if (result.success) {
      const subType = SUBSCRIPTION_TYPES.find(s => s.value === member.subscriptionType);
      const sessionsLeft = subType ? Math.max(0, subType.sessions - (member.sessionsUsed || 0) - 1) : null;
      setStatus({
        type: 'success',
        message: `تم تسجيل حضور ${member.name}`,
        member,
        sessionsLeft,
      });
      toast(`✅ حضور ${member.name} مسجل`, 'success');
      onRecorded?.();
      // Restart scanning after 4s
      setTimeout(() => { setStatus(null); startScanning(); }, 4000);
    } else {
      setStatus({ type: 'warning', message: result.message, member });
      setTimeout(() => { setStatus(null); startScanning(); }, 3000);
    }
  };

  const handleManualSubmit = () => {
    if (!manualCode.trim()) return;
    const members = getMembers();
    const member = members.find(m =>
      m.id === manualCode.trim() ||
      m.phone === manualCode.trim() ||
      m.name === manualCode.trim()
    );
    processAttendance(member, manualCode.trim());
    setManualCode('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong border-purple-500/20 max-w-md">
        <DialogHeader>
          <DialogTitle className="neon-text flex items-center gap-2">
            <QrCode className="w-5 h-5 text-purple-400" />
            ماسح QR للحضور
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Camera View */}
          <div className="relative w-full aspect-square bg-black/50 rounded-2xl overflow-hidden border border-purple-500/20">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Scan frame overlay */}
            {cameraOn && !status && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-48 h-48 relative">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-purple-400 rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-purple-400 rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-purple-400 rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-purple-400 rounded-br-lg" />
                  <div className="absolute inset-x-0 top-1/2 h-0.5 bg-gradient-to-l from-transparent via-purple-400 to-transparent animate-pulse" />
                </div>
                <p className="absolute bottom-4 text-xs text-purple-300 animate-pulse">جاري المسح...</p>
              </div>
            )}

            {!cameraOn && !status && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground gap-3">
                <CameraOff className="w-12 h-12 opacity-30" />
                <p className="text-sm">الكاميرا غير متاحة</p>
              </div>
            )}

            {/* Status overlay */}
            {status && (
              <div className={`absolute inset-0 flex flex-col items-center justify-center gap-3 backdrop-blur-sm ${
                status.type === 'success' ? 'bg-green-500/20' : 'bg-red-500/20'
              }`}>
                {status.type === 'success' ? (
                  <CheckCircle className="w-16 h-16 text-green-400" />
                ) : (
                  <AlertCircle className="w-16 h-16 text-red-400" />
                )}
                <div className="text-center px-4">
                  <p className={`font-bold text-sm ${status.type === 'success' ? 'text-green-300' : 'text-red-300'}`}>
                    {status.message}
                  </p>
                  {status.sessionsLeft !== null && status.sessionsLeft !== undefined && (
                    <p className="text-xs text-muted-foreground mt-1">حصص متبقية: {status.sessionsLeft}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Camera Controls */}
          <div className="flex gap-2">
            {!cameraOn ? (
              <Button onClick={startCamera} className="flex-1 bg-gradient-to-l from-purple-600 to-blue-600 rounded-xl">
                <Camera className="w-4 h-4 ml-2" /> تشغيل الكاميرا
              </Button>
            ) : (
              <Button onClick={stopCamera} variant="outline" className="flex-1 rounded-xl border-border/50">
                <CameraOff className="w-4 h-4 ml-2" /> إيقاف
              </Button>
            )}
          </div>

          {/* Manual Entry Fallback */}
          <div className="glass rounded-xl p-4 border border-border/30">
            <p className="text-xs text-muted-foreground mb-2">أو أدخل يدوياً (ID / هاتف / اسم)</p>
            <div className="flex gap-2">
              <input
                value={manualCode}
                onChange={e => setManualCode(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleManualSubmit()}
                placeholder="ID أو رقم الهاتف..."
                className="flex-1 bg-muted/50 border border-border/50 rounded-xl px-3 h-10 text-sm outline-none focus:border-purple-500/50"
              />
              <Button onClick={handleManualSubmit} size="sm" className="bg-purple-600 hover:bg-purple-500 rounded-xl h-10 px-4">
                تسجيل
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}