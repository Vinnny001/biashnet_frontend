import { useState } from "react";
import {
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Typography
} from "@mui/material";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import LockIcon from "@mui/icons-material/Lock";
import CheckIcon from "@mui/icons-material/Check";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import {
  ACCOUNT_TYPE_LABELS,
  ROLE_HOME,
  requiresReLogin
} from "../../utils/roleRoutes";

/*
|--------------------------------------------------------------------------
| Account Switcher
|--------------------------------------------------------------------------
|
| The one place every layout gets its "switch account" options from, so
| buyer, seller, work, investor and admin all behave the same way.
|
| variant="menu" (default) renders menu items for a profile <Menu>;
| variant="list" renders list buttons for a sidebar or drawer.
|
| Buyer <-> seller switch instantly (no re-auth needed — those skip OTP at
| login anyway). Admin / Investor / Work accounts are OTP-protected, so
| they're shown but route to a fresh sign-in rather than switching in
| place; the backend rejects a direct switch to them either way.
|
|--------------------------------------------------------------------------
*/

export default function AccountSwitcher({ onDone, variant = "menu" }) {
  const { user, switchAccount } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const accountTypes = user?.accountTypes || [];
  const current = user?.role;

  if (accountTypes.length < 2) return null;

  async function handleSelect(accountType) {
    if (accountType === current || busy) return;

    if (requiresReLogin(accountType)) {
      onDone?.();
      navigate("/login", { state: { accountType } });
      return;
    }

    try {
      setBusy(true);
      setError("");
      const nextUser = await switchAccount(accountType);
      onDone?.();
      navigate(ROLE_HOME[nextUser?.role] || "/", { replace: true });
    } catch (err) {
      setError(
        err?.response?.data?.message || "Couldn't switch account. Please sign in again."
      );
    } finally {
      setBusy(false);
    }
  }

  const isList = variant === "list";

  const items = accountTypes.map((type) => {
    const isCurrent = type === current;
    const locked = !isCurrent && requiresReLogin(type);

    const icon = (
      <ListItemIcon sx={isList ? { minWidth: 40 } : undefined}>
        {isCurrent ? (
          <CheckIcon fontSize="small" color="primary" />
        ) : locked ? (
          <LockIcon fontSize="small" />
        ) : (
          <SwapHorizIcon fontSize="small" />
        )}
      </ListItemIcon>
    );

    const lockHint = locked && (
      <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
        sign in
      </Typography>
    );

    if (isList) {
      return (
        <ListItemButton
          key={type}
          selected={isCurrent}
          disabled={busy}
          onClick={() => handleSelect(type)}
          sx={{ borderRadius: 2, mb: 0.5, minHeight: 42 }}
        >
          {icon}
          <ListItemText
            primary={ACCOUNT_TYPE_LABELS[type] || type}
            primaryTypographyProps={{ fontWeight: isCurrent ? 800 : 600, fontSize: 14 }}
          />
          {lockHint}
        </ListItemButton>
      );
    }

    return (
      <MenuItem
        key={type}
        selected={isCurrent}
        disabled={busy}
        onClick={() => handleSelect(type)}
      >
        {icon}
        {ACCOUNT_TYPE_LABELS[type] || type}
        {lockHint}
      </MenuItem>
    );
  });

  return (
    <>
      {!isList && <Divider />}
      <Typography
        variant={isList ? "overline" : "caption"}
        color="text.secondary"
        sx={{ px: isList ? 1.5 : 2, py: isList ? 0 : 0.5, display: "block", fontWeight: isList ? 800 : 700 }}
      >
        Switch account
      </Typography>

      {isList ? <List sx={{ mt: 0.5 }}>{items}</List> : items}

      {error && (
        <Typography variant="caption" color="error" sx={{ px: 2, py: 0.5, display: "block" }}>
          {error}
        </Typography>
      )}
    </>
  );
}
