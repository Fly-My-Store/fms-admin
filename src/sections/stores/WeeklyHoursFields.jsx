'use client';

import PropTypes from 'prop-types';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { WEEKDAY_OPTIONS } from 'utils/storeHours';

export default function WeeklyHoursFields({ weekly, selectedDay, errors, disabled, onSelectDay, onChangeDay, onApplyToAll }) {
  const entry = weekly?.[selectedDay];
  const day = WEEKDAY_OPTIONS.find((item) => item.key === selectedDay) || WEEKDAY_OPTIONS[0];

  const patch = (key, value) => {
    onChangeDay(selectedDay, { ...(entry || { open: '10:00', close: '21:00', break_start: '', break_end: '' }), [key]: value });
  };

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {WEEKDAY_OPTIONS.map((item) => (
          <Button key={item.key} size="small" variant={item.key === selectedDay ? 'contained' : 'outlined'} onClick={() => onSelectDay(item.key)}>
            {item.label}
          </Button>
        ))}
      </Stack>
      {errors?.days ? <Typography variant="body2" color="error">{errors.days}</Typography> : null}
      <FormControlLabel
        control={(
          <Switch
            checked={Boolean(entry)}
            disabled={disabled}
            onChange={(e) => onChangeDay(selectedDay, e.target.checked ? 'enable' : null)}
          />
        )}
        label={entry ? `${day.label} open` : `${day.label} closed`}
      />
      {entry ? (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField label="Open" type="time" value={entry.open || ''} disabled={disabled} error={!!errors?.[`${selectedDay}.open`]} helperText={errors?.[`${selectedDay}.open`] || ''} onChange={(e) => patch('open', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField label="Close" type="time" value={entry.close || ''} disabled={disabled} error={!!errors?.[`${selectedDay}.close`]} helperText={errors?.[`${selectedDay}.close`] || ''} onChange={(e) => patch('close', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField label="Break start" type="time" value={entry.break_start || ''} disabled={disabled} onChange={(e) => patch('break_start', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField label="Break end" type="time" value={entry.break_end || ''} disabled={disabled} error={!!errors?.[`${selectedDay}.break_end`]} helperText={errors?.[`${selectedDay}.break_end`] || ''} onChange={(e) => patch('break_end', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
        </Stack>
      ) : null}
      {onApplyToAll && entry ? (
        <Button size="small" disabled={disabled} onClick={() => onApplyToAll(selectedDay)} sx={{ alignSelf: 'flex-start' }}>
          Use these hours every day
        </Button>
      ) : null}
    </Stack>
  );
}

WeeklyHoursFields.propTypes = {
  weekly: PropTypes.object,
  selectedDay: PropTypes.string,
  errors: PropTypes.object,
  disabled: PropTypes.bool,
  onSelectDay: PropTypes.func.isRequired,
  onChangeDay: PropTypes.func.isRequired,
  onApplyToAll: PropTypes.func
};
