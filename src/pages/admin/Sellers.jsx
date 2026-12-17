import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Chip,
  IconButton,
  InputAdornment,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from "@mui/material";
import { RefreshRounded, SearchRounded } from "@mui/icons-material";

import Loading from "../../components/common/Loading";
import { userService } from "../../services/user.service";
import { productService } from "../../services/product.service";
import { normalizeList } from "../../utils/helpers";
import { getErrorMessage } from "../../utils/errors";
import { formatDate, toDate } from "../../utils/formatters";

/*
 * Everyone with a seller account, with how many listings they have and
 * how many are live. The page used to render an empty table and never
 * load anything.
 *
 * users/{uid}.roles is a { buyer, seller } map on most records; older ones
 * store a single string or only `role`.
 */

// The admin users endpoint returns 50 by default; ask for everyone.
const USER_LIMIT = 1000;

function isSeller(user) {
  const roles = user.roles;
  if (roles && typeof roles === "object" && !Array.isArray(roles)) return roles.seller === true;
  if (Array.isArray(roles)) return roles.includes("seller");
  if (typeof roles === "string") return roles === "seller";
  return user.role === "seller";
}

function isLive(product) {
  const status = String(product.status || "").toLowerCase();
  return (status === "approved" || status === "active") && product.isActive === true;
}

function initials(name) {
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : String(name || "?").slice(0, 2)).toUpperCase();
}

export default function Sellers() {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  async function load() {
    try {
      setLoading(true);
      setError("");

      const [usersPayload, productsPayload] = await Promise.all([
        userService.list({ limit: USER_LIMIT }),
        // Admins get every listing, whatever its status. Counts are a bonus: a failure leaves them blank.
        productService.list({}).catch(() => null)
      ]);

      const products = productsPayload ? normalizeList(productsPayload) : null;
      const listingCounts = {};
      (products || []).forEach((product) => {
        const owner = product.sellerId || product.userId;
        if (!owner) return;
        listingCounts[owner] = listingCounts[owner] || { total: 0, live: 0, pending: 0 };
        listingCounts[owner].total += 1;
        if (isLive(product)) listingCounts[owner].live += 1;
        if (String(product.status || "").toLowerCase() === "pending") listingCounts[owner].pending += 1;
      });

      const rows = normalizeList(usersPayload)
        .filter(isSeller)
        .map((user) => {
          const id = user.uid || user.id;
          return { ...user, id, listings: products ? listingCounts[id] || { total: 0, live: 0, pending: 0 } : null };
        })
        .sort((a, b) => (b.listings?.total || 0) - (a.listings?.total || 0) || (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));

      setSellers(rows);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't load sellers."));
      setSellers([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return sellers;
    return sellers.filter((seller) =>
      [seller.name, seller.displayName, seller.businessName, seller.email, seller.phone, seller.location]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [sellers, search]);

  const withListings = sellers.filter((s) => (s.listings?.total || 0) > 0).length;

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" spacing={2}>
        <Box>
          <Typography variant="h4" fontWeight={800}>
            Sellers
          </Typography>
          <Typography color="text.secondary">
            {loading ? "Everyone with a seller account." : `${sellers.length} seller accounts · ${withListings} with listings`}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center">
          <TextField
            size="small"
            placeholder="Search name, email, phone…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ minWidth: { sm: 260 }, display: { xs: "none", sm: "flex" } }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment> } }}
          />
          <Tooltip title="Refresh">
            <span>
              <IconButton onClick={load} disabled={loading} aria-label="Refresh">
                <RefreshRounded />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </Stack>

      <TextField
        size="small"
        placeholder="Search name, email, phone…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        sx={{ display: { xs: "flex", sm: "none" } }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment> } }}
      />

      {error && <Alert severity="error">{error}</Alert>}

      {loading ? (
        <Loading />
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ "& th": { fontWeight: 700, color: "text.secondary", fontSize: 13, whiteSpace: "nowrap" } }}>
                <TableCell>Seller</TableCell>
                <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Phone</TableCell>
                <TableCell align="right">Listings</TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Status</TableCell>
                <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Joined</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} sx={{ py: 5, textAlign: "center", color: "text.secondary" }}>
                    {sellers.length ? "No sellers match your search." : "No seller accounts yet."}
                  </TableCell>
                </TableRow>
              )}
              {visible.map((seller) => {
                const name = seller.businessName || seller.name || seller.displayName || "Unnamed seller";
                const suspended = seller.disabled === true || ["suspended", "disabled"].includes(String(seller.accountStatus || "").toLowerCase());
                return (
                  <TableRow key={seller.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 200 }}>
                        <Avatar src={seller.photoURL || undefined} sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: 14, fontWeight: 800 }}>
                          {initials(name)}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={700} noWrap>
                            {name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap component="div">
                            {seller.email || "—"}
                            {seller.location ? ` · ${seller.location}` : ""}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ display: { xs: "none", md: "table-cell" }, whiteSpace: "nowrap" }}>
                      {seller.phone ? <Link href={`tel:${seller.phone}`}>{seller.phone}</Link> : "—"}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      {seller.listings ? (
                        <>
                          <Typography variant="body2" fontWeight={800}>
                            {seller.listings.total}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {seller.listings.live} live{seller.listings.pending ? ` · ${seller.listings.pending} to review` : ""}
                          </Typography>
                        </>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                      <Chip size="small" label={suspended ? "Suspended" : "Active"} color={suspended ? "error" : "success"} variant="outlined" sx={{ fontWeight: 600 }} />
                    </TableCell>
                    <TableCell sx={{ display: { xs: "none", lg: "table-cell" }, whiteSpace: "nowrap", color: "text.secondary" }}>
                      {seller.createdAt ? formatDate(seller.createdAt) : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  );
}
