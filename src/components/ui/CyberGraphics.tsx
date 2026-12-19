'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Shield, Lock, Eye, AlertTriangle, CheckCircle, Wifi, Terminal, Cpu, Radio, Globe } from 'lucide-react';

/* ============================================================
   CYBER RADAR HUD
   Interactive / animated cybersecurity radar sweep with blips
   ============================================================ */
export function CyberRadarHUD({
  className,
  activeCount = 3,
  threatCount = 1,
  size = 280,
}: {
  className?: string;
  activeCount?: number;
  threatCount?: number;
  size?: number;
}) {
  return (
    <div
      className={cn('relative flex items-center justify-center select-none overflow-hidden w-full mx-auto aspect-square', className)}
      style={{ maxWidth: size }}
    >
      {/* Outer ambient glow */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(0,242,254,0.12) 0%, rgba(129,140,248,0.04) 50%, transparent 75%)',
        }}
      />

      {/* SVG Canvas for concentric radar & scanner */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 280 280"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="radarSweep" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgb(var(--primary-rgb))" stopOpacity="0.3" />
            <stop offset="70%" stopColor="rgb(var(--primary-hover-rgb))" stopOpacity="0.08" />
            <stop offset="100%" stopColor="rgb(var(--primary-rgb))" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="beamGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgb(var(--primary-rgb))" stopOpacity="0.9" />
            <stop offset="100%" stopColor="rgb(var(--secondary-rgb))" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Concentric rings */}
        <circle cx="140" cy="140" r="130" stroke="rgba(148,163,184,0.22)" strokeWidth="1" strokeDasharray="3 4" />
        <circle cx="140" cy="140" r="98" stroke="rgb(var(--primary-rgb) / 0.25)" strokeWidth="1" />
        <circle cx="140" cy="140" r="66" stroke="rgb(var(--primary-rgb) / 0.32)" strokeWidth="1" strokeDasharray="2 3" />
        <circle cx="140" cy="140" r="34" stroke="rgb(var(--secondary-rgb) / 0.38)" strokeWidth="1" />

        {/* Crosshairs */}
        <line x1="10" y1="140" x2="270" y2="140" stroke="rgb(var(--primary-rgb) / 0.25)" strokeWidth="1" strokeDasharray="4 4" />
        <line x1="140" y1="10" x2="140" y2="270" stroke="rgb(var(--primary-rgb) / 0.25)" strokeWidth="1" strokeDasharray="4 4" />

        {/* Outer Ticks */}
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle, i) => {
          const rad = (angle * Math.PI) / 180;
          const x1 = 140 + 126 * Math.cos(rad);
          const y1 = 140 + 126 * Math.sin(rad);
          const x2 = 140 + 132 * Math.cos(rad);
          const y2 = 140 + 132 * Math.sin(rad);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={angle % 90 === 0 ? 'rgb(var(--primary-rgb))' : 'rgba(148,163,184,0.35)'}
              strokeWidth={angle % 90 === 0 ? '1.5' : '1'}
            />
          );
        })}

        {/* Threat blips */}
        <g>
          <circle cx="190" cy="88" r="8" fill="rgb(var(--risk-high-rgb) / 0.2)" className="animate-ping-slow" />
          <circle cx="190" cy="88" r="3.5" fill="rgb(var(--risk-high-rgb))" />
          <text x="202" y="85" fill="rgb(var(--risk-high-rgb))" fontSize="8" fontFamily="monospace" fontWeight="600">
            LURE:PHISH
          </text>
        </g>
        <g>
          <circle cx="85" cy="180" r="6" fill="rgb(var(--risk-medium-rgb) / 0.2)" className="animate-pulse" />
          <circle cx="85" cy="180" r="3" fill="rgb(var(--risk-medium-rgb))" />
          <text x="94" y="188" fill="rgb(var(--risk-medium-rgb))" fontSize="8" fontFamily="monospace">
            ANOM:DNS
          </text>
        </g>
        <g>
          <circle cx="195" cy="195" r="3" fill="rgb(var(--risk-low-rgb))" />
          <text x="204" y="200" fill="rgb(var(--risk-low-rgb))" fontSize="8" fontFamily="monospace">
            SECURE
          </text>
        </g>

        {/* Rotating sweep cone */}
        <g className="animate-rotate-slow origin-center" style={{ transformOrigin: '140px 140px' }}>
          <path d="M 140 140 L 140 10 A 130 130 0 0 1 232 48 Z" fill="url(#radarSweep)" />
          <line x1="140" y1="140" x2="232" y2="48" stroke="url(#beamGrad)" strokeWidth="1.5" />
        </g>

        {/* Center core */}
        <circle cx="140" cy="140" r="8" fill="rgb(var(--surface-rgb))" stroke="rgb(var(--primary-rgb))" strokeWidth="1.5" />
        <circle cx="140" cy="140" r="3" fill="rgb(var(--primary-rgb))" />
      </svg>

      {/* Badges */}
      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 px-2 py-0.5 rounded bg-surface/85 border border-border-glass backdrop-blur-sm text-[9px] font-mono text-text-muted">
        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
        RADAR: 360° LIVE
      </div>
      <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded bg-risk-high/15 border border-risk-high/30 text-[9px] font-mono text-risk-high font-bold">
        <span>{threatCount} THREAT VECTOR</span>
      </div>
    </div>
  );
}

/* ============================================================
   HOLOGRAPHIC CYBER GLOBE & THREAT MATRIX (From theme reference)
   3D-style wireframe cybersecurity world defense sphere
   ============================================================ */
export function HolographicCyberGlobe({
  className,
  size = 320,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <div
      className={cn('relative flex items-center justify-center select-none overflow-hidden w-full mx-auto aspect-square', className)}
      style={{ maxWidth: size }}
    >
      {/* Background radial atmosphere */}
      <div
        className="absolute inset-4 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(0,242,254,0.15) 0%, rgba(129,140,248,0.06) 50%, transparent 72%)',
          filter: 'blur(30px)',
        }}
      />

      <svg
        width={size}
        height={size}
        viewBox="0 0 320 320"
        className="w-full h-full relative z-10"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="globeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgb(var(--primary-rgb))" stopOpacity="0.65" />
            <stop offset="50%" stopColor="rgb(var(--secondary-rgb))" stopOpacity="0.35" />
            <stop offset="100%" stopColor="rgb(var(--primary-rgb))" stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="arcLaser" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgb(var(--risk-high-rgb))" stopOpacity="0" />
            <stop offset="50%" stopColor="rgb(var(--risk-high-rgb))" stopOpacity="0.9" />
            <stop offset="100%" stopColor="rgb(var(--primary-rgb))" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Outer orbital rings */}
        <circle cx="160" cy="160" r="140" stroke="rgb(var(--primary-rgb) / 0.16)" strokeWidth="1" strokeDasharray="3 6" />
        <circle cx="160" cy="160" r="120" stroke="url(#globeGrad)" strokeWidth="1.5" />

        {/* Latitude lines */}
        <ellipse cx="160" cy="160" rx="120" ry="36" stroke="rgb(var(--primary-rgb) / 0.3)" strokeWidth="1" />
        <ellipse cx="160" cy="160" rx="120" ry="72" stroke="rgb(var(--primary-rgb) / 0.24)" strokeWidth="1" />
        <ellipse cx="160" cy="160" rx="120" ry="105" stroke="rgb(var(--primary-rgb) / 0.18)" strokeWidth="1" strokeDasharray="4 4" />

        {/* Longitude lines */}
        <ellipse cx="160" cy="160" rx="36" ry="120" stroke="rgb(var(--secondary-rgb) / 0.3)" strokeWidth="1" />
        <ellipse cx="160" cy="160" rx="72" ry="120" stroke="rgb(var(--secondary-rgb) / 0.24)" strokeWidth="1" />
        <ellipse cx="160" cy="160" rx="105" ry="120" stroke="rgb(var(--secondary-rgb) / 0.18)" strokeWidth="1" strokeDasharray="4 4" />

        {/* Axis center line */}
        <line x1="160" y1="30" x2="160" y2="290" stroke="rgb(var(--primary-rgb) / 0.28)" strokeWidth="1" strokeDasharray="2 3" />
        <line x1="30" y1="160" x2="290" y2="160" stroke="rgb(var(--primary-rgb) / 0.28)" strokeWidth="1" strokeDasharray="2 3" />

        {/* Threat intercept arcs */}
        {/* Arc: Tokyo -> Silicon Valley */}
        <path
          d="M 90 145 Q 160 80 230 135"
          fill="none"
          stroke="url(#arcLaser)"
          strokeWidth="2"
          strokeDasharray="4 4"
        />

        {/* Global Defense Nodes */}
        {/* Node 1: North America */}
        <g>
          <circle cx="105" cy="130" r="7" fill="rgb(var(--primary-rgb) / 0.25)" className="animate-ping-slow" />
          <circle cx="105" cy="130" r="3.5" fill="rgb(var(--primary-rgb))" />
          <circle cx="105" cy="130" r="1.5" fill="rgb(var(--surface-rgb))" />
          <text x="115" y="128" fill="rgb(var(--primary-rgb))" fontSize="8" fontFamily="monospace" fontWeight="bold">US_GATEWAY</text>
        </g>

        {/* Node 2: Europe Threat Blocked */}
        <g>
          <circle cx="170" cy="120" r="8" fill="rgb(var(--risk-high-rgb) / 0.28)" className="animate-ping-medium" />
          <circle cx="170" cy="120" r="4" fill="rgb(var(--risk-high-rgb))" />
          <text x="180" y="118" fill="rgb(var(--risk-high-rgb))" fontSize="8" fontFamily="monospace" fontWeight="bold">BLOCKED:PHISH</text>
        </g>

        {/* Node 3: Asia-Pacific */}
        <g>
          <circle cx="230" cy="150" r="6" fill="rgb(var(--risk-low-rgb) / 0.25)" />
          <circle cx="230" cy="150" r="3" fill="rgb(var(--risk-low-rgb))" />
          <text x="240" y="153" fill="rgb(var(--risk-low-rgb))" fontSize="8" fontFamily="monospace" fontWeight="bold">APAC_NODE</text>
        </g>

        {/* Rotating Outer Tech Ring */}
        <g className="animate-rotate-slow origin-center" style={{ transformOrigin: '160px 160px' }}>
          <circle cx="160" cy="160" r="148" stroke="rgb(var(--primary-rgb) / 0.24)" strokeWidth="1" strokeDasharray="16 120" />
          <circle cx="160" cy="12" r="3" fill="rgb(var(--primary-rgb))" />
          <circle cx="160" cy="308" r="3" fill="rgb(var(--secondary-rgb))" />
        </g>

        {/* Reverse Tech Counter-Ring */}
        <g className="animate-rotate-reverse origin-center" style={{ transformOrigin: '160px 160px' }}>
          <circle cx="160" cy="160" r="134" stroke="rgb(var(--secondary-rgb) / 0.28)" strokeWidth="1" strokeDasharray="8 80" />
        </g>
      </svg>

      {/* Floating HUD Telemetry Readouts */}
      <div className="absolute top-2 left-2 px-2 py-1 rounded bg-surface/80 border border-border-glass backdrop-blur-md text-[9px] font-mono text-text-muted flex items-center gap-1.5">
        <span className="size-1.5 rounded-full bg-primary animate-pulse" />
        <span>CYBER_GRID: GLOBAL [ACTIVE]</span>
      </div>
      <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-surface/80 border border-border-glass backdrop-blur-md text-[9px] font-mono text-risk-low flex items-center gap-1">
        <span>INTERCEPTOR: 100% ONLINE</span>
      </div>
    </div>
  );
}

/* ============================================================
   CYBER LIVE THREAT TICKER
   Continuous streaming marquee of intercepted threats
   ============================================================ */
export function CyberLiveThreatTicker() {
  const events = [
    { loc: 'US-EAST', type: 'BRAND_IMPERSONATION', target: 'paypal-login-auth88.com', action: 'BLOCKED' },
    { loc: 'EU-CENTRAL', type: 'DOUBLE_EXTENSION_EXEC', target: 'invoice_2026.pdf.exe', action: 'CONTAINED' },
    { loc: 'AP-NORTHEAST', type: 'BEC_WIRE_FRAUD', target: 'urgent-wire-approval@cfo.org', action: 'MITIGATED' },
    { loc: 'UK-LONDON', type: 'TYPOSQUAT_PHISH', target: 'rnicrosoft-verify365.info', action: 'BLOCKED' },
    { loc: 'SG-SINGAPORE', type: 'QUISHING_QR_LURE', target: 'qr-claim-rewards.top', action: 'NEUTRALIZED' },
  ];

  return (
    <div className="w-full max-w-full bg-surface-raised/80 border-y border-border-glass py-2 px-3 sm:px-4 overflow-hidden relative backdrop-blur-md">
      <div className="flex items-center gap-2 sm:gap-3 w-full min-w-0">
        <div className="flex items-center gap-1.5 shrink-0 px-2 sm:px-2.5 py-0.5 rounded bg-risk-high/15 border border-risk-high/30 text-[10px] font-mono font-bold text-risk-high">
          <span className="size-1.5 rounded-full bg-risk-high animate-ping-slow" />
          <span className="hidden sm:inline">LIVE THREAT INTERCEPT</span>
          <span className="sm:hidden">LIVE</span>
        </div>

        {/* Ticker marquee */}
        <div className="flex-1 min-w-0 overflow-hidden relative">
          <div className="flex items-center gap-8 whitespace-nowrap animate-ticker-slide font-mono text-[11px]">
            {events.concat(events).map((ev, i) => (
              <span key={i} className="inline-flex items-center gap-2 text-text-secondary">
                <span className="text-primary font-bold">[{ev.loc}]</span>
                <span className="text-text-primary">{ev.type}</span>
                <span className="text-text-muted">({ev.target})</span>
                <span className="text-risk-high font-bold px-1.5 py-0.2 rounded bg-risk-high/10 text-[9px]">
                  {ev.action}
                </span>
                <span className="text-border-glass select-none">///</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   CIRCULAR THREAT SCORE GAUGE
   ============================================================ */
export function ThreatScoreGauge({
  score,
  size = 140,
  strokeWidth = 10,
  className,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 0.75;
  const arcLength = circumference * arcFraction;
  const strokeDashoffset = arcLength - (arcLength * Math.min(Math.max(score, 0), 100)) / 100;

  const getScoreColor = (val: number) => {
    if (val >= 70) return { stroke: 'rgb(var(--risk-high-rgb))', glow: 'rgb(var(--risk-high-rgb) / 0.4)', text: 'text-risk-high', label: 'CRITICAL' };
    if (val >= 35) return { stroke: 'rgb(var(--risk-medium-rgb))', glow: 'rgb(var(--risk-medium-rgb) / 0.4)', text: 'text-risk-medium', label: 'WARNING' };
    return { stroke: 'rgb(var(--risk-low-rgb))', glow: 'rgb(var(--risk-low-rgb) / 0.4)', text: 'text-risk-low', label: 'LOW RISK' };
  };

  const colorConfig = getScoreColor(score);

  return (
    <div className={cn('relative flex flex-col items-center justify-center select-none', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rotate-[-135deg]">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.12)"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colorConfig.stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{
            filter: `drop-shadow(0 0 8px ${colorConfig.glow})`,
            transition: 'stroke-dashoffset 1s ease-out',
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn('text-3xl font-black font-mono leading-none tracking-tight', colorConfig.text)}>
          {score}
        </span>
        <span className="text-[9px] font-mono uppercase text-text-muted mt-1">/ 100</span>
        <span className={cn('text-[9px] font-mono font-bold mt-1 tracking-wider', colorConfig.text)}>
          {colorConfig.label}
        </span>
      </div>
    </div>
  );
}

/* ============================================================
   CYBER ATTACK SURFACE MONITOR
   ============================================================ */
export function AttackSurfaceMonitor() {
  const nodes = [
    { name: 'DNS Shield', latency: '4ms', status: 'optimal', icon: Wifi },
    { name: 'TLS Validator', latency: '12ms', status: 'optimal', icon: Lock },
    { name: 'Heuristic Engine', latency: '28ms', status: 'optimal', icon: Cpu },
    { name: 'Typosquat DB', latency: '8ms', status: 'optimal', icon: Terminal },
  ];

  return (
    <div className="rounded-2xl border border-border-glass bg-surface/80 backdrop-blur-md p-4 relative overflow-hidden shadow-glass-sm">
      <div className="absolute inset-0 bg-grid-sm opacity-60 pointer-events-none" />

      <div className="relative flex items-center justify-between mb-3 border-b border-border-glass pb-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary animate-ping-slow" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-text-primary">
            Threat Defense Telemetry
          </span>
        </div>
        <span className="text-[10px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
          ALL NODES ACTIVE
        </span>
      </div>

      <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-2">
        {nodes.map((node) => {
          const Icon = node.icon;
          return (
            <div
              key={node.name}
              className="p-2.5 rounded-xl bg-surface-raised/80 border border-border-glass flex flex-col gap-1.5 hover:border-primary/40 transition-colors shadow-glass-sm"
            >
              <div className="flex items-center justify-between">
                <Icon size={14} className="text-primary" />
                <span className="text-[9px] font-mono text-risk-low font-bold">ONLINE</span>
              </div>
              <span className="text-[11px] font-bold text-text-primary leading-tight">{node.name}</span>
              <div className="flex items-center justify-between text-[10px] font-mono text-text-muted mt-auto pt-1 border-t border-border-glass/40">
                <span>Latency</span>
                <span className="text-text-secondary font-bold">{node.latency}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   SHIELD MATRIX ILLUSTRATION
   ============================================================ */
export function ShieldMatrixIllustration({
  className,
  size = 180,
  glowColor = 'teal',
}: {
  className?: string;
  size?: number;
  glowColor?: 'teal' | 'red' | 'blue';
}) {
  const colorHex =
    glowColor === 'red'
      ? 'rgb(var(--risk-high-rgb))'
      : glowColor === 'blue'
      ? 'rgb(var(--secondary-rgb))'
      : 'rgb(var(--primary-rgb))';
  const bgGlow =
    glowColor === 'red'
      ? 'rgb(var(--risk-high-rgb) / 0.2)'
      : glowColor === 'blue'
      ? 'rgb(var(--secondary-rgb) / 0.2)'
      : 'rgb(var(--primary-rgb) / 0.2)';

  return (
    <div className={cn('relative flex items-center justify-center select-none', className)} style={{ width: size, height: size * 1.15 }}>
      <div
        className="absolute inset-2 rounded-full animate-glow-pulse pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${bgGlow} 0%, transparent 70%)`,
          filter: 'blur(20px)',
        }}
      />

      <svg
        width={size}
        height={size * 1.15}
        viewBox="0 0 200 230"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-full"
      >
        <defs>
          <linearGradient id={`shieldGrad-${glowColor}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgb(var(--surface-raised-rgb))" stopOpacity="0.95" />
            <stop offset="100%" stopColor="rgb(var(--surface-rgb))" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id={`shieldStroke-${glowColor}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colorHex} stopOpacity="0.9" />
            <stop offset="50%" stopColor="rgb(var(--secondary-rgb))" stopOpacity="0.5" />
            <stop offset="100%" stopColor={colorHex} stopOpacity="0.9" />
          </linearGradient>
        </defs>

        <path
          d="M 100 12 L 180 48 C 180 135 145 190 100 216 C 55 190 20 135 20 48 Z"
          fill={`url(#shieldGrad-${glowColor})`}
          stroke={`url(#shieldStroke-${glowColor})`}
          strokeWidth="2"
        />

        <path
          d="M 100 26 L 166 56 C 166 128 138 174 100 196 C 62 174 34 128 34 56 Z"
          fill="none"
          stroke="rgba(148,163,184,0.15)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />

        <polygon points="100,55 110,61 110,72 100,78 90,72 90,61" fill="rgb(var(--primary-rgb) / 0.08)" stroke="rgb(var(--primary-rgb) / 0.3)" strokeWidth="1" />
        <polygon points="124,69 134,75 134,86 124,92 114,86 114,75" fill="rgb(var(--primary-rgb) / 0.05)" stroke="rgb(var(--primary-rgb) / 0.2)" strokeWidth="1" />
        <polygon points="76,69 86,75 86,86 76,92 66,86 66,75" fill="rgb(var(--primary-rgb) / 0.05)" stroke="rgb(var(--primary-rgb) / 0.2)" strokeWidth="1" />

        <polygon points="100,83 110,89 110,100 100,106 90,100 90,89" fill="rgb(var(--primary-rgb) / 0.15)" stroke={colorHex} strokeWidth="1.2" />
        <polygon points="124,97 134,103 134,114 124,120 114,114 114,103" fill="rgb(var(--primary-rgb) / 0.06)" stroke="rgb(var(--primary-rgb) / 0.2)" strokeWidth="1" />
        <polygon points="76,97 86,103 86,114 76,120 66,114 66,103" fill="rgb(var(--primary-rgb) / 0.06)" stroke="rgb(var(--primary-rgb) / 0.2)" strokeWidth="1" />

        <polygon points="100,111 110,117 110,128 100,134 90,128 90,117" fill="rgb(var(--primary-rgb) / 0.22)" stroke={colorHex} strokeWidth="1.5" />

        <path d="M 100 78 L 100 83" stroke={colorHex} strokeWidth="1.5" />
        <path d="M 100 106 L 100 111" stroke={colorHex} strokeWidth="1.5" />
        <path d="M 100 134 L 100 165" stroke={colorHex} strokeWidth="1.5" strokeDasharray="2 3" />

        <circle cx="100" cy="122.5" r="4" fill="rgb(var(--bg-rgb))" stroke={colorHex} strokeWidth="1.5" />
        <rect x="97" y="122" width="6" height="5" rx="1" fill={colorHex} />
        <circle cx="100" cy="172" r="3" fill={colorHex} className="animate-ping-slow" />
        <circle cx="100" cy="172" r="2" fill={colorHex} />
      </svg>
    </div>
  );
}
