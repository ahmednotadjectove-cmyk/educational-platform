'use client';

import React, { useState, useRef } from 'react';
import { Upload, X, AlertCircle, HardDrive, Cloud, CheckCircle2, Lock } from 'lucide-react';
import { Course, Folder } from '@/lib/types';

interface FileUploaderProps {
  course: Course;
  currentFolder?: Folder | null;
  onSuccess: () => void;
  onClose: () => void;
}

export default function FileUploader({
  course,
  currentFolder,
  onSuccess,
  onClose,
}: FileUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [storageTarget, setStorageTarget] = useState<'local' | 'google-drive'>('local');
  const [isRestricted, setIsRestricted] = useState(false);
  const [tags, setTags] = useState('Lecture, Fall2024');
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setErrorMessage(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMessage('Please select a file to upload.');
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('courseId', course.id);
    if (currentFolder) {
      formData.append('folderId', currentFolder.id);
    }
    formData.append('isRestricted', isRestricted ? 'true' : 'false');
    formData.append('storageTarget', storageTarget);
    formData.append('tags', tags);

    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload file');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Upload error');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl bg-nexora-card border border-white/10 shadow-2xl overflow-hidden p-6 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-nexora-orange" />
              Upload Academic Material
            </h3>
            <p className="text-xs text-nexora-subtext mt-0.5">
              Course: <span className="text-gray-300 font-semibold">{course.code}</span>
              {currentFolder && ` / Folder: ${currentFolder.name}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-white/5"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="my-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleUpload} className="space-y-4 mt-4">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
              isDragOver
                ? 'border-nexora-orange bg-orange-500/5 shadow-glow-sm'
                : 'border-white/10 hover:border-nexora-orange/50 hover:bg-white/5'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setFile(e.target.files[0]);
                  setErrorMessage(null);
                }
              }}
            />

            {file ? (
              <div className="flex items-center justify-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                <div className="text-left">
                  <p className="text-xs font-semibold text-white">{file.name}</p>
                  <p className="text-[11px] text-gray-400">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.type || 'Custom format'}
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <Upload className="w-8 h-8 text-nexora-orange/80 mx-auto mb-2" />
                <p className="text-xs font-semibold text-white">
                  Click to browse or drag & drop material here
                </p>
                <p className="text-[11px] text-nexora-subtext mt-1">
                  Supported: PDF, PPTX, DOCX, Code (.py, .js), Media (.mp4, .png), ZIP (Max 50MB)
                </p>
              </div>
            )}
          </div>

          {/* Storage Target Selection */}
          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1.5">
              Target Storage Backend
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStorageTarget('local')}
                className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs font-medium transition-all ${
                  storageTarget === 'local'
                    ? 'bg-orange-500/10 border-nexora-orange text-white shadow-glow-sm'
                    : 'bg-nexora-charcoal/40 border-white/5 text-gray-400 hover:text-white'
                }`}
              >
                <HardDrive className="w-4 h-4 text-emerald-400" />
                <span>Local Server Disk</span>
              </button>

              <button
                type="button"
                onClick={() => setStorageTarget('google-drive')}
                className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs font-medium transition-all ${
                  storageTarget === 'google-drive'
                    ? 'bg-orange-500/10 border-nexora-orange text-white shadow-glow-sm'
                    : 'bg-nexora-charcoal/40 border-white/5 text-gray-400 hover:text-white'
                }`}
              >
                <Cloud className="w-4 h-4 text-blue-400" />
                <span>Google Drive v3 API</span>
              </button>
            </div>
          </div>

          {/* Access Restriction Toggle */}
          <div className="p-3 rounded-xl bg-nexora-charcoal/40 border border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                <Lock className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">Restrict Material Access</p>
                <p className="text-[11px] text-nexora-subtext">
                  Only enrolled students and instructors can download or preview
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={isRestricted}
              onChange={(e) => setIsRestricted(e.target.checked)}
              className="w-4 h-4 rounded text-nexora-orange bg-black/40 border-white/20 focus:ring-nexora-orange focus:ring-offset-0 cursor-pointer"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1">
              Comma-Separated Tags
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="e.g. Slide, Midterm, Raft"
              className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange/60"
            />
          </div>

          {/* Submit */}
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-white/10 text-xs font-medium text-gray-400 hover:text-white hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading || !file}
              className="px-5 py-2 rounded-xl bg-nexora-orange hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-semibold shadow-glow-sm hover:shadow-glow-md transition-all flex items-center gap-2"
            >
              {isUploading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Start Upload</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
