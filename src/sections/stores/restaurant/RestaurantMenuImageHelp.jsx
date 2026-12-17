'use client';

import Alert from '@mui/material/Alert';

/** Shared help for the dish image column on restaurant menu CSV import/update. */
export default function RestaurantMenuImageHelp() {
  return (
    <Alert severity="info" icon={false}>
      <strong>Dish images (optional):</strong> one image per dish in the <strong>image_url</strong> column.
      Use an <strong>https://</strong> link (downloaded and re-hosted), or upload a <strong>.zip</strong> with{' '}
      <code>menu.csv</code> at the top level plus an <code>images/</code> folder and put the file name
      (e.g. <code>paneer-tikka.jpg</code>) in the column. Rows of the same dish must use the same image.
    </Alert>
  );
}
