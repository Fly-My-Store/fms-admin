'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useParams, useRouter } from 'next/navigation';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Stack,
  Typography
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { DownOutlined } from '@ant-design/icons';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import { getStoreVariant } from 'api/listingsInventory';
import DishGstCard from 'sections/stores/DishGstCard';
import { useCan } from 'hooks/useCan';
import { formatINR } from 'utils/currency';
import { gstRowsText, priceWithGst } from 'utils/gstRows';
import { dietaryLabel, isPackingSuspicious, variantLabel } from 'utils/restaurantListing';

const safe = (v) => (v === null || v === undefined || v === '' ? '—' : String(v));

function Field({ label, value, mono = false, color }) {
  return (
    <Stack spacing={0.5}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="body2"
        color={color}
        sx={{ fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : undefined, wordBreak: 'break-word' }}
      >
        {safe(value)}
      </Typography>
    </Stack>
  );
}

Field.propTypes = { label: PropTypes.string, value: PropTypes.any, mono: PropTypes.bool, color: PropTypes.string };

function Section({ title, children }) {
  return (
    <MainCard title={title}>
      <Grid container spacing={2}>
        {children}
      </Grid>
    </MainCard>
  );
}

Section.propTypes = { title: PropTypes.string, children: PropTypes.node };

function Cell({ children }) {
  return <Grid size={{ xs: 12, sm: 6, md: 4 }}>{children}</Grid>;
}

Cell.propTypes = { children: PropTypes.node };

function formatDateTime(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function StoreDishDetail() {
  const { id: storeId, dishId } = useParams();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const { canModify } = useCan();

  useEffect(() => {
    if (!dishId) return;
    let cancelled = false;
    setLoading(true);
    getStoreVariant(dishId)
      .then((res) => {
        if (!cancelled) setData(res?.data || null);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message || 'Could not load dish');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dishId]);

  const reload = useCallback(async () => {
    try {
      const res = await getStoreVariant(dishId);
      setData(res?.data || null);
      setVersion((n) => n + 1);
    } catch (e) {
      setError(e?.message || 'Could not load dish');
    }
  }, [dishId]);

  const pv = data?.product_variant;
  const product = pv?.product;
  const store = data?.store;
  const editability = data?.editability;
  const isPetpooja = editability?.source === 'petpooja';
  const packing = Number(data?.packing_cents ?? pv?.packing_cents ?? 0);
  const suspicious = isPackingSuspicious(data?.price_cents, packing);
  const image = (product?.images || [])[0];
  const taxes = data?.taxes || [];
  const gstAdded = data?.tax_inclusive === false && taxes.length > 0;
  const priceForCustomer = gstAdded ? Math.round((priceWithGst(Number(data.price_cents) / 100, taxes) || 0) * 100) : Number(data?.price_cents || 0);

  const breadcrumb = useMemo(
    () => ({
      heading: product?.name || 'dish',
      links: [
        { title: 'home', to: '/dashboard' },
        { title: 'stores', to: '/stores' },
        { title: store?.name || 'store', to: `/stores/${storeId}?tab=variants`, i18n: false },
        { title: product?.name || 'dish', i18n: false }
      ]
    }),
    [product?.name, store?.name, storeId]
  );

  if (loading) {
    return (
      <Stack alignItems="center" py={6}>
        <CircularProgress />
      </Stack>
    );
  }
  if (error || !data) return <Alert severity="error">{error || 'Dish not found'}</Alert>;

  return (
    <>
      <Breadcrumbs custom heading={breadcrumb.heading} links={breadcrumb.links} />
      <Stack spacing={2}>
        {isPetpooja ? (
          <Alert severity="info">
            This dish is managed by Petpooja. Price, packing, GST, name, section and stock come from Petpooja and can only be changed there.
          </Alert>
        ) : null}
        {data?.hidden_reason ? (
          <Alert severity="error">
            Hidden: tax not found in Petpooja. Check this dish&apos;s tax in Petpooja and push the menu again.
          </Alert>
        ) : null}
        {editability?.is_bundle ? (
          <Alert severity="warning">This is a system bundle used for list orders. Sellers cannot edit it.</Alert>
        ) : null}
        {suspicious ? (
          <Alert severity="warning">
            Packing ({formatINR(packing)}) is half the price or more. Check the menu file: the price may have been copied into the packing
            column.
          </Alert>
        ) : null}

        <MainCard>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems={{ sm: 'center' }}>
            {image?.url ? (
              <Box
                component="img"
                src={image.thumb_url || image.url}
                alt={product?.name || ''}
                sx={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}
              />
            ) : null}
            <Stack spacing={1} flex={1}>
              <Typography variant="h4">{product?.name || '—'}</Typography>
              <Typography variant="body2" color="text.secondary">
                {variantLabel(pv?.option_signature)} · {product?.menu_section?.name || 'No section'} · {store?.name || ''}
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip
                  size="small"
                  color={isPetpooja ? 'info' : 'default'}
                  variant="light"
                  label={isPetpooja ? 'Petpooja' : 'Manual menu'}
                />
                <Chip size="small" variant="outlined" label={dietaryLabel(data?.dietary)} />
                <Chip
                  size="small"
                  variant="light"
                  color={data?.stock_status === 'OUT_OF_STOCK' ? 'default' : 'success'}
                  label={data?.stock_status === 'OUT_OF_STOCK' ? 'Out of stock' : 'In stock'}
                />
                <Chip
                  size="small"
                  variant="outlined"
                  color={data?.status === 'ACTIVE' ? 'success' : 'default'}
                  label={safe(data?.status)}
                />
              </Stack>
            </Stack>
            <Stack direction={{ xs: 'row', sm: 'column' }} spacing={1}>
              {product?.id ? (
                <Button size="small" variant="outlined" onClick={() => router.push(`/products/${product.id}`)}>
                  Catalog product
                </Button>
              ) : null}
              {pv?.id ? (
                <Button size="small" variant="outlined" onClick={() => router.push(`/product-variants/${pv.id}`)}>
                  Catalog variant
                </Button>
              ) : null}
            </Stack>
          </Stack>
        </MainCard>

        <Section title="Pricing">
          <Cell>
            <Field label="Price" value={formatINR(data?.price_cents)} />
          </Cell>
          <Cell>
            <Field label="Packing (per unit)" value={formatINR(packing)} color={suspicious ? 'warning.main' : undefined} />
          </Cell>
          <Cell>
            <Field label="Customer pays per unit" value={formatINR(priceForCustomer + packing)} />
          </Cell>
          <Cell>
            <Field label="MRP" value={data?.mrp_cents != null ? formatINR(data.mrp_cents) : null} />
          </Cell>
          <Cell>
            <Field label="GST" value={data?.hidden_reason ? null : gstRowsText(taxes)} />
          </Cell>
          <Cell>
            <Field label="Price includes GST" value={taxes.length ? (gstAdded ? 'No, added at checkout' : 'Yes') : null} />
          </Cell>
        </Section>

        {!editability?.locked && !editability?.is_bundle && canModify('store') ? (
          <DishGstCard key={version} dish={data} onSaved={reload} />
        ) : null}

        <Section title="Menu">
          <Cell>
            <Field label="Section" value={product?.menu_section?.name} />
          </Cell>
          <Cell>
            <Field label="Variant" value={variantLabel(pv?.option_signature)} />
          </Cell>
          <Cell>
            <Field label="Dietary" value={dietaryLabel(data?.dietary)} />
          </Cell>
          <Grid size={12}>
            <Field label="Description" value={product?.description} />
          </Grid>
        </Section>

        <Section title="Stock">
          <Cell>
            <Field label="Stock" value={data?.stock_status} />
          </Cell>
          <Cell>
            <Field label="Back in stock at" value={formatDateTime(data?.stock_auto_on_at)} />
          </Cell>
          <Cell>
            <Field label="Max per order" value={data?.max_order_qty ?? data?.max_per_order} />
          </Cell>
          <Cell>
            <Field label="Stock controlled by" value={isPetpooja ? 'Petpooja' : 'Seller'} />
          </Cell>
        </Section>

        {isPetpooja ? (
          <MainCard title="Petpooja">
            <Grid container spacing={2}>
              <Cell>
                <Field label="Restaurant ID" value={store?.petpooja_rest_id} mono />
              </Cell>
              <Cell>
                <Field label="Item ID" value={product?.petpooja_item_id} mono />
              </Cell>
              <Cell>
                <Field label="Variation ID" value={pv?.petpooja_variation_id} mono />
              </Cell>
              <Cell>
                <Field label="Category ID" value={product?.menu_section?.petpooja_category_id} mono />
              </Cell>
            </Grid>
            {pv?.integration_meta || product?.integration_meta ? (
              <Accordion disableGutters sx={{ mt: 2 }}>
                <AccordionSummary expandIcon={<DownOutlined />}>
                  <Typography variant="body2">Raw data from Petpooja</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Box
                    component="pre"
                    sx={{ m: 0, fontSize: 12, overflow: 'auto', maxHeight: 360, bgcolor: 'grey.50', p: 1.5, borderRadius: 1 }}
                  >
                    {JSON.stringify({ dish: product?.integration_meta || null, variant: pv?.integration_meta || null }, null, 2)}
                  </Box>
                </AccordionDetails>
              </Accordion>
            ) : null}
          </MainCard>
        ) : null}

        <MainCard title="IDs">
          <Grid container spacing={2}>
            <Cell>
              <Field label="Listing ID" value={data?.id} mono />
            </Cell>
            <Cell>
              <Field label="Catalog variant ID" value={pv?.id} mono />
            </Cell>
            <Cell>
              <Field label="SKU" value={pv?.sku} mono />
            </Cell>
          </Grid>
        </MainCard>
      </Stack>
    </>
  );
}
