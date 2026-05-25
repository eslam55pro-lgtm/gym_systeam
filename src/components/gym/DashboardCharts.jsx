import React, { useMemo } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { getMembers, getAttendance, getExpenses, SUBSCRIPTION_TYPES } from '@/lib/gymStorage';

const COLORS = ['#8b5cf6', '#3b82f6', '#06b6d4', '#ec4899', '#f59e0b', '#10b981', '#f43f5e'];

export default function DashboardCharts() {
  const chartData = useMemo(() => {
    const members = getMembers();
    const attendance = getAttendance();
    const expenses = getExpenses();

    // Monthly revenue (last 6 months)
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('ar-EG', { month: 'short' });
      const revenue = members
        .filter(m => m.createdAt && m.createdAt.startsWith(key))
        .reduce((s, m) => s + (parseFloat(m.paid) || 0), 0);
      const exp = expenses
        .filter(e => e.date && e.date.startsWith(key))
        .reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
      months.push({ name: label, الإيرادات: revenue, المصروفات: exp, الأرباح: revenue - exp });
    }

    // Subscription types distribution
    const typeCounts = {};
    members.forEach(m => {
      const sub = SUBSCRIPTION_TYPES.find(s => s.value === m.subscriptionType);
      const label = sub ? sub.category : 'أخرى';
      typeCounts[label] = (typeCounts[label] || 0) + 1;
    });
    const pieData = Object.entries(typeCounts).map(([name, value]) => ({ name, value }));

    // Weekly attendance (last 7 days)
    const weekData = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('ar-EG', { weekday: 'short' });
      const count = attendance.filter(a => a.date === key).length;
      weekData.push({ name: label, الحضور: count });
    }

    return { months, pieData, weekData };
  }, []);

  const tooltipStyle = {
    contentStyle: { background: 'rgba(15,15,30,0.9)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: '12px', direction: 'rtl' },
    labelStyle: { color: '#a78bfa' },
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Revenue Chart */}
      <div className="glass rounded-2xl p-5 border border-border/50">
        <h3 className="font-bold text-sm mb-4 text-purple-400">الإيرادات والمصروفات</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData.months}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" />
            <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 12 }} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} />
            <Tooltip {...tooltipStyle} />
            <Legend />
            <Bar dataKey="الإيرادات" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            <Bar dataKey="المصروفات" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Attendance Chart */}
      <div className="glass rounded-2xl p-5 border border-border/50">
        <h3 className="font-bold text-sm mb-4 text-blue-400">الحضور الأسبوعي</h3>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData.weekData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(59,130,246,0.1)" />
            <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 12 }} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} />
            <Tooltip {...tooltipStyle} />
            <Line type="monotone" dataKey="الحضور" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Subscription Types Pie */}
      <div className="glass rounded-2xl p-5 border border-border/50">
        <h3 className="font-bold text-sm mb-4 text-cyan-400">أنواع الاشتراكات</h3>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie data={chartData.pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
              {chartData.pieData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip {...tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Profit Chart */}
      <div className="glass rounded-2xl p-5 border border-border/50">
        <h3 className="font-bold text-sm mb-4 text-emerald-400">الأرباح الشهرية</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData.months}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.1)" />
            <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 12 }} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} />
            <Tooltip {...tooltipStyle} />
            <Bar dataKey="الأرباح" fill="#10b981" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}