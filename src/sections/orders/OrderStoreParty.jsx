'use client';

import { Chip, Stack, Tooltip, Typography } from '@mui/material';
import MainCard from 'components/MainCard';
import EntityLink from 'components/EntityLink';
import { getOrderStoreHref } from 'utils/orderLinks';

const RELAY_META = {
  accepted: { color: 'success', label: 'Sent to Petpooja' },
  rejected: { color: 'error', label: 'Petpooja rejected' },
  unknown: { color: 'warning', label: 'Petpooja: no clear answer' }
};

/** Whether this order reached the restaurant's Petpooja POS (order.integration_relay). */
function PetpoojaRelayChip({ relay }) {
  if (!relay || relay.provider !== 'petpooja') return null;
  const meta = RELAY_META[relay.state] || { color: relay.ok ? 'success' : 'warning', label: `Petpooja: ${relay.state || 'pending'}` };
  const detail = [relay.orderID ? `Petpooja order ${relay.orderID}` : null, relay.message].filter(Boolean).join(' · ');
  const chip = <Chip size="small" variant="light" color={meta.color} label={meta.label} sx={{ alignSelf: 'flex-start' }} />;
  return detail ? <Tooltip title={detail}>{chip}</Tooltip> : chip;
}

export default function OrderStoreParty({ order }) {
  const store = order?.store;
  const phone = store?.phone || store?.support_phone;

  return (
    <MainCard title="Store · Seller">
      <Stack spacing={1}>
        <EntityLink href={getOrderStoreHref(order)}>{store?.name || 'Store'}</EntityLink>
        <PetpoojaRelayChip relay={order?.integration_relay} />
        <Typography variant="body2" color="text.secondary">
          {store?.address_text || '—'}
        </Typography>
        {phone ? (
          <Typography variant="body2" color="text.secondary">
            {phone}
          </Typography>
        ) : null}
        {store?.id ? (
          <Typography variant="caption" color="text.secondary">
            Store ID: {store.id}
          </Typography>
        ) : null}
      </Stack>
    </MainCard>
  );
}
