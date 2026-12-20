'use client';

import PropTypes from 'prop-types';
import Alert from '@mui/material/Alert';

/** Shown on catalog pages for dishes owned by a Petpooja restaurant menu. */
export default function PetpoojaManagedAlert({ record, routeId, kind = 'dish', sx }) {
  if (!record?.editability?.locked) return null;
  if (routeId && record?.id && String(record.id) !== String(routeId)) return null;
  const fields = kind === 'variant' ? 'Variant name, price, MRP, tax and status' : 'Name, slug, description and status';
  return (
    <Alert severity="info" sx={sx}>
      This {kind === 'variant' ? 'variant' : 'dish'} is managed by Petpooja. {fields} come from Petpooja and can only be changed there.
      Saving changes to them here will be refused.
    </Alert>
  );
}

PetpoojaManagedAlert.propTypes = {
  record: PropTypes.object,
  routeId: PropTypes.string,
  kind: PropTypes.oneOf(['dish', 'variant']),
  sx: PropTypes.object
};
