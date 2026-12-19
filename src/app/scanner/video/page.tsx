'use client';

import React, { useState } from 'react';
import { Video as VideoIcon, Upload, Shield, X, RefreshCw, PlayCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner, LoadingBar } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { ScanResultPanel } from '@/components/scanner/ScanResultPanel';
import { useRefreshAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatFileSize, generateScanId } from '@/lib/utils';
import { ScanRecord } from '@/types';

export default function VideoScannerPage() {
  const [selectedVideo, setSelectedVideo] = useState<{
    name: string;
    size: number;
    previewUrl: string;
    file?: File;
  } | null>(null);
  const [error, setError] = useState('');
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'done'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [currentResult, setCurrentResult] = useState<ScanRecord | null>(null);

  const refreshState = useRefreshAppState();
  const toast = useToast();

  const handleFileSelect = (file: File) => {
    setError('');
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file (MP4, WebM, MOV).');
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setSelectedVideo({
      name: file.name,
      size: file.size,
      previewUrl,
      file,
    });
    setScanState('idle');
    setCurrentResult(null);
  };

  const loadSampleVideo = () => {
    setError('');
    setSelectedVideo({
      name: 'Crypto_Giveaway_Livestream_Clip.mp4',
      size: 14889728,
      previewUrl: '',
    });
    setScanState('idle');
    setCurrentResult(null);
  };

  const executeAnalysis = async () => {
    if (!selectedVideo) return;

    setScanState('scanning');
    setScanProgress(20);

    const interval = setInterval(() => {
      setScanProgress((p) => (p >= 85 ? 85 : p + 20));
    }, 180);

    try {
      let res: Response;
      if (selectedVideo.file) {
        const fd = new FormData();
        fd.append('file', selectedVideo.file);
        res = await fetch('/api/scans/video', { method: 'POST', body: fd });
      } else {
        res = await fetch('/api/scans/video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: selectedVideo.name, size: selectedVideo.size }),
        });
      }
      const data = await res.json();
      clearInterval(interval);
      setScanProgress(100);

      if (!res.ok || !data.scan) {
        setError(data.error || 'Video inspection failed.');
        setScanState('idle');
        return;
      }

      setCurrentResult(data.scan);
      setScanState('done');
      await refreshState();
      toast('info', 'Video Analysis Complete', `Verdict: ${data.scan.verdictTitle}`);
    } catch {
      clearInterval(interval);
      setError('Failed to connect to video inspection service.');
      setScanState('idle');
    }
  };

  const handleReset = () => {
    if (selectedVideo?.previewUrl) {
      URL.revokeObjectURL(selectedVideo.previewUrl);
    }
    setSelectedVideo(null);
    setError('');
    setScanState('idle');
    setScanProgress(0);
    setCurrentResult(null);
  };

  return (
    <AppShell>
      <PageHeader
        title="Video Safety & Deepfake Inspection"
        subtitle="Detect AI-generated synthetic voice clones, livestream cryptocurrency scams, and QR wallet frame overlays."
      />

      <div className="mb-6">
        <DemoBanner message="Inspection Scope: Validates real video container magic bytes (MP4/WebM/AVI), SHA-256 hash, embedded metadata URLs, and filename rules. Neural deepfake ML frame inference is not active on this serverless runtime." />
      </div>

      <Card className="mb-8">
        <CardBody className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-border-glass">
            <div>
              <h3 className="text-sm font-semibold text-text-primary">Video Clip Inspector</h3>
              <p className="text-xs text-text-muted">Inspect MP4, WebM, or MOV video clips for deepfakes and scam overlays</p>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={loadSampleVideo} className="text-xs">
              Load Deepfake Clip Sample
            </Button>
          </div>

          {!selectedVideo ? (
            <div className="border-2 border-dashed border-border-glass hover:border-border-subtle rounded-xl p-8 text-center bg-surface-raised/40 transition-all">
              <div className="size-12 rounded-full bg-surface border border-border-glass flex items-center justify-center mx-auto mb-3 text-text-muted">
                <VideoIcon size={22} className="text-primary" />
              </div>
              <h4 className="text-sm font-semibold text-text-primary mb-1">Select video file to inspect</h4>
              <p className="text-xs text-text-muted mb-4">Supported formats: MP4, WebM, MOV (Max 100 MB)</p>

              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface border border-border-glass hover:bg-surface-raised cursor-pointer text-xs font-semibold text-text-primary transition-colors">
                <Upload size={14} />
                <span>Select Video File</span>
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-surface-raised border border-border-glass flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-lg bg-surface border border-border-glass flex items-center justify-center text-primary shrink-0">
                    <VideoIcon size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text-primary truncate max-w-sm">{selectedVideo.name}</p>
                    <p className="text-xs text-text-muted">
                      {formatFileSize(selectedVideo.size)} · Frame sampler ready
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={handleReset} disabled={scanState === 'scanning'} leftIcon={<X size={14} />}>
                    Remove
                  </Button>
                  <Button size="sm" onClick={executeAnalysis} loading={scanState === 'scanning'} leftIcon={<Shield size={14} />}>
                    Analyse Video
                  </Button>
                </div>
              </div>

              {selectedVideo.previewUrl && (
                <div className="max-w-md rounded-xl overflow-hidden border border-border-glass bg-black">
                  <video src={selectedVideo.previewUrl} controls className="w-full max-h-56 object-contain" />
                </div>
              )}
            </div>
          )}

          {error && <p className="text-xs text-risk-high font-medium mt-3">{error}</p>}

          {scanState === 'scanning' && (
            <div className="mt-6 pt-6 border-t border-border-glass space-y-2">
              <LoadingBar progress={scanProgress} label="Hashing binary stream, validating video container headers, and scanning metadata URLs..." />
              <p className="text-[11px] font-mono text-text-muted text-right">{scanProgress}% completed</p>
            </div>
          )}
        </CardBody>
      </Card>

      {scanState === 'done' && currentResult && (
        <ScanResultPanel scan={currentResult} onReset={handleReset} />
      )}
    </AppShell>
  );
}

