import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  icon: LucideIcon;
  trend?: string;
  glow?: boolean;
  onClick?: () => void;
}

export default function StatCard({
  title,
  value,
  subValue,
  icon: Icon,
  trend,
  glow = false,
  onClick,
}: StatCardProps) {
  return (
    <div
      onClick={onClick}
      className={`p-6 rounded-2xl bg-nexora-card border border-white/10 relative overflow-hidden transition-all duration-200 hover:border-nexora-orange/40 hover:-translate-y-1 ${
        onClick ? 'cursor-pointer' : ''
      } ${
        glow ? 'shadow-glow-sm' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-nexora-subtext">{title}</p>
          <h3 className="text-2xl font-bold text-white mt-1.5 tracking-tight">{value}</h3>
          {subValue && <p className="text-xs text-gray-400 mt-1">{subValue}</p>}
        </div>

        <div className="w-11 h-11 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-nexora-orange">
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {trend && (
        <div className="mt-4 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
          <span>{trend}</span>
        </div>
      )}
    </div>
  );
}
