import { Box } from "@mui/material";

/*
 * The picture for a seasonal banner or hero. `art` (set in
 * seasonalConfig.js) can be:
 *   - a built-in drawing name: tree, gift, star, ornament, fireworks, lantern
 *   - an image path or URL: "/seasonal/banner.png", "https://…"
 *   - anything else is shown as text, e.g. an emoji "🎁"
 *
 * To add a drawing: add an entry to DRAWINGS (a 64×64 SVG) and use its name.
 * Decorative only: hidden from screen readers.
 */

const DRAWINGS = {
  tree: (
    <>
      <polygon points="32,6 14,30 22,30 10,46 24,46 12,58 52,58 40,46 54,46 42,30 50,30" fill="#2fbf71" />
      <polygon points="32,6 14,30 22,30 10,46 24,46 12,58 32,58" fill="#1f9d5a" />
      <rect x="28" y="57" width="8" height="6" rx="1" fill="#8a5a2b" />
      <polygon points="32,1 34,6 39,6 35,9 36.5,14 32,11 27.5,14 29,9 25,6 30,6" fill="#ffd36b" />
      <circle cx="26" cy="27" r="2.4" fill="#ff5a5f" />
      <circle cx="38" cy="36" r="2.4" fill="#ffd36b" />
      <circle cx="22" cy="44" r="2.4" fill="#9ad0ff" />
      <circle cx="40" cy="51" r="2.4" fill="#ff5a5f" />
      <circle cx="30" cy="49" r="2" fill="#ffffff" />
    </>
  ),
  gift: (
    <>
      <rect x="10" y="26" width="44" height="32" rx="3" fill="#e2343f" />
      <rect x="7" y="18" width="50" height="11" rx="2.5" fill="#ff5a5f" />
      <rect x="28.5" y="18" width="7" height="40" fill="#ffd36b" />
      <path d="M32 18 C 24 6, 12 10, 20 18 Z" fill="#ffd36b" />
      <path d="M32 18 C 40 6, 52 10, 44 18 Z" fill="#ffc93d" />
    </>
  ),
  star: (
    <>
      <polygon points="32,4 39.5,23 60,24.5 44,37.5 49,58 32,47 15,58 20,37.5 4,24.5 24.5,23" fill="#ffd36b" />
      <polygon points="32,4 39.5,23 60,24.5 44,37.5 32,47" fill="#ffc93d" />
    </>
  ),
  ornament: (
    <>
      <rect x="27" y="6" width="10" height="8" rx="2" fill="#ffd36b" />
      <path d="M32 2 a4 4 0 0 1 0 8" stroke="#ffd36b" strokeWidth="2" fill="none" />
      <circle cx="32" cy="38" r="22" fill="#e2343f" />
      <path d="M12 34 Q 32 28 52 34" stroke="#ffd36b" strokeWidth="3" fill="none" />
      <path d="M11 42 Q 32 48 53 42" stroke="#ffd36b" strokeWidth="3" fill="none" />
      <circle cx="24" cy="28" r="4" fill="rgba(255,255,255,0.35)" />
    </>
  ),
  fireworks: (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <line
          key={angle}
          x1="24"
          y1="26"
          x2={24 + 17 * Math.cos((angle * Math.PI) / 180)}
          y2={26 + 17 * Math.sin((angle * Math.PI) / 180)}
          stroke="#ffd36b"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
      {[20, 80, 140, 200, 260, 320].map((angle) => (
        <line
          key={angle}
          x1="46"
          y1="44"
          x2={46 + 12 * Math.cos((angle * Math.PI) / 180)}
          y2={44 + 12 * Math.sin((angle * Math.PI) / 180)}
          stroke="#9ad0ff"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      ))}
      <circle cx="24" cy="26" r="3" fill="#ffffff" />
      <circle cx="46" cy="44" r="2.5" fill="#ffffff" />
      <circle cx="54" cy="14" r="2" fill="#ff9ad5" />
      <circle cx="10" cy="52" r="2" fill="#ff9ad5" />
    </>
  ),
  lantern: (
    <>
      <path d="M32 2 v8" stroke="#ffd36b" strokeWidth="2" />
      <rect x="22" y="9" width="20" height="6" rx="2" fill="#ffd36b" />
      <path d="M18 15 h28 l-3 36 h-22 z" fill="#ff8a3d" />
      <path d="M24 15 h16 l-2 36 h-12 z" fill="#ffd36b" opacity="0.9" />
      <rect x="20" y="51" width="24" height="6" rx="2" fill="#ffd36b" />
      <circle cx="32" cy="33" r="5" fill="#fff6d6" />
    </>
  ),
};

function isImage(art) {
  return /^(https?:\/\/|\/|data:image\/)/i.test(art) || /\.(png|jpe?g|gif|svg|webp)$/i.test(art);
}

export default function SeasonalArt({ art, size = 48, sx }) {
  if (!art) return null;

  const box = { width: size, height: size, flexShrink: 0, display: "block", ...sx };

  if (DRAWINGS[art]) {
    return (
      <Box component="svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false" sx={box}>
        {DRAWINGS[art]}
      </Box>
    );
  }

  if (isImage(art)) {
    return <Box component="img" src={art} alt="" aria-hidden="true" sx={{ ...box, objectFit: "contain" }} />;
  }

  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{ ...box, fontSize: size * 0.8, lineHeight: `${size}px`, textAlign: "center" }}
    >
      {art}
    </Box>
  );
}
