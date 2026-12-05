'use client';

import { useCallback, useEffect, useState } from 'react';
import { enqueueSnackbar } from 'notistack';
import { Alert, Box, Button, MenuItem, Stack, TextField } from '@mui/material';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import { getQuoteRequestSettings, updateQuoteRequestSettings } from 'api/quoteRequestSettings';

const EMPTY = { timer_rule: 'FIXED', quote_minutes: '15', order_minutes: '15', reminder_minutes: '5' };

const NUMBER_FIELDS = [
  { key: 'quote_minutes', label: 'Minutes for stores to send a cart', min: 1, max: 240 },
  { key: 'order_minutes', label: 'Minutes for the customer to order', min: 1, max: 240 },
  { key: 'reminder_minutes', label: 'Reminder minutes before the end (0 turns it off)', min: 0, max: 60 }
];

const toForm = (data) => ({
  timer_rule: data?.timer_rule ?? EMPTY.timer_rule,
  quote_minutes: String(data?.quote_minutes ?? EMPTY.quote_minutes),
  order_minutes: String(data?.order_minutes ?? EMPTY.order_minutes),
  reminder_minutes: String(data?.reminder_minutes ?? EMPTY.reminder_minutes)
});

export default function QuoteRequestSettingsView() {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getQuoteRequestSettings();
      setForm(toForm(res?.data || res));
    } catch (e) {
      enqueueSnackbar(e?.message || 'Failed to load settings', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const onSave = async () => {
    setSaving(true);
    try {
      const res = await updateQuoteRequestSettings({
        timer_rule: form.timer_rule,
        quote_minutes: Number(form.quote_minutes),
        order_minutes: Number(form.order_minutes),
        reminder_minutes: Number(form.reminder_minutes)
      });
      setForm(toForm(res?.data || res));
      enqueueSnackbar('Quote request timers saved', { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(e?.message || 'Failed to save', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <MainCard title="Quote request timers">
        <Stack spacing={2} maxWidth={480}>
          <Alert severity="info">Changes apply to new requests only. Requests already running keep their timers.</Alert>
          <TextField select label="Order deadline rule" size="small" value={form.timer_rule} onChange={set('timer_rule')} disabled={loading || saving}>
            <MenuItem value="FIXED">Fixed deadline: one shared time after quoting ends</MenuItem>
            <MenuItem value="PER_CART">Per cart: each cart counts from when it is sent</MenuItem>
          </TextField>
          {NUMBER_FIELDS.map((field) => (
            <TextField
              key={field.key}
              label={field.label}
              type="number"
              size="small"
              value={form[field.key]}
              onChange={set(field.key)}
              inputProps={{ min: field.min, max: field.max }}
              disabled={loading || saving}
            />
          ))}
          <Box>
            <Button variant="contained" onClick={onSave} disabled={loading || saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </Box>
        </Stack>
      </MainCard>
    </>
  );
}
