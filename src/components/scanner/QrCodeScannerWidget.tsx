'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import {
  QrCode, Camera, CameraOff, Upload, Shield, X, CheckCircle,
  ExternalLink, Globe, AlertCircle, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { LoadingBar } from '@/components/ui/Feedback';
import { ScanResultPanel } from '@/components/scanner/ScanResultPanel';
import {
  decodeQrFromFile,
  decodeQrFromDataUrl,
  decodeQrFromImageData,
  evaluateQrPayload,
} from '@/lib/qrAnalyzer';
import { useToast } from '@/lib/toast';
import { useAuth } from '@/lib/auth';
import { useRefreshAppState } from '@/lib/store';
import { formatFileSize } from '@/lib/utils';
import { ScanRecord } from '@/types';

interface QrCodeScannerWidgetProps {
  compact?: boolean;
  onDecodedUrl?: (url: string, scan: ScanRecord) => void;
}

export function QrCodeScannerWidget({ compact = false, onDecodedUrl }: QrCodeScannerWidgetProps) {
  const [mode, setMode] = useState<'upload' | 'camera'>('upload');
  const [selectedImage, setSelectedImage] = useState<{
    name: string;
    size: number;
    previewUrl: string;
    dimensions: string;
    decodedText: string | null;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [error, setError] = useState('');
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'done'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [currentResult, setCurrentResult] = useState<ScanRecord | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const toast = useToast();
  const { user } = useAuth();
  const refreshState = useRefreshAppState();

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const runThreatAnalysis = useCallback(
    async (payload: string | null, sourceName: string, dimensions: string) => {
      setScanState('scanning');
      setScanProgress(25);

      const timer = setInterval(() => {
        setScanProgress((p) => (p >= 85 ? 85 : p + 20));
      }, 140);

      try {
        const res = await fetch('/api/scans/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sourceName, dimensions, qrPayload: payload }),
        });
        const data = await res.json();
        clearInterval(timer);
        setScanProgress(100);

        const result: ScanRecord = res.ok && data.scan
          ? data.scan
          : evaluateQrPayload(payload, sourceName, dimensions);

        setCurrentResult(result);
        setScanState('done');
        if (data?.saved) {
          await refreshState();
        }
        toast(
          result.riskLevel === 'high' ? 'error' : result.riskLevel === 'low' ? 'success' : 'info',
          'QR Code Decoded & Inspected',
          payload ? `Payload: ${payload}` : 'No QR matrix detected in image.'
        );
        if (payload && onDecodedUrl) {
          onDecodedUrl(payload, result);
        }
      } catch {
        clearInterval(timer);
        setScanProgress(100);
        const fallback = evaluateQrPayload(payload, sourceName, dimensions);
        setCurrentResult(fallback);
        setScanState('done');
        if (payload && onDecodedUrl) {
          onDecodedUrl(payload, fallback);
        }
      }
    },
    [onDecodedUrl, refreshState, toast]
  );

  const startCamera = async () => {
    setCameraError('');
    setError('');
    setCurrentResult(null);
    setScanState('idle');

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Please upload a QR image instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;

        if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = decodeQrFromImageData(imageData);
            if (decoded) {
              stopCamera();
              setSelectedImage({
                name: 'Camera_Live_Capture.png',
                size: 0,
                previewUrl: canvas.toDataURL('image/png'),
                dimensions: `${canvas.width} × ${canvas.height} px`,
                decodedText: decoded,
              });
              runThreatAnalysis(decoded, 'Live Camera QR Scan', `${canvas.width} × ${canvas.height} px`);
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to access camera.';
      setCameraError(
        `Camera permission denied or no webcam found (${msg}). You can upload a QR image or test our generated QR samples below.`
      );
      stopCamera();
    }
  };

  const handleFileSelect = async (file: File) => {
    setError('');
    setCurrentResult(null);
    setScanState('idle');
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP, GIF, SVG).');
      return;
    }

    try {
      const { qrData, previewUrl, width, height } = await decodeQrFromFile(file);
      const dims = `${width} × ${height} px`;
      setSelectedImage({
        name: file.name,
        size: file.size,
        previewUrl,
        dimensions: dims,
        decodedText: qrData,
      });
      runThreatAnalysis(qrData, file.name, dims);
    } catch {
      setError('Could not read the image file. Please try another image.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const loadSampleQr = async (kind: 'phishing' | 'safe') => {
    stopCamera();
    setMode('upload');
    setError('');
    setCurrentResult(null);
    const targetUrl =
      kind === 'phishing'
        ? 'https://pay-zone4902-meter-verify.com/pay'
        : 'https://docs.github.com/en/rest/reference/security-advisories';
    const fileName =
      kind === 'phishing' ? 'Parking_Meter_Quishing_QR.png' : 'Official_GitHub_Docs_QR.png';

    try {
      const dataUrl = await QRCode.toDataURL(targetUrl, {
        width: 360,
        margin: 2,
        color: { dark: '#0F172A', light: '#FFFFFF' },
      });
      const { qrData, width, height } = await decodeQrFromDataUrl(dataUrl);
      const dims = `${width} × ${height} px`;
      setSelectedImage({
        name: fileName,
        size: 14200,
        previewUrl: dataUrl,
        dimensions: dims,
        decodedText: qrData,
      });
      runThreatAnalysis(qrData, fileName, dims);
    } catch {
      setError('Could not generate QR sample.');
    }
  };

  const handleReset = () => {
    stopCamera();
    if (selectedImage?.previewUrl && selectedImage.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(selectedImage.previewUrl);
    }
    setSelectedImage(null);
    setError('');
    setCameraError('');
    setScanState('idle');
    setScanProgress(0);
    setCurrentResult(null);
  };

  return (
    <div className="space-y-6">
      <div className="cyber-card p-6">
        {/* Header & Mode Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 mb-5 border-b border-border-glass">
          <div>
            <div className="flex items-center gap-2">
              <QrCode size={20} className="text-primary" />
              <h3 className="text-base font-bold text-text-primary">
                Live JavaScript QR Code Scanner (jsQR Engine)
              </h3>
            </div>
            <p className="text-sm text-text-muted mt-1">
              Decode any QR code using your webcam or uploaded image right in the browser before opening its link.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setMode('upload');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono flex items-center gap-2 transition-all border ${
                mode === 'upload'
                  ? 'bg-primary text-background border-primary shadow-glow'
                  : 'bg-surface border-border-glass text-text-secondary hover:text-text-primary'
              }`}
            >
              <Upload size={15} />
              Upload QR Image
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('camera');
                startCamera();
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono flex items-center gap-2 transition-all border ${
                mode === 'camera'
                  ? 'bg-primary text-background border-primary shadow-glow'
                  : 'bg-surface border-border-glass text-text-secondary hover:text-text-primary'
              }`}
            >
              <Camera size={15} />
              Scan via Camera
            </button>
          </div>
        </div>

        {/* Sample QR Generator Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 mb-5 pb-4 border-b border-border-subtle">
          <span className="text-xs font-mono font-bold uppercase text-text-muted flex items-center gap-1.5">
            <Sparkles size={14} className="text-primary" />
            Test Real Generated QR Codes:
          </span>
          <button
            type="button"
            onClick={() => loadSampleQr('phishing')}
            className="px-3 py-1.5 rounded-lg bg-risk-high/10 hover:bg-risk-high/20 border border-risk-high/30 text-risk-high text-xs font-mono font-bold transition-all"
          >
            🔴 Phishing QR Sample
          </button>
          <button
            type="button"
            onClick={() => loadSampleQr('safe')}
            className="px-3 py-1.5 rounded-lg bg-risk-low/10 hover:bg-risk-low/20 border border-risk-low/30 text-risk-low text-xs font-mono font-bold transition-all"
          >
            🟢 Verified Safe QR Sample
          </button>
        </div>

        {/* Camera Mode */}
        {mode === 'camera' && (
          <div className="space-y-4">
            <div className="relative rounded-2xl overflow-hidden border-2 border-primary/40 bg-black aspect-video max-h-[380px] mx-auto flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              <canvas ref={canvasRef} className="hidden" />

              {cameraActive ? (
                <>
                  {/* Scanning Reticle Overlay */}
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-52 h-52 border-2 border-primary rounded-2xl relative shadow-glow">
                      <div className="absolute inset-x-0 h-0.5 bg-primary animate-scan-beam" />
                    </div>
                  </div>
                  <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-black/75 text-primary text-xs font-mono font-bold flex items-center gap-2">
                    <span className="size-2 rounded-full bg-primary animate-ping" />
                    Point camera at any QR code — auto-detecting…
                  </div>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-risk-high/90 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <CameraOff size={14} /> Stop Camera
                  </button>
                </>
              ) : (
                <div className="p-8 text-center space-y-3">
                  <Camera size={36} className="text-primary mx-auto opacity-80" />
                  <p className="text-sm font-semibold text-white">
                    {cameraError ? 'Camera Unavailable' : 'Ready to start webcam QR scanner'}
                  </p>
                  {cameraError && (
                    <p className="text-xs text-risk-medium max-w-md mx-auto leading-relaxed">{cameraError}</p>
                  )}
                  <Button type="button" size="sm" onClick={startCamera} leftIcon={<Camera size={15} />}>
                    Start Camera Scan
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Upload Mode */}
        {mode === 'upload' && !selectedImage && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
              isDragging
                ? 'border-primary bg-primary/10'
                : 'border-border-glass hover:border-primary/50 bg-surface-raised/50'
            }`}
          >
            <div className="size-14 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center mx-auto mb-3 text-primary">
              <QrCode size={28} />
            </div>
            <h4 className="text-base font-bold text-text-primary mb-1">
              Drop a QR Code Image or Screenshot Here
            </h4>
            <p className="text-sm text-text-muted mb-5">
              Decoded 100% locally in your browser via <code className="text-primary font-mono">jsQR</code> (PNG, JPG, WebP, GIF)
            </p>

            <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-glow cursor-pointer text-sm font-bold">
              <Upload size={16} />
              <span>Choose QR Image File</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                className="hidden"
              />
            </label>
          </div>
        )}

        {/* Selected Preview & Decoded Payload */}
        {selectedImage && (
          <div className="p-4 rounded-xl bg-surface-raised border border-border-glass flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="size-20 rounded-xl bg-white border border-border-glass overflow-hidden flex items-center justify-center shrink-0 p-1">
                {selectedImage.previewUrl ? (
                  <img
                    src={selectedImage.previewUrl}
                    alt="Scanned QR"
                    className="size-full object-contain"
                  />
                ) : (
                  <QrCode size={32} className="text-primary" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-text-primary truncate">{selectedImage.name}</p>
                <p className="text-xs text-text-muted mt-0.5">
                  {selectedImage.size > 0 ? `${formatFileSize(selectedImage.size)} · ` : ''}
                  {selectedImage.dimensions}
                </p>
                {selectedImage.decodedText ? (
                  <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/15 border border-primary/30 text-xs font-mono text-primary break-all">
                    <CheckCircle size={13} className="shrink-0" />
                    <span>Decoded: {selectedImage.decodedText}</span>
                  </div>
                ) : (
                  <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-risk-medium/15 border border-risk-medium/30 text-xs font-mono text-risk-medium">
                    <AlertCircle size={13} className="shrink-0" />
                    <span>No QR pattern detected in image</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {selectedImage.decodedText && /^https?:\/\//i.test(selectedImage.decodedText) && !compact && (
                <Link
                  href={`/scanner/url?q=${encodeURIComponent(selectedImage.decodedText)}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold font-mono transition-all"
                >
                  <Globe size={14} />
                  Open in URL Inspector
                  <ExternalLink size={12} />
                </Link>
              )}
              <Button variant="ghost" size="sm" onClick={handleReset} leftIcon={<X size={14} />}>
                Scan Another
              </Button>
            </div>
          </div>
        )}

        {error && <p className="text-sm text-risk-high font-medium mt-3">{error}</p>}

        {scanState === 'scanning' && (
          <div className="mt-5 pt-5 border-t border-border-glass space-y-2">
            <LoadingBar
              progress={scanProgress}
              label="Decoding QR matrix with jsQR & inspecting destination reputation..."
            />
            <p className="text-xs font-mono text-text-muted text-right">{scanProgress}% completed</p>
          </div>
        )}
      </div>

      {!compact && scanState === 'done' && currentResult && (
        <ScanResultPanel scan={currentResult} onReset={handleReset} isGuest={!user} />
      )}
    </div>
  );
}

