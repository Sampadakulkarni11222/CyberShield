'use client';

import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { QrCodeScannerWidget } from '@/components/scanner/QrCodeScannerWidget';

export default function ImageScannerPage() {
  return (
    <AppShell>
      <PageHeader
        title="QR Code & Image (Quishing) Scanner"
        subtitle="Scan any QR code with your camera or upload an image using the built-in jsQR optical engine before opening its destination."
      />

      <div className="mb-6">
        <DemoBanner message="Client-Side jsQR Scanning: QR codes are decoded directly inside your browser memory without auto-opening links. Generate sample QR codes or scan with your webcam." />
      </div>

      <QrCodeScannerWidget />
    </AppShell>
  );
}
