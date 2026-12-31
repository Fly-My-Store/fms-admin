'use client';

import PropTypes from 'prop-types';
import { Alert, Chip, Stack, Typography } from '@mui/material';
import MainCard from 'components/MainCard';
import { describePackingRule, describeServiceCharge } from 'utils/restaurantListing';

function Row({ label, value }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" textAlign="right">
        {value}
      </Typography>
    </Stack>
  );
}

Row.propTypes = { label: PropTypes.string, value: PropTypes.node };

/** Read-only view of the charges a restaurant adds at checkout. */
export default function StoreRestaurantSettingsCard({ store }) {
  const isPetpooja = String(store?.menu_source || '') === 'petpooja';
  const syncedAt = store?.integration_meta?.synced_at;
  const synced = syncedAt ? new Date(syncedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : null;

  return (
    <MainCard
      title="Restaurant settings"
      secondary={
        <Chip size="small" variant="light" color={isPetpooja ? 'info' : 'default'} label={isPetpooja ? 'Petpooja' : 'Manual menu'} />
      }
    >
      <Stack spacing={1.25}>
        {isPetpooja ? <Row label="Petpooja restaurant ID" value={store?.petpooja_rest_id || '—'} /> : null}
        <Row label="Food GST paid by" value={store?.gst_liability === 'platform' ? 'Platform' : 'Restaurant'} />
        {store?.gst_liability === 'platform' ? null : <Row label="TCS" value={`${Number(store?.tcs_percent || 0)}%`} />}
        <Row label="Service charge" value={describeServiceCharge(store)} />
        <Row label="Packing" value={describePackingRule(store)} />
        {isPetpooja ? (
          <Alert severity="info" sx={{ mt: 1 }}>
            Synced from Petpooja{synced ? ` · last sync ${synced}` : ''}. Change these in Petpooja.
          </Alert>
        ) : null}
      </Stack>
    </MainCard>
  );
}

StoreRestaurantSettingsCard.propTypes = { store: PropTypes.object };
