export default function BrandMark({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#C8102E" />
        <path
          d="M11 9.5H21L24.5 14.2L16 24.5L7.5 14.2L11 9.5Z"
          fill="#FFFFFF"
          fillOpacity="0.95"
        />
        <path
          d="M11 9.5L16 24.5L21 9.5M7.5 14.2H24.5"
          stroke="#C8102E"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-display text-xl font-bold tracking-tight text-zinc-900">
        Ruby <span className="text-[#C8102E]">Mart</span>
      </span>
    </span>
  );
}
