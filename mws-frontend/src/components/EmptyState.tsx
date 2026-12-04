import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import { Box, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', bgcolor: '#FAFBFD' }}>
      <Stack spacing={1.5} alignItems="center" maxWidth={440} mx="auto">
        {icon ?? <InboxOutlinedIcon sx={{ fontSize: 42, color: 'text.secondary', opacity: 0.7 }} />}
        <Typography variant="h6" color="text.primary">
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
        {action ? <Box sx={{ pt: 1 }}>{action}</Box> : null}
      </Stack>
    </Paper>
  );
}
