import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, MessageCircle, ChevronDown, ChevronUp, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getMembers, getSettings, sendWhatsAppMessage, SUBSCRIPTION_TYPES } from '@/lib/gymStorage';

export default function RenewalAlertsPanel() {
  const [expanded, setExpanded] = useState(true);
  const [days, setDays] = useState(3);
  const settings = getSettings();

  const expiring = useMemo(() => {
    const now = new Date();
    return getMembers()
      .filter(m => {
        if (!m.endDate) return false;
        const end = new Date(m.endDate);
        const diff = (end - now) / (1000 * 60 * 60 * 24);
        return diff >= 0 && diff <= days;
      })
      .map(m => {
        const daysLeft = Math.ceil((new Date(m.endDate) - now) / (1000 * 60 * 60 * 24));
        const subType = SUBSCRIPTION_TYPES.find(s => s.value === m.subscriptionType);
        return { ...m, daysLeft, subLabel: subType?.label || '-' };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [days]);

  const expired = useMemo(() => {
    const now = new Date();
    return getMembers()
      .filter(m => m.endDate && new Date(m.endDate) < now)
      .map(m => {
        const subType = SUBSCRIPTION_TYPES.find(s => s.value === m.subscriptionType);
        return { ...m, subLabel: subType?.label || '-' };
      });
  }, []);

  const sendRenewalMessage = (member) => {
    if (!member.phone) return;
    const gymName = settings.gymName || 'PowerFit Gym';
    const msg = member.daysLeft !== undefined
      ? `🏋️ *${gymName}*\n\nمرحباً ${member.name}! 👋\n\n⚠️ تنبيه: اشتراكك سينتهي خلال *${member.daysLeft} ${member.daysLeft === 1 ? 'يوم' : 'أيام'}* (${member.endDate})\n\n📋 نوع الاشتراك: ${member.subLabel}\n\nجدد اشتراكك الآن للاستمرار في رحلتك الرياضية! 💪\n\nنتطلع لاستمرارك معنا 🌟`
      : `🏋️ *${gymName}*\n\nمرحباً ${member.name}! 👋\n\n❌ انتهى اشتراكك منذ ${member.endDate}\n\n📋 نوع الاشتراك: ${member.subLabel}\n\nجدد اشتراكك الآن ولا تضيع تقدمك! 💪`;
    sendWhatsAppMessage(member.phone, msg);
  };

  const sendBulkMessages = () => {
    expiring.forEach((m, i) => {
      setTimeout(() => sendRenewalMessage(m), i * 1500);
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl border border-yellow-500/30 overflow-hidden"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-yellow-500/5 transition-colors"
        onClick={() => setExpanded(e => !e)}
      >
        <div className="flex items-center gap-3">
          <Bell className="w-5 h-5 text-yellow-400" />
          <h3 className="font-bold text-yellow-400">تنبيهات التجديد</h3>
          {expiring.length > 0 && (
            <span className="bg-yellow-500/20 text-yellow-400 text-xs font-bold px-2 py-0.5 rounded-full">
              {expiring.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {expiring.length > 0 && (
            <Button
              size="sm"
              onClick={e => { e.stopPropagation(); sendBulkMessages(); }}
              className="bg-green-600 hover:bg-green-500 rounded-lg text-xs h-7 px-3"
            >
              <MessageCircle className="w-3 h-3 ml-1" /> إرسال للكل
            </Button>
          )}
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4">
              {/* Days filter */}
              <div className="flex items-center gap-3 text-sm">
                <span className="text-muted-foreground">عرض اشتراكات تنتهي خلال</span>
                <div className="flex gap-1">
                  {[3, 7, 14].map(d => (
                    <button
                      key={d}
                      onClick={() => setDays(d)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${days === d ? 'bg-yellow-500/30 text-yellow-400' : 'bg-muted/30 text-muted-foreground hover:bg-muted/50'}`}
                    >
                      {d} أيام
                    </button>
                  ))}
                </div>
              </div>

              {/* Near Expiry */}
              {expiring.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-3">✅ لا توجد اشتراكات تنتهي خلال {days} أيام</p>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-medium">⚠️ تنتهي قريباً ({expiring.length})</p>
                  {expiring.map(m => (
                    <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/20">
                      <div>
                        <p className="font-medium text-sm">{m.name}</p>
                        <p className="text-xs text-muted-foreground">{m.phone} — {m.subLabel}</p>
                        <p className="text-xs text-yellow-400 font-bold mt-0.5">
                          {m.daysLeft === 0 ? 'ينتهي اليوم!' : `${m.daysLeft} ${m.daysLeft === 1 ? 'يوم' : 'أيام'} متبقية`}
                        </p>
                      </div>
                      {m.phone && (
                        <Button
                          size="sm"
                          onClick={() => sendRenewalMessage(m)}
                          className="bg-green-600 hover:bg-green-500 rounded-lg text-xs h-8 px-3"
                        >
                          <MessageCircle className="w-3 h-3 ml-1" /> واتساب
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Expired */}
              {expired.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-medium">❌ منتهية ({expired.length})</p>
                  <div className="max-h-48 overflow-y-auto space-y-2">
                    {expired.map(m => (
                      <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-red-500/5 border border-red-500/20">
                        <div>
                          <p className="font-medium text-sm">{m.name}</p>
                          <p className="text-xs text-muted-foreground">{m.phone} — {m.subLabel}</p>
                          <p className="text-xs text-red-400 mt-0.5">انتهى: {m.endDate}</p>
                        </div>
                        {m.phone && (
                          <Button
                            size="sm"
                            onClick={() => sendRenewalMessage(m)}
                            className="bg-green-600 hover:bg-green-500 rounded-lg text-xs h-8 px-3"
                          >
                            <MessageCircle className="w-3 h-3 ml-1" /> واتساب
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}