import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Users, UserCheck, DollarSign, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getMembers, getAttendance, getExpenses, getStats, SUBSCRIPTION_TYPES } from '@/lib/gymStorage';
import { useNeonToast } from '@/components/gym/NeonToast';

export default function Reports() {
  const toast = useNeonToast();
  const stats = getStats();
  const members = getMembers();
  const attendance = getAttendance();
  const now = new Date();

  const activeMembers = members.filter(m => m.endDate && new Date(m.endDate) >= now);
  const expiredMembers = members.filter(m => !m.endDate || new Date(m.endDate) < now);

  const attendanceCount = useMemo(() => {
    const counts = {};
    attendance.forEach(a => { counts[a.memberId] = (counts[a.memberId] || 0) + 1; });
    return counts;
  }, []);

  const topAttenders = Object.entries(attendanceCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([id, count]) => ({ member: members.find(m => m.id === id), count }))
    .filter(i => i.member);

  const exportCSV = (data, filename) => {
    if (!data.length) { toast('لا توجد بيانات للتصدير', 'warning'); return; }
    const headers = Object.keys(data[0]);
    const csv = '\uFEFF' + [headers.join(','), ...data.map(row => headers.map(h => `"${row[h] || ''}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${filename}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast('تم تصدير التقرير بنجاح', 'success');
  };

  const exportMembersCSV = () => {
    exportCSV(members.map(m => ({
      'الاسم': m.name, 'الهاتف': m.phone, 'الاشتراك': SUBSCRIPTION_TYPES.find(s => s.value === m.subscriptionType)?.label || '',
      'البداية': m.startDate, 'النهاية': m.endDate, 'السعر': m.price, 'المدفوع': m.paid, 'المتبقي': m.remaining,
      'الحالة': m.endDate && new Date(m.endDate) >= now ? 'نشط' : 'منتهي',
    })), 'members_report');
  };

  const renderTable = (data, columns) => (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border/50 bg-purple-500/5">
            {columns.map(col => (
              <th key={col.key} className="p-3 text-right font-medium text-muted-foreground">{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr><td colSpan={columns.length} className="p-8 text-center text-muted-foreground">لا توجد بيانات</td></tr>
          ) : (
            data.map((row, i) => (
              <tr key={i} className="border-b border-border/30 hover:bg-white/5">
                {columns.map(col => (
                  <td key={col.key} className="p-3">{col.render ? col.render(row) : row[col.key]}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-5">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold neon-text">
        التقارير
      </motion.h2>

      <Tabs defaultValue="subscriptions" className="space-y-4">
        <TabsList className="glass border border-border/50 p-1 rounded-xl flex-wrap h-auto">
          <TabsTrigger value="subscriptions" className="rounded-lg data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400">الاشتراكات</TabsTrigger>
          <TabsTrigger value="expired" className="rounded-lg data-[state=active]:bg-red-500/20 data-[state=active]:text-red-400">المنتهية</TabsTrigger>
          <TabsTrigger value="attendance" className="rounded-lg data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">الحضور</TabsTrigger>
          <TabsTrigger value="financial" className="rounded-lg data-[state=active]:bg-green-500/20 data-[state=active]:text-green-400">المالية</TabsTrigger>
        </TabsList>

        <TabsContent value="subscriptions" className="glass rounded-2xl p-5 border border-border/50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-purple-400 flex items-center gap-2">
              <Users className="w-4 h-4" /> تقرير الاشتراكات ({members.length})
            </h3>
            <Button onClick={exportMembersCSV} variant="outline" size="sm" className="rounded-lg border-purple-500/30 hover:bg-purple-500/10">
              <Download className="w-4 h-4 ml-1" /> تصدير CSV
            </Button>
          </div>
          {renderTable(members, [
            { key: 'name', label: 'الاسم' },
            { key: 'phone', label: 'الهاتف' },
            { key: 'subscriptionType', label: 'الاشتراك', render: m => SUBSCRIPTION_TYPES.find(s => s.value === m.subscriptionType)?.label || '-' },
            { key: 'endDate', label: 'الانتهاء' },
            { key: 'status', label: 'الحالة', render: m => {
              const active = m.endDate && new Date(m.endDate) >= now;
              return <span className={active ? 'text-green-400' : 'text-red-400'}>{active ? 'نشط' : 'منتهي'}</span>;
            }},
          ])}
        </TabsContent>

        <TabsContent value="expired" className="glass rounded-2xl p-5 border border-border/50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> الاشتراكات المنتهية ({expiredMembers.length})
            </h3>
          </div>
          {renderTable(expiredMembers, [
            { key: 'name', label: 'الاسم' },
            { key: 'phone', label: 'الهاتف' },
            { key: 'endDate', label: 'تاريخ الانتهاء' },
            { key: 'remaining', label: 'مبلغ متبقي', render: m => <span className="text-orange-400">{m.remaining || 0} ج.م</span> },
          ])}
        </TabsContent>

        <TabsContent value="attendance" className="glass rounded-2xl p-5 border border-border/50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-blue-400 flex items-center gap-2">
              <UserCheck className="w-4 h-4" /> أكثر المشتركين حضوراً
            </h3>
          </div>
          {renderTable(topAttenders, [
            { key: 'rank', label: '#', render: (_, i) => <span className="text-purple-400 font-bold">{topAttenders.indexOf(_) + 1}</span> },
            { key: 'name', label: 'الاسم', render: row => row.member?.name },
            { key: 'phone', label: 'الهاتف', render: row => row.member?.phone },
            { key: 'count', label: 'عدد الحضور', render: row => <span className="text-blue-400 font-bold">{row.count}</span> },
          ])}
        </TabsContent>

        <TabsContent value="financial" className="glass rounded-2xl p-5 border border-border/50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-green-400 flex items-center gap-2">
              <DollarSign className="w-4 h-4" /> التقرير المالي
            </h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-center">
              <p className="text-xs text-muted-foreground">الإيرادات</p>
              <p className="text-xl font-bold text-green-400">{stats.totalRevenue} ج.م</p>
            </div>
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-center">
              <p className="text-xs text-muted-foreground">المصروفات</p>
              <p className="text-xl font-bold text-red-400">{stats.totalExpenses} ج.م</p>
            </div>
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 text-center">
              <p className="text-xs text-muted-foreground">الأرباح</p>
              <p className="text-xl font-bold text-purple-400">{stats.profit} ج.م</p>
            </div>
            <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 text-center">
              <p className="text-xs text-muted-foreground">ديون متبقية</p>
              <p className="text-xl font-bold text-orange-400">{stats.totalRemaining} ج.م</p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}