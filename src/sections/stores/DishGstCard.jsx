'use client';

import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { enqueueSnackbar } from 'notistack';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import { updateStoreVariant } from 'api/listingsInventory';
import { listKnownTaxes } from 'api/taxes';
import GstEditor from 'components/GstEditor';
import MainCard from 'components/MainCard';
import NewGstDialog from 'components/NewGstDialog';
import { formatINR } from 'utils/currency';
import { emptyGstRow, isNewTax, needsGstChoice, priceWithGst, rowsFromTaxes, taxesFromRows } from 'utils/gstRows';

function startPrice(dish) {
  const cents = dish.price_without_gst_cents ?? dish.price_cents;
  return cents != null ? String(Number(cents) / 100) : '';
}

/** Price and GST of a manual dish. Mount with a new key after each save. */
export default function DishGstCard({ dish, onSaved }) {
  const savedTaxes = dish.taxes || [];
  const gstPercent = dish.product_variant?.gst_percent ?? dish.product_variant?.product?.gst_percent;
  const [rows, setRows] = useState(() => (savedTaxes.length ? rowsFromTaxes(savedTaxes) : [emptyGstRow()]));
  const [noGst, setNoGst] = useState(!savedTaxes.length && !needsGstChoice({ taxes: savedTaxes, gst_percent: gstPercent }));
  const [price, setPrice] = useState(startPrice(dish));
  const [knownTaxes, setKnownTaxes] = useState([]);
  const [newTaxes, setNewTaxes] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listKnownTaxes()
      .then((res) => setKnownTaxes(res?.data || []))
      // Without the list every GST looks new, so the admin is asked before saving.
      .catch(() => {});
  }, []);

  const customerPays = priceWithGst(price, noGst ? [] : rows);

  const save = async (createConfirmed = false) => {
    const { taxes, error: gstError } = taxesFromRows(rows, noGst);
    if (gstError || customerPays == null) {
      setError(gstError || 'Price must be more than 0');
      return;
    }
    setError('');
    const missing = taxes.filter((tax) => isNewTax(tax, knownTaxes));
    if (missing.length && !createConfirmed) {
      setNewTaxes(missing);
      return;
    }
    setNewTaxes([]);
    setSaving(true);
    try {
      const priceChanged = price !== startPrice(dish);
      await updateStoreVariant(dish.id, {
        taxes,
        ...(priceChanged ? { price_cents: Math.round(Number(price) * 100), tax_inclusive: false } : {})
      });
      enqueueSnackbar('Dish saved', { variant: 'success' });
      onSaved();
    } catch (e) {
      setError(e?.message || 'Could not save the dish');
    } finally {
      setSaving(false);
    }
  };

  return (
    <MainCard title="Price and GST">
      <Stack spacing={2}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Stack direction="row" spacing={2} alignItems="center">
          <TextField size="small" label="Price without GST (₹)" value={price} disabled={saving} onChange={(e) => setPrice(e.target.value)} />
          {customerPays != null ? (
            <Typography variant="body2" color="text.secondary">
              {customerPays > Number(price)
                ? `${formatINR(Math.round(Number(price) * 100))} + GST = ${formatINR(Math.round(customerPays * 100))}`
                : `Customer pays ${formatINR(Math.round(customerPays * 100))}`}
            </Typography>
          ) : null}
        </Stack>
        <GstEditor
          rows={rows}
          noGst={noGst}
          knownTaxes={knownTaxes}
          disabled={saving}
          onChangeRows={setRows}
          onChangeNoGst={setNoGst}
        />
        <Typography variant="caption" color="text.secondary">
          GST applies to every size of this dish. The price is for this size only.
        </Typography>
        <Button variant="contained" size="small" disabled={saving} onClick={() => save()} sx={{ alignSelf: 'flex-start' }}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </Stack>
      <NewGstDialog taxes={newTaxes} onCancel={() => setNewTaxes([])} onCreate={() => save(true)} />
    </MainCard>
  );
}

DishGstCard.propTypes = {
  dish: PropTypes.object.isRequired,
  onSaved: PropTypes.func.isRequired
};
