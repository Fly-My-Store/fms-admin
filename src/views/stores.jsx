'use client';

import { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { enqueueSnackbar } from 'notistack';
import { Button, MenuItem, Stack, TextField } from '@mui/material';
import { actions as sellersStores } from 'store/sellersStores/slice';
import StoresTableSection from 'sections/stores/StoresTableSection';
import useUrlFilters from 'hooks/useUrlFilters';
import { useRouter } from 'next/navigation';
import { STORE_STATUS, STORE_TYPE_LABELS } from 'utils/constants';
import { adminOpenBlockedReason, isStoreTurnedOff } from 'utils/storeAvailability';
import { downloadStoresCsv, updateStore } from 'api/sellersStores';

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  ...Object.values(STORE_STATUS).map((s) => ({ value: s, label: s.replace(/_/g, ' ') }))
];

const KYB_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'NONE', label: 'None' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' }
];

const STORE_TYPE_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'general', label: 'General' },
  ...Object.entries(STORE_TYPE_LABELS).map(([value, label]) => ({ value, label }))
];

const FILTER_DEFAULTS = {
  q: '',
  status: '',
  kyb_status: '',
  store_type: '',
  page: 1,
  limit: 20
};

export function StoresView() {
  const dispatch = useDispatch();
  const router = useRouter();
  const state = useSelector((s) => s.sellersStores || {});
  const list = state.stores || {
    rows: [],
    meta: { page: 1, pageSize: 20, total: 0, totalPages: 1 },
    loading: false,
    error: null
  };

  const {
    rows: data = [],
    meta: { total = 0, totalPages = 1 } = {},
    error
  } = list;

  const { draft, setDraft, applied, applySearch, handlePaginationChange, urlKey } = useUrlFilters({
    defaults: FILTER_DEFAULTS
  });
  const [searchQuery, setSearchQuery] = useState(draft.q || '');
  const [togglingId, setTogglingId] = useState(null);
  const [exporting, setExporting] = useState(false);

  const buildParams = (f = applied) => ({
    page: Number(f.page) || 1,
    limit: Number(f.limit) || 20,
    sort: 'updatedAt',
    dir: 'DESC',
    ...(f.q ? { q: f.q } : {}),
    ...(f.status ? { status: f.status } : {}),
    ...(f.kyb_status ? { kyb_status: f.kyb_status } : {}),
    ...(f.store_type ? { store_type: f.store_type } : {})
  });

  useEffect(() => {
    dispatch(sellersStores.storesListRequest({ params: buildParams(applied) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, urlKey, applied.page, applied.limit, applied.q, applied.status, applied.kyb_status, applied.store_type]);

  useEffect(() => {
    setSearchQuery(applied.q || '');
  }, [applied.q]);

  useEffect(() => {
    if (error) {
      enqueueSnackbar(error, { variant: 'error' });
    }
  }, [error]);

  const handleSearch = () => {
    applySearch({
      q: searchQuery.trim(),
      status: draft.status,
      kyb_status: draft.kyb_status,
      store_type: draft.store_type
    });
  };

  const handleDownloadCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await downloadStoresCsv(buildParams(applied));
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.message || e?.message || 'CSV download failed', {
        variant: 'error'
      });
    } finally {
      setExporting(false);
    }
  };

  const topActions = () => (
    <Button variant="outlined" size="small" onClick={handleDownloadCsv} disabled={exporting}>
      {exporting ? 'Downloading…' : 'Download CSV'}
    </Button>
  );

  const handleAddButton = () => {
    router.push('/stores/add');
  };

  const handleEditButton = (row) => {
    router.push(`/stores/edit/${row.id}`);
  };

  const handleViewButton = (row) => {
    router.push(`/stores/${row.id}`);
  };

  const handleToggleOpen = useCallback(
    async (row, is_open) => {
      if (!row?.id || togglingId) return;
      if (is_open) {
        const blocked = adminOpenBlockedReason(row);
        if (blocked) {
          enqueueSnackbar(blocked, { variant: 'error' });
          return;
        }
      }
      const turningOn = is_open && isStoreTurnedOff(row);
      const confirmMsg = turningOn
        ? 'Turn this store on? It will take orders during its weekly hours.'
        : is_open
        ? 'Open this store until the next schedule close (full remaining window)?'
        : 'Close this store until the next schedule open (full remaining window)?';
      if (typeof window !== 'undefined' && !window.confirm(confirmMsg)) return;

      const prev = Boolean(row.accepting_orders ?? row.is_open);
      const prevLabel = row.availability_label;
      setTogglingId(row.id);
      dispatch(sellersStores.storesSetOpenLocal({ id: row.id, is_open }));
      try {
        const res = await updateStore(row.id, { is_open });
        const updated = res?.data?.data ?? res?.data ?? {};
        const accepting = Boolean(updated.accepting_orders ?? updated.is_open);
        dispatch(sellersStores.storesSetOpenLocal({
          id: row.id,
          is_open: accepting,
          availability_label: updated.availability_label,
          accepting_orders: updated.accepting_orders,
          availability_next_at: updated.availability_next_at,
          temp_override: updated.temp_override,
          store_enabled: updated.store_enabled,
        }));
        if (is_open && !accepting && !turningOn) {
          enqueueSnackbar(
            updated.availability_label || 'Store could not be opened',
            { variant: 'error' },
          );
          return;
        }
        enqueueSnackbar(
          updated.availability_label
            || (is_open ? 'Store opened' : 'Store closed'),
          { variant: 'success' },
        );
      } catch (e) {
        dispatch(sellersStores.storesSetOpenLocal({
          id: row.id,
          is_open: prev,
          availability_label: prevLabel,
        }));
        enqueueSnackbar(e?.response?.data?.message || e?.message || 'Failed to update store', {
          variant: 'error'
        });
      } finally {
        setTogglingId(null);
      }
    },
    [dispatch, togglingId]
  );

  const topActionsLeft = () => (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems={{ md: 'center' }} useFlexGap flexWrap="wrap">
      <TextField
        size="small"
        label="Search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        placeholder="Name, slug, code, phone…"
        sx={{ minWidth: 220 }}
      />
      <TextField
        select
        size="small"
        label="Type"
        value={draft.store_type}
        onChange={(e) => setDraft({ store_type: e.target.value })}
        sx={{ minWidth: 140 }}
      >
        {STORE_TYPE_OPTIONS.map((o) => (
          <MenuItem key={o.value || 'all'} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        size="small"
        label="Status"
        value={draft.status}
        onChange={(e) => setDraft({ status: e.target.value })}
        sx={{ minWidth: 140 }}
      >
        {STATUS_OPTIONS.map((o) => (
          <MenuItem key={o.value || 'all'} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        size="small"
        label="KYB"
        value={draft.kyb_status}
        onChange={(e) => setDraft({ kyb_status: e.target.value })}
        sx={{ minWidth: 140 }}
      >
        {KYB_OPTIONS.map((o) => (
          <MenuItem key={o.value || 'all'} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
      <Button variant="outlined" size="small" onClick={handleSearch}>
        Search
      </Button>
    </Stack>
  );

  return (
    <StoresTableSection
      rows={data}
      handleAddButton={handleAddButton}
      handleEditButton={handleEditButton}
      handleViewButton={handleViewButton}
      pageIndex={(Number(applied.page) || 1) - 1}
      pageSize={Number(applied.limit) || 20}
      totalPageCount={totalPages}
      totalCount={total}
      onPaginationChange={handlePaginationChange}
      topActionsLeft={topActionsLeft}
      topActions={topActions}
      onToggleOpen={handleToggleOpen}
      togglingId={togglingId}
    />
  );
}

export default StoresView;
