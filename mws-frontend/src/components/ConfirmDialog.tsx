import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from '@mui/material';
import { useEffect, useState } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmColor?: 'primary' | 'error' | 'warning' | 'success';
  isSubmitting?: boolean;
  showCommentField?: boolean;
  commentLabel?: string;
  commentPlaceholder?: string;
  commentMaxLength?: number;
  onClose: () => void;
  onConfirm: (comment?: string) => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmColor = 'primary',
  isSubmitting = false,
  showCommentField = false,
  commentLabel = 'Optional Comment',
  commentPlaceholder = 'Add context for the audit log...',
  commentMaxLength = 1000,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (!open) {
      setComment('');
    }
  }, [open]);

  return (
    <Dialog open={open} onClose={isSubmitting ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ fontWeight: 700 }}>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: showCommentField ? 2 : 0 }}>{description}</DialogContentText>
        {showCommentField ? (
          <TextField
            label={commentLabel}
            placeholder={commentPlaceholder}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            fullWidth
            multiline
            minRows={2}
            maxRows={4}
            slotProps={{ htmlInput: { maxLength: commentMaxLength } }}
            disabled={isSubmitting}
          />
        ) : null}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={isSubmitting} color="inherit">
          {cancelLabel}
        </Button>
        <Button
          variant="contained"
          color={confirmColor}
          disabled={isSubmitting}
          onClick={() => onConfirm(comment.trim() ? comment.trim() : undefined)}
        >
          {isSubmitting ? 'Saving...' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
