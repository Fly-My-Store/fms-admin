// Display helpers for restaurant listings (dish variants).

const DIETARY_LABELS = { veg: 'Veg', egg: 'Egg', 'non-veg': 'Non-veg' };

export function dietaryLabel(value) {
  const key = String(value || '').toLowerCase();
  return DIETARY_LABELS[key] || (value ? String(value) : '—');
}

/** option_signature is stored as "size=Half"; show "Half". */
export function variantLabel(signature) {
  const raw = String(signature || '')
    .replace(/^size=/, '')
    .trim();
  return raw || 'Regular';
}

/** Packing at half the price or more is almost always a menu-file mistake (e.g. price copied into packing). */
export function isPackingSuspicious(priceCents, packingCents) {
  const price = Number(priceCents || 0);
  const packing = Number(packingCents || 0);
  return packing > 0 && price > 0 && packing * 2 >= price;
}

const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** Restaurant service charge as checkout applies it (FLAT is stored in paise, PERCENT on item total). */
export function describeServiceCharge(store) {
  const type = String(store?.service_charge_type || '').toUpperCase();
  const value = Number(store?.service_charge_value);
  if (!type || !Number.isFinite(value) || value <= 0) return 'None';
  if (type === 'PERCENT') return `${value}% of item total`;
  if (type === 'FLAT') return `${rupees(value / 100)} per order`;
  return 'None';
}

/**
 * Packing as checkout applies it: manual menus add each dish's packing; Petpooja menus follow the synced rule.
 */
export function describePackingRule(store) {
  const isPetpooja = String(store?.menu_source || '') === 'petpooja';
  const rule = store?.integration_meta?.packing;
  if (!isPetpooja || !rule) return 'Per dish (set on each dish variant)';
  const applicable = String(rule.applicable_on || 'NONE').toUpperCase();
  if (applicable === 'ITEM') return 'Per dish (from Petpooja)';
  if (applicable !== 'ORDER') return 'None';
  const value = Number(rule.charge_value || 0);
  const amount = String(rule.charge_type || '').toUpperCase() === 'PERCENT' ? `${value}% of item total` : `${rupees(value)} per order`;
  const tax = rule.calculate_tax && Number(rule.tax_percent) > 0 ? ` + ${Number(rule.tax_percent)}% tax` : '';
  return `${amount}${tax}`;
}
