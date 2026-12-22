import React from "react";

export function CornerFiligree({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M2 38V10C2 5.58172 5.58172 2 10 2H38"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M8 30V14C8 10.6863 10.6863 8 14 8H30"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeDasharray="2 3"
      />
      <circle cx="8" cy="8" r="2.2" fill="currentColor" />
    </svg>
  );
}

/**
 * Illustrated botanical & culinary crest for Brew & Bite Cafe Volume 01 hardcover.
 */
export function CoverBotanicalCrest({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 260 150"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Central Espresso Cup & Saucer */}
      <path
        d="M98 78H162C162 98 149 112 130 112C111 112 98 98 98 78Z"
        stroke="#C6A46A"
        strokeWidth="1.6"
        fill="#76233D"
        fillOpacity="0.22"
      />
      <path
        d="M162 83H171C176 83 179 87 179 92C179 97 175 101 169 101H156"
        stroke="#C6A46A"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M86 116C98 122 162 122 174 116"
        stroke="#C6A46A"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Rising Aroma Steam */}
      <path
        d="M120 67C116 58 125 51 120 42M132 65C128 55 137 47 132 37M144 67C140 58 148 51 144 42"
        stroke="#C6A46A"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Left Coffee Branch & Leaves */}
      <path
        d="M92 98C72 95 54 83 36 62"
        stroke="#C6A46A"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <ellipse
        cx="65"
        cy="78"
        rx="10"
        ry="4.5"
        transform="rotate(-28 65 78)"
        stroke="#C6A46A"
        strokeWidth="1.2"
      />
      <ellipse
        cx="46"
        cy="60"
        rx="9"
        ry="4"
        transform="rotate(-48 46 60)"
        stroke="#C6A46A"
        strokeWidth="1.2"
      />
      <circle cx="76" cy="96" r="3" fill="#76233D" stroke="#C6A46A" />
      <circle cx="57" cy="90" r="2.8" fill="#76233D" stroke="#C6A46A" />

      {/* Right Herb Sprig & Croissant Pastry Accent */}
      <path
        d="M168 98C188 95 206 83 224 62"
        stroke="#C6A46A"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <ellipse
        cx="195"
        cy="78"
        rx="10"
        ry="4.5"
        transform="rotate(28 195 78)"
        stroke="#C6A46A"
        strokeWidth="1.2"
      />
      <ellipse
        cx="214"
        cy="60"
        rx="9"
        ry="4"
        transform="rotate(48 214 60)"
        stroke="#C6A46A"
        strokeWidth="1.2"
      />
      <circle cx="184" cy="96" r="3" fill="#C6A46A" fillOpacity="0.55" />

      {/* Top Ornamental Diamond */}
      <path
        d="M130 16L136 22L130 28L124 22Z"
        stroke="#C6A46A"
        strokeWidth="1.2"
        fill="#76233D"
      />
      <path
        d="M84 22H118M142 22H176"
        stroke="#C6A46A"
        strokeWidth="0.9"
        opacity="0.7"
      />
    </svg>
  );
}

/**
 * Illustrated divider motif tailored by chapter category.
 */
export function ChapterDividerArtwork({
  kind,
  className = "",
}: {
  kind: "welcome" | "food" | "coffee" | "dessert" | "seasonal";
  className?: string;
}) {
  if (kind === "coffee") {
    return (
      <svg
        viewBox="0 0 180 42"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <path d="M10 21H64M116 21H170" stroke="#C6A46A" strokeWidth="1" />
        <ellipse cx="83" cy="21" rx="6" ry="9" transform="rotate(-18 83 21)" stroke="#76233D" strokeWidth="1.3" />
        <path d="M82 14C84 19 82 23 84 28" stroke="#76233D" strokeWidth="1" />
        <ellipse cx="97" cy="21" rx="6" ry="9" transform="rotate(18 97 21)" stroke="#C6A46A" strokeWidth="1.3" />
        <path d="M97 14C95 19 97 23 96 28" stroke="#C6A46A" strokeWidth="1" />
      </svg>
    );
  }

  if (kind === "dessert") {
    return (
      <svg
        viewBox="0 0 180 42"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <path d="M10 22H65M115 22H170" stroke="#C6A46A" strokeWidth="1" />
        <path
          d="M76 28C76 19 83 12 90 12C97 12 104 19 104 28H76Z"
          stroke="#76233D"
          strokeWidth="1.3"
          fill="#EAE0CE"
        />
        <circle cx="90" cy="10" r="2.6" fill="#76233D" />
      </svg>
    );
  }

  if (kind === "seasonal") {
    return (
      <svg
        viewBox="0 0 180 42"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <path d="M10 21H66M114 21H170" stroke="#C6A46A" strokeWidth="1" />
        <path
          d="M90 8L93.5 17.5L103 21L93.5 24.5L90 34L86.5 24.5L77 21L86.5 17.5Z"
          stroke="#76233D"
          strokeWidth="1.2"
          fill="#C6A46A"
          fillOpacity="0.25"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 180 42"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d="M10 21H65M115 21H170" stroke="#C6A46A" strokeWidth="1" />
      <path
        d="M75 26C82 21 88 15 90 10C92 15 98 21 105 26"
        stroke="#76233D"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <ellipse cx="82" cy="21" rx="6" ry="3" transform="rotate(-30 82 21)" stroke="#C6A46A" strokeWidth="1.1" />
      <ellipse cx="98" cy="21" rx="6" ry="3" transform="rotate(30 98 21)" stroke="#C6A46A" strokeWidth="1.1" />
      <circle cx="90" cy="28" r="2" fill="#76233D" />
    </svg>
  );
}
