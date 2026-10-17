'use client';

import React, { useState } from 'react';
import { User } from '@/lib/types';
import { ShieldCheck, GraduationCap, BookOpen, ChevronDown, Check } from 'lucide-react';

interface RoleSwitcherProps {
  currentUser: User | null;
  availableUsers: User[];
  onUserChange: (user: User) => void;
}

export default function RoleSwitcher({ currentUser, availableUsers, onUserChange }: RoleSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);

  const getRoleIcon = (role?: string) => {
    switch (role) {
      case 'admin':
        return <ShieldCheck className="w-3.5 h-3.5 text-nexora-orange" />;
      case 'instructor':
        return <BookOpen className="w-3.5 h-3.5 text-amber-400" />;
      case 'student':
        return <GraduationCap className="w-3.5 h-3.5 text-blue-400" />;
      default:
        return null;
    }
  };

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'admin':
        return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
      case 'instructor':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'student':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      default:
        return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-nexora-card hover:bg-nexora-charcoal border border-white/10 text-xs font-medium text-gray-200 transition-all focus:outline-none focus:ring-1 focus:ring-nexora-orange"
      >
        <div className="flex items-center gap-1.5">
          {getRoleIcon(currentUser?.role)}
          <span className="capitalize font-semibold text-white">{currentUser?.role || 'Guest'}</span>
        </div>
        <span className="text-gray-400 text-[11px] hidden sm:inline truncate max-w-[120px]">
          {currentUser?.name}
        </span>
        <ChevronDown className="w-3 h-3 text-gray-400" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-nexora-card border border-white/10 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-3 py-2 border-b border-white/5 mb-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-nexora-subtext">
              Switch Persona (RBAC Simulation)
            </p>
          </div>
          <div className="space-y-1">
            {availableUsers.map((u) => {
              const active = currentUser?.id === u.id;
              return (
                <button
                  key={u.id}
                  onClick={() => {
                    onUserChange(u);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left p-2 rounded-xl flex items-center justify-between text-xs transition-all ${
                    active ? 'bg-orange-500/10 border border-orange-500/30' : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-nexora-charcoal border border-white/10 flex items-center justify-center font-bold text-nexora-orange">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-white leading-tight">{u.name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-medium border ${getRoleBadge(
                            u.role
                          )}`}
                        >
                          {getRoleIcon(u.role)}
                          <span className="capitalize">{u.role}</span>
                        </span>
                        {u.isDevSample && (
                          <span className="text-[9px] text-gray-500 px-1 bg-black/40 rounded">Sample</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {active && <Check className="w-4 h-4 text-nexora-orange" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
