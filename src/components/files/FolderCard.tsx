'use client';

import React from 'react';
import { Folder as FolderType } from '@/lib/types';
import { Folder, MoreVertical, Trash2 } from 'lucide-react';

interface FolderCardProps {
  folder: FolderType;
  onSelect: (folder: FolderType) => void;
  onDelete?: (folder: FolderType) => void;
  canManage?: boolean;
}

export default function FolderCard({
  folder,
  onSelect,
  onDelete,
  canManage = false,
}: FolderCardProps) {
  return (
    <div
      onClick={() => onSelect(folder)}
      className="p-4 rounded-2xl bg-nexora-card border border-white/10 hover:border-nexora-orange/40 hover:-translate-y-1 active:scale-[0.99] transition-all duration-200 cursor-pointer group flex items-center justify-between"
    >
      <div className="flex items-center gap-3.5 overflow-hidden">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/5 transition-transform group-hover:scale-105"
          style={{ backgroundColor: `${folder.color || '#FF6B00'}22` }}
        >
          <Folder
            className="w-5 h-5 transition-colors"
            style={{ color: folder.color || '#FF6B00' }}
          />
        </div>

        <div className="truncate">
          <h4 className="text-xs font-semibold text-white group-hover:text-nexora-orange transition-colors truncate">
            {folder.name}
          </h4>
          <p className="text-[11px] text-nexora-subtext mt-0.5 flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-nexora-orange/60" />
            <span>{folder.itemCount} {folder.itemCount === 1 ? 'item' : 'items'}</span>
          </p>
        </div>
      </div>

      {canManage && onDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (confirm(`Delete folder "${folder.name}" and all contents?`)) {
              onDelete(folder);
            }
          }}
          className="p-1.5 rounded-lg opacity-80 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-all shrink-0"
          title="Delete folder"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
