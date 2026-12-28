'use client';

import PropTypes from 'prop-types';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';

import { taxLabel } from 'utils/gstRows';

/** Asks before a GST that is not in the list is created. */
export default function NewGstDialog({ taxes, onCancel, onCreate }) {
  return (
    <Dialog open={taxes.length > 0} onClose={onCancel}>
      <DialogTitle>Create new GST {taxes.map((tax) => `"${taxLabel(tax)}"`).join(', ')}?</DialogTitle>
      <DialogContent>
        <Typography>It is not in the GST list yet. Check the spelling and value.</Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="contained" onClick={onCreate}>
          Create
        </Button>
      </DialogActions>
    </Dialog>
  );
}

NewGstDialog.propTypes = {
  taxes: PropTypes.array.isRequired,
  onCancel: PropTypes.func.isRequired,
  onCreate: PropTypes.func.isRequired
};
