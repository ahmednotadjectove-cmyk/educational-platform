'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  X,
  AlertCircle,
  HardDrive,
  Cloud,
  CheckCircle2,
  Lock,
  Pause,
  RotateCcw,
  FileText,
  Video,
  Folder as FolderIcon,
  RefreshCw,
  Search,
} from 'lucide-react';
import { Course, Folder, DriveItem } from '@/lib/types';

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
  // Tabs: 'upload' | 'drive-import'
  const [activeTab, setActiveTab] = useState<'upload' | 'drive-import'>('upload');

  // Course Folders & Target Folder
  const [availableFolders, setAvailableFolders] = useState<Folder[]>([]);
  const [targetFolderId, setTargetFolderId] = useState<string | null>(currentFolder?.id || null);

  // File Upload State
  const [file, setFile] = useState<File | null>(null);
  const [storageTarget, setStorageTarget] = useState<'local' | 'google-drive'>('local');
  const [isRestricted, setIsRestricted] = useState(false);
  const [tags, setTags] = useState('Lecture, AcademicMaterial');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCancelled, setIsCancelled] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // Cancellation and Progress Refs
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const activeUploadIdRef = useRef<string | null>(null);
  const isCancelledRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Drive Import State
  const [driveItems, setDriveItems] = useState<DriveItem[]>([]);
  const [selectedDriveItem, setSelectedDriveItem] = useState<DriveItem | null>(null);
  const [isDriveLoading, setIsDriveLoading] = useState(false);
  const [driveSearch, setDriveSearch] = useState('');
  const [isDriveImporting, setIsDriveImporting] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  // Load Google Drive files when tab is switched to 'drive-import'
  useEffect(() => {
    if (activeTab === 'drive-import' && driveItems.length === 0) {
      loadDriveFiles();
    }
  }, [activeTab]);

  // Load available course folders for folder selection
  useEffect(() => {
    const fetchFolders = async () => {
      try {
        const res = await fetch(`/api/folders?courseId=${course.id}`);
        const data = await res.json();
        setAvailableFolders(data.folders || []);
      } catch (e) {
        console.error('Failed to load course folders in uploader:', e);
      }
    };
    fetchFolders();
  }, [course.id]);

  const loadDriveFiles = async () => {
    setIsDriveLoading(true);
    setDriveError(null);
    try {
      const res = await fetch('/api/drive/files');
      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'DRIVE_AUTH_FAILED' || res.status === 401) {
          throw new Error('Google Drive authorization required. Please link your account or use direct upload.');
        }
        throw new Error(data.error || 'Failed to fetch Drive items.');
      }
      setDriveItems(data.items || []);
    } catch (err: any) {
      setDriveError(err.message || 'Error communicating with Google Drive.');
    } finally {
      setIsDriveLoading(false);
    }
  };

  const handleDriveImport = async () => {
    if (!selectedDriveItem) return;
    setIsDriveImporting(true);
    setDriveError(null);

    try {
      const res = await fetch('/api/drive/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driveFileId: selectedDriveItem.id,
          fileName: selectedDriveItem.name,
          mimeType: selectedDriveItem.mimeType,
          sizeBytes: selectedDriveItem.size || 1024 * 512,
          courseId: course.id,
          folderId: targetFolderId || null,
          isRestricted,
          tags: tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : ['Google Drive'],
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to import file.');

      setIsSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 700);
    } catch (err: any) {
      setDriveError(err.message || 'Import failed.');
    } finally {
      setIsDriveImporting(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setErrorMessage(null);
      setIsCancelled(false);
    }
  };

  // Cancel Upload Handler
  const handleCancelUpload = async () => {
    isCancelledRef.current = true;
    setIsCancelled(true);
    setIsUploading(false);
    setStatusMessage('Upload cancelled by user.');

    if (xhrRef.current) {
      try {
        xhrRef.current.abort();
      } catch (e) {
        // ignore
      }
      xhrRef.current = null;
    }

    if (activeUploadIdRef.current) {
      try {
        await fetch(`/api/files/chunk?uploadId=${activeUploadIdRef.current}`, { method: 'DELETE' });
      } catch (e) {
        // ignore
      }
      activeUploadIdRef.current = null;
    }
  };

  // Upload Logic: Automatically chooses direct upload (< 3.5MB), resumable Drive upload, or 3MB chunked slices
  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMessage('Please select a file to upload.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setErrorMessage(null);
    setIsCancelled(false);
    isCancelledRef.current = false;
    setStatusMessage('Preparing material for upload...');

    const CHUNK_SIZE = 3 * 1024 * 1024; // 3 MB chunks (comfortably below Vercel's 4.5 MB limit)
    const totalBytes = file.size;

    try {
      // 1. Google Drive direct resumable upload flow (for large files to Google Drive)
      if (storageTarget === 'google-drive' && totalBytes > CHUNK_SIZE) {
        setStatusMessage('Requesting direct Google Drive upload session...');
        const sessionRes = await fetch('/api/drive/upload-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            fileSize: file.size,
            courseId: course.id,
            folderId: currentFolder?.id || null,
          }),
        });

        const sessionData = await sessionRes.json();

        if (!sessionRes.ok) {
          if (sessionData.code === 'DRIVE_AUTH_FAILED' || sessionRes.status === 401) {
            throw new Error(
              'Google Drive authorization failed or expired. Please link your Google account in Settings, or switch to Local Server Disk.'
            );
          }
          throw new Error(sessionData.error || 'Failed to initialize Google Drive upload session.');
        }

        // If direct Google Drive Resumable URL was returned
        if (sessionData.mode === 'google-drive-direct' && sessionData.uploadUrl) {
          setStatusMessage('Streaming directly to Google Drive cloud servers...');

          await new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhrRef.current = xhr;

            xhr.upload.onprogress = (event) => {
              if (event.lengthComputable) {
                const percent = Math.round((event.loaded / event.total) * 100);
                setUploadProgress(percent);
                const loadedMB = (event.loaded / (1024 * 1024)).toFixed(1);
                const totalMB = (event.total / (1024 * 1024)).toFixed(1);
                setStatusMessage(`Uploading to Google Drive: ${loadedMB} MB / ${totalMB} MB (${percent}%)`);
              }
            };

            xhr.onload = async () => {
              if (xhr.status >= 200 && xhr.status < 300) {
                try {
                  const driveData = JSON.parse(xhr.responseText);
                  setStatusMessage('Verifying file integrity and size on Google Drive...');

                  // Register and verify file record in platform database
                  const regRes = await fetch('/api/files', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      driveFileId: driveData.id,
                      fileName: file.name,
                      fileType: file.type || 'application/octet-stream',
                      fileSize: file.size,
                      courseId: course.id,
                      folderId: targetFolderId || null,
                      isRestricted,
                      storageTarget: 'google-drive',
                      tags,
                    }),
                  });

                  const regData = await regRes.json();
                  if (!regRes.ok) {
                    throw new Error(regData.error || 'Failed to verify and save file metadata.');
                  }

                  resolve();
                } catch (e: any) {
                  reject(e);
                }
              } else if (xhr.status === 308) {
                reject(new Error('Upload incomplete: Google Drive only received a partial stream. Please retry.'));
              } else {
                reject(new Error(`Google Drive returned HTTP ${xhr.status}: ${xhr.statusText || 'Upload failed'}`));
              }
            };

            xhr.onerror = () => reject(new Error('Network connection lost while streaming to Google Drive.'));
            xhr.onabort = () => reject(new Error('Upload cancelled.'));

            xhr.open('PUT', sessionData.uploadUrl, true);
            xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
            xhr.setRequestHeader('Content-Range', `bytes 0-${file.size - 1}/${file.size}`);
            xhr.send(file);
          });

          setUploadProgress(100);
          setIsSuccess(true);
          setTimeout(() => {
            onSuccess();
            onClose();
          }, 800);
          return;
        }
      }

      // 2. Chunked upload flow for files > CHUNK_SIZE (Local storage or Drive fallback)
      if (totalBytes > CHUNK_SIZE) {
        const totalChunks = Math.ceil(totalBytes / CHUNK_SIZE);
        const uploadId = `up_${Date.now()}_${Math.random().toString(36).substr(2, 8)}`;
        activeUploadIdRef.current = uploadId;

        setStatusMessage(`Processing large file in ${totalChunks} secure chunks...`);

        for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
          if (isCancelledRef.current) {
            throw new Error('Upload cancelled.');
          }

          const start = chunkIndex * CHUNK_SIZE;
          const end = Math.min(start + CHUNK_SIZE, totalBytes);
          const chunkBlob = file.slice(start, end);

          // Convert slice to Base64
          const chunkBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const res = reader.result as string;
              const idx = res.indexOf(',');
              resolve(idx !== -1 ? res.substring(idx + 1) : res);
            };
            reader.onerror = () => reject(new Error('Failed to read file chunk.'));
            reader.readAsDataURL(chunkBlob);
          });

          const chunkRes = await fetch('/api/files/chunk', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uploadId,
              chunkIndex,
              totalChunks,
              chunkData: chunkBase64,
              fileName: file.name,
              fileType: file.type || 'application/octet-stream',
              fileSize: file.size,
              courseId: course.id,
              folderId: targetFolderId || null,
              isRestricted,
              storageTarget,
              tags,
            }),
          });

          if (!chunkRes.ok) {
            const errData = await chunkRes.json();
            throw new Error(errData.error || `Chunk ${chunkIndex + 1}/${totalChunks} upload failed.`);
          }

          const progressPercent = Math.round(((chunkIndex + 1) / totalChunks) * 100);
          setUploadProgress(progressPercent);
          const uploadedMB = (end / (1024 * 1024)).toFixed(1);
          const totalMB = (totalBytes / (1024 * 1024)).toFixed(1);
          setStatusMessage(`Uploaded chunk ${chunkIndex + 1} of ${totalChunks} (${uploadedMB} MB / ${totalMB} MB)`);
        }

        activeUploadIdRef.current = null;
        setUploadProgress(100);
        setIsSuccess(true);
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 800);
        return;
      }

      // 3. Fast direct single-request upload for files <= CHUNK_SIZE (e.g. small PDF, docx, code)
      setStatusMessage('Reading file data...');
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          const commaIndex = result.indexOf(',');
          resolve(commaIndex !== -1 ? result.substring(commaIndex + 1) : result);
        };
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
      });

      setStatusMessage('Sending file to server...');
      setUploadProgress(50);

      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileData: base64Data,
          fileName: file.name,
          fileType: file.type || 'application/octet-stream',
          fileSize: file.size,
          courseId: course.id,
          folderId: targetFolderId || null,
          isRestricted,
          storageTarget,
          tags,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'DRIVE_AUTH_FAILED' || res.status === 401) {
          throw new Error('Google Drive authorization required. Reconnect Drive in settings or select Local Disk.');
        }
        throw new Error(data.error || `Upload failed with status ${res.status}`);
      }

      setUploadProgress(100);
      setIsSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 700);
    } catch (err: any) {
      if (err.message === 'Upload cancelled.') {
        setIsCancelled(true);
        setStatusMessage('Upload cancelled.');
      } else {
        setErrorMessage(err.message || 'Upload error');
        setStatusMessage('');
      }
    } finally {
      setIsUploading(false);
      xhrRef.current = null;
    }
  };

  const filteredDriveItems = driveItems.filter((i) =>
    i.name.toLowerCase().includes(driveSearch.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl bg-nexora-card border border-white/10 shadow-2xl overflow-hidden p-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/5">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-nexora-orange" />
              Upload & Import Academic Materials
            </h3>
            <p className="text-xs text-nexora-subtext mt-0.5">
              Course: <span className="text-gray-300 font-semibold">{course.code}</span>
              {' • '}
              Destination:{' '}
              <span className="text-nexora-orange font-semibold">
                {targetFolderId
                  ? availableFolders.find((f) => f.id === targetFolderId)?.name || 'Folder'
                  : 'Course Root'}
              </span>
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isUploading}
            className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 disabled:opacity-30"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 my-4 p-1 rounded-2xl bg-black/40 border border-white/5">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-2 ${
              activeTab === 'upload'
                ? 'bg-nexora-orange text-white shadow-glow-sm'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Upload File
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('drive-import')}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-2 ${
              activeTab === 'drive-import'
                ? 'bg-blue-600 text-white shadow-glow-sm'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            Import from Drive
          </button>
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="my-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex flex-col gap-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMessage}</span>
            </div>
            {errorMessage.includes('Google Drive') && (
              <button
                type="button"
                onClick={() => {
                  setStorageTarget('local');
                  setErrorMessage(null);
                }}
                className="self-start text-[11px] underline font-semibold text-amber-300 hover:text-white"
              >
                Switch to Local Server Storage & Retry
              </button>
            )}
          </div>
        )}

        {/* Upload Cancelled Notification */}
        {isCancelled && (
          <div className="my-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Upload cancelled. You can retry anytime.</span>
            </div>
            <button
              type="button"
              onClick={() => setIsCancelled(false)}
              className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-200 text-[11px] font-semibold hover:bg-amber-500/30"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Success Notification */}
        {isSuccess && (
          <div className="my-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span className="font-semibold">Resource saved and registered successfully!</span>
          </div>
        )}

        {/* TAB 1: UPLOAD FILE */}
        {activeTab === 'upload' && (
          <form onSubmit={handleUpload} className="space-y-4">
            {/* Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              onClick={() => !isUploading && fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
                isDragOver
                  ? 'border-nexora-orange bg-orange-500/5 shadow-glow-sm'
                  : 'border-white/10 hover:border-nexora-orange/50 hover:bg-white/5'
              } ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                disabled={isUploading}
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setFile(e.target.files[0]);
                    setErrorMessage(null);
                    setIsCancelled(false);
                  }
                }}
              />

              {file ? (
                <div className="flex items-center justify-center gap-3">
                  {file.type.includes('video') ? (
                    <Video className="w-6 h-6 text-nexora-orange" />
                  ) : (
                    <FileText className="w-6 h-6 text-emerald-400" />
                  )}
                  <div className="text-left">
                    <p className="text-xs font-semibold text-white break-all">{file.name}</p>
                    <p className="text-[11px] text-gray-400">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.type || 'Academic document'}
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  <Upload className="w-7 h-7 text-nexora-orange/80 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-white">
                    Click to browse or drag & drop material here
                  </p>
                  <p className="text-[11px] text-nexora-subtext mt-1">
                    Supports PDF, MP4 Video (any size), PPTX, DOCX, Code, Audio, ZIP
                  </p>
                </div>
              )}
            </div>

            {/* Live Progress Bar */}
            {isUploading && (
              <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-gray-300 truncate max-w-[280px]">{statusMessage}</span>
                  <span className="text-nexora-orange font-bold shrink-0">{uploadProgress}%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-amber-500 to-nexora-orange h-2 rounded-full transition-all duration-200 shadow-glow-sm"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Target Folder Selection */}
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <FolderIcon className="w-3.5 h-3.5 text-nexora-orange" />
                  <span>Destination Folder</span>
                </span>
                <span className="text-[10px] text-nexora-subtext">
                  {targetFolderId ? 'Selected folder' : 'Course root'}
                </span>
              </label>
              <select
                disabled={isUploading}
                value={targetFolderId || ''}
                onChange={(e) => setTargetFolderId(e.target.value ? e.target.value : null)}
                className="w-full px-3 py-2.5 rounded-xl bg-nexora-charcoal/80 border border-white/10 text-xs text-white focus:outline-none focus:border-nexora-orange/60 transition-all cursor-pointer"
              >
                <option value="">📁 Course Root (Top Level Materials)</option>
                {availableFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    📁 {f.name} ({f.itemCount} {f.itemCount === 1 ? 'item' : 'items'})
                  </option>
                ))}
              </select>
            </div>

            {/* Storage Target Selection */}
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1.5">
                Storage Destination
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => setStorageTarget('local')}
                  className={`p-3 rounded-xl border flex flex-col items-start gap-1 text-xs font-medium transition-all ${
                    storageTarget === 'local'
                      ? 'bg-orange-500/10 border-nexora-orange text-white shadow-glow-sm'
                      : 'bg-nexora-charcoal/40 border-white/5 text-gray-400 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-emerald-400" />
                    <span className="font-semibold">Local Server Storage</span>
                  </div>
                  <span className="text-[10px] text-nexora-subtext text-left">
                    Persistent database / disk (Fast)
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => setStorageTarget('google-drive')}
                  className={`p-3 rounded-xl border flex flex-col items-start gap-1 text-xs font-medium transition-all ${
                    storageTarget === 'google-drive'
                      ? 'bg-orange-500/10 border-nexora-orange text-white shadow-glow-sm'
                      : 'bg-nexora-charcoal/40 border-white/5 text-gray-400 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-blue-400" />
                    <span className="font-semibold">Google Drive v3 API</span>
                  </div>
                  <span className="text-[10px] text-nexora-subtext text-left">
                    Direct Cloud Stream / OAuth
                  </span>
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
                disabled={isUploading}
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
                disabled={isUploading}
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. Lecture, Midterm, Raft"
                className="w-full px-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-nexora-orange/60"
              />
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex justify-end gap-3">
              {isUploading ? (
                <button
                  type="button"
                  onClick={handleCancelUpload}
                  className="px-4 py-2 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-300 transition-all flex items-center gap-2"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Cancel Upload</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-white/10 text-xs font-medium text-gray-400 hover:text-white hover:bg-white/5"
                >
                  Close
                </button>
              )}

              <button
                type="submit"
                disabled={isUploading || !file}
                className="px-5 py-2 rounded-xl bg-nexora-orange hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-semibold shadow-glow-sm hover:shadow-glow-md transition-all flex items-center gap-2"
              >
                {isUploading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Uploading ({uploadProgress}%)</span>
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
        )}

        {/* TAB 2: IMPORT FROM DRIVE */}
        {activeTab === 'drive-import' && (
          <div className="space-y-4">
            {driveError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{driveError}</span>
              </div>
            )}

            {/* Drive Search Bar */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={driveSearch}
                  onChange={(e) => setDriveSearch(e.target.value)}
                  placeholder="Filter Drive files..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-nexora-charcoal/50 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/60"
                />
              </div>
              <button
                type="button"
                onClick={loadDriveFiles}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
                title="Refresh Drive Files"
              >
                <RefreshCw className={`w-4 h-4 ${isDriveLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Drive Files List */}
            <div className="max-h-56 overflow-y-auto space-y-1.5 p-1 rounded-2xl bg-black/30 border border-white/5">
              {isDriveLoading ? (
                <div className="py-10 text-center text-xs text-nexora-subtext">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-400" />
                  Connecting to Google Drive...
                </div>
              ) : filteredDriveItems.length === 0 ? (
                <div className="py-10 text-center text-xs text-nexora-subtext">
                  No files found in Google Drive.
                </div>
              ) : (
                filteredDriveItems.map((item) => {
                  const isSelected = selectedDriveItem?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => !item.isFolder && setSelectedDriveItem(item)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between text-xs cursor-pointer transition-all ${
                        item.isFolder
                          ? 'bg-white/5 border-white/5 opacity-60 cursor-not-allowed'
                          : isSelected
                          ? 'bg-blue-600/20 border-blue-500 text-white shadow-glow-sm'
                          : 'bg-nexora-charcoal/40 border-white/5 text-gray-300 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        {item.isFolder ? (
                          <FolderIcon className="w-4 h-4 text-amber-400 shrink-0" />
                        ) : item.mimeType?.includes('video') ? (
                          <Video className="w-4 h-4 text-purple-400 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                        )}
                        <span className="truncate font-medium">{item.name}</span>
                      </div>
                      <div className="text-[10px] text-gray-400 shrink-0 ml-2">
                        {item.size ? `${(item.size / (1024 * 1024)).toFixed(1)} MB` : ''}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Selected File Details */}
            {selectedDriveItem && (
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200 flex items-center justify-between">
                <div>
                  <p className="font-semibold truncate max-w-[280px]">{selectedDriveItem.name}</p>
                  <p className="text-[10px] text-blue-300">
                    Ready to import into course: {course.code}
                  </p>
                </div>
                <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              </div>
            )}

            {/* Target Folder Selection for Drive Import */}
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
                disabled={isDriveImporting}
                value={targetFolderId || ''}
                onChange={(e) => setTargetFolderId(e.target.value ? e.target.value : null)}
                className="w-full px-3 py-2.5 rounded-xl bg-nexora-charcoal/80 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500/60 transition-all cursor-pointer"
              >
                <option value="">📁 Course Root (Top Level Materials)</option>
                {availableFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    📁 {f.name} ({f.itemCount} {f.itemCount === 1 ? 'item' : 'items'})
                  </option>
                ))}
              </select>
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
                className="w-4 h-4 rounded text-blue-500 bg-black/40 border-white/20 focus:ring-blue-500 focus:ring-offset-0 cursor-pointer"
              />
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-white/10 text-xs font-medium text-gray-400 hover:text-white hover:bg-white/5"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleDriveImport}
                disabled={isDriveImporting || !selectedDriveItem}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold shadow-glow-sm hover:shadow-glow-md transition-all flex items-center gap-2"
              >
                {isDriveImporting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Importing...</span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Import Material</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
