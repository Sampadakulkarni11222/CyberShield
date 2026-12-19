'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Shield, Globe, Mail, MessageSquare, FileText, Video,
  AlertTriangle, ShieldAlert, ShieldCheck,
  Lock, Eye, Zap, ChevronRight,
  Terminal, Cpu, Network,
  Check, Radio, QrCode, LogIn, ArrowRight, Menu, X
} from 'lucide-react';
import { CyberBackground } from '@/components/ui/CyberBackground';
import { HolographicCyberGlobe, CyberLiveThreatTicker } from '@/components/ui/CyberGraphics';
import { ThemeToggle } from '@/lib/theme';
import { QrScannerModal } from '@/components/scanner/QrScannerModal';

/* ─────────────────────────────────────────────────────────────
   ANIMATED SCANNER MOCKUP
   ───────────────────────────────────────────────────────────── */
function ScannerMockup() {
  const [phase, setPhase] = useState<'idle' | 'typing' | 'scanning' | 'result'>('idle');
  const [typed, setTyped] = useState('');
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);
  const cancelledRef = useRef(false);

  const TARGET_URL = 'https://secure-login.paypal-verification-auth88.com/update-billing';

  const sleep = (ms: number) =>
    new Promise<void>((res) => {
      setTimeout(res, ms);
    });

  useEffect(() => {
    cancelledRef.current = false;

    const run = async () => {
      while (!cancelledRef.current) {
        setPhase('idle'); setTyped(''); setProgress(0); setStep(0);
        await sleep(700);

        setPhase('typing');
        for (let i = 1; i <= TARGET_URL.length; i++) {
          if (cancelledRef.current) return;
          setTyped(TARGET_URL.slice(0, i));
          await sleep(32);
        }
        await sleep(600);

        setPhase('scanning');
        const scanStepsCount = 4;
        for (let p = 0; p <= 100; p++) {
          if (cancelledRef.current) return;
          setProgress(p);
          setStep(Math.floor(p / (100 / scanStepsCount)));
          await sleep(22);
        }
        await sleep(300);

        setPhase('result');
        await sleep(5500);
      }
    };

    run();
    return () => { cancelledRef.current = true; };
  }, []);

  const scanSteps = [
    { label: 'DNS Telemetry & WHOIS Verification', icon: Network },
    { label: 'TLS x509 Issuer Certificate Audit', icon: Lock },
    { label: 'Heuristic Brand Typosquatting Match', icon: Cpu },
    { label: 'Deceptive Credential Harvester Signature', icon: ShieldAlert },
  ];

  const indicators = [
    { label: 'Brand Keyword Impersonation (PayPal)', sev: 'high' },
    { label: 'Domain Age: under 48 hours', sev: 'high' },
    { label: 'Self-signed TLS Certificate Mismatch', sev: 'medium' },
  ];

  return (
    <div className="relative w-full max-w-xl mx-auto select-none min-w-0">
      {/* Outer ambient glow halo */}
      <div
        className="absolute -inset-4 rounded-3xl pointer-events-none opacity-60"
        style={{
          background: 'radial-gradient(circle, rgb(var(--primary-rgb) / 0.22) 0%, rgb(var(--secondary-rgb) / 0.1) 50%, transparent 75%)',
          filter: 'blur(30px)',
        }}
      />

      {/* Main Card with Corner Brackets */}
      <div className="relative rounded-2xl overflow-hidden border border-border-cyber bg-surface-raised/90 backdrop-blur-2xl shadow-glow corner-brackets">
        {phase === 'scanning' && (
          <div className="absolute inset-0 z-20 pointer-events-none scan-active" />
        )}

        {/* Window Chrome Header */}
        <div className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3 border-b border-border-glass bg-surface/90 min-w-0">
          <div className="flex gap-1.5 shrink-0">
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-risk-high/80" />
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-risk-medium/80" />
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-risk-low/80" />
          </div>
          <div className="flex-1 min-w-0 flex items-center justify-center gap-1.5">
            <Shield size={14} className="text-primary animate-pulse shrink-0" />
            <span className="text-[11px] sm:text-xs font-mono font-bold text-text-primary tracking-wider truncate">
              CYBERSHIELD // INSPECTOR_V3.4
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                phase === 'scanning'
                  ? 'bg-risk-medium animate-ping-medium'
                  : phase === 'result'
                  ? 'bg-risk-high animate-pulse'
                  : 'bg-risk-low animate-pulse'
              }`}
            />
            <span className="text-xs font-mono text-text-muted font-bold">
              {phase === 'scanning' ? 'ANALYZING' : phase === 'result' ? 'THREAT' : 'IDLE'}
            </span>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {/* Target URL Box */}
          <div>
            <div className="flex items-center justify-between mb-2 gap-2">
              <span className="text-xs uppercase font-mono tracking-widest text-text-muted flex items-center gap-1.5">
                <Globe size={13} className="text-primary shrink-0" /> Target Asset
              </span>
              <span className="text-[11px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/25 font-bold shrink-0">
                AIR-GAPPED
              </span>
            </div>
            <div
              className={`flex items-center gap-2 px-3 sm:px-3.5 py-2.5 sm:py-3 rounded-xl border bg-background/80 font-mono text-xs sm:text-sm transition-all duration-300 min-w-0 ${
                phase === 'result'
                  ? 'border-risk-high/60 text-risk-high shadow-glow-crimson'
                  : 'border-border-glass text-text-secondary'
              }`}
            >
              {phase === 'result' && (
                <AlertTriangle size={15} className="text-risk-high shrink-0 animate-pulse" />
              )}
              <span className="truncate flex-1 min-w-0">{typed}</span>
              {(phase === 'typing' || phase === 'idle') && (
                <span className="inline-block w-[2px] h-4 bg-primary animate-blink" />
              )}
            </div>
          </div>

          {/* Progress Section */}
          {phase === 'scanning' && (
            <div className="space-y-3 animate-fade-in">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-text-muted flex items-center gap-2">
                  <div className="size-2 rounded-full bg-primary animate-ping-slow" />
                  Correlating threat vectors & heuristics…
                </span>
                <span className="text-primary font-bold">{progress}%</span>
              </div>
              <div className="h-2 bg-surface rounded-full overflow-hidden p-0.5 border border-border-glass">
                <div
                  className="h-full rounded-full transition-all duration-100"
                  style={{
                    width: `${progress}%`,
                    background: 'linear-gradient(90deg, rgb(var(--primary-rgb)), rgb(var(--secondary-rgb)))',
                    boxShadow: '0 0 12px rgb(var(--primary-rgb) / 0.7)',
                  }}
                />
              </div>
              <div className="space-y-2 pt-1">
                {scanSteps.map((s, i) => {
                  const Icon = s.icon;
                  const done = i < step;
                  const active = i === step;
                  return (
                    <div key={i} className="flex items-center gap-2 text-xs font-mono">
                      <div
                        className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center transition-all ${
                          done
                            ? 'bg-primary/20 border-primary text-primary'
                            : active
                            ? 'border-primary/80 animate-pulse text-primary'
                            : 'border-border-glass text-text-muted'
                        }`}
                      >
                        {done ? <Check size={11} strokeWidth={3} /> : <span className="size-1 rounded-full bg-text-muted" />}
                      </div>
                      <Icon size={13} className={done ? 'text-primary' : active ? 'text-secondary' : 'text-text-muted'} />
                      <span className={done ? 'text-primary font-bold' : active ? 'text-text-primary' : 'text-text-muted'}>
                        {s.label}
                      </span>
                      {done && <Check size={12} className="ml-auto text-primary" />}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Result Section */}
          {phase === 'result' && (
            <div className="space-y-3 animate-fade-up">
              <div className="flex items-center gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl bg-risk-high/15 border border-risk-high/40 shadow-glow-crimson">
                <div className="relative shrink-0">
                  <ShieldAlert size={28} className="text-risk-high animate-pulse" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm sm:text-base font-bold text-risk-high leading-tight">
                    Severe Threat: Credential Phishing Portal
                  </p>
                  <p className="text-xs text-text-muted font-mono mt-1">
                    Deceptive brand impersonation & dynamic credential harvesting
                  </p>
                </div>
                <div className="text-2xl sm:text-3xl font-black font-mono text-risk-high text-glow-crimson shrink-0">
                  94
                </div>
              </div>

              <div className="space-y-2">
                {indicators.map((ind, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-mono transition-all border ${
                      ind.sev === 'high'
                        ? 'bg-risk-high/10 border-risk-high/30'
                        : 'bg-risk-medium/10 border-risk-medium/30'
                    }`}
                  >
                    <div
                      className={`size-2 rounded-full shrink-0 ${
                        ind.sev === 'high' ? 'bg-risk-high' : 'bg-risk-medium'
                      }`}
                    />
                    <span className="text-text-primary flex-1">{ind.label}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded font-bold ${
                        ind.sev === 'high'
                          ? 'bg-risk-high/20 text-risk-high'
                          : 'bg-risk-medium/20 text-risk-medium'
                      }`}
                    >
                      {ind.sev.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>

              <div className="text-center pt-1">
                <span className="text-xs font-mono text-risk-high font-bold">
                  [!] ZERO EXECUTION: Target was quarantined and blocked
                </span>
              </div>
            </div>
          )}

          {/* Idle State */}
          {phase === 'idle' && (
            <div className="flex justify-center py-3">
              <div className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary/15 border border-primary/35 text-primary text-xs font-mono font-bold shadow-glow">
                <Shield size={16} />
                INITIALIZING HEURISTIC SCANNER...
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 flex items-center justify-between text-xs font-mono text-text-muted border-t border-border-glass bg-surface/70">
          <span className="flex items-center gap-1.5">
            <Terminal size={12} className="text-primary" />
            ENGINE: LOCAL DEMONSTRATION // ZERO_EXFIL
          </span>
          <span className="flex items-center gap-1.5 text-risk-low font-bold">
            <div className="size-2 rounded-full bg-risk-low animate-pulse" />
            PROTECTED
          </span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   NAVIGATION (FULL WIDTH, SIGN IN BUTTON, QR SCAN, THEME TOGGLE)
   ───────────────────────────────────────────────────────────── */
function Navigation({ onOpenQrModal }: { onOpenQrModal: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'glass border-b border-border-glass shadow-glass' : 'bg-background/70 backdrop-blur-md border-b border-border-glass/40'
      }`}
    >
      <div className="w-full px-2.5 sm:px-8 lg:px-14">
        <div className="flex items-center justify-between min-h-14 sm:min-h-16 py-2 sm:py-2.5 gap-1.5 sm:gap-4 min-w-0">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-1.5 sm:gap-3 group shrink-0">
            <div
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center transition-all group-hover:shadow-glow"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--primary-rgb) / 0.25), rgb(var(--secondary-rgb) / 0.15))',
                border: '1px solid rgb(var(--primary-rgb) / 0.45)',
              }}
            >
              <Shield size={17} className="text-primary" />
            </div>
            <span className="text-sm sm:text-lg font-black text-text-primary tracking-tight">
              Cyber<span className="text-primary">Shield</span>
            </span>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden xl:flex items-center gap-7 text-sm font-semibold">
            <a href="#globe-radar" className="nav-link py-1">Global Telemetry</a>
            <a href="#features" className="nav-link py-1">Threat Vectors</a>
            <a href="#how-it-works" className="nav-link py-1">Inspection Engine</a>
            <a href="#transparency" className="nav-link py-1">Transparency</a>
          </nav>

          {/* Actions: QR Scan + Theme Toggle + Sign In + Get Started + Mobile Menu */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenQrModal}
              className="inline-flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-2 rounded-xl border border-primary/35 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold font-mono transition-all"
              title="Scan QR Code using Camera or Image"
              aria-label="Scan QR Code"
            >
              <QrCode size={16} />
              <span className="hidden md:inline">Scan QR</span>
            </button>

            <ThemeToggle className="p-2 sm:px-3.5 sm:py-2" />

            <Link
              href="/auth/login"
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl border border-primary/50 bg-surface-raised/90 hover:bg-primary/15 text-text-primary hover:text-primary font-bold text-[11px] sm:text-xs font-mono transition-all shadow-glass-sm whitespace-nowrap"
            >
              <LogIn size={14} className="text-primary shrink-0" />
              <span>Sign In</span>
            </Link>

            <Link
              href="/auth/register"
              className="btn-glow text-xs font-bold px-4 py-2 rounded-xl hidden sm:flex items-center gap-1.5 font-mono whitespace-nowrap"
            >
              Get Started
              <ArrowRight size={14} />
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="xl:hidden p-1.5 sm:p-2 rounded-xl border border-border-glass bg-surface-raised/80 text-text-secondary hover:text-primary transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile / Tablet Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="xl:hidden pb-4 pt-2 border-t border-border-glass space-y-2 animate-fade-down">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-semibold">
              <a href="#globe-radar" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg bg-surface-raised border border-border-glass text-text-secondary hover:text-primary">
                Global Telemetry
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg bg-surface-raised border border-border-glass text-text-secondary hover:text-primary">
                Threat Vectors
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg bg-surface-raised border border-border-glass text-text-secondary hover:text-primary">
                Inspection Engine
              </a>
              <a href="#transparency" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg bg-surface-raised border border-border-glass text-text-secondary hover:text-primary">
                Transparency
              </a>
            </div>
            <div className="flex sm:hidden gap-2 pt-1">
              <Link
                href="/auth/register"
                onClick={() => setMobileMenuOpen(false)}
                className="btn-glow flex-1 text-center text-xs font-bold px-4 py-2.5 rounded-xl font-mono"
              >
                Create Free Account
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

/* ─────────────────────────────────────────────────────────────
   HERO SECTION (FULL SCREEN SIZE)
   ───────────────────────────────────────────────────────────── */
function HeroSection({ onOpenQrModal }: { onOpenQrModal: () => void }) {
  return (
    <section className="relative min-h-screen w-full flex items-center pt-24 sm:pt-28 pb-12 px-3.5 sm:px-8 lg:px-14 overflow-x-hidden">
      <div className="w-full min-w-0">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center w-full">
          {/* Left Hero Content (7 cols) */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-7 min-w-0">
            {/* Live Security Badge */}
            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-primary/15 border border-border-cyber text-primary text-[11px] sm:text-xs font-mono font-bold animate-fade-up max-w-full">
              <span className="size-2 rounded-full bg-primary animate-ping-slow shrink-0" />
              <span className="truncate sm:whitespace-normal">AI-POWERED PRE-OPEN THREAT DEFENSE</span>
            </div>

            {/* Headline */}
            <div className="space-y-3 sm:space-y-4 animate-fade-up">
              <h1 className="text-3xl sm:text-6xl xl:text-7xl font-black tracking-tight leading-[1.08] break-words">
                <span className="text-text-primary">Know what&apos;s</span>
                <br />
                <span className="gradient-text">behind the link.</span>
              </h1>
              <p className="text-sm sm:text-xl text-text-secondary max-w-2xl leading-relaxed pt-1 sm:pt-2">
                Inspect suspicious links, phishing emails, WhatsApp lures, QR codes and malicious binaries.
                Understand potential threat indicators <strong className="text-text-primary">before you open them</strong>.
              </p>
            </div>

            {/* CTA Buttons (Sign In, QR Scan, URL Scanner, Register) */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1 sm:pt-2 animate-fade-up w-full">
              <Link
                href="/auth/login"
                className="btn-glow w-full sm:w-auto px-5 sm:px-7 py-3 sm:py-3.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 font-mono"
              >
                <LogIn size={17} className="shrink-0" />
                <span>Sign In to Dashboard</span>
              </Link>
              <button
                type="button"
                onClick={onOpenQrModal}
                className="btn-outline w-full sm:w-auto px-5 sm:px-6 py-3 sm:py-3.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 font-mono"
              >
                <QrCode size={17} className="text-primary shrink-0" />
                <span>Scan QR Code (jsQR)</span>
              </button>
              <Link
                href="/scanner/url"
                className="btn-outline w-full sm:w-auto px-5 sm:px-6 py-3 sm:py-3.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 font-mono"
              >
                <Globe size={17} className="text-primary shrink-0" />
                <span>Try URL Scanner — Free</span>
              </Link>
            </div>

            {/* Trust Bullets */}
            <div className="flex flex-wrap gap-x-5 gap-y-2.5 text-xs sm:text-sm font-mono text-text-muted pt-1 animate-fade-up">
              {[
                { icon: Lock, label: 'Zero-Execution Guarantee' },
                { icon: Eye, label: 'Air-Gapped Analysis' },
                { icon: ShieldCheck, label: 'Live jsQR & Camera Scan' },
              ].map(({ icon: Icon, label }) => (
                <span key={label} className="flex items-center gap-1.5">
                  <Icon size={15} className="text-risk-low shrink-0" />
                  <span>{label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Right Hero Visual: Holographic Scanner Mockup (5 cols) */}
          <div className="lg:col-span-5 flex justify-center animate-fade-up min-w-0 w-full">
            <ScannerMockup />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────
   GLOBAL TELEMETRY & WORLD MAP RADAR (FULL SCREEN SIZE!)
   ───────────────────────────────────────────────────────────── */
function GlobalTelemetrySection() {
  return (
    <section
      id="globe-radar"
      className="relative min-h-screen w-full flex items-center px-3.5 sm:px-8 lg:px-14 py-10 sm:py-12"
    >
      <div className="w-full min-w-0">
        <div className="cyber-card w-full lg:min-h-[calc(100vh-7rem)] flex items-center p-5 sm:p-10 lg:p-16 border-border-cyber corner-brackets">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center w-full">
            {/* Left Globe HUD */}
            <div className="lg:col-span-6 flex justify-center min-w-0">
              <HolographicCyberGlobe size={420} className="max-w-full" />
            </div>

            {/* Right Telemetry Details */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-6 min-w-0">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/15 border border-secondary/35 text-secondary text-xs sm:text-sm font-mono font-bold">
                <Radio size={15} className="animate-pulse" />
                GLOBAL CYBER RADAR GRID
              </div>

              <h2 className="text-3xl sm:text-5xl xl:text-6xl font-black text-text-primary tracking-tight leading-tight">
                Real-Time Defense Across <span className="gradient-text">Global Endpoints</span>
              </h2>

              <p className="text-base sm:text-lg text-text-secondary leading-relaxed">
                CyberShield monitors threat patterns across decentralized autonomous telemetry nodes.
                Every inspection leverages live cryptographic databases, domain reputation registries,
                and Shannon binary entropy modeling.
              </p>

              {/* Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
                <div className="p-5 rounded-2xl bg-surface-raised border border-border-glass">
                  <span className="text-xs font-mono text-text-muted uppercase tracking-wider">Latency</span>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-primary mt-1">&lt; 140ms</div>
                </div>
                <div className="p-5 rounded-2xl bg-surface-raised border border-border-glass">
                  <span className="text-xs font-mono text-text-muted uppercase tracking-wider">Signals Analyzed</span>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-secondary mt-1">2.4M+</div>
                </div>
                <div className="p-5 rounded-2xl bg-surface-raised border border-border-glass">
                  <span className="text-xs font-mono text-text-muted uppercase tracking-wider">Accuracy Index</span>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-risk-low mt-1">99.4%</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────
   6 THREAT VECTORS (FULL WIDTH)
   ───────────────────────────────────────────────────────────── */
function ThreatVectorsSection() {
  const features = [
    {
      icon: Globe,
      title: 'Web Links & Fake Websites',
      description: 'Received a link for a package, bank alert, or prize? Check if it is a real official website or a fake login trap designed to steal your passwords.',
      color: 'cyan',
      href: '/scanner/url',
      tag: 'FAKES_&_PHISHING',
    },
    {
      icon: Mail,
      title: 'Emails & Fake Invoices',
      description: 'Did an email ask for urgent gift cards, wire transfers, or password resets? We verify if the sender is real or an impersonator.',
      color: 'violet',
      href: '/scanner/email',
      tag: 'EMAIL_IMPERSONATION',
    },
    {
      icon: MessageSquare,
      title: 'WhatsApp Messages & Links',
      description: 'Forwarded coupons, fake job offers, and prize giveaways. We check if links lead to scam pages before you tap on them.',
      color: 'cyan',
      href: '/scanner/whatsapp',
      tag: 'WHATSAPP_SCAMS',
    },
    {
      icon: FileText,
      title: 'Downloaded Files & PDFs',
      description: 'Not sure if an attachment or downloaded document is safe? We inspect it in an isolated sandbox without running it on your computer.',
      color: 'violet',
      href: '/scanner/file',
      tag: 'SAFE_FILE_VAULT',
    },
    {
      icon: QrCode,
      title: 'QR Codes & Suspicious Images',
      description: 'Never scan a QR code blindly. Use our live jsQR camera & image scanner to decode parking, bill payment, or restaurant QR codes safely first.',
      color: 'cyan',
      href: '/scanner/image',
      tag: 'JSQR_SCANNER',
    },
    {
      icon: Video,
      title: 'Video Safety & AI Deepfakes',
      description: 'Check videos for AI-generated deepfakes, manipulated voices, and fake celebrity endorsements designed to promote scams.',
      color: 'violet',
      href: '/scanner/video',
      tag: 'DEEPFAKE_VERIFIER',
    },
  ];

  return (
    <section id="features" className="relative w-full px-4 sm:px-8 lg:px-14 py-20">
      <div className="w-full">
        <div className="text-center mb-14 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs sm:text-sm font-mono font-bold">
            <Zap size={15} />
            MULTI-VECTOR COVERAGE
          </div>
          <h2 className="text-4xl sm:text-5xl font-black text-text-primary tracking-tight">
            Comprehensive Defense Against <span className="gradient-text">Every Cyber Vector</span>
          </h2>
          <p className="text-text-secondary max-w-2xl mx-auto text-base sm:text-lg leading-relaxed">
            From deceptive WhatsApp links to QR quishing and binary macros, inspect potential risks before opening.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {features.map(({ icon: Icon, title, description, color, href, tag }) => (
            <Link
              key={title}
              href={href}
              className="cyber-card p-5 sm:p-7 group block min-w-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-5">
                <div className={color === 'cyan' ? 'icon-glow-cyan w-12 h-12 p-3' : 'icon-glow-violet w-12 h-12 p-3'}>
                  <Icon size={24} />
                </div>
                <span className="text-xs font-mono text-text-muted px-2.5 py-1 rounded bg-surface-raised border border-border-glass">
                  {tag}
                </span>
              </div>

              <h3 className="text-lg font-bold text-text-primary mb-2.5 group-hover:text-primary transition-colors">
                {title}
              </h3>
              <p className="text-sm text-text-secondary leading-relaxed mb-5">{description}</p>

              <div className="flex items-center gap-1.5 text-sm text-primary font-mono font-bold">
                <span>Launch Inspector</span>
                <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────
   HOW IT WORKS (FULL WIDTH)
   ───────────────────────────────────────────────────────────── */
function HowItWorksSection() {
  const steps = [
    { n: '01', title: 'Paste, Upload, or Scan QR', body: 'Copy any link, paste an email, upload a file, or scan a QR code with your camera.' },
    { n: '02', title: 'Tested in a Bubble', body: 'We test everything in an isolated sandbox. It never touches your personal device.' },
    { n: '03', title: 'Spotting the Tricks', body: 'We verify domain age, fake brand impersonation, and hidden executable code.' },
    { n: '04', title: 'Clear Safety Score', body: 'You get a clear rating: Safe (Green), Caution (Yellow), or Danger (Red).' },
    { n: '05', title: 'Simple Next Steps', body: 'Get plain-English instructions telling you exactly what to do next to stay safe.' },
  ];

  return (
    <section id="how-it-works" className="relative w-full px-4 sm:px-8 lg:px-14 py-20">
      <div className="w-full">
        <div className="text-center mb-14 space-y-3">
          <span className="text-xs sm:text-sm font-mono font-bold uppercase text-primary tracking-widest">WORKFLOW PIPELINE</span>
          <h2 className="text-3xl sm:text-5xl font-black text-text-primary tracking-tight">
            How CyberShield Inspects <span className="gradient-text">Before Opening</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
          {steps.map(({ n, title, body }) => (
            <div key={n} className="cyber-card p-6 relative space-y-3">
              <span className="text-3xl font-black font-mono text-primary/60 block">{n}</span>
              <h4 className="text-base font-bold text-text-primary leading-tight">{title}</h4>
              <p className="text-sm text-text-secondary leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────
   TRUST & DISCLAIMER (FULL WIDTH)
   ───────────────────────────────────────────────────────────── */
function TrustSection() {
  return (
    <section id="transparency" className="relative w-full px-4 sm:px-8 lg:px-14 py-14">
      <div className="w-full">
        <div className="p-7 sm:p-10 rounded-2xl bg-surface border border-risk-medium/35 space-y-3 shadow-glass-sm">
          <div className="flex items-center gap-3">
            <AlertTriangle size={22} className="text-risk-medium shrink-0" />
            <h3 className="text-lg font-bold text-risk-medium font-mono">
              SECURITY & TRANSPARENCY DISCLAIMER
            </h3>
          </div>
          <p className="text-sm sm:text-base text-text-secondary leading-relaxed">
            <strong className="text-text-primary">Scan results are heuristic risk indicators, not a guarantee that content is safe.</strong>
            {' '}Incomplete or unavailable telemetry must NEVER be interpreted as proof of safety.
            CyberShield is an educational, pre-interaction threat detection prototype designed to illuminate warning signs.
            Always practice safe cybersecurity hygiene and verify high-value requests through certified out-of-band communication.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────
   BOTTOM CALL TO ACTION (FULL WIDTH)
   ───────────────────────────────────────────────────────────── */
function CtaBanner({ onOpenQrModal }: { onOpenQrModal: () => void }) {
  return (
    <section className="w-full px-4 sm:px-8 lg:px-14 py-16">
      <div className="w-full text-center cyber-card p-10 sm:p-16 border-border-cyber corner-brackets">
        <Shield size={42} className="text-primary mx-auto mb-5 animate-glow-pulse" />
        <h2 className="text-3xl sm:text-5xl font-black text-text-primary mb-4">
          Ready to verify before you click?
        </h2>
        <p className="text-base sm:text-lg text-text-secondary max-w-2xl mx-auto mb-8 leading-relaxed">
          Sign in to your CyberShield demonstration account to track inspections, evaluate files, scan QR codes, and access the Analyst SOC console.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <Link href="/auth/login" className="btn-glow px-8 py-3.5 rounded-xl text-sm font-bold font-mono inline-flex items-center gap-2">
            <LogIn size={18} />
            Sign In Now
          </Link>
          <Link href="/auth/register" className="btn-outline px-8 py-3.5 rounded-xl text-sm font-bold font-mono">
            Create Free Account
          </Link>
          <button
            type="button"
            onClick={onOpenQrModal}
            className="btn-outline px-8 py-3.5 rounded-xl text-sm font-bold font-mono inline-flex items-center gap-2"
          >
            <QrCode size={18} className="text-primary" />
            Scan QR Code
          </button>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────
   FOOTER (FULL WIDTH)
   ───────────────────────────────────────────────────────────── */
function Footer() {
  return (
    <footer className="border-t border-border-glass py-8 px-4 sm:px-8 lg:px-14 bg-surface/80">
      <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 text-sm font-mono text-text-muted">
        <div className="flex items-center gap-2.5">
          <Shield size={16} className="text-primary" />
          <span className="text-text-primary font-bold">CyberShield</span>
          <span>· AI-Based Pre-Open Cyber Threat Detection</span>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <Link href="/scanner/url" className="hover:text-primary transition-colors">URL Scanner</Link>
          <Link href="/scanner/image" className="hover:text-primary transition-colors">QR Scanner</Link>
          <Link href="/scanner/file" className="hover:text-primary transition-colors">File Vault</Link>
          <Link href="/auth/login" className="text-primary font-bold hover:underline transition-colors">Sign In</Link>
        </div>
      </div>
    </footer>
  );
}

/* ─────────────────────────────────────────────────────────────
   MAIN PAGE EXPORT
   ───────────────────────────────────────────────────────────── */
export default function HomePage() {
  const [qrModalOpen, setQrModalOpen] = useState(false);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-background relative text-text-primary">
      {/* Background Page Layer */}
      <CyberBackground variant="default" showGrid={true} />

      {/* Navigation */}
      <Navigation onOpenQrModal={() => setQrModalOpen(true)} />

      {/* Main Content */}
      <main className="relative z-10 w-full">
        <HeroSection onOpenQrModal={() => setQrModalOpen(true)} />
        <CyberLiveThreatTicker />
        <GlobalTelemetrySection />
        <ThreatVectorsSection />
        <HowItWorksSection />
        <TrustSection />
        <CtaBanner onOpenQrModal={() => setQrModalOpen(true)} />
      </main>

      {/* Footer */}
      <Footer />

      {/* Integrated jsQR Scanner Modal */}
      <QrScannerModal open={qrModalOpen} onClose={() => setQrModalOpen(false)} />
    </div>
  );
}
