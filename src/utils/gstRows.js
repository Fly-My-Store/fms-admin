// GST rows of the dish form. Same cleaning rules as the server (taxInput.utils.js).

const MAX_RATE = 40;

let nextKey = 0;

export function emptyGstRow() {
  nextKey += 1;
  return { key: `gst-${nextKey}`, name: '', rate: '' };
}

export function rowsFromTaxes(taxes = []) {
  return taxes.map((tax) => ({ ...emptyGstRow(), name: tax.name, rate: String(Number(tax.rate)) }));
}

const nameKey = (name) => String(name || '').toLowerCase().replace(/\s+/g, '');

function rateOf(value) {
  const text = String(value ?? '').replace('%', '').trim();
  return text === '' ? NaN : Math.round(Number(text) * 100) / 100;
}

const isBlank = (row) => !nameKey(row.name) && !String(row.rate ?? '').trim();

/** What to send as `taxes`, or the message to show. */
export function taxesFromRows(rows, noGst) {
  if (noGst) return { taxes: [] };
  const filled = rows.filter((row) => !isBlank(row));
  if (!filled.length) return { error: 'Add GST or choose "No GST"' };
  const taxes = [];
  const names = new Set();
  for (const row of filled) {
    const name = String(row.name || '').trim().replace(/\s+/g, ' ').toUpperCase();
    const rate = rateOf(row.rate);
    if (!name) return { error: 'GST name is required' };
    if (!(rate > 0 && rate <= MAX_RATE)) {
      return { error: `${name} needs a value above 0 and up to ${MAX_RATE}%` };
    }
    if (names.has(nameKey(name))) return { error: `${name} is added twice` };
    names.add(nameKey(name));
    taxes.push({ name, rate });
  }
  return { taxes };
}

/** True when this name and value are not in the GST list yet. */
export function isNewTax(row, known) {
  return !known.some((tax) => nameKey(tax.name) === nameKey(row.name) && rateOf(tax.rate) === rateOf(row.rate));
}

/** GSTs starting with the typed name, without names used in other rows. */
export function suggestTaxes(typedName, otherRows, known) {
  const typed = nameKey(typedName);
  const used = new Set(otherRows.map((row) => nameKey(row.name)));
  return known.filter((tax) => nameKey(tax.name).startsWith(typed) && !used.has(nameKey(tax.name)));
}

/** Rupees the customer pays for one, or null when the price is not filled. */
export function priceWithGst(price, rows) {
  const cents = Math.round(Number(price) * 100);
  if (!(cents > 0)) return null;
  const gst = rows.reduce((sum, row) => {
    const rate = rateOf(row.rate);
    return sum + (rate > 0 ? Math.round((cents * rate) / 100) : 0);
  }, 0);
  return (cents + gst) / 100;
}

export const taxLabel = (tax) => `${tax.name} ${Number(tax.rate)}%`;

export function gstRowsText(taxes = []) {
  return taxes.length ? taxes.map(taxLabel).join(' + ') : 'No GST';
}

/** Dishes from before the GST list can have a GST % but no GSTs. */
export function needsGstChoice(dish) {
  return !dish?.taxes?.length && Number(dish?.gst_percent || 0) > 0;
}
