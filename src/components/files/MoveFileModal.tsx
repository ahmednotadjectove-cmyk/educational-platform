'use client';

import React, { useState, useEffect } from 'react';
import { X, FolderInput, Folder as FolderIcon, Home, Check, AlertCircle } from 'lucide-react';
import { Course, Folder, FileItem } from '@/lib/types';

interface MoveFileModalProps {
  file: FileItem;
  course: Course;
  onSuccess: () => void;
  onClose: () => void;
}

export default function MoveFileModal({
  file,
  course,
  onSuccess,
  onClose,
}: MoveFileModalProps) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(file.folderId || null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchFolders = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/folders?courseId=${course.id}`);
        const data = await res.json();
        setFolders(data.folders || []);
      } catch (e) {
        console.error('Failed to load folders for move modal:', e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchFolders();
  }, [course.id]);

  const handleMove = async () => {
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/files/${file.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderId: selectedFolderId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to move file');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error moving file');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-nexora-card border border-white/10 shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-nexora-orange">
              <FolderInput className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Move File</h3>
              <p className="text-[11px] text-nexora-subtext truncate max-w-[240px]" title={file.name}>
                {file.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-white/5"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="my-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 space-y-3">
          <label className="text-xs font-semibold text-gray-300 block">
            Select Destination Folder
          </label>

          {isLoading ? (
            <div className="py-6 text-center text-xs text-nexora-subtext">Loading folders...</div>
          ) : (
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {/* Course Root Option */}
              <button
                type="button"
                onClick={() => setSelectedFolderId(null)}
                className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                  selectedFolderId === null
                    ? 'border-nexora-orange bg-orange-500/10 text-white'
                    : 'border-white/5 bg-white/5 hover:bg-white/10 text-gray-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Home className="w-4 h-4 text-nexora-orange" />
                  <div>
                    <span className="text-xs font-medium block">Course Root</span>
                    <span className="text-[10px] text-nexora-subtext">Top-level materials</span>
                  </div>
                </div>
                {selectedFolderId === null && <Check className="w-4 h-4 text-nexora-orange shrink-0" />}
              </button>

              {/* Folders in Course */}
              {folders.map((folder) => {
                const isSelected = selectedFolderId === folder.id;
                return (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => setSelectedFolderId(folder.id)}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                      isSelected
                        ? 'border-nexora-orange bg-orange-500/10 text-white'
                        : 'border-white/5 bg-white/5 hover:bg-white/10 text-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <FolderIcon
                        className="w-4 h-4 shrink-0"
                        style={{ color: folder.color || '#FF6B00' }}
                      />
                      <div className="truncate">
                        <span className="text-xs font-medium block truncate">{folder.name}</span>
                        <span className="text-[10px] text-nexora-subtext">
                          {folder.itemCount} {folder.itemCount === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-nexora-orange shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-white/5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-white/10 text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/5 transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleMove}
            disabled={isSubmitting || isLoading || selectedFolderId === (file.folderId || null)}
            className="px-4 py-2 rounded-xl bg-nexora-orange hover:bg-orange-600 disabled:opacity-40 text-xs font-semibold text-white shadow-glow-sm transition-all"
          >
            {isSubmitting ? 'Moving...' : 'Move File'}
          </button>
        </div>
      </div>
    </div>
  );
}
