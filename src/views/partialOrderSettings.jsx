'use client';

import { useCallback, useEffect, useState } from 'react';
import { enqueueSnackbar } from 'notistack';
import { Alert, Autocomplete, Box, Button, Stack, TextField, Typography } from '@mui/material';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import { getPartialOrderSettings, updatePartialOrderSettings } from 'api/partialOrderSettings';

export default function PartialOrderSettingsView() {
  const [percent, setPercent] = useState('70');
  const [categoryIds, setCategoryIds] = useState([]);
  const [options, setOptions] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPartialOrderSettings();
      const data = res?.data || res;
      setPercent(String(data?.min_remaining_percent ?? 70));
      setCategoryIds(data?.category_ids || []);
      setOptions(data?.category_options || []);
      setLoaded(true);
    } catch (e) {
      enqueueSnackbar(e?.message || 'Failed to load settings', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onSave = async () => {
    setSaving(true);
    try {
      const res = await updatePartialOrderSettings({
        min_remaining_percent: Number(percent),
        category_ids: categoryIds,
      });
      const data = res?.data || res;
      setPercent(String(data?.min_remaining_percent ?? percent));
      enqueueSnackbar('Partial order settings saved', { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(e?.message || 'Failed to save', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <MainCard title="Partial orders">
        <Stack spacing={2} maxWidth={480}>
          <Alert severity="info">
            When a seller removes unavailable items from a packing order, at least this percentage
            of the ordered quantity must still ship. Otherwise the order must be fully cancelled.
          </Alert>
          <Autocomplete
            multiple
            disableCloseOnSelect
            options={options}
            value={options.filter((option) => categoryIds.includes(option.id))}
            onChange={(_, value) => setCategoryIds(value.map((option) => option.id))}
            getOptionLabel={(option) => option.label}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            disabled={loading || saving}
            renderInput={(params) => (
              <TextField {...params} label="Categories" size="small" helperText="Subcategories are included" />
            )}
          />
          <Alert severity="warning">
            Carts with an item from these categories can only be paid on delivery. Online payment is
            turned off for them.
          </Alert>
          <TextField
            label="Minimum remaining %"
            type="number"
            size="small"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            inputProps={{ min: 1, max: 100 }}
            disabled={loading || saving}
            helperText="Example: 70 means an order of 10 units must still ship at least 7"
          />
          <Box>
            <Button variant="contained" onClick={onSave} disabled={!loaded || loading || saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </Box>
          <Typography variant="body2" color="text.secondary">
            Applies to the selected categories, for items that are out of stock, damaged or wrongly
            priced, while the order is packing. Restaurant categories cannot be selected.
          </Typography>
        </Stack>
      </MainCard>
    </>
  );
}
