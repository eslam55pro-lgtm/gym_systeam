import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Dumbbell, Eye, EyeOff, Lock, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { saveSession, getSession } from '@/lib/gymStorage';

const ADMIN_USER = 'admin';
const ADMIN_PASS = 'admin123';

export default function GymAuth() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (getSession()) navigate('/');
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    await new Promise(r => setTimeout(r, 1500));

    if (username === ADMIN_USER && password === ADMIN_PASS) {
      saveSession();
      navigate('/');
    } else {
      setError('اسم المستخدم أو كلمة المرور غير صحيحة');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen animated-bg flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px]" />

      {loading ? (
        <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center neon-glow-strong float-animation">
            <Dumbbell className="w-10 h-10 text-white" />
          </div>
          <div className="w-48 h-1 mx-auto rounded-full overflow-hidden bg-muted">
            <motion.div
              className="h-full bg-gradient-to-l from-purple-500 to-blue-500 rounded-full"
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 1.5 }}
            />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">جاري تحميل النظام...</p>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="glass-strong rounded-3xl p-8 neon-glow border-glow">
            <div className="text-center mb-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center neon-glow">
                <Dumbbell className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold bg-gradient-to-l from-purple-400 to-blue-400 bg-clip-text text-transparent">
                PowerFit Gym
              </h2>
              <p className="text-sm text-muted-foreground mt-1">نظام إدارة الجيم الاحترافي</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">اسم المستخدم</label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                  <Input
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="admin"
                    className="pr-10 bg-muted/50 border-border/50 focus:border-purple-500/50 h-12 rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">كلمة المرور</label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                  <Input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pr-10 pl-10 bg-muted/50 border-border/50 focus:border-purple-500/50 h-12 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox checked={remember} onCheckedChange={setRemember} className="border-purple-500/50" />
                <label className="text-sm text-muted-foreground">تذكرني</label>
              </div>

              {error && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-red-400 text-center">
                  {error}
                </motion.p>
              )}

              <Button
                type="submit"
                className="w-full h-12 rounded-xl bg-gradient-to-l from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 font-bold text-base neon-glow"
              >
                تسجيل الدخول
              </Button>

              <p className="text-xs text-center text-muted-foreground mt-4">
                المستخدم: admin | كلمة المرور: admin123
              </p>
            </form>
          </div>
        </motion.div>
      )}
    </div>
  );
}