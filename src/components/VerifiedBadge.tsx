interface VerifiedBadgeProps {
  size?: "xs" | "sm" | "md";
  className?: string;
  label?: string;
}

/**
 * Professional verified badge: scalloped blue rosette with a white check,
 * a fine key-line, soft elevation and a readable hover/focus tooltip.
 */
export function VerifiedBadge({
  size = "sm",
  className = "",
  label = "Verified",
}: VerifiedBadgeProps) {
  const dims =
    size === "xs" ? "w-[18px] h-[18px]" : size === "md" ? "w-7 h-7" : "w-6 h-6";

  return (
    <span
      data-testid="verified-badge"
      data-tip={label}
      role="img"
      aria-label={label}
      title={label}
      className={`verified-badge ${dims} ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <linearGradient id="up-verified-blue" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#45B2F8" />
            <stop offset="0.55" stopColor="#1D9BF0" />
            <stop offset="1" stopColor="#1479C9" />
          </linearGradient>
        </defs>
        {/* 12-lobe rosette */}
        <path
          d="M12 1.6L14.2 3.7L17 3.2L18.2 5.8L20.8 7L20.3 9.8L22.4 12L20.3 14.2L20.8 17L18.2 18.2L17 20.8L14.2 20.3L12 22.4L9.8 20.3L7 20.8L5.8 18.2L3.2 17L3.7 14.2L1.6 12L3.7 9.8L3.2 7L5.8 5.8L7 3.2L9.8 3.7Z"
          fill="url(#up-verified-blue)"
          stroke="#1479C9"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
        <path
          d="M7.1 12.15L10.35 15.3L17 8.4"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
