import React from 'react';

// Symmetric 3-peak audio waveform matching the uploaded background reference
const LEFT_PEAK = [0.06, 0.12, 0.2, 0.32, 0.46, 0.32, 0.2, 0.12, 0.06];
const CENTER_PEAK = [0.16, 0.28, 0.44, 0.62, 0.8, 1.0, 0.8, 0.62, 0.44, 0.28, 0.16];
const WAVE_BARS = [
  ...LEFT_PEAK,
  0.07,
  ...CENTER_PEAK,
  0.07,
  ...LEFT_PEAK,
];

export function WaveformBackground() {
  const totalBars = WAVE_BARS.length; // 31 bars
  const barWidth = 10;
  const barGap = 11;
  const step = barWidth + barGap;
  const waveWidth = totalBars * step - barGap;
  const startX = (1440 - waveWidth) / 2;
  const centerY = 450;
  const maxHalfHeight = 165;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(ellipse 68% 58% at 50% 50%, #312554 0%, #24213b 48%, #181629 100%)',
      }}
    >
      {/* Soft ambient purple glow centered behind the waveform */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(168, 85, 247, 0.24) 0%, rgba(124, 58, 237, 0.10) 32%, transparent 62%)',
        }}
      />

      {/* Crisp full-width SVG glowing equalizer waveform */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="wf-bar-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6c63d9" />
            <stop offset="28%" stopColor="#8b6cf0" />
            <stop offset="50%" stopColor="#c084fc" />
            <stop offset="72%" stopColor="#9b6df3" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>

          <linearGradient id="wf-line-left" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6c63d9" stopOpacity="0.1" />
            <stop offset="45%" stopColor="#7c63e8" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#9b6df3" stopOpacity="0.95" />
          </linearGradient>

          <linearGradient id="wf-line-right" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#b77cff" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#9b6df3" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#7c63e8" stopOpacity="0.1" />
          </linearGradient>

          <filter id="wf-glow" x="-40%" y="-60%" width="180%" height="220%">
            <feGaussianBlur stdDeviation="8" result="blur1" />
            <feGaussianBlur stdDeviation="18" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="wf-line-glow" x="-10%" y="-200%" width="120%" height="500%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Left & right thin horizontal glow lines */}
        <line
          x1="0"
          y1={centerY}
          x2={startX - 18}
          y2={centerY}
          stroke="url(#wf-line-left)"
          strokeWidth="3.5"
          strokeLinecap="round"
          filter="url(#wf-line-glow)"
        />
        <line
          x1={startX + waveWidth + 18}
          y1={centerY}
          x2="1440"
          y2={centerY}
          stroke="url(#wf-line-right)"
          strokeWidth="3.5"
          strokeLinecap="round"
          filter="url(#wf-line-glow)"
        />

        {/* Equalizer vertical bars */}
        <g filter="url(#wf-glow)">
          {WAVE_BARS.map((ratio, idx) => {
            const halfH = Math.max(5, ratio * maxHalfHeight);
            const x = startX + idx * step;
            const y = centerY - halfH;
            const height = halfH * 2;
            const delay = `${((idx * 0.09) % 1.8).toFixed(2)}s`;

            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width={barWidth}
                height={height}
                rx={barWidth / 2}
                fill="url(#wf-bar-grad)"
                className="wf-bar"
                style={{
                  transformOrigin: `${x + barWidth / 2}px ${centerY}px`,
                  animationDelay: delay,
                }}
              />
            );
          })}
        </g>
      </svg>

      {/* Subtle dark vignette at top & bottom edges for depth */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(16, 14, 28, 0.35) 0%, transparent 25%, transparent 75%, rgba(16, 14, 28, 0.42) 100%)',
        }}
      />
    </div>
  );
}
