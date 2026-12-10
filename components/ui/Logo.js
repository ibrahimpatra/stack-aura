// stackaura.cc logo — three stacked layers (the "stack", red top layer) + the domain as the brand name.
// <Logo /> on light backgrounds, <Logo dark /> on navy backgrounds (the whole site is navy, so use dark).

export function LogoMark({ size = 44, dark = false, className = '', fluid = false }) {
  const mid = dark ? '#FFFFFF' : '#000129';
  const bot = dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,1,41,0.4)';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="stackaura.cc logo" style={fluid ? { flexShrink: 0, width: 'clamp(30px, 8.5vw, 44px)', height: 'clamp(30px, 8.5vw, 44px)' } : { flexShrink: 0 }}>
      <path d="M32 5 L58 18 L32 31 L6 18 Z" fill="#DB333D" stroke="#DB333D" strokeWidth="2" strokeLinejoin="round" />
      <path d="M7 30 L32 42.5 L57 30" fill="none" stroke={mid} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 42 L32 54.5 L57 42" fill="none" stroke={bot} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ dark = false, size = '1.7rem' }) {
  return (
    <span style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: size, color: dark ? '#FFFFFF' : '#000129', letterSpacing: '-0.01em', lineHeight: 1 }}>
      stackaura<span style={{ color: '#DB333D' }}>.cc</span>
      <span className="hidden sm:inline" style={{ fontWeight: 600, opacity: 0.78 }}> Kuwait</span>
    </span>
  );
}

export default function Logo({ dark = false, size = 44, text = '1.7rem', fluid = false }) {
  return (
    <span className={`inline-flex items-center select-none ${fluid ? 'gap-2 sm:gap-3' : 'gap-3'}`} style={{ whiteSpace: 'nowrap' }}>
      <LogoMark size={size} dark={dark} fluid={fluid} />
      <Wordmark dark={dark} size={fluid ? 'clamp(1.15rem, 5.2vw, 1.7rem)' : text} />
    </span>
  );
}
