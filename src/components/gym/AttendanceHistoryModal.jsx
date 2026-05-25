import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getAttendance, recordAttendance, deleteAttendanceRecord, SUBSCRIPTION_TYPES, getSettings, sendWhatsAppMessage } from '@/lib/gymStorage';
import { Calendar, Trash2, Plus, CheckCircle, MessageCircle } from 'lucide-react';
import { useNeonToast } from '@/components/gym/NeonToast';

const EXERCISE_TYPES = [
  'Push',
  'Pull',
  'Leg',
  'Glutes',
  'Shoulders',
  'Cardio',
  'Zumba',
  'Oriental',
  'Yoga',
];

export default function AttendanceHistoryModal({ open, onOpenChange, member, onUpdate }) {
  const [records, setRecords] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [exerciseType, setExerciseType] = useState('');
  const toast = useNeonToast();

  const subType = member ? SUBSCRIPTION_TYPES.find(s => s.value === member.subscriptionType) : null;
  const totalSessions = subType?.sessions || 0;
  const settings = getSettings();

  const load = () => {
    if (!member) return;
    const all = getAttendance().filter(a => a.memberId === member.id);
    setRecords(all.sort((a, b) => b.date.localeCompare(a.date)));
  };

  useEffect(() => {
    if (open) load();
  }, [open, member]);

  const handleAdd = () => {
    if (!selectedDate) return toast('اختر تاريخاً أولاً', 'warning');
    const result = recordAttendance(member.id, selectedDate, exerciseType || null);
    if (!result.success) return toast(result.message, 'error');
    toast('تم إضافة التمرينة بنجاح', 'success');
    setSelectedDate('');
    setExerciseType('');
    load();
    onUpdate?.();
  };

  const handleDelete = (recordId) => {
    deleteAttendanceRecord(recordId);
    toast('تم حذف التمرينة', 'info');
    load();
    onUpdate?.();
  };

  const sendAttendanceWhatsApp = (rec) => {
    if (!member.phone) return toast('لا يوجد رقم هاتف مسجل', 'warning');
    const gymName = settings.gymName || 'PowerFit Gym';
    const exercise = rec.exerciseType ? `🏃 التمرين: ${rec.exerciseType}` : '';
    const msg = `🏋️ *${gymName}*\n\n✅ تم تسجيل حضورك!\n\n👤 الاسم: ${member.name}\n📅 التاريخ: ${rec.date}\n🕐 الوقت: ${rec.time}${exercise ? '\n' + exercise : ''}\n\nاستمر في التمرين! 💪`;
    sendWhatsAppMessage(member.phone, msg);
  };

  if (!member) return null;

  const used = records.length;
  const pct = totalSessions ? Math.min((used / totalSessions) * 100, 100) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong border-purple-500/20 max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="neon-text text-center flex items-center justify-center gap-2">
            <Calendar className="w-5 h-5" /> سجل تمرينات — {member.name}
          </DialogTitle>
        </DialogHeader>

        {/* Progress */}
        <div className="glass rounded-xl p-3 border border-border/30 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">التمرينات المستخدمة</span>
            <span className="font-bold text-purple-400">{used} / {totalSessions || '∞'}</span>
          </div>
          {totalSessions > 0 && (
            <div className="h-2 bg-muted/30 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-purple-500 to-blue-500 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
        </div>

        {/* Add Session */}
        <div className="glass rounded-xl p-3 border border-border/30 space-y-2">
          <p className="text-xs text-muted-foreground font-medium">إضافة تمرينة</p>
          <div className="flex gap-2">
            <Input
              type="date"
              value={selectedDate}
              max={new Date().toISOString().split('T')[0]}
              onChange={e => setSelectedDate(e.target.value)}
              className="flex-1 bg-muted/20 border-border/50 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={exerciseType}
              onChange={e => setExerciseType(e.target.value)}
              className="flex-1 bg-muted/20 border border-border/50 rounded-md px-3 py-2 text-sm text-foreground"
            >
              <option value="">نوع التمرين (اختياري)</option>
              {EXERCISE_TYPES.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <Button onClick={handleAdd} className="bg-purple-600 hover:bg-purple-500 px-4">
              <Plus className="w-4 h-4 ml-1" /> إضافة
            </Button>
          </div>
        </div>

        {/* Records List */}
        <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
          {records.length === 0 ? (
            <div className="text-center text-muted-foreground py-8 text-sm">لا توجد تمرينات مسجلة</div>
          ) : (
            records.map((rec, i) => (
              <div
                key={rec.id}
                className="flex items-center justify-between glass rounded-xl px-4 py-3 border border-border/20"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground w-5 text-center">{used - i}</span>
                  <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">{rec.date} {rec.time !== '00:00' ? `— ${rec.time}` : ''}</p>
                    <div className="flex items-center gap-2 flex-wrap">
                      {rec.exerciseType && (
                        <span className="text-[10px] bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">
                          {rec.exerciseType}
                        </span>
                      )}
                      {rec.manual && <span className="text-[10px] text-yellow-400">يدوي</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {member.phone && (
                    <button
                      onClick={() => sendAttendanceWhatsApp(rec)}
                      className="text-muted-foreground hover:text-green-400 transition-colors p-1"
                      title="إرسال واتساب"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(rec.id)}
                    className="text-muted-foreground hover:text-red-400 transition-colors p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}