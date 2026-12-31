'use client';

import { useState } from 'react';
import PropTypes from 'prop-types';
import { enqueueSnackbar } from 'notistack';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField
} from '@mui/material';
import { createTax, updateTax } from 'api/taxes';
import { RECORD_STATUS } from 'utils/constants';
import { taxesFromRows } from 'utils/gstRows';

const dishText = (count) => (count === 1 ? '1 dish' : `${count} dishes`);

/** Add a GST, or edit one. Mount with a new key for each GST. */
export default function TaxDialog({ tax, onClose, onSaved }) {
  const [name, setName] = useState(tax?.name || '');
  const [rate, setRate] = useState(tax ? String(tax.rate) : '');
  const [status, setStatus] = useState(tax?.record_status ?? RECORD_STATUS.ACTIVE);
  const [dishCount, setDishCount] = useState(tax?.dish_count || 0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const checked = taxesFromRows([{ name, rate }], false);
  const next = checked.taxes?.[0];
  const rateChanged = Boolean(tax && next && next.rate !== Number(tax.rate));
  const changesDishes = rateChanged && dishCount > 0 && status === RECORD_STATUS.ACTIVE;

  const save = async () => {
    if (checked.error) {
      setError(name.trim() || rate.trim() ? checked.error : 'Type a GST name and value');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (tax) {
        await updateTax(tax.id, {
          ...next,
          record_status: status,
          ...(changesDishes ? { confirm_dish_count: dishCount } : {})
        });
      } else {
        await createTax(next);
      }
      enqueueSnackbar(tax ? 'GST saved' : 'GST added', { variant: 'success' });
      onSaved();
    } catch (e) {
      // Dishes were added or removed since the list loaded: show the new number and ask again.
      if (e?.code === 'TAX_IN_USE' && e.dish_count != null) setDishCount(e.dish_count);
      setError(e?.message || 'Could not save GST');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle>{tax ? 'Edit GST' : 'Add GST'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          <TextField size="small" label="Name" placeholder="e.g. CGST" value={name} onChange={(e) => setName(e.target.value)} />
          <TextField size="small" label="Value %" value={rate} onChange={(e) => setRate(e.target.value)} />
          {tax ? (
            <TextField select size="small" label="Status" value={status} onChange={(e) => setStatus(Number(e.target.value))}>
              <MenuItem value={RECORD_STATUS.ACTIVE}>Active</MenuItem>
              <MenuItem value={RECORD_STATUS.INACTIVE}>Inactive</MenuItem>
            </TextField>
          ) : null}
          {changesDishes ? (
            <Alert severity="warning">This changes GST on {dishText(dishCount)}. New orders will use it.</Alert>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={save} disabled={saving}>
          {changesDishes ? `Change ${dishText(dishCount)}` : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

TaxDialog.propTypes = {
  tax: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSaved: PropTypes.func.isRequired
};
