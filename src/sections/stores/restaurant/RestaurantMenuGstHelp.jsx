'use client';

import PropTypes from 'prop-types';
import { Alert, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { GST_CSV_EXAMPLES } from 'utils/menuCsvGst';

/** How to fill gsts and tax_inclusive in the menu CSV. */
export default function RestaurantMenuGstHelp({ isUpdate = false }) {
  return (
    <Alert severity="info" sx={{ '& .MuiAlert-message': { width: 1 } }}>
      <Typography variant="body2">
        <strong>gsts</strong>: GST as name:value, or <strong>none</strong> for no GST.{' '}
        {isUpdate ? 'Blank keeps the current GST. ' : 'Required on every row. '}
        <strong>tax_inclusive</strong>: TRUE if the typed price includes GST, FALSE if not. Prices are always saved without GST. All
        variants of a dish need the same gsts.
      </Typography>
      <TableContainer sx={{ mt: 1 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              {['dish_name', 'price_rupee', 'gsts', 'tax_inclusive', 'Saved as'].map((column) => (
                <TableCell key={column}>{column}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {GST_CSV_EXAMPLES.map((cells) => (
              <TableRow key={cells.join('|')}>
                {cells.map((cell, index) => (
                  <TableCell key={index}>{cell}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Alert>
  );
}

RestaurantMenuGstHelp.propTypes = { isUpdate: PropTypes.bool };
