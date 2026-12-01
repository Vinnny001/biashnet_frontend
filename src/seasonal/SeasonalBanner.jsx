import { Box, Button, IconButton, Stack, Typography } from "@mui/material";
import { CloseRounded } from "@mui/icons-material";
import { Link } from "react-router-dom";

import SeasonalArt from "./SeasonalArt";
import { useSeason } from "./useSeason";
import "./seasonal.css";

/*
 * A festive greeting for one page area:
 *   <SeasonalBanner page="buyer" />
 * Words, links, colours, lights and picture all come from
 * seasonalConfig.js for that page and the current phase. Renders nothing
 * outside the season, when the page is switched off, or after the person
 * closes it.
 */

const LIGHT_COUNT = 40;

export default function SeasonalBanner({ page, sx }) {
  const { phase, look, showBanner, dismiss } = useSeason(page);

  if (!showBanner) return null;

  const { message } = phase;
  const bulbs = look.lightColors?.length ? look.lightColors : ["#ffd36b"];

  return (
    <Box
      role="region"
      aria-label="Season's greetings"
      sx={{
        position: "relative",
        borderRadius: 3,
        overflow: "hidden",
        color: "#fff",
        background: look.background,
        boxShadow: "0 6px 18px rgba(0, 0, 0, 0.18)",
        mb: { xs: 1.5, md: 2 },
        ...sx,
      }}
    >
      {look.lights !== false && (
        <Box className="seasonal-lights" aria-hidden="true" sx={{ pt: 0.75 }}>
          {Array.from({ length: LIGHT_COUNT }, (_, i) => (
            <span key={i} style={{ background: bulbs[i % bulbs.length], animationDelay: `${(i % 4) * 0.6}s` }} />
          ))}
        </Box>
      )}

      <Stack
        direction="row"
        alignItems="center"
        spacing={{ xs: 1.5, sm: 2 }}
        sx={{ px: { xs: 1.75, md: 3 }, pt: look.lights === false ? 1.75 : 1, pb: 1.75, pr: { xs: 5.5, sm: 7 } }}
      >
        <SeasonalArt art={look.art} size={44} sx={{ display: { xs: "none", sm: "block" } }} />

        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={{ xs: 1.25, sm: 2 }}
          sx={{ flex: 1, minWidth: 0 }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <SeasonalArt art={look.art} size={26} sx={{ display: { xs: "block", sm: "none" } }} />
              <Typography fontWeight={900} sx={{ color: look.titleColor, fontSize: { xs: "1rem", md: "1.15rem" }, lineHeight: 1.3 }}>
                {phase.title}
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: look.textColor, mt: 0.25 }}>
              {message.text}
            </Typography>
          </Box>

          {message.cta && (
            <Button
              component={Link}
              to={message.cta.to}
              variant="contained"
              size="small"
              sx={{
                flexShrink: 0,
                bgcolor: look.buttonColor,
                color: look.buttonTextColor,
                fontWeight: 800,
                boxShadow: "none",
                "&:hover": { bgcolor: look.buttonColor, filter: "brightness(0.95)", boxShadow: "none" },
              }}
            >
              {message.cta.label}
            </Button>
          )}
        </Stack>
      </Stack>

      <IconButton
        onClick={dismiss}
        size="small"
        aria-label="Close greeting"
        sx={{ position: "absolute", top: look.lights === false ? 8 : 14, right: 8, color: "rgba(255,255,255,0.8)", "&:hover": { color: "#fff" } }}
      >
        <CloseRounded fontSize="small" />
      </IconButton>
    </Box>
  );
}
