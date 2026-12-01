/*
 * Display names for the boolean role flags on employees/{uid}.roles.
 * "accountant" is what the business calls the Finance Lead.
 * Kept out of the page files so layouts can use it without pulling a
 * lazy-loaded page's chunk into the layout bundle.
 */
export const ROLE_LABELS = {
  ceo: "CEO",
  hr: "HR",
  accountant: "Finance Lead",
  techlead: "Tech Lead",
  marketing: "Marketing",
  logistics: "Logistics & Supply Chain",
};

/*
 * The roles a Work account can hold. There is deliberately no "admin"
 * here: Admin is its own account, signed into separately, not a work
 * role. Old employee records may still carry roles.admin — anything
 * not in this list is ignored.
 */
export const EMPLOYEE_ROLE_KEYS = Object.keys(ROLE_LABELS);

export function grantedEmployeeRoles(roles = {}) {
  return EMPLOYEE_ROLE_KEYS.filter((role) => roles?.[role] === true);
}

export function roleLabel(role) {
  return ROLE_LABELS[role] || role || "Employee";
}
