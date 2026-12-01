export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <circle cx="16" cy="16" r="15" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
      <path
        d="M10 20c0-4 3-7 6-7s6 3 6 7"
        stroke="#b45309"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M10 14c0 4 3 7 6 7s6-3 6-7"
        stroke="#1c1917"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
