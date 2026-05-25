import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  Users, UserCheck, UserX, Clock, DollarSign, TrendingUp, 
  AlertTriangle, Activity, ScanLine, ArrowLeft
} from 'lucide-react';
import StatCard from '@/components/gym/StatCard';
import DashboardCharts from '@/components/gym/DashboardCharts';
import RenewalAlertsPanel from '@/components/gym/RenewalAlertsPanel';
import { getStats } from '@/lib/gymStorage';

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => { setStats(getStats()); }, []);

  if (!stats) return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array(8).fill(0).map((_, i) => (
        <div key={i} className="h-28 rounded-2xl skeleton-shimmer" />
      ))}
    </div>
  );

  const statCards = [
    { title: 'إجمالي المشتركين', value: stats.totalMembers, icon: Users, gradient: 'from-purple-500 to-purple-700' },
    { title: 'الاشتراكات النشطة', value: stats.activeMembers, icon: UserCheck, gradient: 'from-green-500 to-green-700' },
    { title: 'الاشتراكات المنتهية', value: stats.expiredMembers, icon: UserX, gradient: 'from-red-500 to-red-700' },
    { title: 'قريبة من الانتهاء', value: stats.nearExpiry, icon: AlertTriangle, gradient: 'from-yellow-500 to-yellow-700' },
    { title: 'حضور اليوم', value: stats.todayAttendance, icon: Activity, gradient: 'from-cyan-500 to-cyan-700' },
    { title: 'إيرادات اليوم', value: `${stats.todayRevenue} ج.م`, icon: DollarSign, gradient: 'from-blue-500 to-blue-700' },
    { title: 'الإيرادات الشهرية', value: `${stats.monthlyRevenue} ج.م`, icon: TrendingUp, gradient: 'from-indigo-500 to-indigo-700' },
    { title: 'الأرباح', value: `${stats.profit} ج.م`, icon: DollarSign, gradient: 'from-emerald-500 to-emerald-700' },
  ];

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between flex-wrap gap-3"
      >
        <h2 className="text-2xl font-bold neon-text">لوحة التحكم</h2>
        <Link
          to="/checkin"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-purple-600 to-blue-600 text-white text-sm font-bold neon-glow hover:opacity-90 transition-opacity"
        >
          <ScanLine className="w-4 h-4" /> تسجيل حضور
          <ArrowLeft className="w-4 h-4" />
        </Link>
      </motion.div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <StatCard {...card} />
          </motion.div>
        ))}
      </div>

      <DashboardCharts />

      {/* Renewal Alerts Panel */}
      <RenewalAlertsPanel />

      {/* Near Expiry */}
      {stats.nearExpiryMembers?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-5 border border-yellow-500/30"
        >
          <h3 className="font-bold mb-4 text-yellow-400 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            اشتراكات قريبة من الانتهاء
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.nearExpiryMembers.map(m => {
              const daysLeft = Math.ceil((new Date(m.endDate) - new Date()) / (1000 * 60 * 60 * 24));
              return (
                <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/20">
                  <div>
                    <p className="font-medium text-sm">{m.name}</p>
                    <p className="text-xs text-muted-foreground">{m.phone}</p>
                  </div>
                  <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded-lg whitespace-nowrap">
                    {daysLeft} يوم
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Top Attenders */}
      {stats.topAttenders?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-5 border border-border/50"
        >
          <h3 className="font-bold mb-4 text-purple-400 flex items-center gap-2">
            <Activity className="w-5 h-5" />
            أكثر المشتركين حضوراً
          </h3>
          <div className="space-y-2">
            {stats.topAttenders.map((item, i) => (
              <div key={item.member.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors">
                <span className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <p className="font-medium text-sm">{item.member.name}</p>
                </div>
                <span className="text-sm text-purple-400 font-bold">{item.count} حضور</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}