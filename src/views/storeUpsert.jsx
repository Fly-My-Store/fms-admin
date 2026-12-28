'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { enqueueSnackbar } from 'notistack';
import { actions as sellersStores } from 'store/sellersStores/slice';
import { useParams, useRouter } from 'next/navigation';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import FormErrorsSummary from 'components/FormErrorsSummary';

import { createStore, updateStore } from 'api/sellersStores';
import { uploadSingle } from 'api/upload';
import { buildErrorSummaryMessage, normalizeValidationErrors } from 'utils/formErrors';
import PharmacyLicenseReviewPanel from 'sections/seller-documents/PharmacyLicenseReviewPanel';
import SellerKycDocumentsPanel from 'sections/seller-documents/SellerKycDocumentsPanel';
import StoreLocationPicker from 'sections/stores/StoreLocationPicker';

// MUI
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
  LinearProgress
} from '@mui/material';
import Grid from '@mui/material/Grid2';

// -------------------- Constants --------------------
const RECORD_STATUS_LIST = [
  { value: 1, label: 'ACTIVE' },
  { value: 2, label: 'INACTIVE' },
  { value: 3, label: 'ARCHIVED' }
];

const STORE_STATUS = ['ACTIVE', 'INACTIVE'];
const KYB_STATUS = ['NONE', 'PENDING', 'APPROVED', 'REJECTED'];
const KYC_STATUSES = ['PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'RESUBMIT'];

// -------------------- Helpers --------------------
function toNumOrNull(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function pick(obj, keys) {
  const out = {};
  keys.forEach((k) => {
    if (obj[k] !== undefined) out[k] = obj[k];
  });
  return out;
}

// Format time value for Safari compatibility (HH:mm format)
function formatTimeValue(value) {
  if (!value) return '';
  const str = String(value);
  // If already in HH:mm format, return as is
  if (TIME_RE.test(str)) return str.slice(0, 5);
  // If it's a time string like "09:00:00", extract HH:mm
  const match = str.match(/^(\d{2}):(\d{2})/);
  if (match) return `${match[1]}:${match[2]}`;
  return '';
}

// Remove empty/null/undefined values from object (recursively for nested objects)
function removeEmptyFields(obj) {
  if (obj === null || obj === undefined) return undefined;

  if (Array.isArray(obj)) {
    const filtered = obj.map(item => removeEmptyFields(item)).filter(item => item !== undefined);
    return filtered.length > 0 ? filtered : undefined;
  }

  if (typeof obj === 'object') {
    const cleaned = {};
    Object.keys(obj).forEach(key => {
      const value = removeEmptyFields(obj[key]);
      // Keep the field if it has a meaningful value
      // Allow 0, false, and empty arrays/objects that have been cleaned
      if (value !== undefined && value !== null && value !== '') {
        cleaned[key] = value;
      }
    });
    // Return undefined if object is empty, otherwise return cleaned object
    const keys = Object.keys(cleaned);
    return keys.length > 0 ? cleaned : undefined;
  }

  // For primitive values, return undefined if empty string or null
  if (obj === '' || obj === null) return undefined;
  // Keep 0, false, and other falsy but valid values
  return obj;
}

// -------------------- Regex validation constants --------------------
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s]{7,20}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i;

// -------------------- Empty form --------------------
const EMPTY = {
  // Store
  id: '',
  name: '',
  slug: '',
  phone: '',
  email: '',
  address_text: '',
  lat: '',
  lng: '',
  open_time: '', // HH:mm
  close_time: '', // HH:mm
  is_open: 'true', // keep as string for select binding, coerce on submit
  delivery_radius_m: 5000,
  code: '',
  fssai_number: '',
  store_type: '',
  petpooja_rest_id: '',
  menu_source: 'manual',
  gst_liability: 'restaurant',
  tcs_percent: 0,
  service_charge_type: '',
  service_charge_value: '',
  packing_applicable_on: 'NONE',
  packing_charge_type: 'FIXED',
  packing_charge_value: '',
  packing_calculate_tax: false,
  packing_tax_percent: '',
  logo_url: '',
  logo_thumb_url: '',
  support_email: '',
  support_phone: '',
  status: 'ACTIVE',
  kyb_status: 'NONE',
  kyb_reason: '',
  record_status: 1,

  // Seller (business) nested
  seller: {
    id: '', // optional when editing existing seller
    legal_name: '',
    display_name: '',
    gstin: '',
    pan: '',
    cin: '',
    kyb_status: 'PENDING',
    kyb_reason: '',
    kyc_status: 'PENDING',
    kyc_reason: '',
    support_email: '',
    support_phone: '',
    cod_enabled: false,
    can_sell_screen_guard: false,
    is_pharmacy: false
  },

  // Seller owner user nested
  user: {
    id: '', // optional when editing existing owner
    name: '',
    email: '',
    phone: ''
  }
};

export default function StoreUpsert() {
  const { id } = useParams();
  const router = useRouter();
  const dispatch = useDispatch();

  // detail from store
  const { storeDetail } = useSelector((s) => s.sellersStores || {});
  const detail = storeDetail || { data: null, loading: false, error: null };
  const data = detail.data;
  const loading = detail.loading;
  const error = detail.error;

  const [form, setForm] = useState({ ...EMPTY });
  const [errors, setErrors] = useState({});
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [logoPreview, setLogoPreview] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoProgress, setLogoProgress] = useState(0);

  // Reset form when id is cleared (navigating to create)
  useEffect(() => {
    if (!id) {
      setForm({ ...EMPTY });
      setErrors({});
      setSlugManuallyEdited(false);
      setLogoPreview('');
    }
  }, [id]);

  // fetch detail for edit
  useEffect(() => {
    if (!id) return;
    dispatch(sellersStores.storesGetRequest({ params: { id } }));
  }, [dispatch, id]);

  // hydrate when loaded
  useEffect(() => {
    if (!id || !data) return;

    // Safely extract nested seller & user (might be null)
    const seller = data.seller || {};
    const user = (seller && seller.user) || {};

    // Reset manual edit flags when loading existing data
    // Don't auto-generate slug/code for existing records
    setSlugManuallyEdited(true);

    setForm((prev) => ({
      ...prev,
      id: data.id || '',
      name: data.name || '',
      slug: data.slug || '',
      phone: data.phone || '',
      email: data.email || '',
      address_text: data.address_text || '',
      lat: data.lat ?? '',
      lng: data.lng ?? '',
      open_time: formatTimeValue(data.open_time),
      close_time: formatTimeValue(data.close_time),
      is_open: String(Boolean(data.is_open)),
      delivery_radius_m: data.delivery_radius_m ?? 5000,
      code: data.code || '',
      fssai_number: data.fssai_number || '',
      store_type: data.store_type || '',
      petpooja_rest_id: data.petpooja_rest_id || '',
      menu_source: data.menu_source || 'manual',
      gst_liability: data.gst_liability || 'restaurant',
      tcs_percent: data.tcs_percent != null ? Number(data.tcs_percent) : 0,
      service_charge_type: data.service_charge_type || '',
      service_charge_value: data.service_charge_type === 'FLAT'
        ? (data.service_charge_value != null ? Number(data.service_charge_value) / 100 : '')
        : (data.service_charge_value ?? ''),
      packing_applicable_on: data.integration_meta?.packing?.applicable_on || 'NONE',
      packing_charge_type: data.integration_meta?.packing?.charge_type || 'FIXED',
      packing_charge_value: data.integration_meta?.packing?.charge_value ?? '',
      packing_calculate_tax: Boolean(data.integration_meta?.packing?.calculate_tax),
      packing_tax_percent: data.integration_meta?.packing?.tax_percent ?? '',
      logo_url: data.logo_url || '',
      logo_thumb_url: data.logo_thumb_url || '',
      support_email: data.support_email || '',
      support_phone: data.support_phone || '',
      kyb_status: data.kyb_status || 'NONE',
      kyb_reason: data.kyb_reason || '',
      record_status: data.record_status ?? 1,
      seller: {
        id: seller.id || '',
        legal_name: seller.legal_name || '',
        display_name: seller.display_name || '',
        gstin: seller.gstin || '',
        pan: seller.pan || '',
        cin: seller.cin || '',
        kyb_status: seller.kyb_status || 'PENDING',
        kyb_reason: seller.kyb_reason || '',
        kyc_status: seller.kyc_status || 'PENDING',
        kyc_reason: seller.kyc_reason || '',
        support_email: seller.support_email || '',
        support_phone: seller.support_phone || '',
        cod_enabled: Boolean(seller.cod_enabled),
        can_sell_screen_guard: Boolean(seller.can_sell_screen_guard),
        is_pharmacy: Boolean(seller.is_pharmacy)
      },
      user: {
        id: user.id || '',
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || ''
      }
    }));
    setLogoPreview(data.logo_thumb_url || data.logo_url || '');
  }, [data, id]);

  useEffect(() => {
    if (error) enqueueSnackbar(error, { variant: 'error' });
  }, [error]);

  const clearError = (path) => setErrors((prev) => {
    if (!prev || !prev[path]) return prev;
    const copy = { ...prev };
    delete copy[path];
    return copy;
  });
  const handleField = (name, value) => {
    // Format time fields for Safari compatibility
    if (name === 'open_time' || name === 'close_time') {
      value = formatTimeValue(value);
    }

    // Auto-generate slug from name when name changes (if slug hasn't been manually edited)
    if (name === 'name') {
      setForm((prev) => {
        const updated = { ...prev, [name]: value };
        if (!slugManuallyEdited && value) {
          const slug = value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
          updated.slug = slug;
        }
        return updated;
      });
    } else if (name === 'slug') {
      // Track manual slug edits
      setSlugManuallyEdited(true);
      setForm((p) => ({ ...p, [name]: value }));
    } else {
      setForm((p) => ({ ...p, [name]: value }));
    }

    clearError(name);
  };
  const handleSellerField = (name, value) => {
    setForm((p) => ({ ...p, seller: { ...(p.seller || {}), [name]: value } }));
    clearError(`seller.${name}`);
  };
  const handleUserField = (name, value) => {
    setForm((p) => ({ ...p, user: { ...(p.user || {}), [name]: value } }));
    clearError(`user.${name}`);
  };

  const handleLogoSelect = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      setLogoPreview(URL.createObjectURL(f));
    } catch { }
    setUploadingLogo(true);
    setLogoProgress(0);
    try {
      const res = await uploadSingle(f, (evt) => {
        if (evt?.total) {
          const pct = Math.round((evt.loaded / evt.total) * 100);
          setLogoProgress(Number.isFinite(pct) ? pct : 0);
        }
      }, {
        purpose: 'store',
        store_id: id || undefined,
      });
      const url = res?.url || res?.data?.url;
      const thumbUrl = res?.thumb_url || res?.data?.thumb_url || '';
      if (url) {
        setForm((p) => ({ ...p, logo_url: url, logo_thumb_url: thumbUrl }));
        setLogoPreview(thumbUrl || url);
      } else {
        enqueueSnackbar('Upload completed but URL missing in response.', { variant: 'warning' });
      }
    } catch (err) {
      enqueueSnackbar(err?.response?.data?.message || err?.message || 'Logo upload failed', { variant: 'error' });
      setLogoPreview(form.logo_thumb_url || form.logo_url || '');
    } finally {
      setUploadingLogo(false);
      setLogoProgress(0);
    }
  };

  const handleLogoRemove = () => {
    setLogoPreview('');
    setForm((p) => ({ ...p, logo_url: '', logo_thumb_url: '' }));
  };

  // Validation function (pure)
  const validateState = (f) => {
    const e = {};
    const add = (k, msg) => { if (!e[k]) e[k] = msg; };

    // Required: store (only for create)
    if (!id && !String(f.name || '').trim()) add('name', 'Store name is required');
    if (f.name && String(f.name).trim().length < 2) add('name', 'Store name must be at least 2 characters');

    const slugVal = String(f.slug || '').trim();
    if (!id && !slugVal) add('slug', 'Store slug is required');
    if (slugVal && !SLUG_RE.test(slugVal)) add('slug', 'Slug must contain only lowercase letters, numbers, and hyphens');

    // Status enums
    if (f.status && !STORE_STATUS.includes(f.status)) add('status', 'Status must be ACTIVE or INACTIVE');
    if (f.record_status !== undefined && ![1, 2, 3].includes(Number(f.record_status))) add('record_status', 'Invalid record status');

    // Required contact fields
    const email = String(f.email || '').trim();
    if (!email) add('email', 'Email is required');
    if (email && !EMAIL_RE.test(email)) add('email', 'Invalid email format');

    const phone = String(f.phone || '').trim();
    if (!phone) add('phone', 'Phone is required');
    if (phone) {
      const digits = phone.replace(/\D/g, '').length;
      if (!PHONE_RE.test(phone) || digits < 8) add('phone', 'Invalid phone number');
    }

    const sEmail = String(f.support_email || '').trim();
    if (sEmail && !EMAIL_RE.test(sEmail)) add('support_email', 'Invalid support email format');

    const sPhone = String(f.support_phone || '').trim();
    if (sPhone) {
      const digits = sPhone.replace(/\D/g, '').length;
      if (!PHONE_RE.test(sPhone) || digits < 8) add('support_phone', 'Invalid support phone number');
    }

    // Required geo fields
    const lat = f.lat === '' ? null : Number(f.lat);
    const lng = f.lng === '' ? null : Number(f.lng);
    if (lat === null || isNaN(lat)) add('lat', 'Latitude is required');
    if (lng === null || isNaN(lng)) add('lng', 'Longitude is required');
    if (lat !== null && !isNaN(lat) && (lat < -90 || lat > 90)) add('lat', 'Latitude must be between -90 and 90');
    if (lng !== null && !isNaN(lng) && (lng < -180 || lng > 180)) add('lng', 'Longitude must be between -180 and 180');

    // Required address
    const addressText = String(f.address_text || '').trim();
    if (!addressText) add('address_text', 'Address is required');

    const dr = f.delivery_radius_m === '' ? null : Number(f.delivery_radius_m);
    if (dr !== null && (isNaN(dr) || dr < 0)) add('delivery_radius_m', 'Delivery radius must be a positive number');

    // Times (optional)
    const ot = String(f.open_time || '');
    const ct = String(f.close_time || '');
    if (ot && !TIME_RE.test(ot)) add('open_time', 'Open time must be in HH:mm format');
    if (ct && !TIME_RE.test(ct)) add('close_time', 'Close time must be in HH:mm format');

    // Seller fields
    const sel = f.seller || {};

    // Required seller fields - legal_name and display_name are required by database NOT NULL constraint
    // Check if seller data is being provided (not just empty object)
    const hasSellerData = Object.keys(sel).length > 0 && Object.values(sel).some(v => v !== '' && v !== null && v !== undefined);

    if (hasSellerData || !id) {
      // When creating a store or when seller data is provided, these fields are required
      const legalName = String(sel.legal_name || '').trim();
      if (!legalName) {
        add('seller.legal_name', 'Legal name is required');
      }

      const displayName = String(sel.display_name || '').trim();
      if (!displayName) {
        add('seller.display_name', 'Display name is required');
      }
    }

    // GSTIN validation - must be exactly 15 characters if provided
    const gst = String(sel.gstin || '').trim();
    if (gst && gst.length !== 15) {
      add('seller.gstin', 'GSTIN must be exactly 15 characters');
    }

    // PAN validation - must match format if provided
    const pan = String(sel.pan || '').trim();
    if (pan && !PAN_RE.test(pan)) {
      add('seller.pan', 'Invalid PAN format. Expected format: ABCDE1234F');
    }

    // KYB Status validation
    if (sel.kyb_status && !KYB_STATUS.includes(sel.kyb_status)) {
      add('seller.kyb_status', `KYB status must be one of: ${KYB_STATUS.join(', ')}`);
    }

    if (sel.kyc_status && !KYC_STATUSES.includes(sel.kyc_status)) {
      add('seller.kyc_status', `KYC status must be one of: ${KYC_STATUSES.join(', ')}`);
    }

    if (
      (sel.kyc_status === 'REJECTED' || sel.kyc_status === 'RESUBMIT') &&
      !String(sel.kyc_reason || '').trim()
    ) {
      add('seller.kyc_reason', 'KYC reason is required for REJECTED or RESUBMIT status');
    }

    if (sel.kyb_status === 'REJECTED' && !String(sel.kyb_reason || '').trim()) {
      add('seller.kyb_reason', 'Seller KYB reason is required for REJECTED status');
    }

    if (f.kyb_status && !KYB_STATUS.includes(f.kyb_status)) {
      add('kyb_status', `Store KYB status must be one of: ${KYB_STATUS.join(', ')}`);
    }

    if (f.kyb_status === 'REJECTED' && !String(f.kyb_reason || '').trim()) {
      add('kyb_reason', 'Store KYB reason is required for REJECTED status');
    }

    // Support email validation
    const sse = String(sel.support_email || '').trim();
    if (sse && !EMAIL_RE.test(sse)) {
      add('seller.support_email', 'Invalid email format');
    }

    // Support phone validation
    const ssp = String(sel.support_phone || '').trim();
    if (ssp) {
      const digits = ssp.replace(/\D/g, '').length;
      if (!PHONE_RE.test(ssp) || digits < 8) {
        add('seller.support_phone', 'Invalid phone number. Must contain at least 8 digits');
      }
    }

    // Owner user (required for create, optional for update)
    const usr = f.user || {};
    if (!id && !String(usr.name || '').trim()) add('user.name', 'User name is required');
    const ue = String(usr.email || '').trim();
    if (!id && !ue) add('user.email', 'User email is required');
    if (ue && !EMAIL_RE.test(ue)) add('user.email', 'Invalid email format');
    const up = String(usr.phone || '').trim();
    if (up) {
      const digits = up.replace(/\D/g, '').length;
      if (!PHONE_RE.test(up) || digits < 8) add('user.phone', 'Invalid phone number');
    }

    return e;
  };

  // Keep submit-time validator that populates `errors`
  const validateForm = () => validateState(form);

  // ----- Submit -----
  const handleSubmit = async () => {
    try {
      const e = validateForm();
      if (Object.keys(e).length) {
        setErrors(e);
        enqueueSnackbar(buildErrorSummaryMessage(e) || 'Please fix the highlighted fields.', { variant: 'warning' });
        return;
      }
      // Prepare store payload
      const storeKeys = [
        'name',
        'slug',
        'phone',
        'email',
        'address_text',
        'open_time',
        'close_time',
        'support_email',
        'support_phone',
        'status',
        'kyb_status',
        'kyb_reason',
        'record_status',
        'fssai_number',
        'store_type',
        'petpooja_rest_id',
        'menu_source',
        'service_charge_type',
        'logo_url',
        'logo_thumb_url'
      ];

      // Coerce numeric / boolean fields
      const coerced = {
        ...pick(form, storeKeys),
        lat: toNumOrNull(form.lat),
        lng: toNumOrNull(form.lng),
        delivery_radius_m: toNumOrNull(form.delivery_radius_m),
        fssai_number: String(form.fssai_number || '').replace(/\D/g, '') || null,
        store_type: form.store_type || null,
        petpooja_rest_id: form.petpooja_rest_id || null,
        menu_source: form.store_type === 'restaurant' ? (form.menu_source || 'manual') : 'manual',
        ...(form.store_type === 'restaurant'
          ? { gst_liability: form.gst_liability || 'restaurant', tcs_percent: toNumOrNull(form.tcs_percent) ?? 0 }
          : {}),
        service_charge_type: form.store_type === 'restaurant' ? (form.service_charge_type || null) : null,
        service_charge_value: form.store_type === 'restaurant' && form.service_charge_type
          ? (form.service_charge_type === 'FLAT'
            ? Math.round(Number(form.service_charge_value || 0) * 100)
            : toNumOrNull(form.service_charge_value))
          : null,
        packing: form.store_type === 'restaurant'
          ? {
              applicable_on: form.packing_applicable_on || 'NONE',
              charge_type: form.packing_charge_type || 'FIXED',
              charge_value: toNumOrNull(form.packing_charge_value) ?? 0,
              calculate_tax: Boolean(form.packing_calculate_tax),
              tax_percent: toNumOrNull(form.packing_tax_percent) ?? 0,
            }
          : undefined,
        logo_url: form.logo_url || null,
        logo_thumb_url: form.logo_thumb_url || null
      };

      // Seller payload (optional on update; created if missing on create)
      const sellerPayload = pick(form.seller || {}, [
        'id',
        'legal_name',
        'display_name',
        'gstin',
        'pan',
        'cin',
        'kyb_status',
        'kyb_reason',
        'kyc_status',
        'kyc_reason',
        'support_email',
        'support_phone',
        'cod_enabled',
        'can_sell_screen_guard',
        'is_pharmacy'
      ]);
      sellerPayload.cod_enabled = Boolean(form.seller?.cod_enabled);
      sellerPayload.can_sell_screen_guard = Boolean(form.seller?.can_sell_screen_guard);
      sellerPayload.is_pharmacy = Boolean(form.seller?.is_pharmacy);

      // Seller owner user payload
      const userPayload = pick(form.user || {}, ['id', 'name', 'email', 'phone']);

      // Build payload
      const rawPayload = { ...coerced };

      // Only include seller if it has at least one non-empty field
      const hasSellerData = Object.values(sellerPayload).some(val => val !== '' && val !== null && val !== undefined);
      if (hasSellerData) {
        rawPayload.seller = sellerPayload;
      }

      // Always include user on create (required fields validated), only if has data on update
      const hasUserData = Object.values(userPayload).some(val => val !== '' && val !== null && val !== undefined);
      if (!id || hasUserData) {
        rawPayload.user = userPayload;
      }

      // Remove all empty/null/undefined fields recursively
      // This will clean empty strings from nested objects but keep objects with at least one field
      const payload = removeEmptyFields(rawPayload) || {};

      let storeId = id || form.id;
      if (storeId) {
        payload.logo_url = form.logo_url || null;
        payload.logo_thumb_url = form.logo_thumb_url || null;
        payload.fssai_number = String(form.fssai_number || '').replace(/\D/g, '') || null;
        await updateStore(storeId, payload);
        enqueueSnackbar('Store updated', { variant: 'success' });
      } else {
        await createStore(payload);
        enqueueSnackbar('Store created', { variant: 'success' });
      }
      router.push('/stores');
    } catch (err) {
      const response = err?.response?.data;
      const { message, errors: apiErrors } = normalizeValidationErrors(response);
      if (Object.keys(apiErrors).length) {
        setErrors(apiErrors);
        enqueueSnackbar(buildErrorSummaryMessage(apiErrors) || message || 'Please fix the highlighted fields', { variant: 'error' });
      } else {
        const msg = message || err?.message || 'Something went wrong.';
        enqueueSnackbar(msg, { variant: 'error' });
      }
    }
  };

  const breadcrumb = useMemo(() => {
    const name = form?.name || id || 'new-store';
    return {
      heading: id ? 'update-store' : 'create-store',
      links: [
        { title: 'home', to: '/dashboard' },
        { title: 'stores', to: '/stores' },
        { title: name, i18n: false }
      ]
    };
  }, [form?.name, id]);

  const verificationChips = useMemo(() => {
    const sel = form.seller || {};
    return [
      { label: `KYC: ${sel.kyc_status || '—'}`, color: sel.kyc_status === 'APPROVED' ? 'success' : 'default' },
      { label: `Seller KYB: ${sel.kyb_status || '—'}`, color: sel.kyb_status === 'APPROVED' ? 'success' : 'default' },
      { label: `Store KYB: ${form.kyb_status || '—'}`, color: form.kyb_status === 'APPROVED' ? 'success' : 'default' },
    ];
  }, [form.kyb_status, form.seller]);

  return (
    <>
      <Breadcrumbs custom heading={breadcrumb.heading} links={breadcrumb.links} />
      {loading && <LinearProgress sx={{ mb: 1 }} />}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{String(error)}</Alert>}
      <FormErrorsSummary errors={errors} />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <MainCard title="Store details" subheader="Customer-facing store identity and contact">
            <Stack spacing={2}>
              <Stack sx={{ gap: 1 }}>
                <InputLabel>Store logo</InputLabel>
                <Stack direction="row" spacing={2} alignItems="center">
                  {(logoPreview || form.logo_url) ? (
                    <Box
                      sx={{
                        width: 72,
                        height: 72,
                        borderRadius: 1,
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: 'grey.100',
                        border: '1px solid',
                        borderColor: 'divider'
                      }}
                    >
                      <img
                        src={logoPreview || form.logo_url}
                        alt={form.name || 'Store logo'}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </Box>
                  ) : (
                    <Avatar variant="rounded" sx={{ width: 72, height: 72 }}>
                      {(form.name || 'S').slice(0, 1).toUpperCase()}
                    </Avatar>
                  )}
                  <Stack spacing={1}>
                    <Button component="label" variant="outlined" size="small" disabled={uploadingLogo}>
                      {form.logo_url ? 'Change logo' : 'Upload logo'}
                      <input type="file" hidden accept="image/*" onChange={handleLogoSelect} />
                    </Button>
                    {form.logo_url ? (
                      <Button size="small" color="inherit" onClick={handleLogoRemove} disabled={uploadingLogo}>
                        Remove
                      </Button>
                    ) : null}
                    {uploadingLogo ? <LinearProgress variant="determinate" value={logoProgress} sx={{ width: 160 }} /> : null}
                  </Stack>
                </Stack>
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  size="small"
                  label="Store name"
                  required={!id}
                  fullWidth
                  value={form.name || ''}
                  onChange={(e) => handleField('name', e.target.value)}
                  error={!!errors.name}
                  helperText={errors.name || ''}
                />
                <TextField
                  size="small"
                  label="Slug"
                  required={!id}
                  fullWidth
                  value={form.slug || ''}
                  onChange={(e) => handleField('slug', e.target.value)}
                  error={!!errors.slug}
                  helperText={errors.slug || (slugManuallyEdited ? '' : 'From name · a suffix is added if that name is already used')}
                  placeholder="my-store"
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  size="small"
                  label="Store code"
                  fullWidth
                  value={form.code || ''}
                  disabled
                  helperText={id ? 'Assigned automatically' : 'Assigned automatically on create'}
                />
                <TextField
                  size="small"
                  label="FSSAI number"
                  fullWidth
                  value={form.fssai_number || ''}
                  onChange={(e) => handleField('fssai_number', e.target.value.replace(/\D/g, '').slice(0, 14))}
                  error={!!errors.fssai_number}
                  helperText={errors.fssai_number || 'Optional'}
                  placeholder="12345678901234"
                />
              </Stack>
              <TextField
                select
                size="small"
                label="Store type"
                fullWidth
                value={form.store_type || ''}
                onChange={(e) => handleField('store_type', e.target.value)}
                helperText="Primary products they sell. Does not limit catalog. Fly still lists all nearby stores."
              >
                <MenuItem value="">General</MenuItem>
                <MenuItem value="grocery">Grocery</MenuItem>
                <MenuItem value="restaurant">Food</MenuItem>
                <MenuItem value="pharmacy">Pharmacy</MenuItem>
              </TextField>
              {form.store_type === 'restaurant' ? (
                <Stack spacing={2}>
                  <TextField
                    select
                    size="small"
                    label="Menu source"
                    fullWidth
                    value={form.menu_source || 'manual'}
                    onChange={(e) => handleField('menu_source', e.target.value)}
                  >
                    <MenuItem value="manual">Manual</MenuItem>
                    <MenuItem value="petpooja">Petpooja</MenuItem>
                  </TextField>
                  <TextField
                    size="small"
                    label="Petpooja rest ID"
                    fullWidth
                    value={form.petpooja_rest_id || ''}
                    onChange={(e) => handleField('petpooja_rest_id', e.target.value)}
                    helperText="Unique restaurant id from Petpooja. Required for sync."
                  />
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      select
                      size="small"
                      label="Food GST paid by"
                      fullWidth
                      value={form.gst_liability || 'restaurant'}
                      onChange={(e) => handleField('gst_liability', e.target.value)}
                      helperText={
                        form.gst_liability === 'platform'
                          ? 'FlyMyStore keeps the food GST from the payout and pays it.'
                          : 'The restaurant gets the food GST in its payout and pays it.'
                      }
                    >
                      <MenuItem value="restaurant">Restaurant</MenuItem>
                      <MenuItem value="platform">Platform</MenuItem>
                    </TextField>
                    <TextField
                      size="small"
                      label="TCS %"
                      type="number"
                      fullWidth
                      value={form.tcs_percent ?? 0}
                      onChange={(e) => handleField('tcs_percent', e.target.value)}
                      disabled={form.gst_liability === 'platform'}
                      helperText={
                        form.gst_liability === 'platform'
                          ? 'TCS is not deducted when the platform pays the GST'
                          : 'Deducted from the payout, on food without GST. 0 means no TCS.'
                      }
                    />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      select
                      size="small"
                      label="Service charge"
                      fullWidth
                      value={form.service_charge_type || ''}
                      onChange={(e) => handleField('service_charge_type', e.target.value)}
                      disabled={form.menu_source === 'petpooja'}
                      helperText={form.menu_source === 'petpooja' ? 'Synced from Petpooja for linked restaurants.' : undefined}
                    >
                      <MenuItem value="">None</MenuItem>
                      <MenuItem value="FLAT">Flat (₹)</MenuItem>
                      <MenuItem value="PERCENT">Percent</MenuItem>
                    </TextField>
                    <TextField
                      size="small"
                      label={form.service_charge_type === 'PERCENT' ? 'Service charge %' : 'Service charge ₹'}
                      type="number"
                      fullWidth
                      value={form.service_charge_value ?? ''}
                      onChange={(e) => handleField('service_charge_value', e.target.value)}
                      disabled={!form.service_charge_type || form.menu_source === 'petpooja'}
                    />
                  </Stack>
                  <TextField
                    select
                    size="small"
                    label="Store packing"
                    fullWidth
                    value={form.packing_applicable_on || 'NONE'}
                    onChange={(e) => handleField('packing_applicable_on', e.target.value)}
                    disabled={form.menu_source === 'petpooja'}
                    helperText={
                      form.menu_source === 'petpooja'
                        ? 'Synced from Petpooja for linked restaurants.'
                        : 'ORDER = one packing charge per order. ITEM = use dish-line packing. NONE = no store packing.'
                    }
                  >
                    <MenuItem value="NONE">None</MenuItem>
                    <MenuItem value="ORDER">Order-level</MenuItem>
                    <MenuItem value="ITEM">Item-level (dish packing)</MenuItem>
                  </TextField>
                  {form.packing_applicable_on === 'ORDER' ? (
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField
                        select
                        size="small"
                        label="Packing charge type"
                        fullWidth
                        value={form.packing_charge_type || 'FIXED'}
                        onChange={(e) => handleField('packing_charge_type', e.target.value)}
                        disabled={form.menu_source === 'petpooja'}
                      >
                        <MenuItem value="FIXED">Fixed (₹)</MenuItem>
                        <MenuItem value="PERCENT">Percent</MenuItem>
                      </TextField>
                      <TextField
                        size="small"
                        label={form.packing_charge_type === 'PERCENT' ? 'Packing %' : 'Packing ₹'}
                        type="number"
                        fullWidth
                        value={form.packing_charge_value ?? ''}
                        onChange={(e) => handleField('packing_charge_value', e.target.value)}
                        disabled={form.menu_source === 'petpooja'}
                      />
                    </Stack>
                  ) : null}
                  {form.packing_applicable_on === 'ORDER' ? (
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
                      <TextField
                        select
                        size="small"
                        label="Tax on packing"
                        fullWidth
                        value={form.packing_calculate_tax ? 'yes' : 'no'}
                        onChange={(e) => handleField('packing_calculate_tax', e.target.value === 'yes')}
                        disabled={form.menu_source === 'petpooja'}
                      >
                        <MenuItem value="no">No</MenuItem>
                        <MenuItem value="yes">Yes</MenuItem>
                      </TextField>
                      <TextField
                        size="small"
                        label="Packing tax %"
                        type="number"
                        fullWidth
                        value={form.packing_tax_percent ?? ''}
                        onChange={(e) => handleField('packing_tax_percent', e.target.value)}
                        disabled={form.menu_source === 'petpooja' || !form.packing_calculate_tax}
                      />
                    </Stack>
                  ) : null}
                </Stack>
              ) : null}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  size="small"
                  label="Phone"
                  required
                  fullWidth
                  value={form.phone || ''}
                  onChange={(e) => handleField('phone', e.target.value)}
                  error={!!errors.phone}
                  helperText={errors.phone || ''}
                />
                <TextField
                  size="small"
                  label="Email"
                  type="email"
                  required
                  fullWidth
                  value={form.email || ''}
                  onChange={(e) => handleField('email', e.target.value)}
                  error={!!errors.email}
                  helperText={errors.email || ''}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  size="small"
                  label="Support email"
                  fullWidth
                  value={form.support_email || ''}
                  onChange={(e) => handleField('support_email', e.target.value)}
                  error={!!errors.support_email}
                  helperText={errors.support_email || ''}
                />
                <TextField
                  size="small"
                  label="Support phone"
                  fullWidth
                  value={form.support_phone || ''}
                  onChange={(e) => handleField('support_phone', e.target.value)}
                  error={!!errors.support_phone}
                  helperText={errors.support_phone || ''}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  size="small"
                  label="Open time"
                  type="time"
                  fullWidth
                  value={form.open_time || ''}
                  onChange={(e) => handleField('open_time', e.target.value)}
                  error={!!errors.open_time}
                  helperText={errors.open_time || 'HH:mm'}
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  size="small"
                  label="Close time"
                  type="time"
                  fullWidth
                  value={form.close_time || ''}
                  onChange={(e) => handleField('close_time', e.target.value)}
                  error={!!errors.close_time}
                  helperText={errors.close_time || 'HH:mm'}
                  InputLabelProps={{ shrink: true }}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
                <TextField
                  select
                  size="small"
                  label="Status"
                  fullWidth
                  value={form.status}
                  onChange={(e) => handleField('status', e.target.value)}
                  error={!!errors.status}
                  helperText={errors.status || ''}
                >
                  {STORE_STATUS.map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  size="small"
                  label="Record status"
                  fullWidth
                  value={form.record_status}
                  onChange={(e) => handleField('record_status', Number(e.target.value))}
                  error={!!errors.record_status}
                  helperText={errors.record_status || ''}
                >
                  {RECORD_STATUS_LIST.map((s) => (
                    <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>
                  ))}
                </TextField>
              </Stack>
            </Stack>
          </MainCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <MainCard title="Location" subheader="Address and map pin for delivery radius">
            <StoreLocationPicker
              address={form.address_text}
              lat={form.lat}
              lng={form.lng}
              deliveryRadiusM={form.delivery_radius_m}
              errors={errors}
              storeName={form.name}
              onAddressChange={(v) => handleField('address_text', v)}
              onLatChange={(v) => handleField('lat', v)}
              onLngChange={(v) => handleField('lng', v)}
              onDeliveryRadiusChange={(v) => handleField('delivery_radius_m', v)}
            />
          </MainCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <MainCard title="Seller" subheader="Business entity linked to this store">
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  size="small"
                  label="Legal name"
                  required
                  fullWidth
                  value={form.seller?.legal_name || ''}
                  onChange={(e) => handleSellerField('legal_name', e.target.value)}
                  error={!!errors['seller.legal_name']}
                  helperText={errors['seller.legal_name'] || ''}
                />
                <TextField
                  size="small"
                  label="Display name"
                  required
                  fullWidth
                  value={form.seller?.display_name || ''}
                  onChange={(e) => handleSellerField('display_name', e.target.value)}
                  error={!!errors['seller.display_name']}
                  helperText={errors['seller.display_name'] || ''}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  size="small"
                  label="GSTIN"
                  fullWidth
                  value={form.seller?.gstin || ''}
                  onChange={(e) => handleSellerField('gstin', e.target.value)}
                  error={!!errors['seller.gstin']}
                  helperText={errors['seller.gstin'] || 'Optional · 15 characters'}
                  placeholder="22AAAAA0000A1Z5"
                />
                <TextField
                  size="small"
                  label="PAN"
                  fullWidth
                  value={form.seller?.pan || ''}
                  onChange={(e) => handleSellerField('pan', e.target.value)}
                  error={!!errors['seller.pan']}
                  helperText={errors['seller.pan'] || 'Format: ABCDE1234F'}
                />
                <TextField
                  size="small"
                  label="CIN"
                  fullWidth
                  value={form.seller?.cin || ''}
                  onChange={(e) => handleSellerField('cin', e.target.value)}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  size="small"
                  label="Seller support email"
                  fullWidth
                  value={form.seller?.support_email || ''}
                  onChange={(e) => handleSellerField('support_email', e.target.value)}
                  error={!!errors['seller.support_email']}
                  helperText={errors['seller.support_email'] || ''}
                />
                <TextField
                  size="small"
                  label="Seller support phone"
                  fullWidth
                  value={form.seller?.support_phone || ''}
                  onChange={(e) => handleSellerField('support_phone', e.target.value)}
                  error={!!errors['seller.support_phone']}
                  helperText={errors['seller.support_phone'] || ''}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} flexWrap="wrap" useFlexGap>
                <FormControlLabel
                  control={
                    <Switch
                      checked={Boolean(form.seller?.cod_enabled)}
                      onChange={(e) => handleSellerField('cod_enabled', e.target.checked)}
                    />
                  }
                  label="Pay on delivery"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={Boolean(form.seller?.can_sell_screen_guard)}
                      onChange={(e) => handleSellerField('can_sell_screen_guard', e.target.checked)}
                    />
                  }
                  label="Screen guards"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={Boolean(form.seller?.is_pharmacy)}
                      onChange={(e) => handleSellerField('is_pharmacy', e.target.checked)}
                    />
                  }
                  label="Pharmacy seller"
                />
              </Stack>
            </Stack>
          </MainCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <MainCard title="Account owner" subheader="Seller app login for this store">
            <Stack spacing={2}>
              <TextField
                size="small"
                label="Owner name"
                required={!id}
                fullWidth
                value={form.user?.name || ''}
                onChange={(e) => handleUserField('name', e.target.value)}
                error={!!errors['user.name']}
                helperText={errors['user.name'] || ''}
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  size="small"
                  label="Owner email"
                  type="email"
                  required={!id}
                  fullWidth
                  value={form.user?.email || ''}
                  onChange={(e) => handleUserField('email', e.target.value)}
                  error={!!errors['user.email']}
                  helperText={errors['user.email'] || ''}
                />
                <TextField
                  size="small"
                  label="Owner phone"
                  fullWidth
                  value={form.user?.phone || ''}
                  onChange={(e) => handleUserField('phone', e.target.value)}
                  error={!!errors['user.phone']}
                  helperText={errors['user.phone'] || ''}
                />
              </Stack>
            </Stack>
          </MainCard>
        </Grid>

        <Grid size={12}>
          <MainCard
            title="Verification"
            subheader="Review documents and set KYC / KYB status"
            secondary={(
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {verificationChips.map((chip) => (
                  <Chip key={chip.label} size="small" label={chip.label} color={chip.color} variant="outlined" />
                ))}
              </Stack>
            )}
          >
            <Stack spacing={2}>
              <SellerKycDocumentsPanel
                sellerId={form.seller?.id}
                editable
                title=""
                kycStatuses={KYC_STATUSES}
                kybStatuses={KYB_STATUS}
                errors={errors}
                sellerKyc={{
                  status: form.seller?.kyc_status,
                  reason: form.seller?.kyc_reason,
                  onStatusChange: (v) => handleSellerField('kyc_status', v),
                  onReasonChange: (v) => handleSellerField('kyc_reason', v),
                }}
                sellerKyb={{
                  status: form.seller?.kyb_status,
                  reason: form.seller?.kyb_reason,
                  onStatusChange: (v) => handleSellerField('kyb_status', v),
                  onReasonChange: (v) => handleSellerField('kyb_reason', v),
                }}
                storeKyb={{
                  status: form.kyb_status,
                  reason: form.kyb_reason,
                  onStatusChange: (v) => handleField('kyb_status', v),
                  onReasonChange: (v) => handleField('kyb_reason', v),
                }}
              />
              {form.seller?.id ? (
                <PharmacyLicenseReviewPanel
                  sellerId={form.seller.id}
                  isPharmacy={Boolean(form.seller?.is_pharmacy)}
                  onChanged={() => id && dispatch(sellersStores.storesGetRequest({ params: { id } }))}
                />
              ) : (
                <Alert severity="info" variant="outlined">
                  Pharmacy license review appears after the store is linked to a seller.
                </Alert>
              )}
            </Stack>
          </MainCard>
        </Grid>
      </Grid>

      <Box
        sx={{
          position: 'sticky',
          bottom: 0,
          zIndex: 10,
          mt: 2,
          py: 2,
          px: 2,
          mx: -2,
          bgcolor: 'background.paper',
          borderTop: 1,
          borderColor: 'divider',
          boxShadow: (theme) => theme.shadows[4],
        }}
      >
        <Stack direction="row" spacing={2} justifyContent="flex-end" alignItems="center">
          <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto', display: { xs: 'none', sm: 'block' } }}>
            {id ? 'Update store, seller, and verification settings' : 'Create store with seller and owner account'}
          </Typography>
          <Button onClick={() => router.push('/stores')}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={loading}>
            {id ? 'Update store' : 'Create store'}
          </Button>
        </Stack>
      </Box>
    </>
  );
}
