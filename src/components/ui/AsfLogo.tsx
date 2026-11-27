import * as React from 'react';
import Image from 'next/image';

interface AsfLogoProps {
  size?: number;
  showText?: boolean;
  light?: boolean;
  subtitle?: string;
}

export default function AsfLogo({
  size = 52,
  showText = true,
  light = true,
  subtitle = 'Procurement Branch Headquarters ASF',
}: AsfLogoProps) {
  const primaryColor = light ? '#ffffff' : '#1e5631';
  const subColor = light ? '#a7f3d0' : '#56615b';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
      <Image
        src="/asf_logo.png"
        alt="Airports Security Force"
        width={size}
        height={size}
        unoptimized
        style={{
          width: size,
          height: size,
          objectFit: 'contain',
          display: 'block',
          flexShrink: 0,
        }}
        priority
      />

      {showText && (
        <div>
          <div
            style={{
              fontWeight: 900,
              fontSize: '1.2rem',
              letterSpacing: '0.5px',
              color: primaryColor,
              lineHeight: 1.1,
              fontFamily: 'Inter, sans-serif',
            }}
          >
            AIRPORTS SECURITY FORCE
          </div>
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              color: subColor,
              letterSpacing: '0.5px',
              fontFamily: 'Inter, sans-serif',
              marginTop: '3px',
            }}
          >
            {subtitle}
          </div>
        </div>
      )}
    </div>
  );
}
