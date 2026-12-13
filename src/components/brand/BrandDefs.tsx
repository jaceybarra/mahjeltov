/**
 * Shared SVG paint servers (gold foil, ivory tile face, petal and leaf washes).
 * Rendered once in the root layout; every brand illustration references these
 * ids. Kept at 0x0 rather than display:none so all browsers resolve gradients.
 */
export function BrandDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute", overflow: "hidden" }}>
      <defs>
        {/* Gold foil rim */}
        <linearGradient id="mj-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E9D3A4" />
          <stop offset="0.28" stopColor="#D5B37B" />
          <stop offset="0.55" stopColor="#A67E43" />
          <stop offset="0.78" stopColor="#D9BD88" />
          <stop offset="1" stopColor="#B8914F" />
        </linearGradient>
        <linearGradient id="mj-gold-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#D5B37B" stopOpacity="0" />
          <stop offset="0.15" stopColor="#D5B37B" />
          <stop offset="0.85" stopColor="#D5B37B" />
          <stop offset="1" stopColor="#D5B37B" stopOpacity="0" />
        </linearGradient>
        {/* Ivory tile face with a soft bevel glow */}
        <radialGradient id="mj-ivory" cx="0.42" cy="0.32" r="0.85">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.55" stopColor="#FBF8EF" />
          <stop offset="1" stopColor="#EDE6D3" />
        </radialGradient>
        <linearGradient id="mj-tile-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A5A8C" />
          <stop offset="1" stopColor="#163A5E" />
        </linearGradient>
        {/* Watercolor petal: pale at the heart, deep blue at the edge */}
        <radialGradient id="mj-petal" cx="0" cy="0" r="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#DCE7F2" />
          <stop offset="0.28" stopColor="#9EBBD8" />
          <stop offset="0.7" stopColor="#5E8CBA" />
          <stop offset="1" stopColor="#2F5F92" />
        </radialGradient>
        <radialGradient id="mj-petal-light" cx="0" cy="0" r="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#EEF3F8" />
          <stop offset="0.35" stopColor="#BCD0E3" />
          <stop offset="0.8" stopColor="#86A8CA" />
          <stop offset="1" stopColor="#628EB3" />
        </radialGradient>
        <linearGradient id="mj-leaf" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#A9B9A5" />
          <stop offset="0.5" stopColor="#849881" />
          <stop offset="1" stopColor="#5C6E59" />
        </linearGradient>
        <radialGradient id="mj-flower-heart" cx="0.4" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#F3E2B8" />
          <stop offset="0.6" stopColor="#D5B37B" />
          <stop offset="1" stopColor="#A67E43" />
        </radialGradient>
      </defs>
    </svg>
  );
}
