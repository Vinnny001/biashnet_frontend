import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  LinearProgress,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography
} from "@mui/material";
import {
  AccountBalanceWalletRounded,
  ArrowForwardRounded,
  CheckCircleRounded,
  ErrorRounded,
  Inventory2Rounded,
  LocalShippingRounded,
  PaymentsRounded,
  PeopleAltRounded,
  ReceiptLongRounded,
  RefreshRounded,
  StorefrontRounded,
  WarningAmberRounded
} from "@mui/icons-material";

import TrendChart from "../../components/admin/dashboard/TrendChart";
import { adminService } from "../../services/admin.service";
import { useAuth } from "../../hooks/useAuth";
import { getErrorMessage } from "../../utils/errors";
import { formatCurrency, formatDate } from "../../utils/formatters";

/*
 * The admin's first screen: how the marketplace is doing, and what needs
 * someone's attention today. Every number comes from GET /api/admin/overview,
 * counted on the server.
 */

const ORDER_STATUS_LABELS = {
  PENDING_PAYMENT: "Awaiting payment",
  PAYMENT_INITIATED: "Payment started",
  PAID: "Paid",
  PROCESSING: "Processing",
  READY_FOR_DELIVERY: "Ready for delivery",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  COMPLETED: "Completed",
  PARTIALLY_FULFILLED: "Partly fulfilled",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded"
};

const ORDER_STATUS_TONE = {
  PAID: "info",
  PROCESSING: "info",
  READY_FOR_DELIVERY: "info",
  OUT_FOR_DELIVERY: "info",
  DELIVERED: "success",
  COMPLETED: "success",
  PARTIALLY_FULFILLED: "warning",
  CANCELLED: "default",
  REFUNDED: "default"
};

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function KpiTile({ icon: Icon, label, value, caption, loading }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, height: "100%" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Typography variant="body2" color="text.secondary" fontWeight={700}>
          {label}
        </Typography>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            bgcolor: "action.hover",
            color: "primary.main",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <Icon fontSize="small" />
        </Box>
      </Stack>
      {loading ? (
        <>
          <Skeleton width="60%" height={40} />
          <Skeleton width="80%" />
        </>
      ) : (
        <>
          <Typography variant="h4" fontWeight={800} sx={{ mt: 0.5, fontSize: { xs: "1.6rem", md: "1.9rem" }, letterSpacing: -0.5 }}>
            {value}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {caption}
          </Typography>
        </>
      )}
    </Paper>
  );
}

/*
 * One line per thing that may need doing. Status colour always comes with
 * an icon and words, never on its own.
 */
function AttentionItem({ label, count, to, tone, hint }) {
  const quiet = count === 0;
  const Icon = quiet ? CheckCircleRounded : tone === "error" ? ErrorRounded : WarningAmberRounded;

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.5}
      component={to ? Link : "div"}
      to={to}
      sx={{
        py: 1.25,
        px: 1,
        mx: -1,
        borderRadius: 2,
        textDecoration: "none",
        color: "inherit",
        "&:hover": to ? { bgcolor: "action.hover" } : undefined
      }}
    >
      <Icon fontSize="small" color={quiet ? "success" : tone} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" fontWeight={700}>
          {label}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {quiet ? "Nothing waiting" : hint}
        </Typography>
      </Box>
      <Typography fontWeight={800} color={quiet ? "text.secondary" : "text.primary"}>
        {count}
      </Typography>
      {to && <ArrowForwardRounded fontSize="small" sx={{ color: "text.disabled" }} />}
    </Stack>
  );
}

function BreakdownRow({ label, value, total }) {
  const share = total ? (value / total) * 100 : 0;
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
        <Typography variant="body2">{label}</Typography>
        <Typography variant="body2" fontWeight={700}>
          {value}
          <Box component="span" sx={{ color: "text.secondary", fontWeight: 400, ml: 0.75 }}>
            {Math.round(share)}%
          </Box>
        </Typography>
      </Stack>
      <LinearProgress variant="determinate" value={share} sx={{ height: 6, borderRadius: 3, bgcolor: "action.hover" }} />
    </Box>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const payload = await adminService.overview();
      setData(payload?.data || payload);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't load the dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const people = data?.people || {};
  const listings = data?.listings || {};
  const orders = data?.orders || {};
  const money = data?.money || {};
  const ops = data?.operations || {};
  const firstName = String(user?.name || "").trim().split(/\s+/)[0];

  return (
    <Stack spacing={3}>
      {/* Header */}
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "flex-end" }} spacing={1.5}>
        <Box>
          <Typography variant="h4" fontWeight={800}>
            {greeting()}
            {firstName ? `, ${firstName}` : ""}
          </Typography>
          <Typography color="text.secondary">Here's how Biashnet is doing, and what needs attention.</Typography>
        </Box>
        <Stack direction="row" alignItems="center" spacing={1}>
          {data?.generatedAt && (
            <Typography variant="caption" color="text.secondary">
              Updated {formatDate(data.generatedAt)}
            </Typography>
          )}
          <Tooltip title="Refresh">
            <span>
              <IconButton onClick={load} disabled={loading} aria-label="Refresh">
                <RefreshRounded />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={load}>Try again</Button>}>
          {error}
        </Alert>
      )}

      {/* Headline numbers */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiTile
            loading={loading && !data}
            icon={PaymentsRounded}
            label="Revenue"
            value={formatCurrency(money.revenue)}
            caption={`${orders.paid ?? 0} paid orders · avg ${formatCurrency(money.averageOrder)}`}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiTile
            loading={loading && !data}
            icon={AccountBalanceWalletRounded}
            label="Commission earned"
            value={formatCurrency(money.commission)}
            caption={`${formatCurrency(money.revenueThisWeek)} revenue in the last 7 days`}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiTile
            loading={loading && !data}
            icon={ReceiptLongRounded}
            label="Orders"
            value={orders.total ?? 0}
            caption={`${orders.inFulfilment ?? 0} being fulfilled · ${orders.awaitingPayment ?? 0} awaiting payment`}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiTile
            loading={loading && !data}
            icon={PeopleAltRounded}
            label="Users"
            value={people.total ?? 0}
            caption={`${people.sellers ?? 0} sellers · ${people.buyers ?? 0} buyers · ${people.newThisWeek ?? 0} new this week`}
          />
        </Grid>
      </Grid>

      {/* Trend + attention */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          {loading && !data ? (
            <Skeleton variant="rounded" height={290} sx={{ borderRadius: 3 }} />
          ) : (
            <TrendChart data={data?.trend || []} />
          )}
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 3, height: "100%" }}>
            <Typography fontWeight={800}>Needs attention</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Work waiting on the team
            </Typography>
            {loading && !data ? (
              [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} height={44} />)
            ) : (
              <Stack>
                <AttentionItem
                  label="Listings to review"
                  count={listings.pending ?? 0}
                  to="/admin/products"
                  tone="warning"
                  hint="Hidden from buyers until reviewed"
                />
                <AttentionItem
                  label="Awaiting seller drop-off"
                  count={ops.awaitingDropoff ?? 0}
                  tone="warning"
                  hint="Sellers have 36 hours to bring items in"
                />
                <AttentionItem
                  label="At the store, to deliver"
                  count={ops.atStore ?? 0}
                  tone="warning"
                  hint="Dropped off and ready for delivery"
                />
                <AttentionItem
                  label="Refunds pending"
                  count={ops.refundsPending ?? 0}
                  tone="error"
                  hint="Buyers waiting for their money back"
                />
                <AttentionItem
                  label="Failed seller withdrawals"
                  count={ops.withdrawalsFailed ?? 0}
                  tone="error"
                  hint="M-PESA payouts that didn't go through"
                />
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Recent orders + listings */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Paper variant="outlined" sx={{ borderRadius: 3, overflow: "hidden", height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 2.5, pt: 2, pb: 1 }}>
              <Box>
                <Typography fontWeight={800}>Recent orders</Typography>
                <Typography variant="body2" color="text.secondary">
                  The latest orders placed on the marketplace
                </Typography>
              </Box>
              <Button component={Link} to="/admin/orders" size="small" endIcon={<ArrowForwardRounded />}>
                All orders
              </Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ "& th": { color: "text.secondary", fontWeight: 700, fontSize: 12 } }}>
                    <TableCell sx={{ pl: 2.5 }}>Item</TableCell>
                    <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Placed</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right" sx={{ pr: 2.5 }}>
                      Total
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading && !data
                    ? [0, 1, 2, 3].map((i) => (
                        <TableRow key={i}>
                          <TableCell colSpan={4} sx={{ px: 2.5 }}>
                            <Skeleton />
                          </TableCell>
                        </TableRow>
                      ))
                    : (data?.recentOrders || []).map((order) => (
                        <TableRow key={order.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                          <TableCell sx={{ pl: 2.5, maxWidth: 260 }}>
                            <Typography variant="body2" fontWeight={700} noWrap>
                              {order.productName || "Order"}
                              {order.quantity > 1 ? ` × ${order.quantity}` : ""}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" noWrap component="div">
                              {order.orderId}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ display: { xs: "none", sm: "table-cell" }, whiteSpace: "nowrap" }}>
                            <Typography variant="body2" color="text.secondary">
                              {formatDate(order.createdAt)}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={ORDER_STATUS_LABELS[order.status] || order.status}
                              color={ORDER_STATUS_TONE[order.status] || "default"}
                              variant={ORDER_STATUS_TONE[order.status] ? "filled" : "outlined"}
                              sx={{ fontWeight: 600 }}
                            />
                          </TableCell>
                          <TableCell align="right" sx={{ pr: 2.5, whiteSpace: "nowrap", fontWeight: 700 }}>
                            {formatCurrency(order.total)}
                          </TableCell>
                        </TableRow>
                      ))}
                  {!loading && data && (data.recentOrders || []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} sx={{ px: 2.5, py: 4, textAlign: "center", color: "text.secondary" }}>
                        No orders yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 3, height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Box>
                <Typography fontWeight={800}>Listings</Typography>
                <Typography variant="body2" color="text.secondary">
                  {listings.total ?? 0} in total
                </Typography>
              </Box>
              <Inventory2Rounded sx={{ color: "text.disabled" }} />
            </Stack>
            {loading && !data ? (
              [0, 1, 2, 3].map((i) => <Skeleton key={i} height={36} />)
            ) : (
              <Stack spacing={1.75}>
                <BreakdownRow label="Live" value={listings.live ?? 0} total={listings.total} />
                <BreakdownRow label="Waiting for review" value={listings.pending ?? 0} total={listings.total} />
                <BreakdownRow label="Rejected" value={listings.rejected ?? 0} total={listings.total} />
                <BreakdownRow label="Switched off" value={listings.inactive ?? 0} total={listings.total} />
              </Stack>
            )}

            <Stack direction="row" spacing={2} sx={{ mt: 3, pt: 2, borderTop: "1px solid", borderColor: "divider" }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
                <StorefrontRounded fontSize="small" sx={{ color: "text.secondary" }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" component="div">
                    Sellers
                  </Typography>
                  <Typography fontWeight={800}>{people.sellers ?? 0}</Typography>
                </Box>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
                <LocalShippingRounded fontSize="small" sx={{ color: "text.secondary" }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" component="div">
                    Completed orders
                  </Typography>
                  <Typography fontWeight={800}>{orders.completed ?? 0}</Typography>
                </Box>
              </Stack>
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Stack>
  );
}
