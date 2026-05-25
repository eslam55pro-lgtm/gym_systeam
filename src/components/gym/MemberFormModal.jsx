import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { saveMember, SUBSCRIPTION_TYPES, SUBSCRIPTION_PLANS } from '@/lib/gymStorage';
import { useNeonToast } from './NeonToast';

export default function MemberFormModal({ open, onOpenChange, member, onSaved }) {
  const toast = useNeonToast();
  const [form, setForm] = useState({
    name: '', phone: '', age: '', gender: 'male',
    subscriptionType: '', subscriptionPlan: 'monthly',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '', price: '', paid: '', remaining: '0',
    notes: '', photo: '', sessionsUsed: 0,
  });

  useEffect(() => {
    if (member) {
      setForm({ ...form, ...member });
    } else {
      setForm({
        name: '', phone: '', age: '', gender: 'male',
        subscriptionType: '', subscriptionPlan: 'monthly',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '', price: '', paid: '', remaining: '0',
        notes: '', photo: '', sessionsUsed: 0,
      });
    }
  }, [member, open]);

  useEffect(() => {
    const price = parseFloat(form.price) || 0;
    const paid = parseFloat(form.paid) || 0;
    setForm(f => ({ ...f, remaining: String(Math.max(0, price - paid)) }));
  }, [form.price, form.paid]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setForm(f => ({ ...f, photo: ev.target.result }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.phone) {
      toast('يرجى ملء الاسم ورقم الهاتف', 'error');
      return;
    }
    const saved = saveMember(member ? { ...member, ...form } : form);
    toast(member ? 'تم تعديل المشترك بنجاح' : 'تم إضافة المشترك بنجاح', 'success');
    onSaved(saved);
    onOpenChange(false);
  };

  const inputClass = "bg-muted/50 border-border/50 focus:border-purple-500/50 h-10 rounded-xl";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong border-purple-500/20 max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="neon-text">{member ? 'تعديل مشترك' : 'إضافة مشترك جديد'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {/* Photo */}
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-muted/50 border border-border/50 overflow-hidden flex items-center justify-center">
              {form.photo ? (
                <img src={form.photo} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl text-muted-foreground">👤</span>
              )}
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">صورة المشترك</Label>
              <Input type="file" accept="image/*" onChange={handlePhotoUpload} className="text-xs mt-1" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">الاسم بالكامل *</Label>
              <Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className={inputClass} placeholder="الاسم" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">رقم الهاتف *</Label>
              <Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className={inputClass} placeholder="01xxxxxxxxx" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">العمر</Label>
              <Input type="number" value={form.age} onChange={e => setForm({...form, age: e.target.value})} className={inputClass} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">النوع</Label>
              <Select value={form.gender} onValueChange={v => setForm({...form, gender: v})}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent className="glass-strong border-purple-500/20">
                  <SelectItem value="male">ذكر</SelectItem>
                  <SelectItem value="female">أنثى</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">نوع الاشتراك</Label>
              <Select value={form.subscriptionType} onValueChange={v => setForm({...form, subscriptionType: v})}>
                <SelectTrigger className={inputClass}><SelectValue placeholder="اختر" /></SelectTrigger>
                <SelectContent className="glass-strong border-purple-500/20">
                  {SUBSCRIPTION_TYPES.map(s => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">نظام الاشتراك</Label>
              <Select value={form.subscriptionPlan} onValueChange={v => setForm({...form, subscriptionPlan: v})}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent className="glass-strong border-purple-500/20">
                  {SUBSCRIPTION_PLANS.map(p => (
                    <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">تاريخ البداية</Label>
              <Input type="date" value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} className={inputClass} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">تاريخ النهاية</Label>
              <Input type="date" value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value})} className={inputClass} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">السعر</Label>
              <Input type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} className={inputClass} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">المدفوع</Label>
              <Input type="number" value={form.paid} onChange={e => setForm({...form, paid: e.target.value})} className={inputClass} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">المتبقي</Label>
              <Input value={form.remaining} readOnly className={`${inputClass} text-red-400`} />
            </div>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">ملاحظات</Label>
            <Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} className="bg-muted/50 border-border/50 rounded-xl" rows={2} />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="submit" className="flex-1 bg-gradient-to-l from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-xl neon-glow">
              {member ? 'حفظ التعديلات' : 'إضافة المشترك'}
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="rounded-xl border-border/50">
              إلغاء
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}