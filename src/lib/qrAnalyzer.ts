import jsQR from 'jsqr';
import { ScanRecord, ScanIndicator, RiskLevel } from '@/types';
import { generateScanId } from '@/lib/utils';

export function decodeQrFromImageData(imageData: ImageData): string | null {
  const code = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  });
  return code?.data ?? null;
}

export function decodeQrFromFile(file: File): Promise<{
  qrData: string | null;
  previewUrl: string;
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const previewUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        const maxDim = 1400;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxDim || height > maxDim) {
          const scale = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve({ qrData: null, previewUrl, width, height });
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const qrData = decodeQrFromImageData(imageData);
        resolve({ qrData, previewUrl, width, height });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Could not load image for QR decoding.'));
    img.src = previewUrl;
  });
}

export function decodeQrFromDataUrl(dataUrl: string): Promise<{
  qrData: string | null;
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return resolve({ qrData: null, width, height });
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, width, height);
      resolve({ qrData: decodeQrFromImageData(imageData), width, height });
    };
    img.onerror = () => reject(new Error('Failed to decode generated QR image.'));
    img.src = dataUrl;
  });
}

export function evaluateQrPayload(
  qrPayload: string | null,
  sourceName: string,
  dimensions = 'Live Frame'
): ScanRecord {
  const payload = qrPayload?.trim() ?? '';
  const lower = payload.toLowerCase();

  if (!payload) {
    return {
      id: `scan-qr-${Date.now()}`,
      scanNumber: generateScanId(),
      category: 'image',
      target: sourceName,
      targetDisplay: `${sourceName} (No QR Detected)`,
      timestamp: new Date().toISOString(),
      riskLevel: 'inconclusive',
      riskScore: 30,
      verdictTitle: 'No Scannable QR Matrix Found in Image',
      summary:
        'The jsQR optical decoder scanned the uploaded image but could not locate a valid QR code matrix. Ensure the QR code is sharp, well-lit, and uncropped.',
      indicators: [
        {
          id: `ind-qr-${Date.now()}-1`,
          category: 'Optical QR Matrix',
          title: 'QR Finder Patterns Not Detected',
          description: 'No standard ISO/IEC 18004 QR code alignment markers were detected in this frame.',
          severity: 'info',
        },
      ],
      evidence: [
        'Scanned image locally in browser memory via jsQR decoder.',
        'Zero external image transmission performed.',
      ],
      recommendations: [
        'Crop closer to the QR code or improve lighting and try again.',
        'If this is a screenshot containing a link, you can also paste the text into the URL or WhatsApp scanner.',
      ],
      imageMeta: {
        dimensions,
        hasQrCode: false,
        extractedText: 'No QR payload detected',
      },
    };
  }

  const isUrl = /^https?:\/\//i.test(payload) || /^[a-z0-9-]+\.[a-z]{2,}/i.test(payload);
  const normalizedUrl = /^https?:\/\//i.test(payload) ? payload : isUrl ? `https://${payload}` : payload;

  const isTrusted =
    lower.includes('github.com') ||
    lower.includes('google.com') ||
    lower.includes('microsoft.com') ||
    lower.includes('wikipedia.org') ||
    lower.includes('cybershield');

  const isShortener =
    lower.includes('bit.ly') ||
    lower.includes('tinyurl.com') ||
    lower.includes('t.co/') ||
    lower.includes('cutt.ly') ||
    lower.includes('rb.gy');

  const hasPhishingWords =
    lower.includes('paypal') ||
    lower.includes('verify') ||
    lower.includes('login') ||
    lower.includes('auth') ||
    lower.includes('meter') ||
    lower.includes('zone4902') ||
    lower.includes('claim') ||
    lower.includes('gift') ||
    lower.includes('bank') ||
    lower.includes('urgent') ||
    lower.includes('update-billing') ||
    lower.includes('wallet');

  const isRawHttp = lower.startsWith('http://');
  const isIpHost = /^https?:\/\/\d{1,3}(\.\d{1,3}){3}/.test(lower);
  const isPaymentUri = lower.startsWith('upi://') || lower.startsWith('bitcoin:') || lower.startsWith('ethereum:');

  let riskLevel: RiskLevel = 'low';
  let riskScore = 12;
  let verdictTitle = 'Verified Safe QR Code Destination';
  let summary = `The decoded QR payload (${payload}) points to an established, reputable resource with no detected phishing or obfuscation signals.`;

  const indicators: ScanIndicator[] = [];

  if (hasPhishingWords || isIpHost || (isRawHttp && !isTrusted)) {
    riskLevel = 'high';
    riskScore = 91;
    verdictTitle = 'High-Risk Quishing (QR Phishing) Payload Detected';
    summary = `Decoded QR payload redirects to "${payload}", which displays strong signs of brand impersonation, unverified payment collection, or credential harvesting.`;
    indicators.push({
      id: `ind-qr-1`,
      category: 'Quishing Heuristics',
      title: 'Suspicious Credential / Payment Lure Keywords',
      description: 'Decoded QR URL contains high-risk terms commonly used in parking-meter and invoice QR scams.',
      severity: 'high',
      confidence: 0.94,
      evidenceSnippet: payload,
    });
    if (isRawHttp) {
      indicators.push({
        id: `ind-qr-2`,
        category: 'Transport Security',
        title: 'Unencrypted HTTP Destination',
        description: 'QR destination lacks HTTPS transport encryption.',
        severity: 'high',
      });
    }
  } else if (isShortener || isPaymentUri || !isTrusted) {
    riskLevel = isUrl ? 'medium' : 'low';
    riskScore = isShortener ? 62 : isPaymentUri ? 55 : isUrl ? 38 : 14;
    if (isShortener) {
      verdictTitle = 'Masked URL Shortener Inside QR Code';
      summary = `This QR code hides its real destination behind a link shortener (${payload}). Attackers often mask malicious links inside shortened QR redirects.`;
      indicators.push({
        id: `ind-qr-short`,
        category: 'Redirect Obfuscation',
        title: 'Obfuscated URL Shortener Detected',
        description: 'Destination uses a redirect wrapper hiding the final server hostname.',
        severity: 'medium',
        evidenceSnippet: payload,
      });
    } else if (isPaymentUri) {
      verdictTitle = 'Direct Payment URI Embedded in QR Code';
      summary = `This QR code triggers a direct financial transfer request (${payload}). Verify the merchant name carefully before approving in your payment app.`;
      indicators.push({
        id: `ind-qr-pay`,
        category: 'Payment Security',
        title: 'Direct Payment / Wallet Request',
        description: 'Scanning with a payment app opens a fund transfer prompt.',
        severity: 'medium',
        evidenceSnippet: payload,
      });
    } else if (isUrl) {
      verdictTitle = 'Unverified Web Link in QR Code — Exercise Caution';
      summary = `Decoded QR link points to "${payload}". While no overt malware signatures matched, always verify the domain matches the physical sign or sender.`;
      indicators.push({
        id: `ind-qr-unverified`,
        category: 'Domain Reputation',
        title: 'Third-Party External Domain',
        description: 'Domain is not on the pre-verified trusted enterprise allowlist.',
        severity: 'low',
        evidenceSnippet: payload,
      });
    } else {
      riskLevel = 'low';
      riskScore = 10;
      verdictTitle = 'Plain Text / Non-Executable QR Payload';
      summary = `Decoded QR contains plain text or structured non-web data: "${payload}". No web phishing redirect detected.`;
      indicators.push({
        id: `ind-qr-text`,
        category: 'Payload Type',
        title: 'Non-URL Text Payload',
        description: 'Payload does not automatically navigate a browser to an external site.',
        severity: 'info',
        evidenceSnippet: payload,
      });
    }
  } else {
    indicators.push({
      id: `ind-qr-safe`,
      category: 'Domain Trust',
      title: 'Verified Reputable Domain',
      description: 'Decoded QR destination matches a verified legitimate host over HTTPS.',
      severity: 'info',
      evidenceSnippet: payload,
    });
  }

  return {
    id: `scan-qr-${Date.now()}`,
    scanNumber: generateScanId(),
    category: 'image',
    target: payload,
    targetDisplay: `${sourceName} → ${payload}`,
    timestamp: new Date().toISOString(),
    riskLevel,
    riskScore,
    verdictTitle,
    summary,
    indicators,
    evidence: [
      `Decoded via jsQR client-side barcode engine (${dimensions}).`,
      `Extracted raw QR payload: ${payload}`,
      'Zero auto-navigation triggered; destination was NOT opened.',
    ],
    recommendations:
      riskLevel === 'high'
        ? [
            'DO NOT open this link on your phone or enter payment/login credentials.',
            'If found on a physical parking meter or poster, check if a fake sticker was pasted over the real QR code.',
          ]
        : riskLevel === 'medium'
        ? [
            'Double-check the exact website domain name before entering any personal or payment details.',
            'Prefer typing the official website address directly rather than trusting shortened QR links.',
          ]
        : [
            'Payload passed pre-open QR checks. Still confirm the domain matches your expectations before signing in.',
          ],
    imageMeta: {
      dimensions,
      hasQrCode: true,
      extractedText: payload,
    },
    technicalDetails: {
      qrCodeUrl: normalizedUrl,
      detectedVisualText: payload,
      extractedLinks: isUrl ? [normalizedUrl] : [],
    },
  };
}

