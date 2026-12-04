import { Alert, Snackbar, type AlertColor } from '@mui/material';
import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface NotificationItem {
  id: number;
  message: string;
  severity: AlertColor;
}

export interface NotificationContextValue {
  notify: (message: string, severity?: AlertColor) => void;
  notifySuccess: (message: string) => void;
  notifyError: (message: string) => void;
  notifyWarning: (message: string) => void;
  notifyInfo: (message: string) => void;
}

export const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<NotificationItem | null>(null);

  const notify = useCallback((message: string, severity: AlertColor = 'info') => {
    setCurrent({ id: Date.now(), message, severity });
  }, []);

  const value = useMemo<NotificationContextValue>(
    () => ({
      notify,
      notifySuccess: (message: string) => notify(message, 'success'),
      notifyError: (message: string) => notify(message, 'error'),
      notifyWarning: (message: string) => notify(message, 'warning'),
      notifyInfo: (message: string) => notify(message, 'info'),
    }),
    [notify]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Snackbar
        key={current?.id}
        open={Boolean(current)}
        autoHideDuration={5000}
        onClose={(_event, reason) => {
          if (reason === 'clickaway') return;
          setCurrent(null);
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {current ? (
          <Alert
            severity={current.severity}
            variant="filled"
            onClose={() => setCurrent(null)}
            sx={{ width: '100%', boxShadow: 3 }}
          >
            {current.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </NotificationContext.Provider>
  );
}
