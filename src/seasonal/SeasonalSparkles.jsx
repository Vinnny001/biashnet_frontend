import { Box } from "@mui/material";

import SeasonalArt from "./SeasonalArt";
import { useSeason } from "./useSeason";
import "./seasonal.css";

/*
 * Decorations over a hero area: twinkling symbols plus, if the page's look
 * sets `heroArt`, a large picture on the right. Put it inside a container
 * with position: relative:
 *   <SeasonalSparkles page="home" />
 * Purely decorative (hidden from screen readers, ignores clicks), and
 * still for anyone who has asked their device for reduced motion.
 */

// Fixed positions so the layout is the same on every visit.
const STARS = [
  { top: "12%", left: "62%", size: 18, delay: "0s" },
  { top: "22%", left: "84%", size: 12, delay: "0.8s" },
  { top: "48%", left: "70%", size: 22, delay: "1.6s" },
  { top: "70%", left: "92%", size: 14, delay: "0.4s" },
  { top: "80%", left: "58%", size: 10, delay: "2.2s" },
  { top: "34%", left: "95%", size: 9, delay: "1.2s" },
  { top: "8%", left: "40%", size: 10, delay: "2.6s" },
  { top: "88%", left: "30%", size: 12, delay: "1s" },
];

export default function SeasonalSparkles({ page }) {
  const { active, look } = useSeason(page);

  if (!active) return null;

  return (
    <div className="seasonal-sparkles" aria-hidden="true">
      {look.sparkles !== false &&
        STARS.map((star, i) => (
          <span
            key={i}
            style={{ top: star.top, left: star.left, fontSize: star.size, animationDelay: star.delay, color: look.sparkleColor }}
          >
            {look.sparkleSymbol || "✦"}
          </span>
        ))}

      {look.heroArt && (
        <Box
          sx={{
            position: "absolute",
            right: { md: "6%", lg: "10%" },
            top: "50%",
            transform: "translateY(-50%)",
            display: { xs: "none", md: "block" },
            opacity: 0.95,
            filter: "drop-shadow(0 10px 24px rgba(0,0,0,0.25))",
          }}
        >
          <SeasonalArt art={look.heroArt} size={220} />
        </Box>
      )}
    </div>
  );
}
