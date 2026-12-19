'use client';

import React from 'react';
import { useTheme } from '@/lib/theme';

export function CyberBackground({
  variant = 'default',
  showGrid = true,
}: {
  variant?: 'default' | 'scanner' | 'subtle';
  showGrid?: boolean;
}) {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const gridStroke = isLight ? 'rgba(13, 148, 136, 0.14)' : 'rgba(45, 212, 191, 0.14)';
  const subtleGridStroke = isLight ? 'rgba(13, 148, 136, 0.07)' : 'rgba(45, 212, 191, 0.05)';
  const circuitStroke = isLight ? 'rgba(13, 148, 136, 0.14)' : 'rgba(45, 212, 191, 0.12)';

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0" aria-hidden="true">
      {/* Theme-Aware Base Canvas */}
      <div className="absolute inset-0 bg-background transition-colors duration-300" />

      {/* Perspective 3D Cyber Grid Floor at the bottom */}
      {showGrid && (
        <div
          className="absolute inset-x-0 bottom-0 h-[50vh] pointer-events-none"
          style={{
            opacity: isLight ? 0.5 : 0.4,
            backgroundImage: `
              linear-gradient(to right, ${gridStroke} 1px, transparent 1px),
              linear-gradient(to bottom, ${gridStroke} 1px, transparent 1px)
            `,
            backgroundSize: '48px 48px',
            transform: 'perspective(500px) rotateX(60deg)',
            transformOrigin: 'bottom center',
            maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 80%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 80%)',
          }}
        />
      )}

      {/* Upper Subtle Grid Matrix */}
      {showGrid && (
        <div
          className="absolute inset-0 opacity-[0.45]"
          style={{
            backgroundImage: `
              linear-gradient(${subtleGridStroke} 1px, transparent 1px),
              linear-gradient(90deg, ${subtleGridStroke} 1px, transparent 1px)
            `,
            backgroundSize: '64px 64px',
          }}
        />
      )}

      {/* Floating Teal & Ocean Glow Orbs */}
      <div
        className="absolute rounded-full animate-orb-drift"
        style={{
          width: 720,
          height: 720,
          top: '-15%',
          left: '8%',
          background: isLight
            ? 'radial-gradient(circle, rgba(20, 184, 166, 0.14) 0%, rgba(13, 148, 136, 0.04) 50%, transparent 70%)'
            : 'radial-gradient(circle, rgba(45, 212, 191, 0.09) 0%, rgba(20, 184, 166, 0.03) 45%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />

      <div
        className="absolute rounded-full animate-float-slow"
        style={{
          width: 620,
          height: 620,
          top: '20%',
          right: '-5%',
          background: isLight
            ? 'radial-gradient(circle, rgba(2, 132, 199, 0.1) 0%, rgba(13, 148, 136, 0.04) 50%, transparent 70%)'
            : 'radial-gradient(circle, rgba(56, 189, 248, 0.08) 0%, rgba(14, 165, 233, 0.02) 50%, transparent 70%)',
          filter: 'blur(70px)',
          animationDelay: '2.5s',
        }}
      />

      <div
        className="absolute rounded-full animate-float"
        style={{
          width: 520,
          height: 520,
          bottom: '5%',
          left: '35%',
          background: isLight
            ? 'radial-gradient(circle, rgba(13, 148, 136, 0.1) 0%, transparent 65%)'
            : 'radial-gradient(circle, rgba(16, 217, 148, 0.06) 0%, transparent 65%)',
          filter: 'blur(60px)',
          animationDelay: '1.2s',
        }}
      />

      {/* Horizontal Laser Scanning Line */}
      <div
        className="absolute inset-x-0 h-[1.5px] pointer-events-none opacity-35 animate-scan-beam"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, rgb(var(--primary-rgb)) 50%, transparent 100%)',
          boxShadow: '0 0 15px rgb(var(--primary-rgb)), 0 0 30px rgb(var(--primary-rgb) / 0.4)',
        }}
      />

      {/* Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'var(--vignette)' }}
      />

      {/* Circuit traces vector */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ opacity: variant === 'subtle' ? 0.12 : 0.24 }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="circuitPattern" width="160" height="160" patternUnits="userSpaceOnUse">
            <path
              d="M 10 10 L 50 10 L 70 30 L 130 30 M 70 30 L 70 90 L 110 90 M 110 90 L 110 150 M 30 70 L 30 130 L 50 150 L 90 150"
              fill="none"
              stroke={circuitStroke}
              strokeWidth="1"
            />
            <circle cx="130" cy="30" r="2" fill="rgb(var(--primary-rgb))" opacity="0.45" />
            <circle cx="110" cy="150" r="2" fill="rgb(var(--primary-rgb))" opacity="0.45" />
            <circle cx="90" cy="150" r="2" fill="rgb(var(--secondary-rgb))" opacity="0.45" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#circuitPattern)" />
      </svg>
    </div>
  );
}
