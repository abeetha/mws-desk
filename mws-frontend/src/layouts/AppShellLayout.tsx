import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import { useState, type ReactElement } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { RoleBadge } from '@/components/RoleBadge';
import { RoleGuard } from '@/features/auth/RoleGuard';
import { useAuth } from '@/hooks/useAuth';
import type { RoleCode } from '@/types/api';
import { getInitials } from '@/utils/formatters';

const SIDEBAR_WIDTH = 264;

interface NavItem {
  label: string;
  to: string;
  icon: ReactElement;
  roles?: readonly RoleCode[];
  exact?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    label: 'Dashboard',
    to: '/dashboard',
    icon: <DashboardOutlinedIcon fontSize="small" />,
  },
  {
    label: 'Tickets',
    to: '/tickets',
    icon: <ConfirmationNumberOutlinedIcon fontSize="small" />,
    exact: true,
  },
  {
    label: 'New Ticket',
    to: '/tickets/new',
    icon: <AddCircleOutlineIcon fontSize="small" />,
  },
  {
    label: 'Tenant Users',
    to: '/users',
    icon: <GroupOutlinedIcon fontSize="small" />,
    roles: ['TENANT_ADMIN'],
  },
];

export function AppShellLayout() {
  const { user, logout, isLoggingOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const isNavItemActive = (item: NavItem): boolean => {
    if (item.exact) {
      return location.pathname === item.to;
    }
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
  };

  const sidebarContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#0B1F3A',
        color: '#FFFFFF',
      }}
    >
      {/* Brand */}
      <Box sx={{ px: 2.5, py: 2.25 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              bgcolor: 'rgba(125, 211, 252, 0.14)',
              border: '1px solid rgba(125, 211, 252, 0.28)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SupportAgentOutlinedIcon sx={{ color: '#7DD3FC', fontSize: 20 }} />
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.15 }}>
              MWS Desk
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)' }}>
              Enterprise Helpdesk
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Server-Verified Organization Card */}
      {user ? (
        <Box sx={{ px: 2, pb: 2 }}>
          <Box
            data-testid="active-tenant-banner"
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
              <BusinessOutlinedIcon sx={{ fontSize: 15, color: '#7DD3FC' }} />
              <Typography
                variant="caption"
                sx={{
                  color: '#7DD3FC',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  fontSize: '0.675rem',
                }}
              >
                Active Organization
              </Typography>
            </Stack>
            <Typography variant="subtitle2" sx={{ color: '#FFFFFF', fontWeight: 700 }} noWrap>
              {user.tenantName}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: 'rgba(255,255,255,0.68)',
                fontFamily: '"JetBrains Mono", monospace',
              }}
            >
              slug: {user.tenantSlug}
            </Typography>
          </Box>
        </Box>
      ) : null}

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

      {/* Navigation */}
      <List sx={{ px: 1.5, py: 1.5, flexGrow: 1 }}>
        {NAV_ITEMS.map((item) => {
          const active = isNavItemActive(item);
          const listItem = (
            <ListItem key={item.to} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to={item.to}
                selected={active}
                onClick={() => setMobileOpen(false)}
                sx={{
                  borderRadius: 2,
                  color: active ? '#FFFFFF' : 'rgba(255,255,255,0.75)',
                  bgcolor: active ? 'rgba(125, 211, 252, 0.16) !important' : 'transparent',
                  '&:hover': {
                    bgcolor: 'rgba(255,255,255,0.08)',
                    color: '#FFFFFF',
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 36,
                    color: active ? '#7DD3FC' : 'rgba(255,255,255,0.65)',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: {
                      variant: 'body2',
                      fontWeight: active ? 600 : 500,
                    },
                  }}
                />
              </ListItemButton>
            </ListItem>
          );

          if (item.roles) {
            return (
              <RoleGuard key={item.to} allowedRoles={item.roles}>
                {listItem}
              </RoleGuard>
            );
          }
          return listItem;
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

      {/* User Footer */}
      {user ? (
        <Box sx={{ p: 2 }}>
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.5 }}>
            <Avatar
              sx={{
                width: 34,
                height: 34,
                bgcolor: '#1D6FA5',
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              {getInitials(user.fullName)}
            </Avatar>
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Typography variant="body2" sx={{ color: '#FFFFFF', fontWeight: 600 }} noWrap>
                {user.fullName}
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)' }} noWrap display="block">
                {user.email}
              </Typography>
            </Box>
          </Stack>
          <Button
            variant="outlined"
            size="small"
            fullWidth
            startIcon={<LogoutOutlinedIcon fontSize="small" />}
            disabled={isLoggingOut}
            onClick={handleLogout}
            sx={{
              color: '#FFFFFF',
              borderColor: 'rgba(255,255,255,0.24)',
              '&:hover': {
                borderColor: '#FFFFFF',
                bgcolor: 'rgba(255,255,255,0.08)',
              },
            }}
          >
            {isLoggingOut ? 'Signing Out...' : 'Sign Out'}
          </Button>
        </Box>
      ) : null}
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Top Bar */}
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${SIDEBAR_WIDTH}px)` },
          ml: { md: `${SIDEBAR_WIDTH}px` },
          bgcolor: '#FFFFFF',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', gap: 2 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
            <IconButton
              color="inherit"
              aria-label="Open navigation menu"
              edge="start"
              onClick={() => setMobileOpen(true)}
              sx={{ display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>

            {user ? (
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Chip
                  size="small"
                  icon={<BusinessOutlinedIcon sx={{ fontSize: '16px !important' }} />}
                  label={`${user.tenantName} (${user.tenantSlug})`}
                  sx={{
                    bgcolor: '#F1F5F9',
                    color: '#0F2A4A',
                    border: '1px solid #CBD5E1',
                    fontWeight: 600,
                  }}
                />
                <RoleBadge role={user.role} />
              </Stack>
            ) : null}
          </Stack>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <Button
              component={RouterLink}
              to="/tickets/new"
              variant="contained"
              size="small"
              startIcon={<AddCircleOutlineIcon fontSize="small" />}
            >
              New Ticket
            </Button>
            <Button
              variant="outlined"
              size="small"
              color="inherit"
              startIcon={<LogoutOutlinedIcon fontSize="small" />}
              disabled={isLoggingOut}
              onClick={handleLogout}
              sx={{ display: { xs: 'none', sm: 'inline-flex' }, borderColor: 'divider' }}
            >
              Logout
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>

      {/* Sidebar Drawers */}
      <Box component="nav" sx={{ width: { md: SIDEBAR_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: SIDEBAR_WIDTH, border: 0 },
          }}
        >
          {sidebarContent}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: SIDEBAR_WIDTH, border: 0 },
          }}
        >
          {sidebarContent}
        </Drawer>
      </Box>

      {/* Main Content Workspace */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${SIDEBAR_WIDTH}px)` },
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Toolbar />
        <Box sx={{ p: { xs: 2, sm: 3, lg: 4 }, maxWidth: 1400, width: '100%', mx: 'auto', flexGrow: 1 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
