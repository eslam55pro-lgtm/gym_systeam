import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, UserCheck, DollarSign, FileText, 
  Settings, Database, X, Dumbbell, ScanLine
} from 'lucide-react';
import { getSettings } from '@/lib/gymStorage';

const navItems = [
  { path: '/', label: 'لوحة التحكم', icon: LayoutDashboard },
  { path: '/members', label: 'المشتركين', icon: Users },
  { path: '/checkin', label: 'تسجيل الحضور', icon: ScanLine },
  { path: '/attendance', label: 'سجل الحضور', icon: UserCheck },
  { path: '/finance', label: 'المالية', icon: DollarSign },
  { path: '/reports', label: 'التقارير', icon: FileText },
  { path: '/backup', label: 'النسخ الاحتياطي', icon: Database },
  { path: '/settings', label: 'الإعدادات', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const location = useLocation();
  const settings = getSettings();

  return (
    <>
      {/* Overlay */}
      {open && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden" 
          onClick={onClose} 
        />
      )}

      <aside className={`
        fixed top-0 right-0 h-full w-72 z-50
        glass-strong
        transition-transform duration-300 ease-in-out
        lg:translate-x-0
        ${open ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
        flex flex-col
      `}>
        {/* Logo */}
        <div className="p-6 flex items-center justify-between border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center neon-glow">
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold neon-text bg-gradient-to-l from-purple-400 to-blue-400 bg-clip-text text-transparent">
                {settings.gymName || 'PowerFit'}
              </h1>
              <p className="text-xs text-muted-foreground">نظام إدارة الجيم</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 hover:text-purple-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl
                  transition-all duration-200 group
                  ${isActive 
                    ? 'bg-gradient-to-l from-purple-500/20 to-blue-500/20 text-purple-300 neon-glow border border-purple-500/30' 
                    : 'hover:bg-white/5 text-muted-foreground hover:text-foreground'}
                `}
              >
                <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-purple-400' : 'group-hover:text-purple-400'}`} />
                <span className="font-medium text-sm">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-border/50">
          <div className="text-center text-xs text-muted-foreground">
            <p>PowerFit Gym System v1.0</p>
          </div>
        </div>
      </aside>
    </>
  );
}