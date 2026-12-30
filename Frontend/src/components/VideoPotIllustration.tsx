import type { VideoPotIllustrationProps } from '../types/interfaces/VideoPotIllustrationProps';

export const VideoPotIllustration = ({ isWide }: VideoPotIllustrationProps) => {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox={isWide ? '-110 92 500 250' : '0 0 280 498'}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0 }}
    >
      <circle cx="140" cy="262" r="176" fill="#134E4A" />
      <path d="M104 158 C90 142 118 132 104 114 M140 148 C126 132 154 122 140 104 M176 158 C162 142 190 132 176 114" fill="none" stroke="#DCFCE7" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
      <path d="M46 218 H234 V272 C234 308 210 328 174 328 H106 C70 328 46 308 46 272 Z" fill="#FAF9F6" />
      <path d="M46 218 C46 232 88 244 140 244 S234 232 234 218 V232 C234 246 192 258 140 258 S46 246 46 232 Z" fill="#EAE3D5" />
      <ellipse cx="140" cy="216" rx="94" ry="26" fill="#FAF9F6" />
      <ellipse cx="140" cy="218" rx="82" ry="19" fill="#EA580C" />
      <circle cx="108" cy="215" r="13" fill="#EF4444" />
      <circle cx="164" cy="224" r="11" fill="#EF4444" />
      <rect x="124" y="207" width="30" height="13" rx="5" fill="#8B4A2B" />
      <rect x="172" y="208" width="26" height="12" rx="5" fill="#8B4A2B" />
      <path d="M88 226 C96 213 109 215 114 224 C105 230 96 231 88 226 Z M142 230 C146 220 158 220 162 226 C156 232 149 233 142 230 Z" fill="#4ADE80" />
      <path d="M46 240 H30 A9 9 0 0 0 30 262 H46 M234 240 H250 A9 9 0 0 1 250 262 H234" fill="none" stroke="#FAF9F6" strokeWidth="11" />
    </svg>
  );
};
