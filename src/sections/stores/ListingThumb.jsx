'use client';

import { useState } from 'react';
import PropTypes from 'prop-types';
import { Avatar, Box, Popover } from '@mui/material';

export const getThumbUrl = (item) => {
  const images = item?.product_variant?.product?.images;
  if (!Array.isArray(images) || !images.length) return null;
  const img = images[0];
  return typeof img === 'string' ? img : img?.thumb_url || img?.url || null;
};

export const getProductName = (item) => item?.product_variant?.product?.name || '—';

export function ProductThumb({ url, name }) {
  const [anchorEl, setAnchorEl] = useState(null);

  if (!url) {
    return (
      <Avatar variant="rounded" sx={{ width: 40, height: 40, fontSize: 14 }}>
        {(name || '?').slice(0, 1).toUpperCase()}
      </Avatar>
    );
  }

  const open = Boolean(anchorEl);

  return (
    <Box
      onMouseEnter={(e) => setAnchorEl(e.currentTarget)}
      onMouseLeave={() => setAnchorEl(null)}
      sx={{ display: 'inline-flex', cursor: 'zoom-in' }}
    >
      <Avatar src={url} alt={name || ''} variant="rounded" sx={{ width: 40, height: 40 }} />
      <Popover
        open={open}
        anchorEl={anchorEl}
        sx={{ pointerEvents: 'none' }}
        anchorOrigin={{ vertical: 'center', horizontal: 'right' }}
        transformOrigin={{ vertical: 'center', horizontal: 'left' }}
        disableRestoreFocus
        slotProps={{
          paper: {
            sx: { p: 0.5, overflow: 'hidden', boxShadow: 6 }
          }
        }}
      >
        <Box
          component="img"
          src={url}
          alt={name || ''}
          sx={{
            display: 'block',
            maxWidth: 280,
            maxHeight: 280,
            width: 'auto',
            height: 'auto',
            objectFit: 'contain'
          }}
        />
      </Popover>
    </Box>
  );
}

ProductThumb.propTypes = {
  url: PropTypes.string,
  name: PropTypes.string
};

export function stockLabel(status) {
  if (status === 'OUT_OF_STOCK') return 'Out';
  if (status === 'IN_STOCK') return 'In';
  if (status === 'PREORDER') return 'Preorder';
  return status || '—';
}
