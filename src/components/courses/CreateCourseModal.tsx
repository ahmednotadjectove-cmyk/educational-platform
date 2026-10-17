'use client';

import React, { useState } from 'react';
import { X, BookOpen, AlertCircle } from 'lucide-react';

interface CreateCourseModalProps {
  onSuccess: () => void;
  onClose: () => void;
}

export default function CreateCourseModal({ onSuccess, onClose }: CreateCourseModalProps) {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Computer Science');
  const [term, setTerm] = useState('Spring 2025');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !title) {
      setError('Course code and title are required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, title, description, category, term }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create course');

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error creating course');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl bg-nexora-card border border-white/10 shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-nexora-orange">
              <BookOpen className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-white">Add New Course</h3>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-gray-300 block mb-1">Course Code</label>
              <input
                type="text"
                placeholder="e.g. CS-401"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange"
                required
              />
            </div>
            <div>
              <label className="font-semibold text-gray-300 block mb-1">Academic Term</label>
              <input
                type="text"
                placeholder="e.g. Spring 2025"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-gray-300 block mb-1">Course Title</label>
            <input
              type="text"
              placeholder="e.g. Neural Networks & Deep Learning"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange"
              required
            />
          </div>

          <div>
            <label className="font-semibold text-gray-300 block mb-1">Department / Category</label>
            <input
              type="text"
              placeholder="e.g. Artificial Intelligence"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-300 block mb-1">Course Description</label>
            <textarea
              rows={3}
              placeholder="Outline the core topics, prerequisites, and learning objectives..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange resize-none"
            />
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
              {isSubmitting ? 'Creating...' : 'Create Course'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
