import { api } from "./api";

export const adminService = {
  /*
   * Everything on the admin dashboard, counted by the backend
   * (GET /api/admin/overview). Admin account only.
   */
  overview() {
    return api.get("/admin/overview");
  },
};
