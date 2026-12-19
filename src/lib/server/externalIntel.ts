import { logger } from '@/lib/server/logger';

export interface ExternalIntelCheckResult {
  provider: 'virustotal' | 'google_safe_browsing' | 'abuseipdb' | 'alienvault_otx';
  label: string;
  configured: boolean;
  checked: boolean;
  matched: boolean;
  severity: 'high' | 'medium' | 'info';
  summary: string;
  scoreDelta: number;
}

const REQUEST_TIMEOUT_MS = 4000;

function toBase64Url(input: string): string {
  return Buffer.from(input, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function checkVirusTotalUrl(url: string): Promise<ExternalIntelCheckResult> {
  const apiKey = process.env.VIRUSTOTAL_API_KEY?.trim();
  if (!apiKey) {
    return {
      provider: 'virustotal',
      label: 'VirusTotal v3 URL',
      configured: false,
      checked: false,
      matched: false,
      severity: 'info',
      summary: 'VIRUSTOTAL_API_KEY not configured.',
      scoreDelta: 0,
    };
  }

  try {
    const id = toBase64Url(url);
    const res = await fetch(`https://www.virustotal.com/api/v3/urls/${id}`, {
      headers: { 'x-apikey': apiKey },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (res.status === 404) {
      return {
        provider: 'virustotal',
        label: 'VirusTotal v3 URL',
        configured: true,
        checked: true,
        matched: false,
        severity: 'info',
        summary: 'URL has no prior VirusTotal report.',
        scoreDelta: 0,
      };
    }

    if (!res.ok) {
      return {
        provider: 'virustotal',
        label: 'VirusTotal v3 URL',
        configured: true,
        checked: false,
        matched: false,
        severity: 'info',
        summary: `VirusTotal lookup returned HTTP ${res.status}.`,
        scoreDelta: 0,
      };
    }

    const json = await res.json();
    const stats = json?.data?.attributes?.last_analysis_stats || {};
    const malicious = Number(stats.malicious || 0);
    const suspicious = Number(stats.suspicious || 0);

    if (malicious > 0) {
      return {
        provider: 'virustotal',
        label: 'VirusTotal v3 URL',
        configured: true,
        checked: true,
        matched: true,
        severity: 'high',
        summary: `${malicious} engines flagged malicious, ${suspicious} suspicious.`,
        scoreDelta: Math.min(60, malicious * 15),
      };
    }
    if (suspicious > 0) {
      return {
        provider: 'virustotal',
        label: 'VirusTotal v3 URL',
        configured: true,
        checked: true,
        matched: true,
        severity: 'medium',
        summary: `${suspicious} engines marked URL suspicious.`,
        scoreDelta: 22,
      };
    }

    return {
      provider: 'virustotal',
      label: 'VirusTotal v3 URL',
      configured: true,
      checked: true,
      matched: false,
      severity: 'info',
      summary: '0 engines flagged malicious in VirusTotal.',
      scoreDelta: 0,
    };
  } catch (err) {
    logger.warn('virustotal_url_error', { error: err instanceof Error ? err.message : String(err) });
    return {
      provider: 'virustotal',
      label: 'VirusTotal v3 URL',
      configured: true,
      checked: false,
      matched: false,
      severity: 'info',
      summary: 'VirusTotal lookup timed out or failed.',
      scoreDelta: 0,
    };
  }
}

export async function checkVirusTotalFileHash(sha256: string): Promise<ExternalIntelCheckResult> {
  const apiKey = process.env.VIRUSTOTAL_API_KEY?.trim();
  if (!apiKey) {
    return {
      provider: 'virustotal',
      label: 'VirusTotal v3 File Hash',
      configured: false,
      checked: false,
      matched: false,
      severity: 'info',
      summary: 'VIRUSTOTAL_API_KEY not configured.',
      scoreDelta: 0,
    };
  }

  try {
    const res = await fetch(`https://www.virustotal.com/api/v3/files/${encodeURIComponent(sha256)}`, {
      headers: { 'x-apikey': apiKey },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (res.status === 404) {
      return {
        provider: 'virustotal',
        label: 'VirusTotal v3 File Hash',
        configured: true,
        checked: true,
        matched: false,
        severity: 'info',
        summary: 'SHA-256 hash not previously seen in VirusTotal.',
        scoreDelta: 0,
      };
    }
    if (!res.ok) {
      return {
        provider: 'virustotal',
        label: 'VirusTotal v3 File Hash',
        configured: true,
        checked: false,
        matched: false,
        severity: 'info',
        summary: `VirusTotal hash lookup returned HTTP ${res.status}.`,
        scoreDelta: 0,
      };
    }

    const json = await res.json();
    const stats = json?.data?.attributes?.last_analysis_stats || {};
    const malicious = Number(stats.malicious || 0);
    const suspicious = Number(stats.suspicious || 0);

    if (malicious > 0) {
      return {
        provider: 'virustotal',
        label: 'VirusTotal v3 File Hash',
        configured: true,
        checked: true,
        matched: true,
        severity: 'high',
        summary: `${malicious} AV engines flagged SHA-256 malicious (${suspicious} suspicious).`,
        scoreDelta: Math.min(70, malicious * 12),
      };
    }

    return {
      provider: 'virustotal',
      label: 'VirusTotal v3 File Hash',
      configured: true,
      checked: true,
      matched: false,
      severity: 'info',
      summary: 'Clean in VirusTotal file hash repository.',
      scoreDelta: 0,
    };
  } catch (err) {
    logger.warn('virustotal_hash_error', { error: err instanceof Error ? err.message : String(err) });
    return {
      provider: 'virustotal',
      label: 'VirusTotal v3 File Hash',
      configured: true,
      checked: false,
      matched: false,
      severity: 'info',
      summary: 'VirusTotal file hash lookup failed.',
      scoreDelta: 0,
    };
  }
}

export async function checkGoogleSafeBrowsing(url: string): Promise<ExternalIntelCheckResult> {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim();
  if (!apiKey) {
    return {
      provider: 'google_safe_browsing',
      label: 'Google Safe Browsing v4',
      configured: false,
      checked: false,
      matched: false,
      severity: 'info',
      summary: 'GOOGLE_SAFE_BROWSING_API_KEY not configured.',
      scoreDelta: 0,
    };
  }

  try {
    const res = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: { clientId: 'cybershield', clientVersion: '2.0.0' },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: [{ url }],
          },
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );

    if (!res.ok) {
      return {
        provider: 'google_safe_browsing',
        label: 'Google Safe Browsing v4',
        configured: true,
        checked: false,
        matched: false,
        severity: 'info',
        summary: `Safe Browsing HTTP ${res.status}.`,
        scoreDelta: 0,
      };
    }

    const json = await res.json();
    const matches = Array.isArray(json?.matches) ? json.matches : [];
    if (matches.length > 0) {
      const types = matches.map((m: { threatType?: string }) => m.threatType).filter(Boolean).join(', ');
      return {
        provider: 'google_safe_browsing',
        label: 'Google Safe Browsing v4',
        configured: true,
        checked: true,
        matched: true,
        severity: 'high',
        summary: `Matched threat list(s): ${types || 'SOCIAL_ENGINEERING'}.`,
        scoreDelta: 65,
      };
    }

    return {
      provider: 'google_safe_browsing',
      label: 'Google Safe Browsing v4',
      configured: true,
      checked: true,
      matched: false,
      severity: 'info',
      summary: 'No threat matches in Google Safe Browsing.',
      scoreDelta: 0,
    };
  } catch (err) {
    logger.warn('safe_browsing_error', { error: err instanceof Error ? err.message : String(err) });
    return {
      provider: 'google_safe_browsing',
      label: 'Google Safe Browsing v4',
      configured: true,
      checked: false,
      matched: false,
      severity: 'info',
      summary: 'Google Safe Browsing request timed out.',
      scoreDelta: 0,
    };
  }
}

export async function checkAbuseIpDb(ipAddress?: string): Promise<ExternalIntelCheckResult> {
  const apiKey = process.env.ABUSEIPDB_API_KEY?.trim();
  if (!apiKey || !ipAddress) {
    return {
      provider: 'abuseipdb',
      label: 'AbuseIPDB v2',
      configured: Boolean(apiKey),
      checked: false,
      matched: false,
      severity: 'info',
      summary: apiKey ? 'No IPv4 available for check.' : 'ABUSEIPDB_API_KEY not configured.',
      scoreDelta: 0,
    };
  }

  try {
    const res = await fetch(
      `https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(ipAddress)}&maxAgeInDays=90`,
      {
        headers: { Key: apiKey, Accept: 'application/json' },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );
    if (!res.ok) {
      return {
        provider: 'abuseipdb',
        label: 'AbuseIPDB v2',
        configured: true,
        checked: false,
        matched: false,
        severity: 'info',
        summary: `AbuseIPDB HTTP ${res.status}.`,
        scoreDelta: 0,
      };
    }

    const json = await res.json();
    const confidence = Number(json?.data?.abuseConfidenceScore || 0);
    if (confidence >= 50) {
      return {
        provider: 'abuseipdb',
        label: 'AbuseIPDB v2',
        configured: true,
        checked: true,
        matched: true,
        severity: 'high',
        summary: `IP ${ipAddress} has ${confidence}% abuse confidence score.`,
        scoreDelta: 40,
      };
    }
    if (confidence >= 15) {
      return {
        provider: 'abuseipdb',
        label: 'AbuseIPDB v2',
        configured: true,
        checked: true,
        matched: true,
        severity: 'medium',
        summary: `IP ${ipAddress} has ${confidence}% abuse confidence score.`,
        scoreDelta: 18,
      };
    }

    return {
      provider: 'abuseipdb',
      label: 'AbuseIPDB v2',
      configured: true,
      checked: true,
      matched: false,
      severity: 'info',
      summary: `IP ${ipAddress} abuse confidence ${confidence}%.`,
      scoreDelta: 0,
    };
  } catch (err) {
    logger.warn('abuseipdb_error', { error: err instanceof Error ? err.message : String(err) });
    return {
      provider: 'abuseipdb',
      label: 'AbuseIPDB v2',
      configured: true,
      checked: false,
      matched: false,
      severity: 'info',
      summary: 'AbuseIPDB lookup timed out.',
      scoreDelta: 0,
    };
  }
}

export async function checkAlienVaultOtx(hostname: string): Promise<ExternalIntelCheckResult> {
  const apiKey = process.env.ALIENVAULT_OTX_API_KEY?.trim();
  if (!apiKey) {
    return {
      provider: 'alienvault_otx',
      label: 'AlienVault OTX',
      configured: false,
      checked: false,
      matched: false,
      severity: 'info',
      summary: 'ALIENVAULT_OTX_API_KEY not configured.',
      scoreDelta: 0,
    };
  }

  try {
    const res = await fetch(
      `https://otx.alienvault.com/api/v1/indicators/domain/${encodeURIComponent(hostname)}/general`,
      {
        headers: { 'X-OTX-API-KEY': apiKey },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );
    if (!res.ok) {
      return {
        provider: 'alienvault_otx',
        label: 'AlienVault OTX',
        configured: true,
        checked: false,
        matched: false,
        severity: 'info',
        summary: `OTX HTTP ${res.status}.`,
        scoreDelta: 0,
      };
    }

    const json = await res.json();
    const pulses = Number(json?.pulse_info?.count || 0);
    if (pulses > 0) {
      return {
        provider: 'alienvault_otx',
        label: 'AlienVault OTX',
        configured: true,
        checked: true,
        matched: true,
        severity: pulses >= 3 ? 'high' : 'medium',
        summary: `Domain appears in ${pulses} AlienVault OTX threat pulse(s).`,
        scoreDelta: pulses >= 3 ? 35 : 18,
      };
    }

    return {
      provider: 'alienvault_otx',
      label: 'AlienVault OTX',
      configured: true,
      checked: true,
      matched: false,
      severity: 'info',
      summary: '0 OTX threat pulses found.',
      scoreDelta: 0,
    };
  } catch (err) {
    logger.warn('otx_error', { error: err instanceof Error ? err.message : String(err) });
    return {
      provider: 'alienvault_otx',
      label: 'AlienVault OTX',
      configured: true,
      checked: false,
      matched: false,
      severity: 'info',
      summary: 'AlienVault OTX lookup timed out.',
      scoreDelta: 0,
    };
  }
}
