import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  DollarSign, Plus, Trash2, TrendingUp, TrendingDown, FileText,
  CreditCard, CheckCircle, Clock, AlertCircle, Download, Wallet
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getMembers, getExpenses, saveExpense, deleteExpense, getStats, saveMember, getSettings } from '@/lib/gymStorage';
import StatCard from '@/components/gym/StatCard';
import { useNeonToast } from '@/components/gym/NeonToast';

const CATEGORY_LABELS = {
  rent: 'إيجار', utilities: 'مرافق', equipment: 'معدات',
  salary: 'رواتب', maintenance: 'صيانة', other: 'أخرى'
};
const CATEGORY_COLORS = {
  rent: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
  utilities: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
  equipment: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
  salary: 'text-green-400 bg-green-500/10 border-green-500/30',
  maintenance: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  other: 'text-gray-400 bg-gray-500/10 border-gray-500/30',
};

export default function Finance() {
  const toast = useNeonToast();
  const [stats, setStats] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [members, setMembers] = useState([]);
  const [expenseModal, setExpenseModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(null); // member object
  const [payAmount, setPayAmount] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // overview | expenses | profits | unpaid
  const [expForm, setExpForm] = useState({ description: '', amount: '', category: 'rent', date: new Date().toISOString().split('T')[0] });

  const load = () => {
    setStats(getStats());
    setExpenses(getExpenses());
    setMembers(getMembers());
  };
  useEffect(() => { load(); }, []);

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!expForm.description || !expForm.amount) {
      toast('يرجى ملء جميع الحقول', 'error'); return;
    }
    saveExpense(expForm);
    toast('تم إضافة المصروف بنجاح', 'success');
    setExpenseModal(false);
    setExpForm({ description: '', amount: '', category: 'rent', date: new Date().toISOString().split('T')[0] });
    load();
  };

  const handleDeleteExpense = (id) => {
    deleteExpense(id);
    toast('تم حذف المصروف', 'success');
    load();
  };

  const handlePayment = () => {
    if (!payAmount || parseFloat(payAmount) <= 0) {
      toast('أدخل مبلغ صحيح', 'error'); return;
    }
    const member = paymentModal;
    const newPaid = (parseFloat(member.paid) || 0) + parseFloat(payAmount);
    const newRemaining = Math.max(0, (parseFloat(member.price) || 0) - newPaid);
    saveMember({ ...member, paid: String(newPaid), remaining: String(newRemaining) });
    toast(`تم تسجيل دفع ${payAmount} ج.م لـ ${member.name}`, 'success');
    setPaymentModal(null);
    setPayAmount('');
    load();
  };

  // Monthly profit table
  const monthlyData = useMemo(() => {
    const months = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('ar-EG', { month: 'long', year: 'numeric' });
      months[key] = { label, revenue: 0, expenses: 0 };
    }
    members.forEach(m => {
      const k = (m.createdAt || '').substring(0, 7);
      if (months[k]) months[k].revenue += parseFloat(m.paid) || 0;
    });
    expenses.forEach(e => {
      const k = (e.date || '').substring(0, 7);
      if (months[k]) months[k].expenses += parseFloat(e.amount) || 0;
    });
    return Object.values(months).map(r => ({ ...r, profit: r.revenue - r.expenses }));
  }, [members, expenses]);

  const unpaidMembers = members.filter(m => parseFloat(m.remaining) > 0);

  const exportPDF = () => {
    const settings = getSettings();
    const gymName = settings.gymName || 'PowerFit Gym';
    const now = new Date().toLocaleDateString('ar-EG');
    const totalRevenue = stats?.totalRevenue || 0;
    const totalExpenses = stats?.totalExpenses || 0;
    const profit = stats?.profit || 0;
    const totalRemaining = stats?.totalRemaining || 0;

    const rows = monthlyData.map(m => `
      <tr>
        <td style="padding:10px;border:1px solid #333;text-align:center">${m.label}</td>
        <td style="padding:10px;border:1px solid #333;text-align:center;color:#4ade80">${m.revenue.toLocaleString()} ج.م</td>
        <td style="padding:10px;border:1px solid #333;text-align:center;color:#f87171">${m.expenses.toLocaleString()} ج.م</td>
        <td style="padding:10px;border:1px solid #333;text-align:center;color:${m.profit >= 0 ? '#a78bfa' : '#f87171'}">${m.profit.toLocaleString()} ج.م</td>
      </tr>`).join('');

    const expRows = expenses.map(e => `
      <tr>
        <td style="padding:8px;border:1px solid #333;text-align:center">${e.date}</td>
        <td style="padding:8px;border:1px solid #333;text-align:center">${e.description}</td>
        <td style="padding:8px;border:1px solid #333;text-align:center">${CATEGORY_LABELS[e.category] || e.category}</td>
        <td style="padding:8px;border:1px solid #333;text-align:center;color:#f87171">${parseFloat(e.amount).toLocaleString()} ج.م</td>
      </tr>`).join('');

    const html = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8">
      <title>التقرير المالي - ${gymName}</title>
      <style>
        body{font-family:Arial,sans-serif;background:#0a0a1a;color:#e5e7eb;padding:30px;direction:rtl}
        h1{color:#a78bfa;text-align:center;margin-bottom:5px}
        h2{color:#60a5fa;margin:25px 0 10px}
        .meta{text-align:center;color:#6b7280;margin-bottom:30px}
        .summary{display:grid;grid-template-columns:repeat(4,1fr);gap:15px;margin:20px 0}
        .card{background:#1a1a2e;border:1px solid #374151;border-radius:10px;padding:20px;text-align:center}
        .card .val{font-size:22px;font-weight:bold;margin-top:8px}
        .green{color:#4ade80}.red{color:#f87171}.purple{color:#a78bfa}.orange{color:#fb923c}
        table{width:100%;border-collapse:collapse;margin-bottom:25px}
        th{background:#1a1a2e;padding:12px;border:1px solid #374151;font-weight:bold;color:#a78bfa}
        tr:nth-child(even) td{background:#0f0f1f}
        @media print{body{background:#fff;color:#000}.card{background:#f9f9f9;border-color:#ddd}th{background:#f3f4f6;color:#4f46e5}tr:nth-child(even) td{background:#f9f9f9}}
      </style></head><body>
      <h1>📊 التقرير المالي</h1>
      <p class="meta">${gymName} — تاريخ التقرير: ${now}</p>
      <div class="summary">
        <div class="card"><div>إجمالي الإيرادات</div><div class="val green">${totalRevenue.toLocaleString()} ج.م</div></div>
        <div class="card"><div>إجمالي المصروفات</div><div class="val red">${totalExpenses.toLocaleString()} ج.م</div></div>
        <div class="card"><div>صافي الأرباح</div><div class="val purple">${profit.toLocaleString()} ج.م</div></div>
        <div class="card"><div>مبالغ متبقية</div><div class="val orange">${totalRemaining.toLocaleString()} ج.م</div></div>
      </div>
      <h2>جدول الأرباح الشهرية</h2>
      <table><thead><tr><th>الشهر</th><th>الإيرادات</th><th>المصروفات</th><th>صافي الربح</th></tr></thead><tbody>${rows}</tbody></table>
      <h2>تفاصيل المصروفات</h2>
      <table><thead><tr><th>التاريخ</th><th>الوصف</th><th>الفئة</th><th>المبلغ</th></tr></thead><tbody>${expRows || '<tr><td colspan="4" style="text-align:center;padding:20px">لا توجد مصروفات</td></tr>'}</tbody></table>
      <script>window.onload=()=>window.print();</script>
      </body></html>`;

    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
  };

  if (!stats) return null;

  const tabs = [
    { id: 'overview', label: 'نظرة عامة' },
    { id: 'profits', label: 'جدول الأرباح' },
    { id: 'expenses', label: 'المصروفات' },
    { id: 'unpaid', label: `المديونيات (${unpaidMembers.length})` },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold neon-text">
          إدارة المالية
        </motion.h2>
        <div className="flex gap-2 flex-wrap">
          <Button onClick={exportPDF} variant="outline" className="rounded-xl border-green-500/30 text-green-400 hover:bg-green-500/10 h-9">
            <Download className="w-4 h-4 ml-2" /> تصدير PDF
          </Button>
          <Button onClick={() => setExpenseModal(true)} className="bg-gradient-to-l from-red-600 to-orange-600 rounded-xl h-9">
            <Plus className="w-4 h-4 ml-2" /> إضافة مصروف
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="إجمالي الإيرادات" value={`${stats.totalRevenue.toLocaleString()} ج.م`} icon={TrendingUp} gradient="from-green-500 to-green-700" />
        <StatCard title="إجمالي المصروفات" value={`${stats.totalExpenses.toLocaleString()} ج.م`} icon={TrendingDown} gradient="from-red-500 to-red-700" />
        <StatCard title="صافي الأرباح" value={`${stats.profit.toLocaleString()} ج.م`} icon={DollarSign} gradient={stats.profit >= 0 ? "from-purple-500 to-purple-700" : "from-red-600 to-red-800"} />
        <StatCard title="مبالغ متبقية" value={`${stats.totalRemaining.toLocaleString()} ج.م`} icon={Wallet} gradient="from-orange-500 to-orange-700" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 glass rounded-2xl p-1 border border-border/50">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-medium transition-all ${
              activeTab === t.id
                ? 'bg-gradient-to-l from-purple-600 to-blue-600 text-white neon-glow'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="glass rounded-2xl p-5 border border-border/50">
            <h3 className="font-bold text-sm mb-4 text-purple-400">ملخص هذا الشهر</h3>
            <div className="space-y-3">
              {[
                { label: 'إيرادات الشهر', val: stats.monthlyRevenue, color: 'text-green-400', icon: TrendingUp },
                { label: 'مصروفات الشهر', val: stats.monthlyExpenses, color: 'text-red-400', icon: TrendingDown },
                { label: 'صافي ربح الشهر', val: stats.monthlyProfit, color: stats.monthlyProfit >= 0 ? 'text-purple-400' : 'text-red-400', icon: DollarSign },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between p-3 rounded-xl border border-border/30 hover:bg-white/5">
                  <div className="flex items-center gap-2">
                    <item.icon className={`w-4 h-4 ${item.color}`} />
                    <span className="text-sm text-muted-foreground">{item.label}</span>
                  </div>
                  <span className={`font-bold ${item.color}`}>{item.val.toLocaleString()} ج.م</span>
                </div>
              ))}
            </div>
          </div>
          <div className="glass rounded-2xl p-5 border border-border/50">
            <h3 className="font-bold text-sm mb-4 text-blue-400">توزيع المصروفات</h3>
            <div className="space-y-2">
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
                const total = expenses.filter(e => e.category === key).reduce((s, e) => s + parseFloat(e.amount || 0), 0);
                if (!total) return null;
                return (
                  <div key={key} className="flex items-center justify-between">
                    <Badge className={`text-xs ${CATEGORY_COLORS[key]}`}>{label}</Badge>
                    <span className="text-sm font-medium">{total.toLocaleString()} ج.م</span>
                  </div>
                );
              }).filter(Boolean)}
              {expenses.length === 0 && <p className="text-center text-muted-foreground text-sm py-4">لا توجد مصروفات</p>}
            </div>
          </div>
        </div>
      )}

      {/* Profits Table Tab */}
      {activeTab === 'profits' && (
        <div className="glass rounded-2xl border border-border/50 overflow-hidden">
          <div className="p-4 border-b border-border/30">
            <h3 className="font-bold text-sm text-purple-400 flex items-center gap-2">
              <FileText className="w-4 h-4" /> جدول الأرباح الشهرية (آخر 6 أشهر)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-purple-500/5">
                  <th className="p-3 text-right text-muted-foreground font-medium">الشهر</th>
                  <th className="p-3 text-center text-green-400 font-medium">الإيرادات</th>
                  <th className="p-3 text-center text-red-400 font-medium">المصروفات</th>
                  <th className="p-3 text-center text-purple-400 font-medium">صافي الربح</th>
                  <th className="p-3 text-center text-muted-foreground font-medium">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {monthlyData.map((row, i) => (
                  <tr key={i} className="border-b border-border/30 hover:bg-white/5 transition-colors">
                    <td className="p-3 font-medium">{row.label}</td>
                    <td className="p-3 text-center text-green-400 font-medium">{row.revenue.toLocaleString()} ج.م</td>
                    <td className="p-3 text-center text-red-400">{row.expenses.toLocaleString()} ج.م</td>
                    <td className={`p-3 text-center font-bold ${row.profit >= 0 ? 'text-purple-400' : 'text-red-400'}`}>
                      {row.profit >= 0 ? '+' : ''}{row.profit.toLocaleString()} ج.م
                    </td>
                    <td className="p-3 text-center">
                      {row.profit > 0 ? (
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-[10px]">
                          <CheckCircle className="w-3 h-3 ml-1" /> ربح
                        </Badge>
                      ) : row.profit < 0 ? (
                        <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px]">
                          <AlertCircle className="w-3 h-3 ml-1" /> خسارة
                        </Badge>
                      ) : (
                        <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30 text-[10px]">
                          <Clock className="w-3 h-3 ml-1" /> متعادل
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-purple-500/10 border-t-2 border-purple-500/30">
                  <td className="p-3 font-bold text-purple-400">الإجمالي</td>
                  <td className="p-3 text-center font-bold text-green-400">{monthlyData.reduce((s, r) => s + r.revenue, 0).toLocaleString()} ج.م</td>
                  <td className="p-3 text-center font-bold text-red-400">{monthlyData.reduce((s, r) => s + r.expenses, 0).toLocaleString()} ج.م</td>
                  <td className={`p-3 text-center font-bold text-lg ${monthlyData.reduce((s, r) => s + r.profit, 0) >= 0 ? 'text-purple-400' : 'text-red-400'}`}>
                    {monthlyData.reduce((s, r) => s + r.profit, 0).toLocaleString()} ج.م
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Expenses Tab */}
      {activeTab === 'expenses' && (
        <div className="glass rounded-2xl border border-border/50 overflow-hidden">
          <div className="p-4 border-b border-border/30 flex items-center justify-between">
            <h3 className="font-bold text-sm text-red-400 flex items-center gap-2">
              <TrendingDown className="w-4 h-4" /> سجل المصروفات
            </h3>
            <span className="text-xs text-muted-foreground">{expenses.length} مصروف</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-red-500/5">
                  <th className="p-3 text-right text-muted-foreground font-medium">التاريخ</th>
                  <th className="p-3 text-right text-muted-foreground font-medium">الوصف</th>
                  <th className="p-3 text-right text-muted-foreground font-medium hidden md:table-cell">الفئة</th>
                  <th className="p-3 text-center text-muted-foreground font-medium">المبلغ</th>
                  <th className="p-3 text-center text-muted-foreground font-medium">حذف</th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr><td colSpan={5} className="p-10 text-center text-muted-foreground">لا توجد مصروفات</td></tr>
                ) : (
                  [...expenses].sort((a, b) => b.date?.localeCompare(a.date || '') || 0).map(exp => (
                    <tr key={exp.id} className="border-b border-border/30 hover:bg-white/5 transition-colors">
                      <td className="p-3 text-muted-foreground text-xs">{exp.date}</td>
                      <td className="p-3 font-medium">{exp.description}</td>
                      <td className="p-3 hidden md:table-cell">
                        <Badge className={`text-[10px] ${CATEGORY_COLORS[exp.category] || ''}`}>
                          {CATEGORY_LABELS[exp.category] || exp.category}
                        </Badge>
                      </td>
                      <td className="p-3 text-center text-red-400 font-bold">{parseFloat(exp.amount).toLocaleString()} ج.م</td>
                      <td className="p-3 text-center">
                        <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-red-500/10 hover:text-red-400" onClick={() => handleDeleteExpense(exp.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Unpaid Tab */}
      {activeTab === 'unpaid' && (
        <div className="glass rounded-2xl border border-border/50 overflow-hidden">
          <div className="p-4 border-b border-border/30">
            <h3 className="font-bold text-sm text-orange-400 flex items-center gap-2">
              <DollarSign className="w-4 h-4" /> المبالغ المتبقية على المشتركين
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-orange-500/5">
                  <th className="p-3 text-right text-muted-foreground font-medium">المشترك</th>
                  <th className="p-3 text-center text-muted-foreground font-medium hidden md:table-cell">السعر</th>
                  <th className="p-3 text-center text-muted-foreground font-medium hidden md:table-cell">المدفوع</th>
                  <th className="p-3 text-center text-muted-foreground font-medium">المتبقي</th>
                  <th className="p-3 text-center text-muted-foreground font-medium">دفع</th>
                </tr>
              </thead>
              <tbody>
                {unpaidMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-10 text-center">
                      <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-2" />
                      <p className="text-muted-foreground">جميع المشتركين سددوا بالكامل 🎉</p>
                    </td>
                  </tr>
                ) : (
                  unpaidMembers.map(m => (
                    <tr key={m.id} className="border-b border-border/30 hover:bg-white/5 transition-colors">
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500/30 to-red-500/30 flex items-center justify-center text-xs overflow-hidden">
                            {m.photo ? <img src={m.photo} className="w-full h-full object-cover" /> : m.name?.[0]}
                          </div>
                          <div>
                            <p className="font-medium">{m.name}</p>
                            <p className="text-xs text-muted-foreground">{m.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-center hidden md:table-cell text-muted-foreground">{parseFloat(m.price || 0).toLocaleString()} ج.م</td>
                      <td className="p-3 text-center hidden md:table-cell text-green-400">{parseFloat(m.paid || 0).toLocaleString()} ج.م</td>
                      <td className="p-3 text-center">
                        <Badge className="bg-red-500/20 text-red-400 border-red-500/30 font-bold">
                          {parseFloat(m.remaining).toLocaleString()} ج.م
                        </Badge>
                      </td>
                      <td className="p-3 text-center">
                        <Button
                          size="sm"
                          onClick={() => { setPaymentModal(m); setPayAmount(m.remaining); }}
                          className="bg-gradient-to-l from-green-600 to-emerald-600 rounded-lg text-xs h-8"
                        >
                          <CreditCard className="w-3 h-3 ml-1" /> تسجيل دفع
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      <Dialog open={expenseModal} onOpenChange={setExpenseModal}>
        <DialogContent className="glass-strong border-red-500/20">
          <DialogHeader>
            <DialogTitle className="text-red-400">إضافة مصروف جديد</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddExpense} className="space-y-4 mt-2">
            <div>
              <Label className="text-xs text-muted-foreground">الوصف</Label>
              <Input value={expForm.description} onChange={e => setExpForm({ ...expForm, description: e.target.value })} className="bg-muted/50 border-border/50 rounded-xl h-10" placeholder="إيجار، كهرباء، معدات..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">المبلغ (ج.م)</Label>
                <Input type="number" value={expForm.amount} onChange={e => setExpForm({ ...expForm, amount: e.target.value })} className="bg-muted/50 border-border/50 rounded-xl h-10" placeholder="0" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">التاريخ</Label>
                <Input type="date" value={expForm.date} onChange={e => setExpForm({ ...expForm, date: e.target.value })} className="bg-muted/50 border-border/50 rounded-xl h-10" />
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">الفئة</Label>
              <Select value={expForm.category} onValueChange={v => setExpForm({ ...expForm, category: v })}>
                <SelectTrigger className="bg-muted/50 border-border/50 rounded-xl h-10"><SelectValue /></SelectTrigger>
                <SelectContent className="glass-strong border-purple-500/20">
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full bg-gradient-to-l from-red-600 to-orange-600 rounded-xl">
              إضافة المصروف
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Payment Modal */}
      <Dialog open={!!paymentModal} onOpenChange={() => { setPaymentModal(null); setPayAmount(''); }}>
        <DialogContent className="glass-strong border-green-500/20 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-green-400 flex items-center gap-2">
              <CreditCard className="w-5 h-5" /> تسجيل دفعة
            </DialogTitle>
          </DialogHeader>
          {paymentModal && (
            <div className="space-y-4 mt-2">
              <div className="glass rounded-xl p-4 border border-border/30">
                <p className="font-bold">{paymentModal.name}</p>
                <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-center">
                  <div><p className="text-muted-foreground">السعر</p><p className="text-foreground font-medium mt-1">{parseFloat(paymentModal.price || 0).toLocaleString()} ج.م</p></div>
                  <div><p className="text-muted-foreground">مدفوع</p><p className="text-green-400 font-medium mt-1">{parseFloat(paymentModal.paid || 0).toLocaleString()} ج.م</p></div>
                  <div><p className="text-muted-foreground">متبقي</p><p className="text-red-400 font-bold mt-1">{parseFloat(paymentModal.remaining || 0).toLocaleString()} ج.م</p></div>
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">المبلغ المدفوع الآن</Label>
                <Input
                  type="number"
                  value={payAmount}
                  onChange={e => setPayAmount(e.target.value)}
                  className="bg-muted/50 border-border/50 rounded-xl h-10 mt-1"
                  placeholder="0"
                  max={paymentModal.remaining}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  المتبقي بعد الدفع: <span className="text-orange-400 font-bold">{Math.max(0, parseFloat(paymentModal.remaining) - parseFloat(payAmount || 0)).toLocaleString()} ج.م</span>
                </p>
              </div>
              <div className="flex gap-3">
                <Button onClick={handlePayment} className="flex-1 bg-gradient-to-l from-green-600 to-emerald-600 rounded-xl">
                  <CheckCircle className="w-4 h-4 ml-2" /> تأكيد الدفع
                </Button>
                <Button variant="outline" onClick={() => { setPaymentModal(null); setPayAmount(''); }} className="rounded-xl border-border/50">
                  إلغاء
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}