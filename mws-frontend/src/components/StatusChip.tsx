import { Chip, type ChipProps } from '@mui/material';
import type { TicketStatus } from '@/types/api';
import { STATUS_LABELS } from '@/utils/formatters';

interface StatusChipProps {
  status: TicketStatus;
  size?: ChipProps['size'];
}

const STATUS_STYLES: Record<TicketStatus, { bg: string; color: string; border: string }> = {
  OPEN: { bg: '#E0F2FE', color: '#0369A1', border: '#BAE6FD' },
  ASSIGNED: { bg: '#E0E7FF', color: '#3730A3', border: '#C7D2FE' },
  IN_PROGRESS: { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' },
  RESOLVED: { bg: '#DCFCE7', color: '#15803D', border: '#BBF7D0' },
  CLOSED: { bg: '#E2E8F0', color: '#334155', border: '#CBD5E1' },
};

export function StatusChip({ status, size = 'small' }: StatusChipProps) {
  const style = STATUS_STYLES[status];
  return (
    <Chip
      size={size}
      label={STATUS_LABELS[status]}
      sx={{
        bgcolor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
        fontWeight: 600,
      }}
    />
  );
}
