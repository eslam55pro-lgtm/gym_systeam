import React from 'react';

export default function StatCard({ title, value, icon: Icon, gradient, subtitle }) {
  return (
    <div className="glass card-3d rounded-2xl p-5 border border-border/50 relative overflow-hidden">
      <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-l ${gradient || 'from-purple-500 to-blue-500'}`} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground mb-1">{title}</p>
          <p className="text-2xl font-bold neon-text">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl bg-gradient-to-br ${gradient || 'from-purple-500/20 to-blue-500/20'}`}>
            <Icon className="w-5 h-5 text-purple-400" />
          </div>
        )}
      </div>
    </div>
  );
}