import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DollarSign } from 'lucide-react';
import { saveMember } from '@/lib/gymStorage';

export default function PaymentModal({ open, onOpenChange, member, onSaved }) {
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (open && member) setAmount(String(parseFloat(member.remaining) || 0));
  }, [open, member]);

  if (!member) return null;

  const remaining = parseFloat(member.remaining) || 0;
  const paying = parseFloat(amount) || 0;
  const afterPay = Math.max(0, remaining - paying);

  const handleSave = () => {
    if (!paying || paying <= 0) return;
    const newPaid = (parseFloat(member.paid) || 0) + paying;
    const newRemaining = Math.max(0, (parseFloat(member.price) || 0) - newPaid);
    saveMember({ ...member, paid: String(newPaid), remaining: String(newRemaining) });
    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong border-green-500/20 max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-green-400 flex items-center gap-2">
            <DollarSign className="w-5 h-5" /> تسجيل دفعة
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="glass rounded-xl p-4 border border-border/30 space-y-1">
            <p className="font-bold">{member.name}</p>
            <p className="text-sm text-muted-foreground">{member.phone}</p>
            <div className="flex justify-between mt-2 text-sm">
              <span className="text-muted-foreground">إجمالي الاشتراك:</span>
              <span className="font-medium">{member.price || 0} ج.م</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">المدفوع:</span>
              <span className="text-green-400 font-medium">{member.paid || 0} ج.م</span>
            </div>
            <div className="flex justify-between text-sm font-bold">
              <span className="text-red-400">المتبقي:</span>
              <span className="text-red-400">{remaining} ج.م</span>
            </div>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">مبلغ الدفعة (ج.م)</Label>
            <Input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              max={remaining}
              className="bg-muted/50 border-border/50 focus:border-green-500/50 h-11 rounded-xl text-lg font-bold text-center"
              placeholder="0"
            />
          </div>

          {paying > 0 && (
            <div className="glass rounded-xl p-3 border border-green-500/20 bg-green-500/5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">بعد الدفع يتبقى:</span>
                <span className={`font-bold ${afterPay === 0 ? 'text-green-400' : 'text-yellow-400'}`}>
                  {afterPay} ج.م {afterPay === 0 ? '✓' : ''}
                </span>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Button
              onClick={handleSave}
              disabled={!paying || paying <= 0}
              className="flex-1 bg-green-600 hover:bg-green-500 rounded-xl h-11 font-bold"
            >
              <DollarSign className="w-4 h-4 ml-1" /> تأكيد الدفع
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-xl border-border/50">
              إلغاء
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}