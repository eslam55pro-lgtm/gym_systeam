import React, { useState, useEffect } from 'react';
import { Menu, Bell, LogOut, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getMembers, clearSession } from '@/lib/gymStorage';
import { useNavigate } from 'react-router-dom';

export default function TopNavbar({ onMenuClick }) {
  const [time, setTime] = useState(new Date());
  const [notifications, setNotifications] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const members = getMembers();
    const now = new Date();
    const alerts = [];

    members.forEach(m => {
      if (!m.endDate) return;
      const end = new Date(m.endDate);
      const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));

      if (diff < 0) {
        alerts.push({ type: 'expired', member: m.name, message: `انتهى اشتراك ${m.name}`, color: 'text-red-400' });
      } else if (diff <= 3) {
        alerts.push({ type: 'expiring', member: m.name, message: `اشتراك ${m.name} ينتهي خلال ${diff} يوم`, color: 'text-yellow-400' });
      } else if (diff <= 7) {
        alerts.push({ type: 'warning', member: m.name, message: `اشتراك ${m.name} ينتهي خلال ${diff} أيام`, color: 'text-orange-400' });
      }

      if (m.remaining && parseFloat(m.remaining) > 0) {
        alerts.push({ type: 'payment', member: m.name, message: `${m.name} عليه مبلغ متبقي: ${m.remaining} ج.م`, color: 'text-blue-400' });
      }
    });

    setNotifications(alerts);
  }, []);

  const handleLogout = () => {
    clearSession();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 glass border-b border-border/50 px-4 md:px-6 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onMenuClick}
            className="lg:hidden hover:bg-purple-500/10"
          >
            <Menu className="w-5 h-5" />
          </Button>

          {/* Clock */}
          <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4 text-purple-400" />
            <span className="font-mono">{time.toLocaleTimeString('ar-EG')}</span>
            <span className="text-xs">|</span>
            <span>{time.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Notifications */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="relative hover:bg-purple-500/10">
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <Badge className="absolute -top-1 -left-1 h-5 w-5 p-0 flex items-center justify-center bg-red-500 text-[10px] neon-pulse">
                    {notifications.length}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 glass-strong border-purple-500/20 p-0" align="start">
              <div className="p-3 border-b border-border/50">
                <h3 className="font-bold text-sm">التنبيهات ({notifications.length})</h3>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="p-4 text-center text-sm text-muted-foreground">لا توجد تنبيهات</p>
                ) : (
                  notifications.slice(0, 10).map((n, i) => (
                    <div key={i} className="p-3 border-b border-border/30 hover:bg-white/5 transition-colors">
                      <p className={`text-sm ${n.color}`}>{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>

          {/* Logout */}
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleLogout}
            className="hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}