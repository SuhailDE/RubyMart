import { useState } from 'react';
import { Package } from 'lucide-react';

function StudioVectorArtwork({ type, title }) {
  const palette = {
    electronics: { bg: '#F4F4F6', stroke: '#18181B', accent: '#C8102E' },
    charger: { bg: '#F3F4F6', stroke: '#18181B', accent: '#C8102E' },
    watch: { bg: '#F4F4F5', stroke: '#18181B', accent: '#C8102E' },
    fashion: { bg: '#F7F5F3', stroke: '#27272A', accent: '#C8102E' },
    mens: { bg: '#F4F4F6', stroke: '#27272A', accent: '#C8102E' },
    polo: { bg: '#F3F5F7', stroke: '#1E293B', accent: '#C8102E' },
    womens: { bg: '#FAF5F5', stroke: '#27272A', accent: '#C8102E' },
    bag: { bg: '#F8F6F2', stroke: '#27272A', accent: '#9F1239' },
    home: { bg: '#F6F5F2', stroke: '#27272A', accent: '#C8102E' },
    cookware: { bg: '#F4F4F5', stroke: '#18181B', accent: '#C8102E' },
    beauty: { bg: '#FAF7F2', stroke: '#27272A', accent: '#B45309' },
    sunscreen: { bg: '#FAF8F5', stroke: '#27272A', accent: '#C8102E' },
    grocery: { bg: '#F8F7F3', stroke: '#27272A', accent: '#15803D' },
    tea: { bg: '#F5F7F4', stroke: '#1F2937', accent: '#166534' },
    sports: { bg: '#F4F4F6', stroke: '#18181B', accent: '#C8102E' },
    flask: { bg: '#F4F4F6', stroke: '#18181B', accent: '#C8102E' },
    books: { bg: '#F7F5F2', stroke: '#27272A', accent: '#C8102E' },
    book_art: { bg: '#F6F4F0', stroke: '#18181B', accent: '#C8102E' },
    toys: { bg: '#F8F6F4', stroke: '#27272A', accent: '#C8102E' },
    kids_apparel: { bg: '#F9F6F5', stroke: '#27272A', accent: '#C8102E' },
  };

  const theme = palette[type] || { bg: '#F4F4F6', stroke: '#18181B', accent: '#C8102E' };

  return (
    <div
      className="w-full h-full flex items-center justify-center relative select-none overflow-hidden"
      style={{ backgroundColor: theme.bg }}
      aria-label={title}
    >
      <svg
        viewBox="0 0 240 180"
        className="w-4/5 h-4/5 transition-transform duration-300 group-hover:scale-105"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <ellipse cx="120" cy="146" rx="64" ry="8" fill="#000000" fillOpacity="0.06" />
        {(type === 'charger' || type === 'electronics') && (
          <g>
            <rect x="82" y="46" width="76" height="86" rx="14" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="2.5" />
            <rect x="96" y="62" width="48" height="10" rx="5" fill={theme.accent} />
            <rect x="96" y="84" width="22" height="10" rx="3" stroke={theme.stroke} strokeWidth="2" />
            <rect x="124" y="84" width="20" height="10" rx="3" stroke={theme.stroke} strokeWidth="2" />
            <circle cx="120" cy="112" r="5" fill={theme.stroke} />
          </g>
        )}
        {type === 'watch' && (
          <g>
            <rect x="102" y="24" width="36" height="28" rx="6" fill="#27272A" />
            <rect x="102" y="128" width="36" height="28" rx="6" fill="#27272A" />
            <circle cx="120" cy="90" r="42" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="3" />
            <circle cx="120" cy="90" r="34" fill="#18181B" />
            <path d="M120 70V90L134 98" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="120" cy="90" r="3.5" fill={theme.accent} />
          </g>
        )}
        {(type === 'fashion' || type === 'mens' || type === 'polo' || type === 'kids_apparel') && (
          <g>
            <path
              d="M84 44L104 36H136L156 44L176 74L154 88L146 76V142H94V76L86 88L64 74L84 44Z"
              fill="#FFFFFF"
              stroke={theme.stroke}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M104 36C108 48 132 48 136 36" stroke={theme.stroke} strokeWidth="2.5" />
            <path d="M120 46V74" stroke={theme.accent} strokeWidth="2.5" strokeLinecap="round" />
            <rect x="128" y="72" width="12" height="14" rx="2" stroke={theme.stroke} strokeWidth="1.8" />
          </g>
        )}
        {type === 'womens' && (
          <g>
            <path
              d="M96 36H144L162 72L144 82L152 146H88L96 82L78 72L96 36Z"
              fill="#FFFFFF"
              stroke={theme.stroke}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M108 36L120 56L132 36" stroke={theme.accent} strokeWidth="2.2" />
            <path d="M98 92H142" stroke={theme.stroke} strokeWidth="1.5" strokeDasharray="3 3" />
          </g>
        )}
        {type === 'bag' && (
          <g>
            <path d="M98 62V48C98 35.85 107.85 26 120 26C132.15 26 142 35.85 142 48V62" stroke={theme.stroke} strokeWidth="3" />
            <rect x="74" y="62" width="92" height="80" rx="10" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="2.5" />
            <path d="M74 88H166" stroke={theme.stroke} strokeWidth="2" />
            <rect x="112" y="82" width="16" height="12" rx="3" fill={theme.accent} />
          </g>
        )}
        {(type === 'home' || type === 'cookware') && (
          <g>
            <circle cx="110" cy="92" r="44" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="3" />
            <circle cx="110" cy="92" r="32" stroke={theme.stroke} strokeWidth="1.8" strokeDasharray="4 4" />
            <rect x="152" y="86" width="40" height="12" rx="6" fill={theme.accent} />
            <circle cx="182" cy="92" r="2.5" fill="#FFFFFF" />
          </g>
        )}
        {(type === 'beauty' || type === 'sunscreen') && (
          <g>
            <rect x="98" y="54" width="44" height="86" rx="10" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="2.5" />
            <rect x="110" y="34" width="20" height="20" rx="3" fill={theme.stroke} />
            <rect x="106" y="76" width="28" height="38" rx="4" fill={theme.accent} fillOpacity="0.14" stroke={theme.accent} strokeWidth="1.5" />
            <circle cx="120" cy="95" r="6" fill={theme.accent} />
          </g>
        )}
        {(type === 'grocery' || type === 'tea') && (
          <g>
            <rect x="86" y="48" width="68" height="92" rx="10" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="2.5" />
            <rect x="92" y="38" width="56" height="12" rx="4" fill={theme.stroke} />
            <rect x="98" y="72" width="44" height="42" rx="4" fill={theme.accent} fillOpacity="0.15" />
            <path d="M120 82C127 88 127 98 120 104C113 98 113 88 120 82Z" fill={theme.accent} />
          </g>
        )}
        {(type === 'sports' || type === 'flask') && (
          <g>
            <rect x="98" y="46" width="44" height="96" rx="14" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="2.5" />
            <rect x="108" y="30" width="24" height="16" rx="4" fill={theme.stroke} />
            <rect x="98" y="82" width="44" height="26" fill={theme.accent} />
            <path d="M110 95H130" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
        {(type === 'books' || type === 'book_art') && (
          <g>
            <rect x="78" y="38" width="76" height="104" rx="6" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="2.5" />
            <rect x="78" y="38" width="16" height="104" rx="2" fill={theme.accent} />
            <rect x="106" y="58" width="36" height="22" rx="2" stroke={theme.stroke} strokeWidth="1.8" />
            <line x1="106" y1="96" x2="140" y2="96" stroke={theme.stroke} strokeWidth="2" />
            <line x1="106" y1="108" x2="132" y2="108" stroke={theme.stroke} strokeWidth="2" />
          </g>
        )}
        {type === 'toys' && (
          <g>
            <rect x="76" y="90" width="40" height="40" rx="6" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="2.5" />
            <rect x="122" y="90" width="40" height="40" rx="6" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="2.5" />
            <path d="M98 90L119 44L140 90H98Z" fill={theme.accent} fillOpacity="0.9" stroke={theme.stroke} strokeWidth="2.5" strokeLinejoin="round" />
          </g>
        )}
      </svg>
    </div>
  );
}

export default function ProductVisual({ image, svgType, alt, className = '' }) {
  const [imgError, setImgError] = useState(false);

  if (image && !imgError) {
    return (
      <img
        src={image}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${className}`}
      />
    );
  }

  if (svgType) {
    return <StudioVectorArtwork type={svgType} title={alt} />;
  }

  return (
    <div className="w-full h-full bg-zinc-100 flex flex-col items-center justify-center gap-2 text-zinc-400 p-4">
      <Package className="h-8 w-8" aria-hidden="true" />
      <span className="text-xs font-medium text-zinc-500 text-center line-clamp-2">{alt}</span>
    </div>
  );
}
