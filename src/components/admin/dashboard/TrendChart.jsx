import { useEffect, useMemo, useRef, useState } from "react";
import { Box, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography, useTheme } from "@mui/material";

import { formatCurrency } from "../../../utils/formatters";

/*
 * Daily bars for the last two weeks. One measure at a time — revenue or
 * order count — on a single axis, switched with the toggle, never two
 * scales on one chart. Hovering (or focusing) a bar shows that day's
 * figures; a visually hidden table carries the same numbers for screen
 * readers.
 */

const HEIGHT = 200;
const PAD = { top: 12, right: 8, bottom: 26, left: 48 };
const BAR_GAP = 2;

function niceMax(value) {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * magnitude >= value) * magnitude;
  return step;
}

function shortDay(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-KE", { day: "numeric", month: "short", timeZone: "UTC" });
}

function compactMoney(value) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(Math.round(value));
}

export default function TrendChart({ data = [] }) {
  const theme = useTheme();
  const [measure, setMeasure] = useState("revenue");
  const [active, setActive] = useState(null);
  const [width, setWidth] = useState(640);

  const values = data.map((day) => Number(day[measure]) || 0);
  const max = niceMax(Math.max(...values, 0));
  const total = values.reduce((sum, value) => sum + value, 0);

  const plotW = Math.max(width - PAD.left - PAD.right, 100);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const slot = data.length ? plotW / data.length : plotW;
  const barW = Math.max(Math.min(slot - BAR_GAP, 28), 4);

  const ticks = useMemo(() => [0, 0.5, 1].map((f) => f * max), [max]);
  const format = (value) => (measure === "revenue" ? formatCurrency(value) : `${value} order${value === 1 ? "" : "s"}`);

  const containerRef = useRef(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return undefined;

    const update = () => setWidth(node.clientWidth || 640);
    update();

    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const activeDay = active !== null ? data[active] : null;

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 3, height: "100%", position: "relative" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} sx={{ mb: 1.5 }}>
        <Box>
          <Typography fontWeight={800}>Last 14 days</Typography>
          <Typography variant="body2" color="text.secondary">
            {measure === "revenue" ? `${formatCurrency(total)} in paid orders` : `${total} order${total === 1 ? "" : "s"} placed`}
          </Typography>
        </Box>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={measure}
          onChange={(_, value) => value && setMeasure(value)}
          sx={{ "& .MuiToggleButton-root": { textTransform: "none", fontWeight: 700, px: 1.5 } }}
        >
          <ToggleButton value="revenue">Revenue</ToggleButton>
          <ToggleButton value="orders">Orders</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      <Box ref={containerRef} sx={{ position: "relative", width: "100%" }}>
        <svg width={width} height={HEIGHT} role="img" aria-label={`Daily ${measure} for the last 14 days`} style={{ display: "block" }}>
          {/* Recessive grid and y-axis labels */}
          {ticks.map((tick) => {
            const y = PAD.top + plotH - (tick / max) * plotH;
            return (
              <g key={tick}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y} y2={y} stroke={theme.palette.divider} strokeWidth={1} />
                <text x={PAD.left - 8} y={y + 4} textAnchor="end" fontSize={11} fill={theme.palette.text.secondary}>
                  {measure === "revenue" ? compactMoney(tick) : Math.round(tick)}
                </text>
              </g>
            );
          })}

          {data.map((day, index) => {
            const value = values[index];
            const h = Math.max((value / max) * plotH, value > 0 ? 2 : 0);
            const x = PAD.left + index * slot + (slot - barW) / 2;
            const y = PAD.top + plotH - h;
            const r = Math.min(4, barW / 2, h);
            const isActive = active === index;
            const showLabel = index === 0 || index === data.length - 1 || index % Math.ceil(data.length / 7) === 0;

            return (
              <g key={day.date}>
                {h > 0 && (
                  <path
                    d={`M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${y + h} Z`}
                    fill={theme.palette.primary.main}
                    opacity={active === null || isActive ? 1 : 0.45}
                  />
                )}
                {/* Hit target taller and wider than the bar */}
                <rect
                  x={PAD.left + index * slot}
                  y={PAD.top}
                  width={slot}
                  height={plotH}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${shortDay(day.date)}: ${format(value)}`}
                  onMouseEnter={() => setActive(index)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  style={{ cursor: "default", outline: "none" }}
                />
                {showLabel && (
                  <text x={x + barW / 2} y={HEIGHT - 8} textAnchor="middle" fontSize={11} fill={theme.palette.text.secondary}>
                    {shortDay(day.date)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {activeDay && (
          <Paper
            elevation={4}
            sx={{
              position: "absolute",
              top: 0,
              left: Math.min(Math.max(PAD.left + active * slot + slot / 2 - 80, 0), Math.max(width - 160, 0)),
              width: 160,
              px: 1.5,
              py: 1,
              pointerEvents: "none",
              borderRadius: 2
            }}
          >
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              {shortDay(activeDay.date)}
            </Typography>
            <Typography variant="body2" fontWeight={800}>
              {formatCurrency(activeDay.revenue)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {activeDay.orders} order{activeDay.orders === 1 ? "" : "s"} placed
            </Typography>
          </Paper>
        )}
      </Box>

      {/* Same figures as a table, for screen readers */}
      <Box
        component="table"
        sx={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}
      >
        <caption>Paid revenue and orders placed per day, last 14 days</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>Revenue</th>
            <th>Orders</th>
          </tr>
        </thead>
        <tbody>
          {data.map((day) => (
            <tr key={day.date}>
              <td>{shortDay(day.date)}</td>
              <td>{formatCurrency(day.revenue)}</td>
              <td>{day.orders}</td>
            </tr>
          ))}
        </tbody>
      </Box>
    </Paper>
  );
}
