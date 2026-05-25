import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Save, RotateCcw, Dumbbell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { getSettings, saveSettings, resetAllData } from '@/lib/gymStorage';
import { useNeonToast } from '@/components/gym/NeonToast';

export default function GymSettings() {
  const toast = useNeonToast();
  const [form, setForm] = useState(getSettings());

  const handleSave = () => {
    saveSettings(form);
    toast('تم حفظ الإعدادات بنجاح', 'success');
  };

  const handleReset = () => {
    resetAllData();
    toast('تم مسح جميع البيانات', 'success');
    setTimeout(() => window.location.reload(), 1000);
  };

  return (
    <div className="space-y-5">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold neon-text">
        الإعدادات
      </motion.h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Gym Info */}
        <div className="glass rounded-2xl p-6 border border-border/50">
          <h3 className="font-bold text-sm mb-4 text-purple-400 flex items-center gap-2">
            <Dumbbell className="w-4 h-4" /> معلومات الجيم
          </h3>
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">اسم الجيم</Label>
              <Input
                value={form.gymName || ''}
                onChange={e => setForm({...form, gymName: e.target.value})}
                className="bg-muted/50 border-border/50 rounded-xl mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">مهلة الجلسة (بالدقائق)</Label>
              <Input
                type="number"
                value={form.sessionTimeout || 30}
                onChange={e => setForm({...form, sessionTimeout: parseInt(e.target.value) || 30})}
                className="bg-muted/50 border-border/50 rounded-xl mt-1"
              />
            </div>
          </div>
        </div>

        {/* Preferences */}
        <div className="glass rounded-2xl p-6 border border-border/50">
          <h3 className="font-bold text-sm mb-4 text-blue-400 flex items-center gap-2">
            <Settings className="w-4 h-4" /> التفضيلات
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/20">
              <div>
                <p className="text-sm font-medium">تأثيرات صوتية</p>
                <p className="text-xs text-muted-foreground">تشغيل الأصوات عند تسجيل الحضور</p>
              </div>
              <Switch
                checked={form.enableSounds ?? true}
                onCheckedChange={v => setForm({...form, enableSounds: v})}
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/20">
              <div>
                <p className="text-sm font-medium">الحركات والانتقالات</p>
                <p className="text-xs text-muted-foreground">تفعيل الرسوم المتحركة في الواجهة</p>
              </div>
              <Switch
                checked={form.enableAnimations ?? true}
                onCheckedChange={v => setForm({...form, enableAnimations: v})}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <Button onClick={handleSave} className="bg-gradient-to-l from-purple-600 to-blue-600 rounded-xl neon-glow">
          <Save className="w-4 h-4 ml-2" /> حفظ الإعدادات
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="rounded-xl border-red-500/30 text-red-400 hover:bg-red-500/10">
              <RotateCcw className="w-4 h-4 ml-2" /> مسح جميع البيانات
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="glass-strong border-red-500/20">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-red-400">⚠️ تحذير - مسح جميع البيانات</AlertDialogTitle>
              <AlertDialogDescription>
                سيتم حذف جميع المشتركين والحضور والمصروفات والإعدادات نهائياً. هل أنت متأكد؟
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
              <AlertDialogAction onClick={handleReset} className="bg-red-600 hover:bg-red-700 rounded-xl">
                نعم، مسح الكل
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}