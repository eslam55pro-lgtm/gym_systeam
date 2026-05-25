import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { UserCheck, Search, Calendar, CheckCircle, QrCode } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getMembers, getAttendance, recordAttendance, SUBSCRIPTION_TYPES, getSettings, sendWhatsAppMessage } from '@/lib/gymStorage';
import { useNeonToast } from '@/components/gym/NeonToast';
import QRScanner from '@/components/gym/QRScanner';

export default function Attendance() {
  const toast = useNeonToast();
  const [members, setMembers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const [lastRecorded, setLastRecorded] = useState(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState('');

  const load = () => {
    setMembers(getMembers());
    setAttendance(getAttendance());
  };
  useEffect(() => { load(); }, []);

  const handleRecord = (member) => {
    const result = recordAttendance(member.id, null, selectedExercise || null);
    if (result.success) {
      toast('تم تسجيل الحضور بنجاح ✓', 'success');
      setLastRecorded(member.id);
      setTimeout(() => setLastRecorded(null), 3000);
      load();
      // WhatsApp notification
      if (member.phone) {
        const settings = getSettings();
        const gymName = settings.gymName || 'PowerFit Gym';
        const exercise = selectedExercise ? `\n🏃 التمرين: ${selectedExercise}` : '';
        const subType = SUBSCRIPTION_TYPES.find(s => s.value === member.subscriptionType);
        const sessionsLeft = subType ? Math.max(0, subType.sessions - ((member.sessionsUsed || 0) + 1)) : null;
        const sessionsMsg = sessionsLeft !== null ? `\n📊 الحصص المتبقية: ${sessionsLeft}` : '';
        const msg = `🏋️ *${gymName}*\n\n✅ تم تسجيل حضورك!\n\n👤 ${member.name}\n📅 ${new Date().toLocaleDateString('ar-EG')}\n🕐 ${new Date().toLocaleTimeString('ar-EG')}${exercise}${sessionsMsg}\n\nاستمر في التمرين! 💪`;
        sendWhatsAppMessage(member.phone, msg);
      }
    } else {
      toast(result.message, 'warning');
    }
  };

  const filteredMembers = useMemo(() => {
    return members.filter(m => {
      if (!search) return true;
      return m.name?.toLowerCase().includes(search.toLowerCase()) ||
        m.phone?.includes(search) ||
        m.id?.toLowerCase().includes(search.toLowerCase());
    });
  }, [members, search]);

  const dayAttendance = useMemo(() => {
    return attendance.filter(a => a.date === dateFilter);
  }, [attendance, dateFilter]);

  const todayIds = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return new Set(attendance.filter(a => a.date === today).map(a => a.memberId));
  }, [attendance]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold neon-text">
          الحضور والانصراف
        </motion.h2>
        <Button
          onClick={() => setQrOpen(true)}
          className="bg-gradient-to-l from-purple-600 to-blue-600 rounded-xl neon-glow h-9"
        >
          <QrCode className="w-4 h-4 ml-2" /> ماسح QR
        </Button>
      </div>

      {/* Quick Record */}
      <div className="glass rounded-2xl p-5 border border-border/50">
        <h3 className="font-bold text-sm mb-3 text-purple-400 flex items-center gap-2">
          <UserCheck className="w-4 h-4" /> تسجيل حضور سريع
        </h3>
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="ابحث بالاسم أو الهاتف أو ID..."
              className="pr-10 bg-muted/50 border-border/50 rounded-xl h-11"
            />
          </div>
          <select
            value={selectedExercise}
            onChange={e => setSelectedExercise(e.target.value)}
            className="bg-muted/50 border border-border/50 rounded-xl px-3 text-sm text-foreground h-11"
          >
            <option value="">نوع التمرين</option>
            <option value="Push">Push</option>
            <option value="Pull">Pull</option>
            <option value="Leg">Leg</option>
            <option value="Glutes">Glutes</option>
            <option value="Shoulders">Shoulders</option>
            <option value="Cardio">Cardio</option>
            <option value="Zumba">Zumba</option>
            <option value="Oriental">Oriental</option>
            <option value="Yoga">Yoga</option>
          </select>
        </div>

        {search && (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {filteredMembers.length === 0 ? (
              <p className="text-center text-muted-foreground text-sm py-4">لا توجد نتائج</p>
            ) : (
              filteredMembers.map(m => {
                const attended = todayIds.has(m.id);
                const isActive = m.endDate && new Date(m.endDate) >= new Date();
                const subType = SUBSCRIPTION_TYPES.find(s => s.value === m.subscriptionType);
                const sessionsLeft = subType ? Math.max(0, subType.sessions - (m.sessionsUsed || 0)) : null;

                return (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                      lastRecorded === m.id 
                        ? 'border-green-500/50 bg-green-500/10' 
                        : 'border-border/30 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center overflow-hidden">
                        {m.photo ? <img src={m.photo} className="w-full h-full object-cover" /> : <span>{m.name?.[0]}</span>}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{m.name}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{m.phone}</span>
                          {sessionsLeft !== null && (
                            <Badge variant="outline" className="text-[10px] h-5 border-purple-500/30">
                              {sessionsLeft} حصة متبقية
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!isActive && (
                        <Badge className="bg-red-500/20 text-red-400 text-[10px]">منتهي</Badge>
                      )}
                      {attended ? (
                        <Badge className="bg-green-500/20 text-green-400">
                          <CheckCircle className="w-3 h-3 ml-1" /> حضر
                        </Badge>
                      ) : (
                        <Button
                          onClick={() => handleRecord(m)}
                          size="sm"
                          className="bg-gradient-to-l from-purple-600 to-blue-600 rounded-lg text-xs h-8"
                        >
                          تسجيل حضور
                        </Button>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Attendance Log */}
      <div className="glass rounded-2xl p-5 border border-border/50">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="font-bold text-sm text-blue-400 flex items-center gap-2">
            <Calendar className="w-4 h-4" /> سجل الحضور
          </h3>
          <Input
            type="date"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
            className="w-44 bg-muted/50 border-border/50 rounded-xl h-10"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/50 bg-blue-500/5">
                <th className="p-3 text-right text-muted-foreground font-medium">الاسم</th>
                <th className="p-3 text-right text-muted-foreground font-medium hidden md:table-cell">الهاتف</th>
                <th className="p-3 text-right text-muted-foreground font-medium">الوقت</th>
                <th className="p-3 text-right text-muted-foreground font-medium hidden md:table-cell">التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {dayAttendance.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-muted-foreground">
                    <div className="text-3xl mb-2">📋</div>
                    <p>لا يوجد سجلات حضور لهذا اليوم</p>
                  </td>
                </tr>
              ) : (
                dayAttendance.map(a => {
                  const member = members.find(m => m.id === a.memberId);
                  return (
                    <tr key={a.id} className="border-b border-border/30 hover:bg-white/5">
                      <td className="p-3 font-medium">{member?.name || 'غير معروف'}</td>
                      <td className="p-3 text-muted-foreground hidden md:table-cell">{member?.phone || '-'}</td>
                      <td className="p-3 text-purple-400">{a.time}</td>
                      <td className="p-3 text-muted-foreground hidden md:table-cell">{a.date}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-3 text-xs text-muted-foreground">
          إجمالي الحضور: <span className="text-purple-400 font-bold">{dayAttendance.length}</span>
        </div>
      </div>
      <QRScanner
        open={qrOpen}
        onOpenChange={setQrOpen}
        onRecorded={load}
      />
    </div>
  );
}