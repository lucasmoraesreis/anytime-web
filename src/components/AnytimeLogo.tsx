import React from 'react';

export function AnytimeLogo({ className }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      {/* SVG Logo Redesigned for Perfect Centralization */}
      <svg 
        viewBox="0 0 200 120" 
        className="w-full h-auto drop-shadow-[0_0_12px_rgba(16,185,129,0.4)]"
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Antenna Icon - Centered at Top */}
        <g transform="translate(100, 30) scale(1.8)" className="overflow-visible">
          <circle cx="0" cy="8" r="2" fill="#10b981" />
          <path d="M-7 2.182A10 10 0 0 1 0 -1a10 10 0 0 1 7 3.182" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M-4 5.182A5 5 0 0 1 0 4a5 5 0 0 1 4 1.182" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
        </g>

        {/* Anytime Text - Centered Below */}
        <text 
          x="100" 
          y="105" 
          textAnchor="middle"
          className="text-5xl font-black italic" 
          fill="#10b981" 
          style={{ 
            fontFamily: 'system-ui, sans-serif',
            letterSpacing: '-0.02em',
            fontSize: '48px'
          }}
        >
          Anytime
        </text>
      </svg>
    </div>
  );
}
