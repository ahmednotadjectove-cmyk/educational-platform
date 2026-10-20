'use client';

import React, { useState, useEffect } from 'react';
import { DriveItem, Course, Folder } from '@/lib/types';
import { Cloud, X, Folder as FolderIcon, FileText, Check, AlertCircle, RefreshCw, Lock } from 'lucide-react';

interface DriveImportModalProps {
  course: Course;
  currentFolder?: Folder | null;
  onSuccess: () => void;
  onClose: () => void;
}

export default function DriveImportModal({
  course,
  currentFolder,
  onSuccess,
  onClose,
}: DriveImportModalProps) {
  const [items, setItems] = useState<DriveItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<DriveItem | null>(null);
  const [availableFolders, setAvailableFolders] = useState<Folder[]>([]);
  const [targetFolderId, setTargetFolderId] = useState<string | null>(currentFolder?.id || null);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [isRestricted, setIsRestricted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDriveFiles = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/drive/files');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch Drive items');
      setItems(data.items || []);
    } catch (err: any) {
      setError(err.message || 'Error communicating with Google Drive');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDriveFiles();
    const fetchFolders = async () => {
      try {
        const res = await fetch(`/api/folders?courseId=${course.id}`);
        const data = await res.json();
        setAvailableFolders(data.folders || []);
      } catch (e) {
        console.error('Failed to load folders in Drive modal:', e);
      }
    };
    fetchFolders();
  }, [course.id]);

  const handleImport = async () => {
    if (!selectedItem) return;
    setIsImporting(true);
    setError(null);

    try {
      const res = await fetch('/api/drive/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driveFileId: selectedItem.id,
          fileName: selectedItem.name,
          mimeType: selectedItem.mimeType,
          sizeBytes: selectedItem.size || 1024 * 512,
          courseId: course.id,
          folderId: targetFolderId || null,
          isRestricted,
          tags: ['Google Drive', 'Cloud Sync'],
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to import file');

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Import error');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-3xl bg-nexora-card border border-white/10 shadow-2xl flex flex-col overflow-hidden p-6 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Import from Google Drive</h3>
              <p className="text-xs text-nexora-subtext">
                Target: {course.code} {currentFolder && `> ${currentFolder.name}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchDriveFiles}
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
              title="Refresh Drive files"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="my-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="my-4 flex-1 max-h-72 overflow-y-auto space-y-2">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-nexora-subtext">
              Connecting to Google Drive v3 API...
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-xs text-nexora-subtext">
              No files found in Google Drive root.
            </div>
          ) : (
            items.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => !item.isFolder && setSelectedItem(item)}
                  className={`p-3 rounded-xl border flex items-center justify-between text-xs cursor-pointer transition-all ${
                    item.isFolder
                      ? 'bg-white/5 border-white/5 opacity-70 cursor-not-allowed'
                      : isSelected
                      ? 'bg-blue-500/10 border-blue-500 text-white shadow-glow-sm'
                      : 'bg-nexora-charcoal/40 border-white/5 text-gray-300 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    {item.isFolder ? (
                      <FolderIcon className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                    )}
                    <span className="truncate font-medium">{item.name}</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {item.size && (
                      <span className="text-[11px] text-gray-500">
                        {(item.size / (1024 * 1024)).toFixed(1)} MB
                      </span>
                    )}
                    {isSelected && <Check className="w-4 h-4 text-blue-400" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Options */}
        <div className="pt-3 border-t border-white/5 space-y-3">
          {/* Target Folder Selection */}
          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <FolderIcon className="w-3.5 h-3.5 text-blue-400" />
                <span>Destination Folder</span>
              </span>
              <span className="text-[10px] text-nexora-subtext">
                {targetFolderId ? 'Selected folder' : 'Course root'}
              </span>
            </label>
            <select
              disabled={isImporting}
              value={targetFolderId || ''}
              onChange={(e) => setTargetFolderId(e.target.value ? e.target.value : null)}
              className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/80 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500/60 transition-all cursor-pointer"
            >
              <option value="">📁 Course Root (Top Level Materials)</option>
              {availableFolders.map((f) => (
                <option key={f.id} value={f.id}>
                  📁 {f.name} ({f.itemCount} {f.itemCount === 1 ? 'item' : 'items'})
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center justify-between text-xs text-gray-300 cursor-pointer">
            <span className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Mark as Restricted Course Material</span>
            </span>
            <input
              type="checkbox"
              checked={isRestricted}
              onChange={(e) => setIsRestricted(e.target.checked)}
              className="w-4 h-4 rounded text-nexora-orange bg-black/40 border-white/20"
            />
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-white/10 text-xs font-medium text-gray-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={!selectedItem || isImporting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold shadow-glow-sm transition-all flex items-center gap-2"
            >
              {isImporting ? 'Importing...' : 'Import Selected File'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
