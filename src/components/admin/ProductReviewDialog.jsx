import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Link,
  Paper,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from "@mui/material";
import {
  AutoAwesomeRounded,
  CheckRounded,
  ChevronLeftRounded,
  ChevronRightRounded,
  CloseRounded,
  ImageNotSupportedRounded,
  OpenInNewRounded,
  RefreshRounded,
  ReportProblemRounded
} from "@mui/icons-material";

import { formatCurrency, formatDate } from "../../utils/formatters";
import {
  STATUS_META,
  aiCheckState,
  imageSrc,
  listingImages,
  productId,
  productTitle
} from "./productReviewHelpers";

/*
 * Everything an admin needs to decide on a listing, in one place: every
 * photo at full size, the text buyers will read, the seller, and what the
 * automatic check found. Approve / reject open the existing decision dialog
 * (which collects the note for the seller); "Run AI check again" asks the
 * upload server to re-read the listing.
 */

function Field({ label, children }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: "block" }}>
        {label}
      </Typography>
      <Typography variant="body2" component="div" sx={{ textTransform: "none", wordBreak: "break-word" }}>
        {children || <Box component="span" sx={{ color: "text.disabled" }}>Not given</Box>}
      </Typography>
    </Box>
  );
}

function Gallery({ images, title }) {
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return (
      <Paper
        variant="outlined"
        sx={{
          aspectRatio: "1 / 1",
          borderRadius: 3,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "text.disabled",
          gap: 1
        }}
      >
        <ImageNotSupportedRounded fontSize="large" />
        <Typography variant="body2">No photos on this listing</Typography>
      </Paper>
    );
  }

  const safeIndex = Math.min(index, images.length - 1);
  const current = images[safeIndex];
  const full = imageSrc(current, "full");
  const original = imageSrc(current, "original");

  const step = (delta) => setIndex((safeIndex + delta + images.length) % images.length);

  return (
    <Stack spacing={1.5}>
      <Box
        sx={{
          position: "relative",
          aspectRatio: "1 / 1",
          borderRadius: 3,
          overflow: "hidden",
          bgcolor: "action.hover",
          border: "1px solid",
          borderColor: "divider"
        }}
      >
        <Box
          component="img"
          src={full}
          alt={`${title}, photo ${safeIndex + 1}`}
          sx={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
        />

        {images.length > 1 && (
          <>
            <IconButton
              onClick={() => step(-1)}
              aria-label="Previous photo"
              sx={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", bgcolor: "background.paper", boxShadow: 1, "&:hover": { bgcolor: "background.paper" } }}
            >
              <ChevronLeftRounded />
            </IconButton>
            <IconButton
              onClick={() => step(1)}
              aria-label="Next photo"
              sx={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", bgcolor: "background.paper", boxShadow: 1, "&:hover": { bgcolor: "background.paper" } }}
            >
              <ChevronRightRounded />
            </IconButton>
          </>
        )}

        <Chip
          size="small"
          label={safeIndex === 0 ? `Cover · 1 of ${images.length}` : `${safeIndex + 1} of ${images.length}`}
          sx={{ position: "absolute", left: 8, bottom: 8, bgcolor: "background.paper", fontWeight: 600 }}
        />

        <Tooltip title="Open full size in a new tab">
          <IconButton
            component="a"
            href={original}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open full size"
            sx={{ position: "absolute", right: 8, bottom: 8, bgcolor: "background.paper", boxShadow: 1, "&:hover": { bgcolor: "background.paper" } }}
          >
            <OpenInNewRounded fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {images.length > 1 && (
        <Stack direction="row" spacing={1} sx={{ overflowX: "auto", pb: 0.5 }}>
          {images.map((image, i) => (
            <Box
              key={i}
              component="button"
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1}`}
              sx={{
                p: 0,
                width: 64,
                height: 64,
                flexShrink: 0,
                borderRadius: 2,
                overflow: "hidden",
                cursor: "pointer",
                border: "2px solid",
                borderColor: i === safeIndex ? "primary.main" : "divider",
                bgcolor: "action.hover"
              }}
            >
              <Box component="img" src={imageSrc(image, "thumb")} alt="" sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            </Box>
          ))}
        </Stack>
      )}
    </Stack>
  );
}

function AiCheckPanel({ product, canRecheck, rechecking, onRecheck }) {
  const review = product.policyReview;
  const ai = aiCheckState(product);
  const reasons = Array.isArray(review?.reasons) ? review.reasons : [];

  const tone =
    ai.key === "flagged" ? "warning" : ai.key === "approved" ? "success" : ai.key === "checking" ? "info" : "neutral";

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 3,
        borderColor: tone === "warning" ? "warning.main" : tone === "success" ? "success.main" : "divider",
        bgcolor: "background.default"
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
        <Stack direction="row" spacing={1} alignItems="center">
          {ai.key === "flagged" ? (
            <ReportProblemRounded color="warning" fontSize="small" />
          ) : (
            <AutoAwesomeRounded color={ai.color === "default" ? "disabled" : ai.color} fontSize="small" />
          )}
          <Typography fontWeight={800}>Automatic check</Typography>
          <Chip size="small" label={ai.label} color={ai.color} variant={ai.color === "default" ? "outlined" : "filled"} />
        </Stack>

        {canRecheck && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<RefreshRounded />}
            onClick={onRecheck}
            disabled={rechecking || ai.key === "checking"}
            sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
          >
            {rechecking || ai.key === "checking" ? "Checking…" : "Run AI check again"}
          </Button>
        )}
      </Stack>

      {ai.key === "checking" && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          The listing is being read against the seller listing policy. This usually takes under a minute; the result appears here
          on its own.
        </Typography>
      )}

      {ai.key === "none" && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          This listing hasn't been checked automatically.
        </Typography>
      )}

      {review?.summary && ai.key !== "checking" && (
        <Typography variant="body2" sx={{ mt: 1 }}>
          {review.summary}
        </Typography>
      )}

      {reasons.length > 0 && ai.key !== "checking" && (
        <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.5 }}>
          {reasons.map((reason, i) => (
            <Box component="li" key={i} sx={{ mb: 0.5 }}>
              <Typography variant="body2" component="span" fontWeight={700}>
                {reason.rule}
              </Typography>
              {reason.detail && (
                <Typography variant="body2" component="span" color="text.secondary">
                  {" — "}
                  {reason.detail}
                </Typography>
              )}
            </Box>
          ))}
        </Box>
      )}

      {review && ai.key !== "checking" && (
        <Typography variant="caption" color="text.disabled" sx={{ display: "block", mt: 1 }}>
          {[review.checkedAt && `Checked ${formatDate(review.checkedAt)}`, review.model].filter(Boolean).join(" · ")}
          {ai.key !== "approved" && " · A suggestion, not a decision — check the listing yourself."}
        </Typography>
      )}
    </Paper>
  );
}

export default function ProductReviewDialog({
  product,
  busy = false,
  rechecking = false,
  recheckError = "",
  onClose,
  onModerate,
  onRecheck
}) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  if (!product) return null;

  const id = productId(product);
  const title = productTitle(product);
  const status = String(product.status || "active").toLowerCase();
  const statusMeta = STATUS_META[status] || { label: status, color: "default" };
  const images = listingImages(product);
  const pending = status === "pending";
  const hasWasPrice = Number(product.markedPrice) > Number(product.price);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="lg" fullScreen={fullScreen} scroll="paper">
      <DialogTitle sx={{ pr: 7 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="h6" fontWeight={800} sx={{ wordBreak: "break-word" }}>
            {title}
          </Typography>
          <Chip size="small" label={statusMeta.label} color={statusMeta.color} sx={{ fontWeight: 600 }} />
        </Stack>
        <Typography variant="caption" color="text.secondary">
          Listing ID {id}
        </Typography>
        <IconButton onClick={onClose} aria-label="Close" sx={{ position: "absolute", right: 12, top: 12 }}>
          <CloseRounded />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Gallery key={id} images={images} title={title} />
          </Grid>

          <Grid size={{ xs: 12, md: 7 }}>
            <Stack spacing={2.5}>
              {recheckError && <Alert severity="error">{recheckError}</Alert>}

              <AiCheckPanel product={product} canRecheck={pending && Boolean(onRecheck)} rechecking={rechecking} onRecheck={onRecheck} />

              {product.reviewNote && (
                <Alert severity={status === "rejected" ? "error" : "info"} variant="outlined">
                  <strong>Note sent to the seller:</strong> {product.reviewNote}
                </Alert>
              )}

              <Box>
                <Typography variant="overline" color="text.secondary" fontWeight={800}>
                  Price & stock
                </Typography>
                <Stack direction="row" spacing={1.5} alignItems="baseline" sx={{ mt: 0.5 }}>
                  <Typography variant="h5" fontWeight={800}>
                    {formatCurrency(product.price)}
                  </Typography>
                  {hasWasPrice && (
                    <>
                      <Typography color="text.secondary" sx={{ textDecoration: "line-through" }}>
                        {formatCurrency(product.markedPrice)}
                      </Typography>
                      {product.discount > 0 && <Chip size="small" color="error" label={`-${product.discount}%`} />}
                    </>
                  )}
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {Number(product.stock) > 0 ? `${product.stock} in stock` : "Out of stock"}
                </Typography>
              </Box>

              <Divider />

              <Box>
                <Typography variant="overline" color="text.secondary" fontWeight={800}>
                  Description
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                  {product.description?.trim() || (
                    <Box component="span" sx={{ color: "text.disabled" }}>
                      The seller didn't write a description.
                    </Box>
                  )}
                </Typography>
              </Box>

              <Divider />

              <Box>
                <Typography variant="overline" color="text.secondary" fontWeight={800}>
                  Details
                </Typography>
                <Grid container spacing={2} sx={{ mt: 0 }}>
                  {product.name && product.name !== product.title && (
                    <Grid size={{ xs: 12 }}>
                      <Field label="Name">{product.name}</Field>
                    </Grid>
                  )}
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <Field label="Category">
                      <Box component="span" sx={{ textTransform: "capitalize" }}>{product.category}</Box>
                    </Field>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <Field label="Subcategory">
                      <Box component="span" sx={{ textTransform: "capitalize" }}>{product.subCategory}</Box>
                    </Field>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <Field label="Condition">
                      <Box component="span" sx={{ textTransform: "capitalize" }}>{product.condition}</Box>
                    </Field>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <Field label="Location">{product.location}</Field>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <Field label="Photos">{images.length ? String(images.length) : ""}</Field>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <Field label="Views">{product.views !== undefined ? String(product.views) : ""}</Field>
                  </Grid>
                </Grid>
              </Box>

              <Divider />

              <Box>
                <Typography variant="overline" color="text.secondary" fontWeight={800}>
                  Seller
                </Typography>
                <Grid container spacing={2} sx={{ mt: 0 }}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Field label="Name">{product.sellerName}</Field>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Field label="Phone">
                      {product.sellerPhone && <Link href={`tel:${product.sellerPhone}`}>{product.sellerPhone}</Link>}
                    </Field>
                  </Grid>
                </Grid>
              </Box>

              <Divider />

              <Box>
                <Typography variant="overline" color="text.secondary" fontWeight={800}>
                  History
                </Typography>
                <Grid container spacing={2} sx={{ mt: 0 }}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Field label="Listed">{product.createdAt ? formatDate(product.createdAt) : ""}</Field>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Field label="Last updated">{product.updatedAt ? formatDate(product.updatedAt) : ""}</Field>
                  </Grid>
                  {product.resubmittedAt && (
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Field label="Edited and resubmitted">
                        {formatDate(product.resubmittedAt)}
                        {product.previousStatus && ` (was ${product.previousStatus})`}
                      </Field>
                    </Grid>
                  )}
                  {product.reviewedAt && (
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Field label="Reviewed">
                        {formatDate(product.reviewedAt)}
                        {product.reviewedBy === "ai" && " by the automatic check"}
                      </Field>
                    </Grid>
                  )}
                </Grid>
              </Box>
            </Stack>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, gap: 1, flexWrap: "wrap" }}>
        <Button onClick={onClose} color="inherit" sx={{ mr: "auto" }}>
          Close
        </Button>
        {pending && onModerate && (
          <>
            <Button
              variant="outlined"
              color="error"
              startIcon={<CloseRounded />}
              disabled={busy}
              onClick={() => onModerate(id, "rejected")}
            >
              Reject
            </Button>
            <Button
              variant="contained"
              color="success"
              startIcon={<CheckRounded />}
              disabled={busy}
              onClick={() => onModerate(id, "approved")}
            >
              Approve
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
