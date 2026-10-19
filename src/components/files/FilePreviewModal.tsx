'use client';

import React, { useState, useEffect } from 'react';
import { FileItem } from '@/lib/types';
import { X, Download, ExternalLink, FileText, Code2, AlertTriangle, Video } from 'lucide-react';

interface FilePreviewModalProps {
  file: FileItem;
  onClose: () => void;
  onDownload: (file: FileItem) => void;
}

export default function FilePreviewModal({
  file,
  onClose,
  onDownload,
}: FilePreviewModalProps) {
  const [content, setContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const previewUrl = `/api/files/download?id=${file.id}&preview=true`;
  const isVideo =
    ['mp4', 'webm', 'ogg', 'mov', 'm4v'].includes(file.extension.toLowerCase()) ||
    (file.mimeType ? file.mimeType.startsWith('video/') : false);
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(file.extension.toLowerCase());
  const isPdf = file.extension.toLowerCase() === 'pdf';
  const isTextOrCode = ['py', 'js', 'ts', 'json', 'txt', 'md', 'html', 'css', 'csv'].includes(
    file.extension.toLowerCase()
  );

  const formatSize = (bytes: number) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  useEffect(() => {
    if (isTextOrCode) {
      setIsLoading(true);
      fetch(previewUrl)
        .then((res) => {
          if (!res.ok) throw new Error('Unauthorized or file cannot be previewed');
          return res.text();
        })
        .then((text) => {
          setContent(text);
          setIsLoading(false);
        })
        .catch((err) => {
          setError(err.message);
          setIsLoading(false);
        });
    } else {
      setIsLoading(false);
    }
  }, [file.id, previewUrl, isTextOrCode]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl h-[85vh] rounded-3xl bg-nexora-card border border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between bg-nexora-darker/60">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-nexora-orange shrink-0">
              {isVideo ? (
                <Video className="w-5 h-5" />
              ) : isTextOrCode ? (
                <Code2 className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>
            <div className="truncate">
              <h3 className="text-sm font-bold text-white truncate">{file.name}</h3>
              <p className="text-[11px] text-nexora-subtext">
                Uploaded by {file.uploaderName} • {formatSize(file.sizeBytes)} •{' '}
                {file.storageProvider === 'google-drive' ? 'Google Drive' : 'Local Storage'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onDownload(file)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-nexora-orange hover:bg-orange-600 text-white text-xs font-semibold shadow-glow-sm transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>

            {file.externalUrl && (
              <a
                href={file.externalUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/5 transition-all"
                title="Open original location"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/5 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Preview Body */}
        <div className="flex-1 bg-black/40 overflow-auto p-4 flex items-center justify-center">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-nexora-orange/30 border-t-nexora-orange rounded-full animate-spin" />
              <p className="text-xs text-nexora-subtext">Streaming preview securely...</p>
            </div>
          ) : error ? (
            <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-center max-w-md">
              <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-white mb-1">Preview Unavailable</h4>
              <p className="text-xs text-red-300 mb-4">{error}</p>
              <button
                onClick={() => onDownload(file)}
                className="px-4 py-2 rounded-xl bg-nexora-orange text-white text-xs font-semibold"
              >
                Download Directly Instead
              </button>
            </div>
          ) : isVideo ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-2">
              <video
                key={file.id}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-[68vh] rounded-2xl bg-black border border-white/10 shadow-2xl object-contain focus:outline-none"
                src={previewUrl}
              >
                Your browser does not support HTML5 video playback.
              </video>
              <div className="mt-2.5 text-[11px] text-nexora-subtext flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Secure Stream • {file.name} ({formatSize(file.sizeBytes)})</span>
              </div>
            </div>
          ) : isImage ? (
            <img
              src={previewUrl}
              alt={file.name}
              className="max-h-full max-w-full object-contain rounded-xl shadow-lg border border-white/10"
            />
          ) : isPdf ? (
            <iframe
              src={`${previewUrl}#toolbar=0`}
              title={file.name}
              className="w-full h-full rounded-xl border border-white/10 bg-white"
            />
          ) : isTextOrCode ? (
            <pre className="w-full h-full p-4 rounded-xl bg-nexora-darker border border-white/10 text-gray-200 font-mono text-xs overflow-auto leading-relaxed whitespace-pre-wrap">
              {content || 'No text content.'}
            </pre>
          ) : (
            <div className="text-center p-8">
              <FileText className="w-12 h-12 text-nexora-orange mx-auto mb-3 opacity-80" />
              <h4 className="text-sm font-bold text-white mb-1">Binary File Preview Not Supported</h4>
              <p className="text-xs text-nexora-subtext mb-4 max-w-sm">
                Direct browser rendering is not available for .{file.extension} files. Download the file to view it in an external application.
              </p>
              <button
                onClick={() => onDownload(file)}
                className="px-5 py-2.5 rounded-xl bg-nexora-orange text-white text-xs font-semibold shadow-glow-sm hover:shadow-glow-md transition-all inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Download {file.name}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
