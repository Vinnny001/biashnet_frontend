/*
 * Shared by the admin product table and the review dialog.
 *
 * A listing's images are Cloudinary objects with several sizes
 * ({ thumb, small, full, original }), or bare URL strings on older records.
 */
export function imageSrc(image, size = "thumb") {
  if (!image) return "";
  if (typeof image === "string") return image;

  const order = {
    thumb: ["thumb", "small", "full", "original"],
    full: ["full", "original", "small", "thumb"],
    original: ["original", "full", "small", "thumb"],
  }[size] || ["thumb", "small", "full", "original"];

  for (const key of order) {
    if (image[key]) return image[key];
  }

  return image.url || image.secure_url || "";
}

export function listingImages(product) {
  return (Array.isArray(product?.images) ? product.images : []).filter((image) => imageSrc(image));
}

export function productId(product) {
  return product?.id || product?._id;
}

export function productTitle(product) {
  return product?.title || product?.name || "Untitled listing";
}

export const STATUS_META = {
  pending: { label: "Pending review", color: "warning" },
  approved: { label: "Approved", color: "success" },
  active: { label: "Active", color: "success" },
  rejected: { label: "Rejected", color: "error" },
};

/*
 * What the automatic policy check made of a listing, reduced to one of a
 * few states the UI can show consistently.
 */
export function aiCheckState(product) {
  const review = product?.policyReview;
  const status = String(product?.status || "").toLowerCase();

  if (product?.reviewedBy === "ai" && status !== "pending") {
    return { key: "approved", label: "AI approved", color: "success" };
  }

  if (!review) return { key: "none", label: "Not checked", color: "default" };

  if (review.decision === "checking") {
    return { key: "checking", label: "AI checking…", color: "info" };
  }

  if (review.decision === "flag") {
    return review.failed
      ? { key: "failed", label: "AI couldn't check", color: "default" }
      : { key: "flagged", label: "AI flagged", color: "warning" };
  }

  if (review.decision === "approve") {
    return { key: "approved", label: "AI approved", color: "success" };
  }

  return { key: "none", label: "Not checked", color: "default" };
}
