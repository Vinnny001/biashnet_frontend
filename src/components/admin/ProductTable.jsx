import {
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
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
  AutoAwesomeRounded,
  CheckRounded,
  CloseRounded,
  ImageNotSupportedRounded,
  VisibilityRounded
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
 * One row per listing, with enough to triage at a glance: the cover photo,
 * what it is, who's selling it, and what the automatic check said. The full
 * listing — every photo, the description, the check's reasons — opens in the
 * review dialog, which is where a decision should be made.
 */
export default function ProductTable({ products = [], busyId = null, onOpen, onModerate }) {
  if (products.length === 0) {
    return (
      <Paper variant="outlined" sx={{ p: 6, textAlign: "center", borderRadius: 3 }}>
        <Typography fontWeight={700}>Nothing here</Typography>
        <Typography variant="body2" color="text.secondary">
          No listings match this filter.
        </Typography>
      </Paper>
    );
  }

  return (
    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
      <Table size="medium">
        <TableHead>
          <TableRow sx={{ "& th": { fontWeight: 700, color: "text.secondary", fontSize: 13, whiteSpace: "nowrap" } }}>
            <TableCell>Listing</TableCell>
            <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Seller</TableCell>
            <TableCell align="right">Price</TableCell>
            <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Submitted</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {products.map((product) => {
            const id = productId(product);
            const status = String(product.status || "active").toLowerCase();
            const statusMeta = STATUS_META[status] || { label: status, color: "default" };
            const ai = aiCheckState(product);
            const images = listingImages(product);
            const cover = imageSrc(images[0], "thumb");
            const busy = busyId === id;

            return (
              <TableRow
                key={id}
                hover
                onClick={() => onOpen?.(product)}
                sx={{ cursor: onOpen ? "pointer" : "default", "&:last-child td": { borderBottom: 0 } }}
              >
                <TableCell>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 220 }}>
                    <Box sx={{ position: "relative", flexShrink: 0 }}>
                      <Avatar
                        variant="rounded"
                        src={cover || undefined}
                        alt=""
                        sx={{ width: 56, height: 56, bgcolor: "action.hover", color: "text.disabled" }}
                      >
                        <ImageNotSupportedRounded />
                      </Avatar>
                      {images.length > 1 && (
                        <Chip
                          label={`${images.length}`}
                          size="small"
                          sx={{
                            position: "absolute",
                            right: -6,
                            bottom: -6,
                            height: 18,
                            fontSize: 10,
                            fontWeight: 700,
                            bgcolor: "background.paper",
                            border: "1px solid",
                            borderColor: "divider"
                          }}
                        />
                      )}
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={700} noWrap sx={{ maxWidth: 260 }}>
                        {productTitle(product)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ textTransform: "capitalize" }}>
                        {[product.category, product.subCategory, product.condition].filter(Boolean).join(" · ") || "Uncategorised"}
                      </Typography>
                    </Box>
                  </Stack>
                </TableCell>

                <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                  <Typography variant="body2" noWrap sx={{ maxWidth: 180 }}>
                    {product.sellerName || "—"}
                  </Typography>
                  {product.location && (
                    <Typography variant="caption" color="text.secondary">
                      {product.location}
                    </Typography>
                  )}
                </TableCell>

                <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                  <Typography variant="body2" fontWeight={700}>
                    {formatCurrency(product.price)}
                  </Typography>
                  {Number(product.markedPrice) > Number(product.price) && (
                    <Typography variant="caption" color="text.secondary" sx={{ textDecoration: "line-through" }}>
                      {formatCurrency(product.markedPrice)}
                    </Typography>
                  )}
                </TableCell>

                <TableCell sx={{ display: { xs: "none", lg: "table-cell" }, whiteSpace: "nowrap" }}>
                  <Typography variant="body2" color="text.secondary">
                    {formatDate(product.resubmittedAt || product.createdAt)}
                  </Typography>
                  {product.resubmittedAt && (
                    <Typography variant="caption" color="text.disabled">
                      Edited and resubmitted
                    </Typography>
                  )}
                </TableCell>

                <TableCell>
                  <Stack spacing={0.5} alignItems="flex-start">
                    <Chip size="small" label={statusMeta.label} color={statusMeta.color} sx={{ fontWeight: 600 }} />
                    {ai.key !== "none" && (
                      <Chip
                        size="small"
                        variant="outlined"
                        color={ai.color}
                        icon={<AutoAwesomeRounded />}
                        label={ai.label}
                        sx={{ height: 22, fontSize: 11 }}
                      />
                    )}
                  </Stack>
                </TableCell>

                <TableCell align="right" onClick={(event) => event.stopPropagation()}>
                  <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                    {status === "pending" && onModerate && (
                      <>
                        <Tooltip title="Approve">
                          <span>
                            <IconButton
                              size="small"
                              color="success"
                              disabled={busy}
                              onClick={() => onModerate(id, "approved")}
                              aria-label="Approve"
                            >
                              <CheckRounded />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Reject">
                          <span>
                            <IconButton
                              size="small"
                              color="error"
                              disabled={busy}
                              onClick={() => onModerate(id, "rejected")}
                              aria-label="Reject"
                            >
                              <CloseRounded />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </>
                    )}
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<VisibilityRounded />}
                      onClick={() => onOpen?.(product)}
                      sx={{ whiteSpace: "nowrap" }}
                    >
                      Review
                    </Button>
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
