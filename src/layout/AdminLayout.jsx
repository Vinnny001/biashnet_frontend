import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Tooltip,
  Typography
} from "@mui/material";
import {
  AnalyticsRounded,
  AssessmentRounded,
  CloseRounded,
  DarkModeRounded,
  DashboardRounded,
  GavelRounded,
  Inventory2Rounded,
  LightModeRounded,
  LogoutRounded,
  MenuRounded,
  NotificationsNoneRounded,
  PeopleAltRounded,
  ReceiptLongRounded,
  SettingsRounded,
  StorefrontRounded
} from "@mui/icons-material";

import { useAuth } from "../hooks/useAuth";
import { useUnreadNotifications } from "../hooks/useUnreadNotifications";
import { useThemeMode } from "../context/ThemeContext";
import { productService } from "../services/product.service";
import { normalizeList } from "../utils/helpers";
import AccountSwitcher from "../components/common/AccountSwitcher";

const SIDEBAR_WIDTH = 264;
const HEADER_HEIGHT = 64;

/*
 * Grouped by what an admin is doing, not alphabetically: the review queue
 * and orders are daily work, analytics and settings are occasional.
 */
const NAV_SECTIONS = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", to: "/admin/dashboard", icon: DashboardRounded },
      { label: "Notifications", to: "/admin/notifications", icon: NotificationsNoneRounded, badge: "notifications" }
    ]
  },
  {
    title: "Marketplace",
    items: [
      { label: "Product review", to: "/admin/products", icon: Inventory2Rounded, badge: "pending" },
      { label: "Orders", to: "/admin/orders", icon: ReceiptLongRounded },
      { label: "Sellers", to: "/admin/sellers", icon: StorefrontRounded },
      { label: "Users", to: "/admin/users", icon: PeopleAltRounded }
    ]
  },
  {
    title: "Insights",
    items: [
      { label: "Analytics", to: "/admin/analytics", icon: AnalyticsRounded },
      { label: "Reports", to: "/admin/reports", icon: AssessmentRounded }
    ]
  },
  {
    title: "Platform",
    items: [
      { label: "Moderation", to: "/admin/moderation", icon: GavelRounded },
      { label: "Settings", to: "/admin/settings", icon: SettingsRounded }
    ]
  }
];

const ALL_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

function initialsOf(name, email) {
  const source = String(name || email || "A").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2)).toUpperCase();
}

function Brand({ compact = false }) {
  return (
    <Stack direction="row" alignItems="center" spacing={1.25} component={Link} to="/admin/dashboard" sx={{ textDecoration: "none" }}>
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: 2,
          bgcolor: "primary.main",
          color: "primary.contrastText",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: 900,
          fontSize: 17,
          flexShrink: 0
        }}
      >
        B
      </Box>
      {!compact && (
        <Box>
          <Typography fontWeight={900} lineHeight={1.1} color="primary.main" letterSpacing={0.5}>
            BIASHNET
          </Typography>
          <Typography variant="caption" color="text.secondary" lineHeight={1}>
            Admin console
          </Typography>
        </Box>
      )}
    </Stack>
  );
}

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isDark, changeTheme } = useThemeMode();
  const { count: unreadNotifications } = useUnreadNotifications("ADMIN");

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileAnchor, setProfileAnchor] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);

  const currentPath = location.pathname;

  /*
   * How many listings are waiting for review, refreshed on every page change
   * so approving or rejecting is reflected as soon as the admin moves on.
   * A failure just hides the badge — it's a hint, not data anyone acts on.
   */
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    productService
      .list({ status: "pending" }, { signal: controller.signal })
      .then((payload) => {
        if (!cancelled) setPendingCount(normalizeList(payload).length);
      })
      .catch(() => {
        if (!cancelled) setPendingCount(0);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [currentPath]);

  const isActive = (to) => currentPath === to || currentPath.startsWith(`${to}/`);
  const currentItem = ALL_ITEMS.find((item) => isActive(item.to));

  const badgeFor = (item) =>
    item.badge === "notifications" ? unreadNotifications : item.badge === "pending" ? pendingCount : 0;

  const closeProfile = () => setProfileAnchor(null);

  const handleLogout = async () => {
    closeProfile();
    setMobileOpen(false);
    await logout();
    navigate("/");
  };

  const initials = initialsOf(user?.name, user?.email);

  const navigation = (onNavigate) => (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Box sx={{ flex: 1, overflowY: "auto", px: 1.5, py: 2 }}>
        {NAV_SECTIONS.map((section) => (
          <Box key={section.title} sx={{ mb: 2 }}>
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{ px: 1.5, fontWeight: 800, fontSize: 11, letterSpacing: 1 }}
            >
              {section.title}
            </Typography>
            <List disablePadding>
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.to);
                const badge = badgeFor(item);

                return (
                  <ListItemButton
                    key={item.to}
                    component={Link}
                    to={item.to}
                    onClick={onNavigate}
                    selected={active}
                    sx={{
                      borderRadius: 2,
                      mb: 0.25,
                      minHeight: 42,
                      px: 1.5,
                      color: "text.primary",
                      "&.Mui-selected": {
                        bgcolor: "primary.main",
                        color: "primary.contrastText",
                        "& .MuiListItemIcon-root": { color: "inherit" },
                        "& .MuiChip-root": { bgcolor: "primary.contrastText", color: "primary.main" }
                      },
                      "&.Mui-selected:hover": { bgcolor: "primary.dark" }
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36, color: active ? "inherit" : "text.secondary" }}>
                      <Icon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      primaryTypographyProps={{ fontSize: 14, fontWeight: active ? 800 : 600 }}
                    />
                    {badge > 0 && (
                      <Chip
                        label={badge > 99 ? "99+" : badge}
                        size="small"
                        color={item.badge === "pending" ? "warning" : "error"}
                        sx={{ height: 20, fontSize: 11, fontWeight: 800 }}
                      />
                    )}
                  </ListItemButton>
                );
              })}
            </List>
          </Box>
        ))}

        <Divider sx={{ my: 1.5 }} />
        <AccountSwitcher variant="list" onDone={onNavigate} />
      </Box>

      {/* Signed-in admin, pinned to the bottom */}
      <Box sx={{ p: 1.5, borderTop: "1px solid", borderColor: "divider" }}>
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ p: 1, borderRadius: 2, bgcolor: "action.hover" }}>
          <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: 14, fontWeight: 800 }}>{initials}</Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="body2" fontWeight={800} noWrap>
              {user?.name || "Admin"}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="div">
              {user?.email || "Administrator"}
            </Typography>
          </Box>
          <Tooltip title="Log out">
            <IconButton size="small" onClick={handleLogout} aria-label="Log out">
              <LogoutRounded fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      {/* TOP BAR */}
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          bgcolor: "background.paper",
          borderBottom: "1px solid",
          borderColor: "divider"
        }}
      >
        <Toolbar sx={{ minHeight: `${HEADER_HEIGHT}px !important`, px: { xs: 1.5, md: 2.5 }, gap: 1 }}>
          <IconButton onClick={() => setMobileOpen(true)} sx={{ display: { md: "none" } }} aria-label="Open menu">
            <MenuRounded />
          </IconButton>

          <Box sx={{ width: { md: SIDEBAR_WIDTH - 20 }, flexShrink: 0 }}>
            <Brand />
          </Box>

          <Typography
            variant="subtitle1"
            fontWeight={800}
            noWrap
            sx={{ display: { xs: "none", md: "block" }, flex: 1, ml: 1 }}
          >
            {currentItem?.label || "Admin"}
          </Typography>
          <Box sx={{ flex: 1, display: { md: "none" } }} />

          <Tooltip title={isDark ? "Light mode" : "Dark mode"}>
            <IconButton onClick={() => changeTheme(isDark ? "light" : "dark")} aria-label="Toggle dark mode">
              {isDark ? <LightModeRounded /> : <DarkModeRounded />}
            </IconButton>
          </Tooltip>

          <Tooltip title="Notifications">
            <IconButton component={Link} to="/admin/notifications" aria-label="Notifications">
              <Badge badgeContent={unreadNotifications} max={99} color="error">
                <NotificationsNoneRounded />
              </Badge>
            </IconButton>
          </Tooltip>

          <Tooltip title="Account">
            <IconButton onClick={(event) => setProfileAnchor(event.currentTarget)} sx={{ ml: 0.5, p: 0.5 }} aria-label="Account menu">
              <Avatar sx={{ width: 34, height: 34, bgcolor: "primary.main", fontSize: 13, fontWeight: 800 }}>{initials}</Avatar>
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      {/* ACCOUNT MENU */}
      <Menu
        anchorEl={profileAnchor}
        open={Boolean(profileAnchor)}
        onClose={closeProfile}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { mt: 1, minWidth: 240, borderRadius: 3 } } }}
      >
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography fontWeight={800} noWrap>
            {user?.name || "Admin"}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap component="div">
            {user?.email}
          </Typography>
          <Chip label="Admin account" size="small" color="primary" variant="outlined" sx={{ mt: 1, height: 22, fontSize: 11 }} />
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            closeProfile();
            navigate("/admin/settings");
          }}
        >
          <ListItemIcon>
            <SettingsRounded fontSize="small" />
          </ListItemIcon>
          Settings
        </MenuItem>
        <AccountSwitcher onDone={closeProfile} />
        <Divider />
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogoutRounded fontSize="small" />
          </ListItemIcon>
          Log out
        </MenuItem>
      </Menu>

      {/* DESKTOP SIDEBAR */}
      <Box
        component="nav"
        aria-label="Admin navigation"
        sx={{
          display: { xs: "none", md: "block" },
          position: "fixed",
          top: HEADER_HEIGHT,
          bottom: 0,
          left: 0,
          width: SIDEBAR_WIDTH,
          bgcolor: "background.paper",
          borderRight: "1px solid",
          borderColor: "divider"
        }}
      >
        {navigation()}
      </Box>

      {/* MOBILE DRAWER */}
      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{ display: { md: "none" }, "& .MuiDrawer-paper": { width: SIDEBAR_WIDTH + 16, boxSizing: "border-box" } }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, height: HEADER_HEIGHT, borderBottom: "1px solid", borderColor: "divider" }}>
          <Brand />
          <IconButton onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <CloseRounded />
          </IconButton>
        </Stack>
        <Box sx={{ height: `calc(100% - ${HEADER_HEIGHT}px)` }}>{navigation(() => setMobileOpen(false))}</Box>
      </Drawer>

      {/* PAGE CONTENT */}
      <Box
        component="main"
        sx={{
          ml: { md: `${SIDEBAR_WIDTH}px` },
          pt: `${HEADER_HEIGHT + 24}px`,
          pb: 4,
          px: { xs: 2, md: 4 }
        }}
      >
        <Box sx={{ maxWidth: 1400, mx: "auto" }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
