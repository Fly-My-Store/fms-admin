'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import MainCard from 'components/MainCard';
import { TablePagination } from 'components/third-party/react-table';
import { listTaxes } from 'api/taxes';
import { useCan } from 'hooks/useCan';
import useUrlFilters from 'hooks/useUrlFilters';
import TaxDialog from 'sections/taxes/TaxDialog';
import { RECORD_STATUS } from 'utils/constants';

const FILTER_DEFAULTS = { q: '', record_status: '', source: '', page: 1, limit: 20 };

export default function TaxesView() {
  const { canCreate, canModify } = useCan();
  const { draft, setDraft, applied, applySearch, handlePaginationChange } = useUrlFilters({ defaults: FILTER_DEFAULTS });
  const { q, record_status, source, page, limit } = applied;
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listTaxes({
        page,
        limit,
        ...(q ? { q } : {}),
        ...(record_status ? { record_status } : {}),
        ...(source ? { source } : {})
      });
      setRows(res?.data || []);
      setMeta(res?.meta || {});
    } catch (e) {
      setError(e?.message || 'Could not load the GST list');
    } finally {
      setLoading(false);
    }
  }, [limit, page, q, record_status, source]);

  useEffect(() => {
    load();
  }, [load]);

  const pagination = { pageIndex: Number(page) - 1, pageSize: Number(limit) };

  return (
    <MainCard showTitle={false}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mb: 2 }}>
        <TextField
          size="small"
          label="Search"
          placeholder="GST name"
          value={draft.q}
          onChange={(e) => setDraft({ q: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && applySearch({ q: draft.q.trim() })}
        />
        <TextField
          select
          size="small"
          label="Status"
          value={draft.record_status}
          onChange={(e) => setDraft({ record_status: e.target.value })}
          sx={{ minWidth: 120 }}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value={String(RECORD_STATUS.ACTIVE)}>Active</MenuItem>
          <MenuItem value={String(RECORD_STATUS.INACTIVE)}>Inactive</MenuItem>
        </TextField>
        <TextField
          select
          size="small"
          label="Source"
          value={draft.source}
          onChange={(e) => setDraft({ source: e.target.value })}
          sx={{ minWidth: 140 }}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="common">FlyMyStore</MenuItem>
          <MenuItem value="petpooja">Petpooja</MenuItem>
        </TextField>
        <Button variant="outlined" size="small" onClick={() => applySearch({ q: draft.q.trim() })}>
          Search
        </Button>
        {canCreate('tax') ? (
          <Button variant="contained" size="small" onClick={() => setEditing({ key: 'new' })} sx={{ ml: { md: 'auto !important' } }}>
            Add GST
          </Button>
        ) : null}
      </Stack>

      {error ? <Alert severity="error">{error}</Alert> : null}
      {!error && !loading && !rows.length ? <Alert severity="info">No GST found.</Alert> : null}
      {rows.length ? (
        <>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell align="right">Value</TableCell>
                  <TableCell>Source</TableCell>
                  <TableCell align="right">Dishes</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((tax) => {
                  const petpooja = tax.source === 'petpooja';
                  const active = tax.record_status === RECORD_STATUS.ACTIVE;
                  return (
                    <TableRow key={tax.id} hover>
                      <TableCell>{tax.name}</TableCell>
                      <TableCell align="right">{Number(tax.rate)}%</TableCell>
                      <TableCell>
                        <Typography variant="body2">{petpooja ? `Petpooja · ${tax.store_name || 'store'}` : 'FlyMyStore'}</Typography>
                      </TableCell>
                      <TableCell align="right">{tax.dish_count}</TableCell>
                      <TableCell>
                        <Chip size="small" variant="light" color={active ? 'success' : 'default'} label={active ? 'Active' : 'Inactive'} />
                      </TableCell>
                      <TableCell align="right">
                        {petpooja || !canModify('tax') ? null : (
                          <Button size="small" onClick={() => setEditing({ key: tax.id, tax })}>
                            Edit
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ pt: 2 }}>
            <TablePagination
              getPageCount={() => Math.max(1, meta.totalPages || 1)}
              getState={() => ({ pagination })}
              setPageIndex={(pageIndex) => handlePaginationChange({ ...pagination, pageIndex: Number(pageIndex) })}
              setPageSize={(pageSize) => {
                if (Number(pageSize) !== pagination.pageSize) handlePaginationChange({ pageIndex: 0, pageSize: Number(pageSize) });
              }}
              initialPageSize={pagination.pageSize}
              totalCount={meta.total || rows.length}
            />
          </Box>
        </>
      ) : null}

      {editing ? (
        <TaxDialog
          key={editing.key}
          tax={editing.tax}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      ) : null}
    </MainCard>
  );
}
