import type { SVGProps } from 'react';

export function RescueCareIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      {/* Cat face outline */}
      <path d="M14 25 L11.5 12 L24 18.8 C26.6 17.9 29.3 17.5 32 17.5 C34.7 17.5 37.4 17.9 40 18.8 L52.5 12 L50 25 C53 29.2 54.5 33.8 54.5 38.5 C54.5 48.2 44.5 54.5 32 54.5 C19.5 54.5 9.5 48.2 9.5 38.5 C9.5 33.8 11 29.2 14 25 Z" />
      {/* Eyes */}
      <circle cx="24" cy="35.5" r="2" fill="currentColor" stroke="none" />
      <circle cx="40" cy="35.5" r="2" fill="currentColor" stroke="none" />
      {/* Nose */}
      <polygon points="32,40.5 29.5,37.8 34.5,37.8" fill="currentColor" stroke="none" />
      {/* Mouth */}
      <path d="M28.8 42 Q32 44.8 32 41.8 Q32 44.8 35.2 42" strokeWidth={1.9} />
      {/* Whiskers */}
      <line x1="7" y1="35.5" x2="18.5" y2="36.8" strokeWidth={1.9} />
      <line x1="7.5" y1="41.5" x2="18.5" y2="39.8" strokeWidth={1.9} />
      <line x1="57" y1="35.5" x2="45.5" y2="36.8" strokeWidth={1.9} />
      <line x1="56.5" y1="41.5" x2="45.5" y2="39.8" strokeWidth={1.9} />
    </svg>
  );
}

export function FindHomeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      {/* House roof & walls */}
      <path d="M9 30 L32 12 L55 30" />
      <path d="M14 26.5 V52 H50 V26.5" />
      {/* Door */}
      <path d="M26.5 52 V36.5 H37.5 V52" />
      {/* Warm coral heart on top right of roof */}
      <path
        className="pillar-heart-fill"
        d="M42 15.5 C42 12.9 44.1 10.8 46.7 10.8 C48.2 10.8 49.5 11.5 50.3 12.6 C51.1 11.5 52.4 10.8 53.9 10.8 C56.5 10.8 58.6 12.9 58.6 15.5 C58.6 19.7 50.3 25 50.3 25 C50.3 25 42 19.7 42 15.5 Z"
        fill="#EF6C57"
        stroke="none"
      />
    </svg>
  );
}

export function CommunityIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      {/* Center person */}
      <circle cx="32" cy="26" r="6.2" />
      <path d="M20.5 51 C20.5 42.8 25.2 38.5 32 38.5 C38.8 38.5 43.5 42.8 43.5 51" />
      {/* Left person */}
      <circle cx="16.5" cy="29.5" r="4.8" />
      <path d="M8.5 50.5 C8.5 44.2 12 41 16.8 41 C19.4 41 21.6 42.1 23 44" />
      {/* Right person */}
      <circle cx="47.5" cy="29.5" r="4.8" />
      <path d="M41 44 C42.4 42.1 44.6 41 47.2 41 C52 41 55.5 44.2 55.5 50.5" />
      {/* Warm coral heart above right */}
      <path
        className="pillar-heart-fill"
        d="M36.5 13.8 C36.5 11.5 38.3 9.7 40.6 9.7 C41.9 9.7 43 10.3 43.8 11.3 C44.6 10.3 45.7 9.7 47 9.7 C49.3 9.7 51.1 11.5 51.1 13.8 C51.1 17.5 43.8 22.2 43.8 22.2 C43.8 22.2 36.5 17.5 36.5 13.8 Z"
        fill="#EF6C57"
        stroke="none"
      />
    </svg>
  );
}

export function SupportHandsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      {/* Warm coral heart floating above open palm */}
      <path
        className="pillar-heart-fill"
        d="M23 18.5 C23 14.8 26 11.8 29.7 11.8 C31.7 11.8 33.5 12.7 34.7 14.2 C35.9 12.7 37.7 11.8 39.7 11.8 C43.4 11.8 46.4 14.8 46.4 18.5 C46.4 24.4 34.7 31.5 34.7 31.5 C34.7 31.5 23 24.4 23 18.5 Z"
        fill="#EF6C57"
        stroke="none"
      />
      {/* Side-profile gentle open hand holding/offering from left to right */}
      <path d="M10 43 L20 37.5 C23.2 35.8 27 35.8 30.4 37.2 L39.5 40.5 C41.4 41.2 42.3 43.2 41.5 44.9 C40.8 46.5 38.9 47.2 37 46.6 L28.5 44" />
      <path d="M13 52 L25.5 49.5 C29.5 48.8 33.8 48.2 38 46.4 L51.5 40 C53.4 39.1 55.5 39.9 56.2 41.6 C56.9 43.3 56 45.3 54.1 46.3 L37.8 53.8 C33.8 55.6 29.2 56 24.8 55 L13 52 Z" />
    </svg>
  );
}
