import { useId } from "react";

interface BrandLogoProps {
  /** Renders the full gradient squircle badge ("badge") or a monochrome gift-box mark ("mark") */
  variant?: "badge" | "mark";
  className?: string;
}

/**
 * Official Grelly brand mark: a playful popped-open magic gift box
 * with a ribbon bow, heart seal, and sparkles.
 */
export default function BrandLogo({
  variant = "badge",
  className = "w-9 h-9",
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `grellyGrad-${uid}`;
  const glossId = `grellyGloss-${uid}`;
  const ribbonId = `grellyRibbon-${uid}`;

  if (variant === "mark") {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        {/* Gift Box Base */}
        <rect
          x="14"
          y="32"
          width="36"
          height="22"
          rx="5"
          stroke="currentColor"
          strokeWidth="4.5"
        />
        <line
          x1="32"
          y1="32"
          x2="32"
          y2="54"
          stroke="currentColor"
          strokeWidth="4.5"
        />
        {/* Popped Lid + Bow */}
        <g transform="rotate(-7 18 30)">
          <rect
            x="11"
            y="22"
            width="42"
            height="9"
            rx="3.5"
            stroke="currentColor"
            strokeWidth="4.2"
          />
          <path
            d="M31.5 22C25.5 22 20 19 20.6 14.8C21.1 11.8 24.6 11.2 27.6 13.2C29.8 14.8 31.1 18.4 31.5 22Z"
            stroke="currentColor"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M32.5 22C38.5 22 44 19 43.4 14.8C42.9 11.8 39.4 11.2 36.4 13.2C34.2 14.8 32.9 18.4 32.5 22Z"
            stroke="currentColor"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        {/* Top-right Sparkle */}
        <path
          d="M52 8.5L53.3 12.2L57 13.5L53.3 14.8L52 18.5L50.7 14.8L47 13.5L50.7 12.2L52 8.5Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="4"
          y1="2"
          x2="60"
          y2="62"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="50%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#e11d48" />
        </linearGradient>
        <linearGradient
          id={glossId}
          x1="10"
          y1="4"
          x2="48"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id={ribbonId}
          x1="32"
          y1="22"
          x2="32"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#f43f5e" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
      </defs>

      {/* Rounded Brand Squircle */}
      <rect width="64" height="64" rx="17" fill={`url(#${gradId})`} />
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="14.5"
        stroke="#ffffff"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />
      <path
        d="M17 3H47C54.7 3 61 9.3 61 17V24C47 17 24 19 3 29V17C3 9.3 9.3 3 17 3Z"
        fill={`url(#${glossId})`}
      />

      {/* Gift Box Base */}
      <rect x="16" y="33" width="32" height="19.5" rx="4.5" fill="#ffffff" />
      {/* Center Vertical Ribbon */}
      <rect
        x="27.5"
        y="33"
        width="9"
        height="19.5"
        fill={`url(#${ribbonId})`}
      />
      {/* Mini Heart Seal on Ribbon */}
      <path
        d="M32 46.2C32 46.2 28.5 43.9 28.5 41.5C28.5 40.3 29.4 39.4 30.5 39.4C31.2 39.4 31.7 39.8 32 40.4C32.3 39.8 32.8 39.4 33.5 39.4C34.6 39.4 35.5 40.3 35.5 41.5C35.5 43.9 32 46.2 32 46.2Z"
        fill="#fffbeb"
      />

      {/* Slightly Popped-Open Lid + Bow (Surprise Opening) */}
      <g transform="rotate(-7 18 31)">
        <rect x="13.5" y="23.5" width="37" height="8" rx="3" fill="#ffffff" />
        <rect
          x="27.5"
          y="23.5"
          width="9"
          height="8"
          fill={`url(#${ribbonId})`}
        />
        <path
          d="M31.5 23.5C26.2 23.5 20.8 20.6 21.4 16.6C21.9 13.7 25.2 13 27.9 14.9C30.1 16.4 31.2 19.9 31.5 23.5Z"
          stroke="#fffbeb"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M32.5 23.5C37.8 23.5 43.2 20.6 42.6 16.6C42.1 13.7 38.8 13 36.1 14.9C33.9 16.4 32.8 19.9 32.5 23.5Z"
          stroke="#fffbeb"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Magic Sparkles */}
      <path
        d="M50 9.5L51.3 13.3L55.1 14.6L51.3 15.9L50 19.7L48.7 15.9L44.9 14.6L48.7 13.3L50 9.5Z"
        fill="#fffbeb"
      />
      <path
        d="M13.5 11.2L14.4 13.8L17 14.7L14.4 15.6L13.5 18.2L12.6 15.6L10 14.7L12.6 13.8L13.5 11.2Z"
        fill="#fef3c7"
        opacity="0.92"
      />
    </svg>
  );
}

/** Crisp clean Instagram camera icon (lucide-react v1 removed brand icons). */
export function InstagramIcon({
  className = "w-4 h-4",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}
