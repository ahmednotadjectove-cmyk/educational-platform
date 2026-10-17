'use client';

import React from 'react';
import { ChevronRight, Home, Folder } from 'lucide-react';
import { Course, Folder as FolderType } from '@/lib/types';

interface BreadcrumbNavProps {
  selectedCourse: Course | null;
  selectedFolder: FolderType | null;
  onNavigateRoot: () => void;
  onNavigateCourse: (course: Course) => void;
}

export default function BreadcrumbNav({
  selectedCourse,
  selectedFolder,
  onNavigateRoot,
  onNavigateCourse,
}: BreadcrumbNavProps) {
  return (
    <nav className="flex items-center gap-2 text-xs font-medium text-nexora-subtext py-2 overflow-x-auto">
      <button
        onClick={onNavigateRoot}
        className="flex items-center gap-1.5 hover:text-white transition-colors"
      >
        <Home className="w-3.5 h-3.5 text-nexora-orange" />
        <span>Courses</span>
      </button>

      {selectedCourse && (
        <>
          <ChevronRight className="w-3.5 h-3.5 text-gray-600 shrink-0" />
          <button
            onClick={() => onNavigateCourse(selectedCourse)}
            className={`hover:text-white transition-colors truncate max-w-[200px] ${
              !selectedFolder ? 'text-white font-semibold' : ''
            }`}
          >
            {selectedCourse.code}
          </button>
        </>
      )}

      {selectedFolder && (
        <>
          <ChevronRight className="w-3.5 h-3.5 text-gray-600 shrink-0" />
          <div className="flex items-center gap-1 text-white font-semibold truncate max-w-[200px]">
            <Folder className="w-3 h-3 text-nexora-orange shrink-0" />
            <span className="truncate">{selectedFolder.name}</span>
          </div>
        </>
      )}
    </nav>
  );
}
