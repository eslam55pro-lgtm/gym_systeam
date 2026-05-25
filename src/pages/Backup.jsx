import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Database, Download, Upload, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { exportData, importData } from '@/lib/gymStorage';
import { useNeonToast } from '@/components/gym/NeonToast';

export default function Backup() {
  const toast = useNeonToast();
  const fileRef = useRef(null);

  const handleExport = () => {
    const data = exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gym_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('تم تصدير النسخة الاحتياطية بنجاح', 'success');
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        importData(ev.target.result);
        toast('تم استيراد البيانات بنجاح! يرجى تحديث الصفحة', 'success');
      } catch {
        toast('خطأ في ملف النسخة الاحتياطية', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold neon-text">
        النسخ الاحتياطي
      </motion.h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Export */}
        <div className="glass rounded-2xl p-8 border border-border/50 text-center card-3d">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center">
            <Download className="w-8 h-8 text-green-400" />
          </div>
          <h3 className="text-lg font-bold mb-2">تصدير البيانات</h3>
          <p className="text-sm text-muted-foreground mb-6">
            قم بتصدير جميع بيانات النظام كملف JSON للنسخ الاحتياطي
          </p>
          <Button onClick={handleExport} className="bg-gradient-to-l from-green-600 to-emerald-600 rounded-xl w-full">
            <Download className="w-4 h-4 ml-2" /> تصدير النسخة الاحتياطية
          </Button>
        </div>

        {/* Import */}
        <div className="glass rounded-2xl p-8 border border-border/50 text-center card-3d">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center">
            <Upload className="w-8 h-8 text-blue-400" />
          </div>
          <h3 className="text-lg font-bold mb-2">استيراد البيانات</h3>
          <p className="text-sm text-muted-foreground mb-6">
            قم باستيراد بيانات من نسخة احتياطية سابقة
          </p>
          <input ref={fileRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
          <Button onClick={() => fileRef.current?.click()} variant="outline" className="rounded-xl w-full border-blue-500/30 hover:bg-blue-500/10">
            <Upload className="w-4 h-4 ml-2" /> استيراد من ملف JSON
          </Button>
        </div>
      </div>

      <div className="glass rounded-2xl p-5 border border-border/50">
        <div className="flex items-center gap-2 mb-3">
          <Database className="w-4 h-4 text-purple-400" />
          <h3 className="font-bold text-sm">معلومات التخزين</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div className="p-3 rounded-xl bg-muted/30">
            <p className="text-xs text-muted-foreground">حجم البيانات</p>
            <p className="font-bold text-purple-400 mt-1">
              {(new Blob([exportData()]).size / 1024).toFixed(1)} KB
            </p>
          </div>
          <div className="p-3 rounded-xl bg-muted/30">
            <p className="text-xs text-muted-foreground">نوع التخزين</p>
            <p className="font-bold mt-1">LocalStorage</p>
          </div>
          <div className="p-3 rounded-xl bg-muted/30">
            <p className="text-xs text-muted-foreground">الحفظ التلقائي</p>
            <p className="font-bold text-green-400 mt-1">مفعّل</p>
          </div>
          <div className="p-3 rounded-xl bg-muted/30">
            <p className="text-xs text-muted-foreground">آخر تحديث</p>
            <p className="font-bold mt-1 text-xs">{new Date().toLocaleDateString('ar-EG')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}