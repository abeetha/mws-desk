import { Chip, type ChipProps } from '@mui/material';
import type { RoleCode } from '@/types/api';
import { ROLE_LABELS } from '@/utils/formatters';

interface RoleBadgeProps {
  role: RoleCode;
  size?: ChipProps['size'];
}

const ROLE_STYLES: Record<RoleCode, { bg: string; color: string; border: string }> = {
  TENANT_ADMIN: { bg: '#0F2A4A', color: '#FFFFFF', border: '#0F2A4A' },
  AGENT: { bg: '#E0F2FE', color: '#075985', border: '#BAE6FD' },
  REQUESTER: { bg: '#F1F5F9', color: '#334155', border: '#CBD5E1' },
};

export function RoleBadge({ role, size = 'small' }: RoleBadgeProps) {
  const style = ROLE_STYLES[role];
  return (
    <Chip
      size={size}
      label={ROLE_LABELS[role]}
      sx={{
        bgcolor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
        fontWeight: 600,
      }}
    />
  );
}
