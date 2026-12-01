import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography
} from "@mui/material";
import { RefreshRounded, SearchRounded } from "@mui/icons-material";

import ProductTable from "../../components/admin/ProductTable";
import ProductReviewDialog from "../../components/admin/ProductReviewDialog";
import ReviewDecisionDialog from "../../components/admin/ReviewDecisionDialog";
import Loading from "../../components/common/Loading";
import { productService } from "../../services/product.service";
import { normalizeList } from "../../utils/helpers";
import { getErrorMessage } from "../../utils/errors";
import { productId, productTitle } from "../../components/admin/productReviewHelpers";

const STATUS_FILTERS = [
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "", label: "All" },
];

/*
 * A re-run check answers straight away with the listing marked "checking",
 * and the verdict lands on the listing a little later. Poll for it, but not
 * forever: the check itself gives up within about two minutes.
 */
const POLL_INTERVAL_MS = 4000;
const POLL_MAX_ATTEMPTS = 40;

function unwrapProduct(payload) {
  return payload?.data?.product || payload?.data || payload?.product || payload || null;
}

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // The listing open in the review dialog, by id so updates flow into it.
  const [openId, setOpenId] = useState(null);
  const [recheckingId, setRecheckingId] = useState(null);
  const [recheckError, setRecheckError] = useState("");

  // The approve / reject decision being confirmed: { product, status }.
  const [decision, setDecision] = useState(null);
  const [decisionError, setDecisionError] = useState("");

  const pollTimers = useRef(new Map());

  useEffect(() => {
    const timers = pollTimers.current;
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, []);

  async function loadProducts() {
    try {
      setLoading(true);
      setError("");
      const payload = await productService.list(statusFilter ? { status: statusFilter } : {});
      setProducts(normalizeList(payload));
    } catch (err) {
      setError(getErrorMessage(err));
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products;

    return products.filter((product) =>
      [product.title, product.name, product.category, product.subCategory, product.sellerName, product.location, productId(product)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [products, search]);

  const openProduct = products.find((product) => productId(product) === openId) || null;

  function replaceProduct(updated) {
    if (!updated) return;
    const id = productId(updated);
    setProducts((current) => current.map((product) => (productId(product) === id ? { ...product, ...updated } : product)));
  }

  function openDecision(id, status) {
    const product = products.find((item) => productId(item) === id);
    setDecisionError("");
    setDecision({ product: product || { id }, status });
  }

  async function confirmDecision(note) {
    const { product, status } = decision;
    const id = productId(product);

    try {
      setBusyId(id);
      setDecisionError("");
      setMessage("");

      const result = await productService.updateStatus(id, status, note);

      const outcome = status === "approved" ? `"${productTitle(product)}" approved and live on the marketplace.` : `"${productTitle(product)}" rejected.`;
      setMessage(
        result?.sellerNotified === false
          ? `${outcome} The seller couldn't be notified, so let them know directly.`
          : `${outcome} The seller has been notified.`
      );
      setDecision(null);
      setOpenId(null);
      loadProducts();
    } catch (err) {
      // Keep the dialog open with the note, so nothing typed is lost.
      setDecisionError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  function pollForVerdict(id, attempt = 0) {
    clearTimeout(pollTimers.current.get(id));

    if (attempt >= POLL_MAX_ATTEMPTS) {
      pollTimers.current.delete(id);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const updated = unwrapProduct(await productService.get(id));
        replaceProduct(updated);

        if (updated?.policyReview?.decision === "checking") {
          pollForVerdict(id, attempt + 1);
          return;
        }

        pollTimers.current.delete(id);

        if (String(updated?.status || "").toLowerCase() === "approved") {
          setMessage(`The automatic check approved "${productTitle(updated)}". It's now live, and the seller has been told.`);
        }
      } catch {
        // A blip while polling isn't worth an error; try again next tick.
        pollForVerdict(id, attempt + 1);
      }
    }, POLL_INTERVAL_MS);

    pollTimers.current.set(id, timer);
  }

  async function recheck(id) {
    try {
      setRecheckingId(id);
      setRecheckError("");
      const updated = unwrapProduct(await productService.requestPolicyReview(id));
      replaceProduct(updated || { id, policyReview: { decision: "checking", reasons: [], summary: "" } });
      pollForVerdict(id);
    } catch (err) {
      setRecheckError(getErrorMessage(err, "Couldn't start the automatic check. Try again in a moment."));
    } finally {
      setRecheckingId(null);
    }
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "flex-end" }} spacing={2}>
        <Box>
          <Typography variant="h4" fontWeight={800}>
            Product review
          </Typography>
          <Typography color="text.secondary">
            Check each listing against the seller listing policy before buyers can see it.
          </Typography>
        </Box>

        <Tooltip title="Refresh">
          <span>
            <IconButton onClick={loadProducts} disabled={loading} aria-label="Refresh">
              <RefreshRounded />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>

      {message && (
        <Alert severity="success" onClose={() => setMessage("")}>
          {message}
        </Alert>
      )}
      {error && (
        <Alert severity="error" onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <Paper variant="outlined" sx={{ borderRadius: 3 }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ md: "center" }}
          spacing={1}
          sx={{ px: 2, pt: 1, pb: { xs: 2, md: 1 } }}
        >
          <Tabs
            value={statusFilter}
            onChange={(_, value) => setStatusFilter(value)}
            variant="scrollable"
            allowScrollButtonsMobile
            sx={{ minHeight: 44, "& .MuiTab-root": { minHeight: 44, textTransform: "none", fontWeight: 700 } }}
          >
            {STATUS_FILTERS.map((option) => (
              <Tab key={option.value || "all"} value={option.value} label={option.label} />
            ))}
          </Tabs>

          <TextField
            size="small"
            placeholder="Search title, seller, category…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ minWidth: { md: 300 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded fontSize="small" />
                  </InputAdornment>
                )
              }
            }}
          />
        </Stack>
      </Paper>

      {loading ? (
        <Loading />
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mt: -1 }}>
            {visibleProducts.length === products.length
              ? `${products.length} listing${products.length === 1 ? "" : "s"}`
              : `${visibleProducts.length} of ${products.length} listings`}
          </Typography>
          <ProductTable
            products={visibleProducts}
            busyId={busyId}
            onOpen={(product) => {
              setRecheckError("");
              setOpenId(productId(product));
            }}
            onModerate={openDecision}
          />
        </>
      )}

      {openProduct && (
        <ProductReviewDialog
          product={openProduct}
          busy={busyId !== null}
          rechecking={recheckingId === openId}
          recheckError={recheckError}
          onClose={() => setOpenId(null)}
          onModerate={openDecision}
          onRecheck={() => recheck(openId)}
        />
      )}

      {decision && (
        <ReviewDecisionDialog
          key={`${productId(decision.product)}-${decision.status}`}
          product={decision.product}
          status={decision.status}
          busy={busyId !== null}
          error={decisionError}
          onCancel={() => setDecision(null)}
          onConfirm={confirmDecision}
        />
      )}
    </Stack>
  );
}
