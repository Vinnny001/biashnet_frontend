import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Chip,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography
} from "@mui/material";
import { RefreshRounded, SearchRounded } from "@mui/icons-material";

import Loading from "../../components/common/Loading";
import { orderService } from "../../services/order.service";
import { normalizeList } from "../../utils/helpers";
import { getErrorMessage } from "../../utils/errors";
import { formatCurrency, formatDate, toDate } from "../../utils/formatters";

/*
 * Every marketplace order. Orders are written by the payment service, so
 * the amount is `buyerTotal` (what the buyer paid, delivery included) —
 * the old table read a `total` field these orders don't have, and showed
 * KES 0 for all of them.
 */

const STATUS = {
  PENDING_PAYMENT: { label: "Awaiting payment", color: "default" },
  PAYMENT_INITIATED: { label: "Payment started", color: "default" },
  PAID: { label: "Paid", color: "info" },
  PROCESSING: { label: "Processing", color: "info" },
  READY_FOR_DELIVERY: { label: "Ready for delivery", color: "info" },
  OUT_FOR_DELIVERY: { label: "Out for delivery", color: "warning" },
  DELIVERED: { label: "Delivered", color: "success" },
  COMPLETED: { label: "Completed", color: "success" },
  PARTIALLY_FULFILLED: { label: "Partly fulfilled", color: "warning" },
  CANCELLED: { label: "Cancelled", color: "default" },
  REFUNDED: { label: "Refunded", color: "default" }
};

const FILTERS = [
  { value: "active", label: "In progress", statuses: ["PAID", "PROCESSING", "READY_FOR_DELIVERY", "OUT_FOR_DELIVERY"] },
  { value: "unpaid", label: "Awaiting payment", statuses: ["PENDING_PAYMENT", "PAYMENT_INITIATED"] },
  { value: "done", label: "Completed", statuses: ["COMPLETED", "DELIVERED", "PARTIALLY_FULFILLED"] },
  { value: "cancelled", label: "Cancelled", statuses: ["CANCELLED", "REFUNDED"] },
  { value: "all", label: "All" }
];

function amountOf(order) {
  return Number(order.buyerTotal ?? order.subtotal ?? order.total ?? 0);
}

function itemsSummary(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  if (items.length) {
    const first = items[0]?.title || items[0]?.name || "Item";
    const units = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
    return items.length > 1 ? `${first} + ${items.length - 1} more` : units > 1 ? `${first} × ${units}` : first;
  }
  return order.productName || "—";
}

function statusOf(order) {
  return String(order.status || "").toUpperCase();
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("active");
  const [search, setSearch] = useState("");

  async function load() {
    try {
      setLoading(true);
      setError("");
      const rows = normalizeList(await orderService.list());
      rows.sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
      setOrders(rows);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't load orders."));
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => {
    const result = {};
    FILTERS.forEach((f) => {
      result[f.value] = f.statuses ? orders.filter((o) => f.statuses.includes(statusOf(o))).length : orders.length;
    });
    return result;
  }, [orders]);

  const visible = useMemo(() => {
    const active = FILTERS.find((f) => f.value === filter);
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      if (active?.statuses && !active.statuses.includes(statusOf(order))) return false;
      if (!query) return true;
      return [order.orderId, order.id, itemsSummary(order), order.receiptNumber, order.providerTransactionId]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [orders, filter, search]);

  const visibleTotal = visible.reduce((sum, order) => sum + amountOf(order), 0);

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" spacing={2}>
        <Box>
          <Typography variant="h4" fontWeight={800}>
            Orders
          </Typography>
          <Typography color="text.secondary">Every order placed on the marketplace, newest first.</Typography>
        </Box>
        <Tooltip title="Refresh">
          <span>
            <IconButton onClick={load} disabled={loading} aria-label="Refresh">
              <RefreshRounded />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Paper variant="outlined" sx={{ borderRadius: 3 }}>
        <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ md: "center" }} spacing={1} sx={{ px: 2, pt: 1, pb: { xs: 2, md: 1 } }}>
          <Tabs
            value={filter}
            onChange={(_, value) => setFilter(value)}
            variant="scrollable"
            allowScrollButtonsMobile
            sx={{ minHeight: 44, "& .MuiTab-root": { minHeight: 44, textTransform: "none", fontWeight: 700 } }}
          >
            {FILTERS.map((f) => (
              <Tab key={f.value} value={f.value} label={`${f.label} (${counts[f.value] ?? 0})`} />
            ))}
          </Tabs>
          <TextField
            size="small"
            placeholder="Search order ID, item, M-PESA receipt…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ minWidth: { md: 300 } }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment> } }}
          />
        </Stack>
      </Paper>

      {loading ? (
        <Loading />
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mt: -1 }}>
            {visible.length} order{visible.length === 1 ? "" : "s"} · {formatCurrency(visibleTotal)}
          </Typography>

          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
            <Table>
              <TableHead>
                <TableRow sx={{ "& th": { fontWeight: 700, color: "text.secondary", fontSize: 13, whiteSpace: "nowrap" } }}>
                  <TableCell>Order</TableCell>
                  <TableCell>Items</TableCell>
                  <TableCell align="right">Amount</TableCell>
                  <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>M-PESA receipt</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Placed</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} sx={{ py: 5, textAlign: "center", color: "text.secondary" }}>
                      No orders here.
                    </TableCell>
                  </TableRow>
                )}
                {visible.map((order) => {
                  const status = STATUS[statusOf(order)] || { label: order.status || "Unknown", color: "default" };
                  const sellers = Array.isArray(order.sellerIds) ? order.sellerIds.length : 0;
                  return (
                    <TableRow key={order.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        <Typography variant="body2" fontWeight={700} sx={{ fontFamily: "monospace" }}>
                          {order.orderId || order.id}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 280 }}>
                        <Typography variant="body2" noWrap>
                          {itemsSummary(order)}
                        </Typography>
                        {sellers > 1 && (
                          <Typography variant="caption" color="text.secondary">
                            {sellers} sellers
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        <Typography variant="body2" fontWeight={800}>
                          {formatCurrency(amountOf(order))}
                        </Typography>
                        {Number(order.commissionAmount) > 0 && (
                          <Typography variant="caption" color="text.secondary">
                            {formatCurrency(order.commissionAmount)} commission
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ display: { xs: "none", md: "table-cell" }, fontFamily: "monospace", fontSize: 13 }}>
                        {order.receiptNumber || order.providerTransactionId || "—"}
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={status.label} color={status.color} variant={status.color === "default" ? "outlined" : "filled"} sx={{ fontWeight: 600 }} />
                      </TableCell>
                      <TableCell sx={{ display: { xs: "none", sm: "table-cell" }, whiteSpace: "nowrap", color: "text.secondary" }}>
                        {formatDate(order.createdAt)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}
    </Stack>
  );
}
