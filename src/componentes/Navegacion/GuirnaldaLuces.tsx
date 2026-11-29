type Props = { className?: string }

export const GuirnaldaLuces = ({ className = "bg-[#fff0f5]" }: Props) => (
      <svg width="100%" height="36" aria-hidden="true" className={`block ${className}`}>
        <defs>
        <pattern id="guirnalda-luces" width="80" height="36" patternUnits="userSpaceOnUse">
            <path d="M0 6Q40 30 80 6" fill="none" stroke="#1f4a38" strokeWidth="2" />
            <circle cx="20" cy="17" r="5" fill="#b0305e" />
            <circle cx="40" cy="20" r="5" fill="#e3c06f" />
            <circle cx="60" cy="17" r="5" fill="#2f7a56" />
        </pattern>
        </defs>
        <rect width="100%" height="36" fill="url(#guirnalda-luces)" />
    </svg>
)