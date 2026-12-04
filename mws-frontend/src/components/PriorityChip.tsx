import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import DragHandleIcon from '@mui/icons-material/DragHandle';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { Chip, type ChipProps } from '@mui/material';
import type { ReactElement } from 'react';
import type { TicketPriority } from '@/types/api';
import { PRIORITY_LABELS } from '@/utils/formatters';

interface PriorityChipProps {
  priority: TicketPriority;
  size?: ChipProps['size'];
}

const PRIORITY_STYLES: Record<
  TicketPriority,
  { bg: string; color: string; border: string; icon: ReactElement }
> = {
  LOW: {
    bg: '#F1F5F9',
    color: '#475569',
    border: '#CBD5E1',
    icon: <ArrowDownwardIcon sx={{ fontSize: '15px !important' }} />,
  },
  MEDIUM: {
    bg: '#EFF6FF',
    color: '#1D4ED8',
    border: '#BFDBFE',
    icon: <DragHandleIcon sx={{ fontSize: '15px !important' }} />,
  },
  HIGH: {
    bg: '#FFF7ED',
    color: '#C2410C',
    border: '#FED7AA',
    icon: <PriorityHighIcon sx={{ fontSize: '15px !important' }} />,
  },
  URGENT: {
    bg: '#FEF2F2',
    color: '#B91C1C',
    border: '#FECACA',
    icon: <WarningAmberIcon sx={{ fontSize: '15px !important' }} />,
  },
};

export function PriorityChip({ priority, size = 'small' }: PriorityChipProps) {
  const style = PRIORITY_STYLES[priority];
  return (
    <Chip
      size={size}
      icon={style.icon}
      label={PRIORITY_LABELS[priority]}
      sx={{
        bgcolor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
        fontWeight: 600,
        '& .MuiChip-icon': {
          color: style.color,
        },
      }}
    />
  );
}
