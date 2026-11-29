const HOJA =
  "M0 0Q6-8 4-12Q12-10 14-18Q20-12 26-14Q26-6 32-2Q26 2 28 8Q20 6 16 12Q12 6 4 8Q2 4 0 0Z"

export const AceboNavidad = ({ className = "" }: { className?: string }) => (
  <svg
    className={className}
    width="68"
    height="58"
    viewBox="0 0 68 58"
    aria-hidden="true"
  >
    <g transform="translate(34 32) rotate(-32)">
      <path d={HOJA} fill="#1F7A52" />
      <path d="M0 0L28-2" stroke="#14553B" strokeWidth="1.5" fill="none" />
    </g>
    <g transform="translate(34 32) rotate(-148) scale(1 -1)">
      <path d={HOJA} fill="#1F7A52" />
      <path d="M0 0L28-2" stroke="#14553B" strokeWidth="1.5" fill="none" />
    </g>
    <g fill="#C0283F">
      <circle cx="34" cy="34" r="6.5" />
      <circle cx="25" cy="38" r="6" />
      <circle cx="43" cy="38" r="6" />
    </g>
    <g fill="#fff" opacity=".6">
      <circle cx="32" cy="32" r="1.6" />
      <circle cx="23" cy="36" r="1.5" />
      <circle cx="41" cy="36" r="1.5" />
    </g>
  </svg>
)