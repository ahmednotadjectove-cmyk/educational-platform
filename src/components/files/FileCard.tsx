'use client';

import React from 'react';
import { FileItem } from '@/lib/types';
import {
  FileText,
  FileCode,
  FileSpreadsheet,
  FileArchive,
  FileVideo,
  FileImage,
  File,
  Download,
  Eye,
  Lock,
  Unlock,
  Trash2,
  Cloud,
  HardDrive,
  FolderInput,
} from 'lucide-react';

interface FileCardProps {
  file: FileItem & { hasAccess?: boolean; accessRestrictionReason?: string };
  onPreview: (file: FileItem) => void;
  onDownload: (file: FileItem) => void;
  onToggleRestricted?: (file: FileItem) => void;
  onDelete?: (file: FileItem) => void;
  onMove?: (file: FileItem) => void;
  canManage?: boolean;
}

export default function FileCard({
  file,
  onPreview,
  onDownload,
  onToggleRestricted,
  onDelete,
  onMove,
  canManage = false,
}: FileCardProps) {
  const getFileIcon = (ext: string) => {
    switch (ext.toLowerCase()) {
      case 'pdf':
        return <FileText className="w-5 h-5 text-red-400" />;
      case 'py':
      case 'js':
      case 'ts':
      case 'json':
      case 'html':
      case 'css':
        return <FileCode className="w-5 h-5 text-emerald-400" />;
      case 'xls':
      case 'xlsx':
      case 'csv':
        return <FileSpreadsheet className="w-5 h-5 text-green-400" />;
      case 'zip':
      case 'tar':
      case 'gz':
        return <FileArchive className="w-5 h-5 text-amber-400" />;
      case 'mp4':
      case 'mov':
        return <FileVideo className="w-5 h-5 text-purple-400" />;
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'webp':
        return <FileImage className="w-5 h-5 text-cyan-400" />;
      default:
        return <File className="w-5 h-5 text-nexora-orange" />;
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const hasAccess = file.hasAccess !== false;

  return (
    <div
      className={`p-4 rounded-2xl bg-nexora-card border transition-all duration-200 group flex flex-col justify-between ${
        hasAccess
          ? 'border-white/10 hover:border-nexora-orange/40 hover:-translate-y-1'
          : 'border-red-500/20 bg-red-950/10 opacity-75'
      }`}
    >
      <div>
        {/* Header Badges */}
        <div className="flex items-center justify-between mb-3 text-[10px]">
          <div className="flex items-center gap-1.5">
            {file.storageProvider === 'google-drive' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                <Cloud className="w-3 h-3" />
                Google Drive
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                <HardDrive className="w-3 h-3" />
                Local Storage
              </span>
            )}
          </div>

          <div>
            {file.isRestricted ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium">
                <Lock className="w-2.5 h-2.5" />
                Restricted
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 text-gray-400 border border-white/10 font-medium">
                <Unlock className="w-2.5 h-2.5" />
                Public
              </span>
            )}
          </div>
        </div>

        {/* File Name & Icon */}
        <div className="flex items-start gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-nexora-charcoal border border-white/5 flex items-center justify-center shrink-0">
            {getFileIcon(file.extension)}
          </div>
          <div className="overflow-hidden">
            <h4
              title={file.name}
              className="text-xs font-semibold text-white group-hover:text-nexora-orange transition-colors truncate"
            >
              {file.name}
            </h4>
            <p className="text-[11px] text-nexora-subtext mt-0.5">
              {formatSize(file.sizeBytes)} • {file.uploaderName}
            </p>
          </div>
        </div>

        {/* Tags */}
        {file.tags && file.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-4">
            {file.tags.slice(0, 3).map((tag, i) => (
              <span
                key={i}
                className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-gray-400 border border-white/5"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer & Actions */}
      <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-nexora-subtext">
        <span>{file.downloadCount} dl</span>

        <div className="flex items-center gap-1">
          {hasAccess ? (
            <>
              <button
                onClick={() => onPreview(file)}
                title="Preview material"
                className="p-1.5 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white transition-all"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => onDownload(file)}
                title="Download file"
                className="p-1.5 rounded-lg hover:bg-orange-500/20 text-nexora-orange hover:text-orange-400 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <span
              className="text-[10px] text-amber-400 font-medium px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20"
              title={file.accessRestrictionReason}
            >
              Enroll to Access
            </span>
          )}

          {canManage && (
            <>
              {onMove && (
                <button
                  onClick={() => onMove(file)}
                  title="Move to folder"
                  className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-nexora-orange transition-all"
                >
                  <FolderInput className="w-3.5 h-3.5" />
                </button>
              )}

              {onToggleRestricted && (
                <button
                  onClick={() => onToggleRestricted(file)}
                  title={file.isRestricted ? 'Make public' : 'Make restricted'}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-amber-400 transition-all"
                >
                  {file.isRestricted ? (
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                </button>
              )}

              {onDelete && (
                <button
                  onClick={() => {
                    if (confirm(`Delete file "${file.name}"?`)) {
                      onDelete(file);
                    }
                  }}
                  title="Delete file"
                  className="p-1.5 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
