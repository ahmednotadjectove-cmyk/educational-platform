'use client';

import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  FolderOpen,
  CloudUpload,
  BarChart3,
  Shield,
  Layers,
  HardDrive,
  Users,
  LogOut,
  X,
} from 'lucide-react';
import { User } from '@/lib/types';

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  currentUser: User | null;
  onLogout: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  usedBytes?: number;
  quotaBytes?: number;
}

export default function Sidebar({
  currentTab,
  onTabChange,
  currentUser,
  onLogout,
  isOpenMobile,
  onCloseMobile,
  usedBytes = 0,
  quotaBytes = 10737418240, // 10 GB
}: SidebarProps) {
  const isStudent = currentUser?.role === 'student';
  const isAdmin = currentUser?.role === 'admin';

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['admin', 'instructor', 'student'],
    },
    {
      id: 'courses',
      label: isStudent ? 'My Enrolled Courses' : 'Courses & Curriculums',
      icon: BookOpen,
      roles: ['admin', 'instructor', 'student'],
    },
    {
      id: 'files',
      label: 'Resource Explorer',
      icon: FolderOpen,
      roles: ['admin', 'instructor', 'student'],
    },
    {
      id: 'users',
      label: 'User Management',
      icon: Users,
      roles: ['admin'],
    },
    {
      id: 'drive',
      label: 'Google Drive Sync',
      icon: CloudUpload,
      roles: ['admin', 'instructor'],
      badge: 'v3 API',
    },
    {
      id: 'analytics',
      label: 'Storage & Analytics',
      icon: BarChart3,
      roles: ['admin', 'instructor'],
    },
    {
      id: 'security',
      label: 'Security & Audit Logs',
      icon: Shield,
      roles: ['admin'],
    },
  ];

  const allowedNav = navItems.filter(
    (item) => !currentUser || item.roles.includes(currentUser.role)
  );

  const usedMb = (usedBytes / (1024 * 1024)).toFixed(1);
  const quotaGb = (quotaBytes / (1024 * 1024 * 1024)).toFixed(0);
  const percentUsed = Math.min(100, Math.round((usedBytes / quotaBytes) * 100));

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Aside */}
      <aside
        className={`fixed lg:static top-0 left-0 z-50 h-full w-64 bg-nexora-darker border-r border-white/5 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Logo Header */}
          <div className="h-20 px-5 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-nexora-orange to-orange-400 p-0.5 shadow-glow-sm flex items-center justify-center shrink-0">
                <div className="w-full h-full bg-nexora-darker rounded-[10px] flex items-center justify-center">
                  <Layers className="w-5 h-5 text-nexora-orange" />
                </div>
              </div>
              <div className="truncate">
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-white block truncate">
                  Eng.Ahmed Abmaqsoud
                </span>
                <span className="text-[10px] uppercase tracking-wider text-nexora-orange block font-semibold">
                  Educational Platform
                </span>
              </div>
            </div>

            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <div className="px-3 py-6 space-y-1.5">
            <div className="px-3 pb-2">
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                Platform Navigation
              </span>
            </div>

            {allowedNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onTabChange(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                    isActive
                      ? 'bg-nexora-card text-white border border-nexora-orange/40 shadow-glow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive ? 'text-nexora-orange' : 'text-gray-400 group-hover:text-nexora-orange'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20 font-mono">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer info & Logout */}
        <div className="p-3 space-y-3">
          {/* Storage Quota Card */}
          <div className="p-3.5 rounded-2xl bg-nexora-card border border-white/5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-gray-300">
              <div className="flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-nexora-orange" />
                <span>Storage Quota</span>
              </div>
              <span className="text-[11px] text-gray-400">{percentUsed}%</span>
            </div>

            <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-orange-500 to-amber-400 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(2, percentUsed)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] text-gray-400">
              <span>{usedMb} MB used</span>
              <span>{quotaGb} GB cap</span>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white/5 hover:bg-red-500/10 text-gray-400 hover:text-red-400 border border-white/5 hover:border-red-500/20 text-xs font-semibold transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
