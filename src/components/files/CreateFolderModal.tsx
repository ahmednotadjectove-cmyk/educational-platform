'use client';

import React, { useState } from 'react';
import { X, FolderPlus, AlertCircle } from 'lucide-react';
import { Course, Folder } from '@/lib/types';

interface CreateFolderModalProps {
  course: Course;
  parentFolder?: Folder | null;
  onSuccess: () => void;
  onClose: () => void;
}

const COLOR_OPTIONS = [
  '#FF6B00', // vivid orange
  '#FF8838', // lighter orange
  '#E65600', // deep orange
  '#3B82F6', // blue
  '#10B981', // emerald
  '#8B5CF6', // purple
];

export default function CreateFolderModal({
  course,
  parentFolder,
  onSuccess,
  onClose,
}: CreateFolderModalProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#FF6B00');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Folder name is required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          courseId: course.id,
          parentFolderId: parentFolder?.id || null,
          color,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create folder');

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error creating folder');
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
              <FolderPlus className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-white">Create New Folder</h3>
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

        <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
          <div>
            <label className="font-semibold text-gray-300 block mb-1">Folder Name</label>
            <input
              type="text"
              placeholder="e.g. Week 03 - Paxos & Raft Consensus"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="font-semibold text-gray-300 block mb-1.5">Folder Accent Color</label>
            <div className="flex items-center gap-2.5">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-xl transition-transform ${
                    color === c ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-nexora-card' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-white/10 font-medium text-gray-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-nexora-orange hover:bg-orange-600 disabled:opacity-50 text-white font-semibold shadow-glow-sm transition-all"
            >
              {isSubmitting ? 'Creating...' : 'Create Folder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
