import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Edit, Trash2, CreditCard, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { getMembers, deleteMember, saveMember, SUBSCRIPTION_TYPES } from '@/lib/gymStorage';
import MemberFormModal from '@/components/gym/MemberFormModal';
import MemberCard from '@/components/gym/MemberCard';
import { useNeonToast } from '@/components/gym/NeonToast';
import PaymentModal from '@/components/gym/PaymentModal';

const PAGE_SIZE = 10;

export default function Members() {
  const toast = useNeonToast();
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editMember, setEditMember] = useState(null);
  const [cardMember, setCardMember] = useState(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [payMember, setPayMember] = useState(null);
  const [payOpen, setPayOpen] = useState(false);

  const loadMembers = () => setMembers(getMembers());
  useEffect(() => { loadMembers(); }, []);

  const filtered = useMemo(() => {
    const now = new Date();
    return members.filter(m => {
      const matchSearch = !search || 
        m.name?.toLowerCase().includes(search.toLowerCase()) ||
        m.phone?.includes(search) ||
        m.id?.toLowerCase().includes(search.toLowerCase());
      
      const isActive = m.endDate && new Date(m.endDate) >= now;
      const matchStatus = statusFilter === 'all' || 
        (statusFilter === 'active' && isActive) || 
        (statusFilter === 'expired' && !isActive);
      
      const matchType = typeFilter === 'all' || m.subscriptionType === typeFilter;
      
      return matchSearch && matchStatus && matchType;
    });
  }, [members, search, statusFilter, typeFilter]);

  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const handleDelete = (id) => {
    deleteMember(id);
    loadMembers();
    toast('تم حذف المشترك', 'success');
  };

  const handleEdit = (member) => {
    setEditMember(member);
    setFormOpen(true);
  };

  const handleViewCard = (member) => {
    setCardMember(member);
    setCardOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold neon-text">
          إدارة المشتركين
        </motion.h2>
        <Button 
          onClick={() => { setEditMember(null); setFormOpen(true); }} 
          className="bg-gradient-to-l from-purple-600 to-blue-600 rounded-xl neon-glow"
        >
          <Plus className="w-4 h-4 ml-2" /> إضافة مشترك
        </Button>
      </div>

      {/* Filters */}
      <div className="glass rounded-2xl p-4 border border-border/50 flex flex-wrap gap-3">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            value={search} 
            onChange={e => { setSearch(e.target.value); setPage(1); }} 
            placeholder="بحث بالاسم، الهاتف، ID..." 
            className="pr-10 bg-muted/50 border-border/50 rounded-xl h-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-36 bg-muted/50 border-border/50 rounded-xl h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="glass-strong border-purple-500/20">
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="active">نشط</SelectItem>
            <SelectItem value="expired">منتهي</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1); }}>
          <SelectTrigger className="w-44 bg-muted/50 border-border/50 rounded-xl h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="glass-strong border-purple-500/20">
            <SelectItem value="all">كل الأنواع</SelectItem>
            {SUBSCRIPTION_TYPES.map(s => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="glass rounded-2xl border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/50 bg-purple-500/5">
                <th className="p-3 text-right font-medium text-muted-foreground">ID</th>
                <th className="p-3 text-right font-medium text-muted-foreground">الاسم</th>
                <th className="p-3 text-right font-medium text-muted-foreground hidden md:table-cell">الهاتف</th>
                <th className="p-3 text-right font-medium text-muted-foreground hidden lg:table-cell">الاشتراك</th>
                <th className="p-3 text-right font-medium text-muted-foreground hidden lg:table-cell">النهاية</th>
                <th className="p-3 text-right font-medium text-muted-foreground">الحالة</th>
                <th className="p-3 text-right font-medium text-muted-foreground hidden md:table-cell">المتبقي</th>
                <th className="p-3 text-center font-medium text-muted-foreground">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-muted-foreground">
                      <div className="text-4xl mb-2">🏋️</div>
                      <p>لا يوجد مشتركين</p>
                    </td>
                  </tr>
                ) : (
                  paginated.map(m => {
                    const isActive = m.endDate && new Date(m.endDate) >= new Date();
                    const subType = SUBSCRIPTION_TYPES.find(s => s.value === m.subscriptionType);
                    const sessionsLeft = subType ? Math.max(0, subType.sessions - (m.sessionsUsed || 0)) : '-';
                    return (
                      <motion.tr
                        key={m.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="border-b border-border/30 hover:bg-white/5 transition-colors"
                      >
                        <td className="p-3 font-mono text-xs text-purple-400">{m.id?.slice(0, 8)}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center text-xs overflow-hidden">
                              {m.photo ? <img src={m.photo} className="w-full h-full object-cover" /> : m.name?.[0]}
                            </div>
                            <span className="font-medium">{m.name}</span>
                          </div>
                        </td>
                        <td className="p-3 hidden md:table-cell text-muted-foreground">{m.phone}</td>
                        <td className="p-3 hidden lg:table-cell text-muted-foreground text-xs">{subType?.label || '-'}</td>
                        <td className="p-3 hidden lg:table-cell text-muted-foreground text-xs">{m.endDate || '-'}</td>
                        <td className="p-3">
                          <Badge className={`text-[10px] ${isActive ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-red-500/20 text-red-400 border-red-500/30'}`}>
                            {isActive ? 'نشط' : 'منتهي'}
                          </Badge>
                        </td>
                        <td className="p-3 hidden md:table-cell">
                         <div className="flex items-center gap-1">
                           <span className={`text-xs ${parseFloat(m.remaining) > 0 ? 'text-red-400' : 'text-green-400'}`}>
                             {m.remaining || 0} ج.م
                           </span>
                           {parseFloat(m.remaining) > 0 && (
                             <Button variant="ghost" size="icon" className="h-6 w-6 hover:bg-green-500/10 hover:text-green-400" onClick={() => { setPayMember(m); setPayOpen(true); }}>
                               <DollarSign className="w-3 h-3" />
                             </Button>
                           )}
                         </div>
                        </td>
                        <td className="p-3">
                         <div className="flex items-center justify-center gap-1">
                           <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-purple-500/10 hover:text-purple-400" onClick={() => handleViewCard(m)}>
                             <CreditCard className="w-3.5 h-3.5" />
                           </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-blue-500/10 hover:text-blue-400" onClick={() => handleEdit(m)}>
                              <Edit className="w-3.5 h-3.5" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-500/10 hover:text-red-400">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="glass-strong border-red-500/20">
                                <AlertDialogHeader>
                                  <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
                                  <AlertDialogDescription>هل أنت متأكد من حذف {m.name}؟ لا يمكن التراجع عن هذا الإجراء.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(m.id)} className="bg-red-600 hover:bg-red-700 rounded-xl">حذف</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-3 border-t border-border/30">
            <span className="text-xs text-muted-foreground">
              عرض {(page-1)*PAGE_SIZE+1} - {Math.min(page*PAGE_SIZE, filtered.length)} من {filtered.length}
            </span>
            <div className="flex gap-1">
              {Array.from({ length: totalPages }, (_, i) => (
                <Button
                  key={i}
                  variant={page === i+1 ? 'default' : 'ghost'}
                  size="icon"
                  className={`h-8 w-8 rounded-lg text-xs ${page === i+1 ? 'bg-purple-600' : ''}`}
                  onClick={() => setPage(i+1)}
                >
                  {i+1}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>

      <MemberFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        member={editMember}
        onSaved={(saved) => {
          loadMembers();
          if (!editMember) {
            // New member — open card immediately
            setCardMember(saved);
            setCardOpen(true);
          }
        }}
      />

      <MemberCard
        open={cardOpen}
        onOpenChange={setCardOpen}
        member={cardMember}
      />

      <PaymentModal
        open={payOpen}
        onOpenChange={setPayOpen}
        member={payMember}
        onSaved={() => { loadMembers(); toast('تم تسجيل الدفع بنجاح', 'success'); }}
      />
    </div>
  );
}