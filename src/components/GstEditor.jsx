'use client';

import PropTypes from 'prop-types';
import Autocomplete from '@mui/material/Autocomplete';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { emptyGstRow, suggestTaxes, taxLabel } from 'utils/gstRows';

/** GST of a dish: rows of name and value, or "No GST". */
export default function GstEditor({ rows, noGst, knownTaxes, disabled = false, onChangeRows, onChangeNoGst }) {
  const updateRow = (key, patch) => onChangeRows(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Typography variant="subtitle2">GST</Typography>
        <FormControlLabel
          control={<Switch size="small" checked={noGst} disabled={disabled} onChange={(e) => onChangeNoGst(e.target.checked)} />}
          label="No GST"
        />
      </Stack>
      {noGst ? (
        <Typography variant="caption" color="text.secondary">
          The customer pays no GST on this dish.
        </Typography>
      ) : (
        <>
          {rows.map((row) => {
            const others = rows.filter((other) => other.key !== row.key);
            return (
              <Stack key={row.key} direction="row" spacing={1} alignItems="center">
                <Autocomplete
                  freeSolo
                  size="small"
                  disabled={disabled}
                  options={suggestTaxes(row.name, others, knownTaxes)}
                  filterOptions={(options) => options}
                  getOptionLabel={(option) => (typeof option === 'string' ? option : option.name)}
                  getOptionKey={(option) => (typeof option === 'string' ? option : option.id)}
                  renderOption={(props, option) => {
                    const { key, ...optionProps } = props;
                    return (
                      <li key={key} {...optionProps}>
                        {taxLabel(option)}
                      </li>
                    );
                  }}
                  inputValue={row.name}
                  value={null}
                  onInputChange={(_e, value, reason) => {
                    if (reason === 'input' || reason === 'clear') updateRow(row.key, { name: value });
                  }}
                  onChange={(_e, option) => {
                    if (option && typeof option !== 'string') updateRow(row.key, { name: option.name, rate: String(option.rate) });
                  }}
                  renderInput={(params) => <TextField {...params} label="GST name" placeholder="e.g. CGST" />}
                  sx={{ width: 220 }}
                />
                <TextField
                  size="small"
                  label="Value %"
                  value={row.rate}
                  disabled={disabled}
                  onChange={(e) => updateRow(row.key, { rate: e.target.value })}
                  sx={{ width: 110 }}
                />
                <Button size="small" color="error" disabled={disabled} onClick={() => onChangeRows(others)}>
                  Remove
                </Button>
              </Stack>
            );
          })}
          {disabled ? null : (
            <Button size="small" variant="outlined" onClick={() => onChangeRows([...rows, emptyGstRow()])} sx={{ alignSelf: 'flex-start' }}>
              + Add GST
            </Button>
          )}
        </>
      )}
    </Stack>
  );
}

GstEditor.propTypes = {
  rows: PropTypes.array.isRequired,
  noGst: PropTypes.bool.isRequired,
  knownTaxes: PropTypes.array.isRequired,
  disabled: PropTypes.bool,
  onChangeRows: PropTypes.func.isRequired,
  onChangeNoGst: PropTypes.func.isRequired
};
