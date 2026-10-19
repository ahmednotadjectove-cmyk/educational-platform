'use client';

import React, { useState, useEffect } from 'react';
import { Cloud, CheckCircle, RefreshCw, Key, Shield, ExternalLink, Unlink, FolderSync } from 'lucide-react';

export default function GoogleDriveSyncView() {
  const [settings, setSettings] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);

  const [authUrl, setAuthUrl] = useState<string | null>(null);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/drive/auth');
      const data = await res.json();
      setSettings(data.settings);
      setAuthUrl(data.authUrl);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleLiveOAuth = () => {
    if (authUrl && !authUrl.includes('client_id=&')) {
      window.location.href = authUrl;
    } else {
      alert(
        'Google OAuth Client ID is not configured in Vercel environment variables. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel, or use the Demo Simulation mode.'
      );
    }
  };

  const handleConnectMock = async () => {
    setIsConnecting(true);
    try {
      const res = await fetch('/api/drive/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'connect_mock' }),
      });
      const data = await res.json();
      setSettings(data.settings);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Disconnect Google Drive integration?')) return;
    setIsConnecting(true);
    try {
      const res = await fetch('/api/drive/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'disconnect' }),
      });
      const data = await res.json();
      setSettings(data.settings);
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20">
            Cloud Storage Bridge
          </span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-tight mt-1">
          Google Drive v3 API Integration
        </h2>
        <p className="text-xs text-nexora-subtext mt-0.5">
          Synchronize large course video lectures, research datasets, and student lab materials via Google Cloud.
        </p>
      </div>

      {/* Status Card */}
      <div className="p-6 rounded-3xl bg-nexora-card border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-glow-sm">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
            <Cloud className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">Google Drive Service Status</h3>
              {settings?.connected ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-semibold">
                  <CheckCircle className="w-3 h-3" />
                  Connected & Authorized
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-500/10 text-gray-400 border border-gray-500/20 text-[10px] font-semibold">
                  Offline / Not Connected
                </span>
              )}
            </div>

            <p className="text-xs text-nexora-subtext mt-1">
              {settings?.connected
                ? `Active account: ${settings.accountEmail || 'prof.vance@nexora.edu'}`
                : 'Connect your institutional Google account to enable bidirectional streaming and direct Drive imports.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {settings?.connected ? (
            <button
              onClick={handleDisconnect}
              disabled={isConnecting}
              className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold border border-red-500/20 transition-all flex items-center gap-2"
            >
              <Unlink className="w-3.5 h-3.5" />
              <span>Disconnect Drive</span>
            </button>
          ) : (
            <>
              <button
                onClick={handleLiveOAuth}
                disabled={isConnecting}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-glow-sm transition-all flex items-center gap-2"
                title="Connect via official Google OAuth 2.0"
              >
                <Cloud className="w-4 h-4" />
                <span>Authorize with Google (Live OAuth)</span>
              </button>
              <button
                onClick={handleConnectMock}
                disabled={isConnecting}
                className="px-3.5 py-2.5 rounded-xl bg-nexora-charcoal/80 hover:bg-white/10 text-gray-300 text-xs font-medium border border-white/10 transition-all flex items-center gap-2"
                title="Connect in simulated mode without Google Cloud credentials"
              >
                <span>Demo Simulation Mode</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Instructions Card for Google Cloud Setup */}
      <div className="p-6 rounded-2xl bg-nexora-card border border-white/10 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-white/5">
          <Key className="w-4 h-4 text-nexora-orange" />
          <h3 className="text-sm font-bold text-white">
            Google Cloud Console OAuth 2.0 Credentials Setup Guide
          </h3>
        </div>

        <div className="space-y-3 text-xs text-gray-300 leading-relaxed">
          <p>
            To use live production Google Drive API rather than local simulation mode, configure the following in your Google Cloud Project:
          </p>

          <ol className="list-decimal list-inside space-y-2 text-nexora-subtext">
            <li>
              Navigate to <strong className="text-white">Google Cloud Console</strong> (<a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" className="text-nexora-orange underline">console.cloud.google.com</a>) and create or select a project.
            </li>
            <li>
              Enable the <strong className="text-white">Google Drive API</strong> under <span className="text-gray-300">APIs & Services &gt; Library</span>.
            </li>
            <li>
              Under <strong className="text-white">OAuth consent screen</strong>, configure App Name as <em>Nexora Academy</em>, select <em>Internal</em> (or External with test users), and add scope <code className="px-1.5 py-0.5 rounded bg-black/40 text-orange-300 font-mono">https://www.googleapis.com/auth/drive.file</code>.
            </li>
            <li>
              Go to <strong className="text-white">Credentials &gt; Create Credentials &gt; OAuth client ID</strong>.
            </li>
            <li>
              Set Application type to <strong className="text-white">Web application</strong>.
            </li>
            <li>
              Add Authorized redirect URI: <code className="px-1.5 py-0.5 rounded bg-black/40 text-orange-300 font-mono">http://localhost:3000/api/drive/callback</code>.
            </li>
            <li>
              Copy the resulting <code className="text-white">Client ID</code> and <code className="text-white">Client Secret</code> into your <code className="text-orange-400">.env</code> file.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
