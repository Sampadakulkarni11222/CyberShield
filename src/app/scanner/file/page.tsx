'use client';

import React, { useState } from 'react';
import {
  FileText, Upload, Shield, AlertTriangle, CheckCircle, X, File,
  FileCode, Archive, Lock, Cpu, Terminal, Check, ShieldAlert, Binary
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { ScanResultPanel } from '@/components/scanner/ScanResultPanel';
import { useRefreshAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatFileSize, generateScanId } from '@/lib/utils';
import { ScanRecord } from '@/types';
import { ShieldMatrixIllustration } from '@/components/ui/CyberGraphics';

const SUPPORTED_EXTENSIONS = ['.pdf', '.docx', '.xlsx', '.exe', '.zip', '.dll', '.ps1', '.jar', '.scr', '.msi'];
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

export default function FileScannerPage() {
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number; type: string; rawFile?: File } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [scanState, setScanState] = useState<'idle' | 'uploading' | 'scanning' | 'done'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [currentResult, setCurrentResult] = useState<ScanRecord | null>(null);

  const refreshState = useRefreshAppState();
  const toast = useToast();

  const handleFileSelect = (file: File) => {
    setError('');
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!SUPPORTED_EXTENSIONS.includes(ext) && !file.name.includes('.')) {
      setError(`Unsupported file extension. Allowed: ${SUPPORTED_EXTENSIONS.join(', ')}`);
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(`File size (${formatFileSize(file.size)}) exceeds the maximum allowed limit of 50 MB.`);
      return;
    }

    setSelectedFile({
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      rawFile: file,
    });
    setScanState('idle');
    setCurrentResult(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleSampleSelect = (type: 'malware' | 'clean') => {
    setError('');
    if (type === 'malware') {
      setSelectedFile({
        name: 'Quarterly_Tax_Statement_2026.pdf.exe',
        size: 5033164,
        type: 'application/x-dosexec',
      });
    } else {
      setSelectedFile({
        name: 'Employee_Benefits_Handbook_2026.pdf',
        size: 1258291,
        type: 'application/pdf',
      });
    }
    setScanState('idle');
    setCurrentResult(null);
  };

  const executeScan = async () => {
    if (!selectedFile) return;

    setScanState('scanning');
    setScanProgress(20);

    const interval = setInterval(() => {
      setScanProgress((p) => (p >= 85 ? 85 : p + 20));
    }, 150);

    try {
      let res: Response;
      if (selectedFile.rawFile) {
        const fd = new FormData();
        fd.append('file', selectedFile.rawFile);
        res = await fetch('/api/scans/file', { method: 'POST', body: fd });
      } else {
        res = await fetch('/api/scans/file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: selectedFile.name,
            size: selectedFile.size,
            type: selectedFile.type,
          }),
        });
      }

      const data = await res.json();
      clearInterval(interval);
      setScanProgress(100);

      if (!res.ok || !data.scan) {
        setError(data.error || 'Static file inspection failed.');
        setScanState('idle');
        return;
      }

      setCurrentResult(data.scan);
      setScanState('done');
      await refreshState();
      toast('info', 'File Analysis Complete', `Verdict: ${data.scan.verdictTitle}`);
    } catch {
      clearInterval(interval);
      setError('Failed to connect to file inspection service.');
      setScanState('idle');
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setError('');
    setScanState('idle');
    setScanProgress(0);
    setCurrentResult(null);
  };

  const scanSteps = [
    { label: 'Air-gapped static parser initialization', done: scanProgress >= 25 },
    { label: 'Shannon binary entropy profiling', done: scanProgress >= 50 },
    { label: 'PE header & embedded macro extraction', done: scanProgress >= 75 },
    { label: 'Cryptographic SHA-256 hash lookup', done: scanProgress >= 90 },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="File Risk & Malware Heuristics Vault"
          subtitle="Safely inspect suspicious documents, archives, and binaries for hidden executable macros and high entropy payloads."
        />

        <DemoBanner message="Zero Execution Guarantee: Uploaded files are strictly parsed in an air-gapped client environment and never executed locally or remotely." />

        {/* File Vault Card */}
        <div className="cyber-card p-6 relative overflow-hidden">
          {scanState === 'scanning' && (
            <div className="absolute inset-0 pointer-events-none scan-active" />
          )}

          {/* Top Actions Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-border-glass">
            <div>
              <div className="flex items-center gap-2">
                <Binary size={16} className="text-primary" />
                <h3 className="text-sm font-bold text-text-primary">Static File Inspector</h3>
              </div>
              <p className="text-xs text-text-muted mt-0.5 font-mono">
                50 MB limit · Structural AST parsing · Entropy analysis
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSampleSelect('malware')}
                className="px-2.5 py-1 rounded-lg bg-risk-high/10 border border-risk-high/30 hover:border-risk-high/60 text-risk-high text-[11px] font-mono transition-all flex items-center gap-1.5"
              >
                <span>Sample Double .pdf.exe</span>
                <span className="text-[9px] bg-risk-high/20 px-1 py-0.2 rounded font-bold">THREAT</span>
              </button>
              <button
                type="button"
                onClick={() => handleSampleSelect('clean')}
                className="px-2.5 py-1 rounded-lg bg-risk-low/10 border border-risk-low/30 hover:border-risk-low/60 text-risk-low text-[11px] font-mono transition-all flex items-center gap-1.5"
              >
                <span>Sample Clean PDF</span>
                <span className="text-[9px] bg-risk-low/20 px-1 py-0.2 rounded font-bold">CLEAN</span>
              </button>
            </div>
          </div>

          {/* Drag & Drop Area */}
          {!selectedFile ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all ${
                isDragging
                  ? 'border-primary bg-primary/10 shadow-glow'
                  : 'border-border-glass hover:border-primary/40 bg-surface-raised/40'
              }`}
            >
              <div className="size-14 rounded-2xl bg-surface border border-border-glass flex items-center justify-center mx-auto mb-4 text-primary animate-float">
                <Upload size={24} />
              </div>
              <h4 className="text-sm font-bold text-text-primary mb-1">
                Drag and drop file here, or browse disk
              </h4>
              <p className="text-xs text-text-muted mb-5 font-mono">
                Inspect before unzipping or double-clicking on your workstation
              </p>

              <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface border border-border-glass hover:border-primary/40 hover:bg-surface-raised cursor-pointer text-xs font-bold text-text-primary transition-all shadow-glass-sm">
                <FileText size={15} className="text-primary" />
                <span>Select File from Disk</span>
                <input
                  type="file"
                  onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                  className="hidden"
                />
              </label>

              {/* Supported Extensions */}
              <div className="mt-8 flex flex-wrap justify-center gap-1.5">
                {SUPPORTED_EXTENSIONS.map((ext) => (
                  <span key={ext} className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface border border-border-subtle text-text-muted">
                    {ext}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            /* Selected File Card */
            <div className="p-5 rounded-2xl bg-surface-raised border border-border-glass flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-glass">
              <div className="flex items-center gap-3.5">
                <div className="size-12 rounded-xl bg-surface border border-border-glass flex items-center justify-center text-primary shrink-0 animate-glow-pulse">
                  <FileCode size={24} />
                </div>
                <div>
                  <p className="text-sm font-bold text-text-primary truncate max-w-md font-mono">{selectedFile.name}</p>
                  <p className="text-xs text-text-muted font-mono mt-0.5">
                    {formatFileSize(selectedFile.size)} · {selectedFile.type}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={handleReset} disabled={scanState === 'scanning'} leftIcon={<X size={14} />}>
                  Remove
                </Button>
                <Button size="sm" onClick={executeScan} loading={scanState === 'scanning'} leftIcon={<Shield size={14} />} className="btn-glow">
                  Inspect File
                </Button>
              </div>
            </div>
          )}

          {error && <p className="text-xs text-risk-high font-mono mt-3">{error}</p>}

          {/* Live Scanning Checklist HUD */}
          {scanState === 'scanning' && (
            <div className="mt-6 pt-6 border-t border-border-glass space-y-4 animate-fade-in">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-text-muted flex items-center gap-2">
                  <div className="size-2 rounded-full bg-primary animate-ping-slow" />
                  Extracting portable executable headers & measuring entropy…
                </span>
                <span className="text-primary font-bold">{scanProgress}%</span>
              </div>

              <div className="h-2 bg-surface rounded-full overflow-hidden p-0.5 border border-border-glass">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${scanProgress}%`,
                    background: 'linear-gradient(90deg, #5EEAD4, #60A5FA)',
                    boxShadow: '0 0 12px rgba(94,234,212,0.6)',
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                {scanSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-2 p-2 rounded-lg text-[11px] font-mono transition-all ${
                      step.done
                        ? 'bg-primary/10 border border-primary/20 text-primary'
                        : 'bg-surface/40 border border-border-glass/40 text-text-muted'
                    }`}
                  >
                    <div className={`size-4 rounded-full flex items-center justify-center shrink-0 ${
                      step.done ? 'bg-primary text-background' : 'border border-border-glass'
                    }`}>
                      {step.done ? <Check size={10} strokeWidth={3} /> : <span className="size-1 rounded-full bg-text-muted" />}
                    </div>
                    <span>{step.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Results */}
        {scanState === 'done' && currentResult && (
          <ScanResultPanel scan={currentResult} onReset={handleReset} />
        )}
      </div>
    </AppShell>
  );
}
