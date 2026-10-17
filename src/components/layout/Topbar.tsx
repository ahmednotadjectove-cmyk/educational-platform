'use client';

import React from 'react';
import { Menu, Search, LogOut, ShieldCheck, GraduationCap, BookOpen } from 'lucide-react';
import { User } from '@/lib/types';
import ThemeToggle from './ThemeToggle';

interface TopbarProps {
  onOpenMobileSidebar: () => void;
  currentUser: User | null;
  onLogout: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  googleDriveConnected?: boolean;
}

export default function Topbar({
  onOpenMobileSidebar,
  currentUser,
  onLogout,
  searchQuery,
  onSearchChange,
  googleDriveConnected = false,
}: TopbarProps) {
  const getRoleIcon = (role?: string) => {
    switch (role) {
      case 'admin':
        return <ShieldCheck className="w-3.5 h-3.5 text-nexora-orange" />;
      case 'instructor':
        return <BookOpen className="w-3.5 h-3.5 text-amber-400" />;
      default:
        return <GraduationCap className="w-3.5 h-3.5 text-blue-400" />;
    }
  };

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'admin':
        return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
      case 'instructor':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default:
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    }
  };

  return (
    <header className="h-20 px-4 sm:px-8 border-b border-white/5 bg-nexora-dark/80 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-xl bg-nexora-card border border-white/10 text-gray-300 hover:text-white"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Search Bar */}
        <div className="relative w-full">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search files, courses, or tags... (Ctrl + K)"
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-nexora-card border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange/60 focus:ring-1 focus:ring-nexora-orange transition-all"
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-4">
        {/* User Persona Badge */}
        {currentUser && (
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-nexora-card border border-white/10 text-xs">
            <div className="w-6 h-6 rounded-full bg-nexora-charcoal border border-white/10 flex items-center justify-center font-bold text-nexora-orange text-[10px]">
              {currentUser.name.charAt(0)}
            </div>
            <div className="hidden sm:block text-left">
              <p className="font-semibold text-white leading-tight truncate max-w-[130px]">{currentUser.name}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-semibold border ${getRoleBadge(
                    currentUser.role
                  )}`}
                >
                  {getRoleIcon(currentUser.role)}
                  <span className="capitalize">{currentUser.role}</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Dark / Light Theme Toggle */}
        <ThemeToggle />

        {/* Sign Out Action */}
        <button
          onClick={onLogout}
          title="Sign Out"
          className="p-2 rounded-xl bg-nexora-card hover:bg-red-500/10 border border-white/10 hover:border-red-500/20 text-gray-400 hover:text-red-400 transition-all flex items-center justify-center"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
