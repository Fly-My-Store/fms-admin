'use client';

import PropTypes from 'prop-types';
import { useRouter } from 'next/navigation';
import {
  Box,
  Checkbox,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography
} from '@mui/material';
import { WarningOutlined } from '@ant-design/icons';
import { formatINR } from 'utils/currency';
import { getProductName, getThumbUrl, ProductThumb, stockLabel } from 'sections/stores/ListingThumb';
import { gstRowsText } from 'utils/gstRows';
import { dietaryLabel, isPackingSuspicious, variantLabel } from 'utils/restaurantListing';

function SourceChip({ editability }) {
  if (editability?.is_bundle) return <Chip size="small" color="secondary" variant="outlined" label="System bundle" />;
  if (editability?.source === 'petpooja') return <Chip size="small" color="info" variant="light" label="Petpooja" />;
  return <Chip size="small" variant="outlined" label="Manual" />;
}

SourceChip.propTypes = { editability: PropTypes.object };

/** Restaurant view of a store's listings: one row per dish variant, opens the dish page. */
export default function RestaurantListingTable({ storeId, items, selected, allSelected, someSelected, onToggleAll, onToggleOne }) {
  const router = useRouter();

  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell padding="checkbox">
              <Checkbox size="small" indeterminate={someSelected} checked={allSelected} onChange={onToggleAll} />
            </TableCell>
            <TableCell>Image</TableCell>
            <TableCell>Dish</TableCell>
            <TableCell>Section</TableCell>
            <TableCell>Variant</TableCell>
            <TableCell>Dietary</TableCell>
            <TableCell align="right">Price</TableCell>
            <TableCell align="right">Packing</TableCell>
            <TableCell>GST</TableCell>
            <TableCell>Stock</TableCell>
            <TableCell>Listing</TableCell>
            <TableCell>Source</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => {
            const name = getProductName(item);
            const pv = item?.product_variant;
            const product = pv?.product;
            const packing = Number(item?.packing_cents ?? pv?.packing_cents ?? 0);
            const suspicious = isPackingSuspicious(item?.price_cents, packing);
            const stock = item?.stock_status;
            const open = () => router.push(`/stores/${storeId}/dishes/${item.id}`);
            return (
              <TableRow key={item.id} hover selected={selected.includes(item.id)} sx={{ cursor: 'pointer' }} onClick={open}>
                <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                  <Checkbox size="small" checked={selected.includes(item.id)} onChange={() => onToggleOne(item.id)} />
                </TableCell>
                <TableCell>
                  <ProductThumb url={getThumbUrl(item)} name={name} />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="primary">
                    {name}
                  </Typography>
                  {item?.hidden_reason ? <Chip size="small" color="error" variant="light" label="Hidden: tax not found in Petpooja" /> : null}
                </TableCell>
                <TableCell>
                  <Typography variant="body2">{product?.menu_section?.name || '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">{variantLabel(pv?.option_signature)}</Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">{dietaryLabel(item?.dietary)}</Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2">{formatINR(item?.price_cents)}</Typography>
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end">
                    {suspicious ? (
                      <Tooltip title="Packing is half the price or more. Check the menu file.">
                        <Box component="span" sx={{ color: 'warning.main', display: 'inline-flex' }}>
                          <WarningOutlined />
                        </Box>
                      </Tooltip>
                    ) : null}
                    <Typography variant="body2" color={suspicious ? 'warning.main' : 'text.primary'}>
                      {formatINR(packing)}
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  <Typography variant="body2">
                    {item?.hidden_reason ? '—' : gstRowsText(item?.taxes)}
                    {item?.taxes?.length ? (item.tax_inclusive ? ' (in price)' : ' (added)') : ''}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    variant="light"
                    color={stock === 'IN_STOCK' || stock === 'PREORDER' ? 'success' : 'default'}
                    label={stockLabel(stock)}
                  />
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    variant="outlined"
                    color={item?.status === 'ACTIVE' ? 'success' : 'default'}
                    label={item?.status || '—'}
                  />
                </TableCell>
                <TableCell>
                  <SourceChip editability={item?.editability} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

RestaurantListingTable.propTypes = {
  storeId: PropTypes.string.isRequired,
  items: PropTypes.array.isRequired,
  selected: PropTypes.array.isRequired,
  allSelected: PropTypes.bool,
  someSelected: PropTypes.bool,
  onToggleAll: PropTypes.func.isRequired,
  onToggleOne: PropTypes.func.isRequired
};
