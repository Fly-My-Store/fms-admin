export const WEEKDAY_OPTIONS = Object.freeze([
  { key: '1', label: 'Mon' },
  { key: '2', label: 'Tue' },
  { key: '3', label: 'Wed' },
  { key: '4', label: 'Thu' },
  { key: '5', label: 'Fri' },
  { key: '6', label: 'Sat' },
  { key: '0', label: 'Sun' }
]);

export function formatTimeDisplay(value) {
  if (value == null || value === '') return '';
  return String(value).trim().slice(0, 5);
}

export function emptyWeeklyHours() {
  return { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null };
}

export function weeklyHoursFromStore(store) {
  const raw = store?.weekly_hours;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const out = emptyWeeklyHours();
    for (let i = 0; i <= 6; i += 1) {
      const day = raw[String(i)] ?? raw[i];
      if (day && day.open && day.close) {
        out[String(i)] = {
          open: formatTimeDisplay(day.open),
          close: formatTimeDisplay(day.close),
          break_start: formatTimeDisplay(day.break_start) || null,
          break_end: formatTimeDisplay(day.break_end) || null
        };
      } else {
        out[String(i)] = null;
      }
    }
    return out;
  }
  const open = formatTimeDisplay(store?.open_time);
  const close = formatTimeDisplay(store?.close_time);
  if (!open || !close) return emptyWeeklyHours();
  const day = { open, close, break_start: null, break_end: null };
  const out = emptyWeeklyHours();
  for (let i = 0; i <= 6; i += 1) out[String(i)] = { ...day };
  return out;
}

export function defaultDayHours(seed) {
  const open = formatTimeDisplay(seed?.open) || '10:00';
  const close = formatTimeDisplay(seed?.close) || '21:00';
  const breakStart = formatTimeDisplay(seed?.break_start) || null;
  const breakEnd = formatTimeDisplay(seed?.break_end) || null;
  return {
    open,
    close,
    break_start: breakStart && breakEnd ? breakStart : null,
    break_end: breakStart && breakEnd ? breakEnd : null
  };
}

export function findSeedDayHours(weekly) {
  for (const day of WEEKDAY_OPTIONS) {
    const entry = weekly?.[day.key];
    if (entry?.open && entry?.close) return entry;
  }
  return null;
}

/** Starting point for a new store: same hours every day. */
export function defaultWeeklyHours() {
  return applyDayToAll({ 1: defaultDayHours() }, '1');
}

/** Copy one day's hours (or day off) to the whole week. */
export function applyDayToAll(weekly, dayKey) {
  const day = weekly?.[dayKey] || null;
  const out = emptyWeeklyHours();
  Object.keys(out).forEach((key) => {
    out[key] = day ? { ...day } : null;
  });
  return out;
}

function clock12(value) {
  const display = formatTimeDisplay(value);
  if (!display) return '';
  const [hourRaw, minute] = display.split(':');
  let hour = Number(hourRaw);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${hour}:${minute} ${suffix}`;
}

export function formatDayHoursSummary(entry) {
  if (!entry?.open || !entry?.close) return 'Closed';
  const open = clock12(entry.open);
  const close = clock12(entry.close);
  const breakStart = entry.break_start ? clock12(entry.break_start) : null;
  const breakEnd = entry.break_end ? clock12(entry.break_end) : null;
  if (breakStart && breakEnd) return `${open} – ${close} · Break ${breakStart}–${breakEnd}`;
  return `${open} – ${close}`;
}

export function formatWeeklyHoursSummaryLines(weekly) {
  return WEEKDAY_OPTIONS.map((day) => {
    const entry = weekly?.[day.key];
    return {
      key: day.key,
      label: day.label,
      text: formatDayHoursSummary(entry)
    };
  });
}

export function buildWeeklyHoursFromForm(weekly) {
  const out = emptyWeeklyHours();
  for (let i = 0; i <= 6; i += 1) {
    const key = String(i);
    const entry = weekly?.[key];
    if (!entry?.open || !entry?.close) {
      out[key] = null;
      continue;
    }
    const breakStart = formatTimeDisplay(entry.break_start) || null;
    const breakEnd = formatTimeDisplay(entry.break_end) || null;
    out[key] = {
      open: formatTimeDisplay(entry.open),
      close: formatTimeDisplay(entry.close),
      break_start: breakStart && breakEnd ? breakStart : null,
      break_end: breakStart && breakEnd ? breakEnd : null
    };
  }
  return out;
}

export function validatePerDayWeeklyHours(weekly) {
  const errors = {};
  let openCount = 0;
  for (const day of WEEKDAY_OPTIONS) {
    const entry = weekly?.[day.key];
    if (!entry) continue;
    openCount += 1;
    const open = formatTimeDisplay(entry.open);
    const close = formatTimeDisplay(entry.close);
    if (!open) errors[`${day.key}.open`] = 'Required';
    if (!close) errors[`${day.key}.close`] = 'Required';
    if (open && close && open === close) errors[`${day.key}.close`] = 'Must differ from open';
    else if (open && close && open > close) errors[`${day.key}.close`] = 'Must be after open';
    const breakStart = formatTimeDisplay(entry.break_start);
    const breakEnd = formatTimeDisplay(entry.break_end);
    if ((breakStart && !breakEnd) || (!breakStart && breakEnd)) {
      errors[`${day.key}.break_end`] = 'Break needs both times';
    } else if (breakStart && breakEnd) {
      if (breakStart >= breakEnd) errors[`${day.key}.break_end`] = 'End after start';
      else if (open && close && (breakStart <= open || breakEnd >= close)) {
        errors[`${day.key}.break_end`] = 'Inside open hours';
      }
    }
  }
  if (!openCount) errors.days = 'Open at least one day';
  return errors;
}
