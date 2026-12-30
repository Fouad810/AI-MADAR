import React from "react";

interface MadarLogoProps {
  className?: string;
}

export const MadarLogo: React.FC<MadarLogoProps> = ({ className = "h-7 w-7" }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="18" cy="18" r="13.5" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.28" />
    <ellipse
      cx="18"
      cy="18"
      rx="14"
      ry="6.5"
      transform="rotate(-28 18 18)"
      stroke="#b45334"
      strokeWidth="1.8"
    />
    <circle cx="18" cy="18" r="4.2" fill="#b45334" />
    <circle cx="29" cy="12" r="2.2" fill="#b45334" />
  </svg>
);
