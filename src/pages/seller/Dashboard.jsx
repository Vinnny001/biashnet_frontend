import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  AccessTimeRounded,
  AccountBalanceWalletRounded,
  AddRounded,
  ArrowForwardRounded,
  CheckCircleRounded,
  ErrorRounded,
  Inventory2Rounded,
  LocalShippingRounded,
  PaymentsRounded,
  PersonRounded,
  RefreshRounded,
  ShoppingBagRounded,
  WarningAmberRounded,
} from "@mui/icons-material";

import { Link } from "react-router-dom";

import Loading from "../../components/common/Loading";

import { sellerService } from "../../services/seller.service";
import { getErrorMessage } from "../../utils/errors";
import { formatDate, toDate } from "../../utils/formatters";

/*
|--------------------------------------------------------------------------
| Seller dashboard
|--------------------------------------------------------------------------
|
| One screen, little scrolling: four numbers, the things that need doing
| (only those that do), recent orders and this week's sales. Everything
| else has its own page in the menu.
|
| Layout note: this uses MUI 7's Grid `size` prop. The old `item xs sm`
| props are ignored by MUI 7, which is what made every section of the
| previous version stack into one long column.
|
*/

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const PROFILE_FIELDS = ["name", "phone", "email", "bio", "location", "photoURL"];

const RECENT_ORDER_LIMIT = 5;

function formatCurrency(value) {
  return `KES ${Number(value || 0).toLocaleString()}`;
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/*
 * An order carries two independent states: `status` is the fulfillment
 * lifecycle and `paymentStatus` is whether the buyer's money actually
 * arrived. The seller cares about the combination, so flatten them into
 * the one label shown on the row.
 */
function orderLabel(order) {
  const status = String(order.status || "").toUpperCase();
  const paid = String(order.paymentStatus || "").toUpperCase() === "SUCCESSFUL";

  if (status === "COMPLETED") return "Completed";
  if (status === "CANCELLED") return "Cancelled";
  if (!paid) return "Awaiting payment";

  const payout = String(order.payoutStatus || "").toUpperCase();
  if (payout === "COMPLETED") return "Paid out";

  return "Paid";
}

const ORDER_CHIP = {
  "Awaiting payment": { color: "warning", icon: AccessTimeRounded },
  Paid: { color: "info", icon: PaymentsRounded },
  "Paid out": { color: "success", icon: AccountBalanceWalletRounded },
  Completed: { color: "success", icon: CheckCircleRounded },
  Cancelled: { color: "default", icon: WarningAmberRounded },
};

/*
 * Sales for the last seven days, built from the orders the API returned.
 * Only money the seller is entitled to counts (sellerNet, after
 * commission) and only once the buyer has paid. There is no per-day sales
 * endpoint, so this is derived client-side.
 */
function buildWeeklySales(orders) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - offset);
    days.push({ label: DAY_LABELS[day.getDay()], time: day.getTime(), value: 0 });
  }

  const windowStart = days[0].time;

  for (const order of orders) {
    if (String(order.paymentStatus || "").toUpperCase() !== "SUCCESSFUL") continue;

    const placed = toDate(order.createdAt);
    if (!placed) continue;

    placed.setHours(0, 0, 0, 0);
    if (placed.getTime() < windowStart) continue;

    const day = days.find((entry) => entry.time === placed.getTime());
    if (day) day.value += Number(order.sellerNet || 0);
  }

  return days;
}

function Tile({ icon: Icon, label, value, caption, action }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 3, height: "100%" }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.75 }}>
        <Icon sx={{ fontSize: 18, color: "primary.main" }} />
        <Typography variant="caption" color="text.secondary" fontWeight={700} noWrap>
          {label}
        </Typography>
      </Stack>
      <Typography fontWeight={900} sx={{ fontSize: { xs: "1.15rem", sm: "1.45rem" }, lineHeight: 1.2, wordBreak: "break-word" }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.25, lineHeight: 1.3 }}>
        {caption}
      </Typography>
      {action}
    </Paper>
  );
}

/*
 * One thing that needs doing. Tone comes with an icon and words, never
 * colour alone.
 */
function TodoRow({ tone, title, detail, to }) {
  const Icon = tone === "error" ? ErrorRounded : tone === "warning" ? WarningAmberRounded : AccessTimeRounded;

  return (
    <Stack
      direction="row"
      spacing={1.5}
      alignItems="center"
      component={Link}
      to={to}
      sx={{
        py: 1.25,
        px: 1,
        mx: -1,
        borderRadius: 2,
        color: "inherit",
        textDecoration: "none",
        "&:hover": { bgcolor: "action.hover" },
      }}
    >
      <Icon fontSize="small" color={tone} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" fontWeight={700}>
          {title}
        </Typography>
        {detail && (
          <Typography variant="caption" color="text.secondary">
            {detail}
          </Typography>
        )}
      </Box>
      <ArrowForwardRounded fontSize="small" sx={{ color: "text.disabled" }} />
    </Stack>
  );
}

function CardHeader({ title, action, to }) {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
      <Typography fontWeight={800}>{title}</Typography>
      {action && (
        <Button component={Link} to={to} size="small" endIcon={<ArrowForwardRounded />} sx={{ fontWeight: 700 }}>
          {action}
        </Button>
      )}
    </Stack>
  );
}

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      /*
       * The wallet is a separate call — if it fails the rest of the
       * dashboard is still worth showing.
       */
      const [dashboardResult, walletResult] = await Promise.allSettled([
        sellerService.dashboard(),
        sellerService.wallet(),
      ]);

      if (dashboardResult.status === "rejected") throw dashboardResult.reason;

      setDashboard(dashboardResult.value || null);
      setWallet(walletResult.status === "fulfilled" ? walletResult.value?.wallet || null : null);
    } catch (err) {
      console.error("Failed to load seller dashboard:", err);
      setError(getErrorMessage(err, "Could not load your dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const statistics = dashboard?.statistics || {};
  const shop = dashboard?.shop || null;

  const recentOrders = useMemo(
    () => (Array.isArray(dashboard?.recentOrders) ? dashboard.recentOrders : []),
    [dashboard]
  );

  const salesData = useMemo(() => buildWeeklySales(recentOrders), [recentOrders]);
  const weekTotal = salesData.reduce((total, day) => total + day.value, 0);
  const maxSale = Math.max(...salesData.map((item) => item.value), 1);

  const profileCompletion = useMemo(() => {
    if (!shop) return 0;
    const filled = PROFILE_FIELDS.filter((field) => String(shop[field] || "").trim().length > 0).length;
    return Math.round((filled / PROFILE_FIELDS.length) * 100);
  }, [shop]);

  /*
   * Only what needs the seller, most urgent first. Nothing here when
   * there's nothing to do.
   */
  const todos = [];

  const dropoffs = statistics.awaitingDropoff ?? 0;
  if (dropoffs > 0) {
    todos.push({
      key: "dropoff",
      tone: "error",
      title: `Bring ${plural(dropoffs, "item")} to the Biashnet store`,
      detail: statistics.nextDropoffDeadline
        ? `Next deadline ${formatDate(statistics.nextDropoffDeadline)} — late items leads to a refund to the buyer`
        : "You have 36 hours from payment",
      to: "/seller/orders",
    });
  }

  const rejected = statistics.rejectedProducts ?? 0;
  if (rejected > 0) {
    todos.push({
      key: "rejected",
      tone: "error",
      title: `${plural(rejected, "listing")} rejected`,
      detail: "Fix the photos or text and resubmit for review",
      to: "/seller/products",
    });
  }

  const lowStock = statistics.lowStockProducts ?? 0;
  if (lowStock > 0) {
    todos.push({
      key: "stock",
      tone: "warning",
      title: `${plural(lowStock, "live listing")} almost sold out`,
      detail: "2 or fewer left — restock to keep selling",
      to: "/seller/products",
    });
  }

  const inReview = statistics.pendingReviewProducts ?? 0;
  if (inReview > 0) {
    todos.push({
      key: "review",
      tone: "info",
      title: `${plural(inReview, "listing")} under review`,
      detail: "Nothing to do — we'll notify you when it's decided",
      to: "/seller/products",
    });
  }

  if (shop && profileCompletion < 100) {
    todos.push({
      key: "profile",
      tone: "info",
      title: `Finish your shop profile (${profileCompletion}%)`,
      detail: "A complete profile helps buyers trust your shop",
      to: "/seller/profile",
    });
  }

  if (loading && !dashboard) {
    return <Loading label="Loading your dashboard" />;
  }

  return (
    <Stack spacing={2}>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1.5}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" fontWeight={900} noWrap>
            {shop?.name || "Your shop"}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            Seller dashboard
          </Typography>
        </Box>
        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ flexShrink: 0 }}>
          <Tooltip title="Refresh">
            <span>
              <IconButton onClick={load} disabled={loading} aria-label="Refresh">
                <RefreshRounded />
              </IconButton>
            </span>
          </Tooltip>
          <Button component={Link} to="/seller/products/new" variant="contained" startIcon={<AddRounded />} sx={{ fontWeight: 800 }}>
            Add product
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={load}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Four numbers — two per row on a phone */}
      <Grid container spacing={1.5}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Tile
            icon={AccountBalanceWalletRounded}
            label="Available to withdraw"
            value={wallet ? formatCurrency(wallet.availableBalance) : "—"}
            caption={wallet ? `${formatCurrency(wallet.pendingBalance)} held until delivery` : "Wallet unavailable"}
            action={
              wallet && Number(wallet.availableBalance) > 0 ? (
                <Button component={Link} to="/seller/wallet" size="small" sx={{ mt: 0.5, px: 0, fontWeight: 800, minWidth: 0 }}>
                  Withdraw
                </Button>
              ) : null
            }
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Tile
            icon={PaymentsRounded}
            label="Earnings"
            value={formatCurrency(statistics.sellerNet)}
            caption={`After ${formatCurrency(statistics.commission)} commission`}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Tile
            icon={ShoppingBagRounded}
            label="Orders"
            value={statistics.totalOrders ?? 0}
            caption={`${statistics.paidOrders ?? 0} paid · ${statistics.completedOrders ?? 0} completed`}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Tile
            icon={Inventory2Rounded}
            label="Live listings"
            value={statistics.activeProducts ?? 0}
            caption={`of ${plural(statistics.totalProducts ?? 0, "listing")}`}
          />
        </Grid>
      </Grid>

      {/* What needs doing */}
      <Paper variant="outlined" sx={{ px: 2, py: 1.5, borderRadius: 3 }}>
        {todos.length === 0 ? (
          <Stack direction="row" spacing={1.5} alignItems="center">
            <CheckCircleRounded color="success" fontSize="small" />
            <Typography variant="body2" fontWeight={700}>
              You're all caught up — nothing needs your attention.
            </Typography>
          </Stack>
        ) : (
          <>
            <Typography fontWeight={800} sx={{ mb: 0.25 }}>
              To do
            </Typography>
            <Stack divider={<Divider flexItem />}>
              {todos.map(({ key, ...todo }) => (
                <TodoRow key={key} {...todo} />
              ))}
            </Stack>
          </>
        )}
      </Paper>

      {/* Recent orders + this week */}
      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, height: "100%" }}>
            <CardHeader title="Recent orders" action="All orders" to="/seller/orders" />

            {recentOrders.length === 0 ? (
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ py: 1.5, color: "text.secondary" }}>
                <LocalShippingRounded fontSize="small" />
                <Typography variant="body2">No orders yet. They'll appear here when a buyer pays.</Typography>
              </Stack>
            ) : (
              <Stack divider={<Divider flexItem />}>
                {recentOrders.slice(0, RECENT_ORDER_LIMIT).map((order) => {
                  const items = Array.isArray(order.items) ? order.items : [];
                  const summary =
                    items.map((item) => item.title || item.name).filter(Boolean).join(", ") ||
                    order.productName ||
                    plural(items.length || 1, "item");
                  const label = orderLabel(order);
                  const chip = ORDER_CHIP[label] || ORDER_CHIP["Awaiting payment"];
                  const ChipIcon = chip.icon;

                  return (
                    <Stack key={order.id} direction="row" spacing={1.5} alignItems="center" sx={{ py: 1 }}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={700} noWrap>
                          {summary}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap component="div">
                          #{order.orderId || order.id}
                        </Typography>
                      </Box>
                      <Typography variant="body2" fontWeight={800} sx={{ whiteSpace: "nowrap" }}>
                        {formatCurrency(order.sellerNet)}
                      </Typography>
                      <Chip
                        size="small"
                        variant="outlined"
                        color={chip.color}
                        icon={<ChipIcon sx={{ fontSize: 15 }} />}
                        label={label}
                        sx={{ display: { xs: "none", sm: "inline-flex" } }}
                      />
                    </Stack>
                  );
                })}
              </Stack>
            )}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, height: "100%" }}>
            <CardHeader title="This week" action="Analytics" to="/seller/analytics" />
            <Typography variant="h6" fontWeight={900} sx={{ lineHeight: 1.2 }}>
              {formatCurrency(weekTotal)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Earned from paid orders, last 7 days
            </Typography>

            <Box
              sx={{ height: 96, display: "flex", alignItems: "flex-end", gap: 1, mt: 1.5 }}
              role="img"
              aria-label={`Earnings per day: ${salesData.map((d) => `${d.label} ${formatCurrency(d.value)}`).join(", ")}`}
            >
              {salesData.map((item) => (
                <Tooltip key={item.time} title={`${item.label}: ${formatCurrency(item.value)}`}>
                  <Stack spacing={0.5} alignItems="center" sx={{ flex: 1, height: "100%", justifyContent: "flex-end" }}>
                    <Box
                      sx={{
                        width: "100%",
                        maxWidth: 28,
                        height: `${Math.max((item.value / maxSale) * 72, item.value > 0 ? 4 : 2)}px`,
                        borderRadius: "4px 4px 0 0",
                        bgcolor: item.value > 0 ? "primary.main" : "action.selected",
                      }}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
                      {item.label}
                    </Typography>
                  </Stack>
                </Tooltip>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Quiet link row for the rest */}
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <Button component={Link} to="/seller/products" size="small" startIcon={<Inventory2Rounded />}>
          My products
        </Button>
        <Button component={Link} to="/seller/wallet" size="small" startIcon={<AccountBalanceWalletRounded />}>
          Wallet
        </Button>
        <Button component={Link} to="/seller/profile" size="small" startIcon={<PersonRounded />}>
          Shop profile
        </Button>
      </Stack>
    </Stack>
  );
}
