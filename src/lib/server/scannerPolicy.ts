import path from 'node:path';
import { dbGetScannerSettings } from '@/lib/server/db';

export async function withScannerTimeout<T>(
  work: Promise<T>,
  timeoutSecOverride?: number
): Promise<T> {
  const settings = await dbGetScannerSettings();
  const sec = timeoutSecOverride ?? (Number(settings.scanTimeoutSec) || 15);
  const timeoutMs = Math.max(2000, Math.min(60000, sec * 1000));

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error(`Inspection exceeded configured timeout of ${Math.round(timeoutMs / 1000)}s.`);
          err.name = 'ScannerTimeoutError';
          reject(err);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function validateFilePolicy(params: {
  fileName: string;
  fileSize: number;
  allowVideoExtensions?: boolean;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const settings = await dbGetScannerSettings();
  const maxMb = Math.max(1, Math.min(500, Number(settings.maxFileSizeMb) || 50));
  const maxBytes = maxMb * 1024 * 1024;

  if (params.fileSize > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: `File size exceeds the configured limit of ${maxMb} MB.`,
    };
  }

  const ext = path.extname(params.fileName.trim().toLowerCase());
  if (params.allowVideoExtensions) {
    const videoExts = new Set(['.mp4', '.mov', '.webm', '.avi', '.mkv', '.m4v']);
    if (!ext || !videoExts.has(ext)) {
      return {
        ok: false,
        status: 415,
        error: `Unsupported video container "${ext || 'none'}". Supported: .mp4, .mov, .webm, .avi, .mkv, .m4v`,
      };
    }
    return { ok: true };
  }

  const configured = settings.supportedExtensions
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .map((e) => (e.startsWith('.') ? e : `.${e}`));

  if (configured.length > 0 && (!ext || !configured.includes(ext))) {
    return {
      ok: false,
      status: 415,
      error: `Unsupported file extension "${ext || 'none'}". Allowed extensions: ${configured.join(', ')}`,
    };
  }

  return { ok: true };
}
