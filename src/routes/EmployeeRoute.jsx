import { Navigate, Outlet } from "react-router-dom";
import Loading from "../components/common/Loading";
import { useAuth } from "../hooks/useAuth";
import { useEmployee } from "../hooks/useEmployee";

export default function EmployeeRoute({ allow = [], children }) {
  const { loading: authLoading, isAuthenticated, user } = useAuth();
  const { loading: employeeLoading, isEmployee, hasRole } = useEmployee();

  if (authLoading || employeeLoading) {
    return <Loading label="Checking permissions" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  /*
   * The Work account is OTP-protected, so being an employee isn't enough —
   * this session has to have signed into the Work account itself. Anyone
   * else (e.g. the same person signed in as a seller) is sent to sign in
   * to it, the same way the account switcher does.
   */
  if (user?.role !== "employee") {
    return <Navigate to="/login" replace state={{ accountType: "employee" }} />;
  }

  if (!isEmployee) {
    return <Navigate to="/" replace />;
  }

  if (allow.length && !hasRole(...allow)) {
    return <Navigate to="/employee/dashboard" replace />;
  }

  return children || <Outlet />;
}
