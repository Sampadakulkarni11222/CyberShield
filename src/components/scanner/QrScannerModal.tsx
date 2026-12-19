'use client';

import React from 'react';
import Link from 'next/link';
import { X, QrCode, ExternalLink } from 'lucide-react';
import { QrCodeScannerWidget } from '@/components/scanner/QrCodeScannerWidget';
import { ScanRecord } from '@/types';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDecodedUrl?: (url: string, scan: ScanRecord) => void;
}

export function QrScannerModal({ open, onClose, onDecodedUrl }: QrScannerModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="QR Code Security Scanner"
    >
      <div
        className="absolute inset-0 bg-background/85 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-surface border border-primary/40 rounded-2xl shadow-glow-lg p-5 sm:p-7 animate-fade-up">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-border-glass">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/15 border border-primary/35 flex items-center justify-center text-primary">
              <QrCode size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-primary">
                QR Code Pre-Open Security Scanner
              </h2>
              <p className="text-xs text-text-muted">
                Powered by jsQR — inspect QR links safely before opening them
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/scanner/image"
              onClick={onClose}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-glass text-xs font-mono text-text-secondary hover:text-primary hover:border-primary/40 transition-colors"
            >
              Full Scanner Page <ExternalLink size={12} />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-raised transition-colors"
              aria-label="Close QR scanner"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <QrCodeScannerWidget
          onDecodedUrl={(url, scan) => {
            if (onDecodedUrl) {
              onDecodedUrl(url, scan);
            }
          }}
        />
      </div>
    </div>
  );
}

