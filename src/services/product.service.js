// src/services/product.service.js

import api, { uploadApi } from "./api";

export const productService = {
  /*
  |--------------------------------------------------------------------------
  | LIST PRODUCTS — main API
  |--------------------------------------------------------------------------
  */

  /*
   * `config` carries an AbortController signal, so a screen that unmounts or
   * re-sorts can drop the request it no longer wants.
   */
  list(params = {}, config = {}) {
    return api.get("/products", { params, ...config });
  },

  /*
  |--------------------------------------------------------------------------
  | GET PRODUCT — main API
  |--------------------------------------------------------------------------
  */

  get(id) {
    return api.get(`/products/${id}`);
  },

  /*
  |--------------------------------------------------------------------------
  | CREATE PRODUCT — upload server
  |--------------------------------------------------------------------------
  */

  create(payload) {
    return uploadApi.post("/upload/product", payload);
  },

  /*
  |--------------------------------------------------------------------------
  | UPDATE PRODUCT — upload server
  |--------------------------------------------------------------------------
  */

  update(id, payload) {
    return uploadApi.patch(`/upload/product/${id}`, payload);
  },

  /*
  |--------------------------------------------------------------------------
  | DELETE PRODUCT — upload server
  |--------------------------------------------------------------------------
  */

  remove(id) {
    return uploadApi.delete(`/upload/product/${id}`);
  },

  /*
  |--------------------------------------------------------------------------
  | MODERATE (approve / reject) — main API, admin-only
  |--------------------------------------------------------------------------
  | The note goes to the seller: required to reject, optional to approve.
  */

  updateStatus(id, status, note = "") {
    return api.patch(`/products/${id}/status`, { status, note });
  },

  /*
  |--------------------------------------------------------------------------
  | RUN THE AUTOMATIC CHECK AGAIN — upload server, admin-only
  |--------------------------------------------------------------------------
  | Answers with the listing marked "checking"; the verdict lands on it a
  | little later, so poll get(id) to see it.
  */

  requestPolicyReview(id) {
    return uploadApi.post(`/upload/product/${id}/policy-review`);
  },

  /*
  |--------------------------------------------------------------------------
  | REVIEWS — main API
  |--------------------------------------------------------------------------
  */

  reviews(id) {
    return api.get(`/products/${id}/reviews`);
  },

  /*
  |--------------------------------------------------------------------------
  | LEAVE A REVIEW — main API, buyer-only
  |--------------------------------------------------------------------------
  | One review per buyer per listing: posting again edits theirs.
  */

  addReview(id, { rating, comment }) {
    return api.post(`/products/${id}/reviews`, { rating, comment });
  },

  /*
  |--------------------------------------------------------------------------
  | TRACK VIEW — main API
  |--------------------------------------------------------------------------
  */

  trackView(id) {
    return api.post(`/products/${id}/view`);
  },
};