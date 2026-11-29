import { useId } from "react";
import { AceboNavidad } from "./AceboNavidad";

export const BolaNavidad = ({ className = "" }: { className?: string }) => {
  const id = useId().replace(/:/g, "");
  const clipId = `bola-${id}`;

  return (
    <span className={`relative inline-block ${className}`}>
      <svg viewBox="0 0 150 190" className="w-full h-full" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <circle cx="75" cy="108" r="66" />
          </clipPath>
        </defs>

        {/* Argolla y casquillo dorado */}
        <circle cx="75" cy="9" r="6" fill="none" stroke="#D8B24A" strokeWidth="3.5" />
        <rect x="59" y="26" width="32" height="18" rx="4" fill="#D8B24A" />
        <path d="M63 31v8M69 31v8M75 31v8M81 31v8M87 31v8" stroke="#B8923A" strokeWidth="1.6" />

        {/* Bola */}
        <circle cx="75" cy="108" r="66" fill="#B0305C" />
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="92" width="150" height="14" fill="#D8B24A" />
          <path
            d="M0 124q9-10 18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0"
            fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="3"
          />
          <path
            d="M0 72q9-10 18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0"
            fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="3"
          />
        </g>

        {/* Reflejo */}
        <ellipse cx="46" cy="78" rx="10" ry="22" transform="rotate(25 46 78)" fill="#fff" opacity=".28" />
      </svg>

      <AceboNavidad className="absolute top-2.5 left-1/2 -translate-x-1/2 scale-75 pointer-events-none" />
    </span>
  );
};