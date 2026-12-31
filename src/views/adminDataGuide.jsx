'use client';

import { useRouter } from 'next/navigation';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import { DownOutlined } from '@ant-design/icons';
import MainCard from 'components/MainCard';
import { GST_CSV_EXAMPLES } from 'utils/menuCsvGst';

const SETUP_STEPS = [
  { step: 1, label: 'Attribute definitions', href: '/attribute-defs' },
  { step: 2, label: 'Categories (root → child)', href: '/categories' },
  { step: 3, label: 'Category attributes (link defs; mark variant axes)', href: '/category-attrs' },
  { step: 4, label: 'Brands', href: '/brands' },
  { step: 5, label: 'Products', href: '/products/create' },
  { step: 6, label: 'Product attributes', href: '/products', note: 'Product detail → attributes' },
  { step: 7, label: 'Variants', href: '/products', note: 'Product detail → add variant' },
  { step: 8, label: 'Variant attributes (axes)', href: '/products', note: 'Variant detail → attributes' },
  { step: 9, label: 'Approve pending catalog', href: '/catalog-pending', note: 'Required after bulk import — items start Inactive' },
  { step: 10, label: 'Store listing (price + stock)', href: '/stores', note: 'Seller app, or admin Store → Variants CSV' },
  { step: 11, label: 'Fare / gateway (if needed)', href: '/fare' },
  { step: 12, label: 'Invoice settings', href: '/invoice-settings' }
];

function GuideTable({ headers, rows }) {
  return (
    <Box sx={{ overflowX: 'auto', mx: -0.5 }}>
      <Table size="small" sx={{ mt: 1.5, minWidth: 220, '& td, & th': { borderColor: 'divider' } }}>
        <TableHead>
          <TableRow>
            {headers.map((h) => (
              <TableCell key={h} sx={{ fontWeight: 600 }}>
                {h}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={i}>
              {row.map((cell, j) => (
                <TableCell key={j} sx={{ verticalAlign: 'top' }}>
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}

function DontList({ items }) {
  return (
    <Box component="ul" sx={{ m: 0, pl: 2.5, mt: 1 }}>
      {items.map((item) => (
        <Typography key={item} component="li" variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
          {item}
        </Typography>
      ))}
    </Box>
  );
}

function useGuideGo() {
  const router = useRouter();
  return (href) => {
    if (!href) return;
    router.push(href);
  };
}

function GuideButton({ href, children, ...props }) {
  const go = useGuideGo();
  return (
    <Button
      {...props}
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        go(href);
      }}
    >
      {children}
    </Button>
  );
}

function GuideTextLink({ href, children, sx, ...props }) {
  const go = useGuideGo();
  return (
    <Typography
      {...props}
      component="a"
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        go(href);
      }}
      sx={{ color: 'primary.main', textDecoration: 'none', cursor: 'pointer', '&:hover': { textDecoration: 'underline' }, ...sx }}
    >
      {children}
    </Typography>
  );
}

function Section({ title, defaultExpanded, children }) {
  return (
    <Accordion
      defaultExpanded={defaultExpanded}
      disableGutters
      elevation={0}
      sx={{ border: '1px solid', borderColor: 'divider', '&:before': { display: 'none' }, mb: 1.5, borderRadius: 1, overflow: 'hidden' }}
    >
      <AccordionSummary expandIcon={<DownOutlined style={{ fontSize: 12 }} />}>
        <Typography variant="h5">{title}</Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ pt: 0 }}>{children}</AccordionDetails>
    </Accordion>
  );
}

export function AdminDataGuideContent() {
  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="body1" color="text.secondary">
          Use the same naming, structure, and pricing rules every time so apps, search, and checkout stay consistent. Open this guide from any screen (header document icon → right panel) or the full page. Expand a section when you need detail — start with Golden rules.
        </Typography>
      </Box>

      <Section title="Golden rules" defaultExpanded>
        <Alert severity="info" sx={{ mb: 1.5 }}>
          Read these before creating brands, categories, products, or fare rules.
        </Alert>
        <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
          {[
            'Attribute definitions first — never invent attribute codes on a product without creating the def and linking it to the category (or a parent).',
            'Slug is permanent identity — lowercase, no spaces. Prefer underscores for new catalog items (louis_philippe). Forms often auto-fill hyphens — edit before Save if you want underscores.',
            'Display name — Title Case: Louis Philippe (not all lowercase or ALL CAPS).',
            'Record status — use Active for anything customers should see. Inactive/Archived hides from normal browse.',
            'Do not duplicate — search before creating. Brand name+slug, category slug, product slug, variant SKU must be unique.',
            'Sellers list products — admin builds catalog; a store listing (price + stock) is what sells. Admin MRP alone does not sell.',
            'Bulk import creates Inactive rows — approve them in Pending catalog before customers can see them.',
            'Fare must exist — keep active default category fare bands and gateway bands covering ₹0 upward, or checkout fails with NO_FARE_RULE.',
            'Screen Guard is special — live root slug is screen-guard (hyphens). Do not rename. Only direct children of that root count as Screen Guard for fare, seller catalog, and riders.',
            'Access is role-based — menu items and Save/Delete follow the user’s role (Create / Read / Modify / Delete). Super Admin always has full access.'
          ].map((rule) => (
            <Typography key={rule} component="li" variant="body2" sx={{ mb: 1 }}>
              {rule}
            </Typography>
          ))}
        </Box>
      </Section>

      <Section title="Things to take care of" defaultExpanded>
        <Alert severity="warning" sx={{ mb: 1.5 }}>
          Use this when something looks fine in admin but fails in the app or at checkout.
        </Alert>
        <GuideTable
          headers={['Area', 'Take care']}
          rows={[
            ['Visibility', 'Product, variant, brand, category, images, and store listing must all be Active.'],
            ['Sellable price', 'Customer pays store listing price, not admin variant MRP / sale price.'],
            ['Stock', 'Listing without stock (or Inactive listing) will not sell.'],
            ['Attribute chain', 'Def → linked on category (or ancestor) → filled on product and/or variant. Axis values go on variants.'],
            ['Max 3 axes', 'System blocks a 4th variant axis. Plan Color / Storage / Model carefully.'],
            ['Allowed values', 'If the def has an allowed list, values must match exactly or save fails.'],
            ['Images', 'JPEG / PNG / WebP / GIF only (HEIC, SVG fail). Prefer ~512×512 logos. Set one primary image.'],
            ['Fare bands', 'Half-open: min ≤ cart < max. No gaps from ₹0. No overlapping active bands.'],
            ['Fare “active”', 'Rule needs Active record status and is_active on. Prefer new band + deactivate old.'],
            ['GST on fees', 'Amounts are GST-inclusive. GST % only splits tax inside the fee — does not add on top.'],
            ['Mixed cart', 'Platform & delivery across groups: MAX. Seller platform %: SUM. Service fee: sum of fee × qty.'],
            ['Category fares', 'Any category can own platform/delivery/km/service. Lookup: exact → parents → Default. Mixed cart: MAX delivery/platform, SUM seller %.'],
            ['SG sellers', 'Store/seller needs can_sell_screen_guard or they will not see SG catalog.'],
            ['SG riders', 'SG orders need a screen-guard-capable rider or assignment can fail.'],
            ['SG tree depth', 'Put device/type as direct children of screen-guard. Grandchildren are not treated as SG.'],
            ['Bulk import', 'CSV/ZIP creates Inactive brands/categories/products/variants. Approve in Pending catalog or they stay hidden.'],
            ['Listing CSV update', 'Store → Variants download queues a full filtered export. Reupload updates by listing id (not SKU). Failed rows are an errors CSV on the jobs list.'],
            ['Missing menu item', 'Usually the role lacks Read on that resource — not a missing page. Super Admin sees everything.']
          ]}
        />
      </Section>

      <Section title="Naming cheat sheet">
        <GuideTable
          headers={['Field', 'Rule', 'Example']}
          rows={[
            ['Name', 'Title Case', 'Louis Philippe'],
            ['Slug (new catalog)', 'lowercase + underscores', 'louis_philippe'],
            ['Screen Guard root', 'Live slug — do not change', 'screen-guard'],
            ['SG child name', 'Parent Child (title case)', 'Screen Guard Tempered'],
            ['Attribute code', 'lowercase snake_case', 'storage_gb, color_name'],
            ['SKU', 'UPPERCASE segments, unique', 'LP-BLU-128'],
            ['Sort letter (brands)', 'Single A–Z / 0–9 / #', 'L for Louis Philippe']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          Uniqueness
        </Typography>
        <DontList
          items={[
            'Brand: name and slug unique.',
            'Category: slug unique (names can collide — still avoid confusing duplicates).',
            'Product: slug unique.',
            'Variant: SKU unique; barcode unique if set.',
            'Attribute code: primary key — immutable after create.'
          ]}
        />
      </Section>

      <Section title="Setup order (always follow this)">
        <Alert severity="warning" sx={{ mb: 1.5 }}>
          Do not use Attribute groups or PLP configs for new production work (marked out of scope).
        </Alert>
        <Stack spacing={1}>
          {SETUP_STEPS.map((s) => (
            <Stack key={s.step} direction="row" alignItems="center" spacing={1.5} flexWrap="wrap">
              <Chip label={s.step} size="small" color="primary" sx={{ minWidth: 32 }} />
              {s.href ? (
                <GuideTextLink href={s.href} variant="body2">
                  {s.label}
                </GuideTextLink>
              ) : (
                <Typography variant="body2">{s.label}</Typography>
              )}
              {s.note && (
                <Typography variant="caption" color="text.secondary">
                  {s.note}
                </Typography>
              )}
            </Stack>
          ))}
        </Stack>
        <Box
          sx={{
            mt: 2,
            p: 2,
            bgcolor: 'grey.50',
            borderRadius: 1,
            fontFamily: 'monospace',
            fontSize: 13,
            lineHeight: 1.7,
            whiteSpace: 'pre-wrap',
            color: 'text.secondary'
          }}
        >
          {`Attribute defs
      ↓
Category + Category attrs (axes)
      ↓
Brand
      ↓
Product  →  Product attributes
      ↓
Variant  →  Variant attributes (axes)
      ↓
Optional: Bulk import (lands Inactive) → Pending catalog (approve)
      ↓
Store listing (price + stock) — seller app or admin CSV update`}
        </Box>
      </Section>

      <Section title="Where things live">
        <GuideTable
          headers={['Menu', 'What']}
          rows={[
            ['Dashboard', 'Home'],
            ['Operations', 'Orders, deliveries, riders, support tickets'],
            ['Network', 'Stores, sellers, customers'],
            ['Catalog', 'Products, variants, brands, categories, bulk import, pending hub, attribute defs, category attrs'],
            ['Marketing', 'Banners, push notifications, campaigns, promotions, FAQs'],
            ['Finance', 'Payments, refunds, payouts, fare, invoice settings'],
            ['Apps', 'Public app download hub (customer / seller / rider APKs)'],
            ['Admin', 'Users, roles, permissions, webhooks, audit logs']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          Header
        </Typography>
        <DontList
          items={[
            'Name + role opens your profile.',
            'Document icon opens this guide as a right panel on any screen. Expand opens the full page (/admin-data-guide).',
            'Fullscreen toggles the browser window. Logout asks to confirm.'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          Still reachable by URL (not in the sidebar)
        </Typography>
        <DontList
          items={[
            'Carts, service areas, addresses, attribute groups, PLP configs — do not use groups/PLP for new production work.',
            'APK manage history: /app-releases/customer, /seller, /rider (also from “Manage history” on the public hub). Soft/force policy: /app-updates.'
          ]}
        />
      </Section>

      <Section title="1. Attribute definitions">
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Create these before categories are fully wired and before products.{' '}
          <GuideTextLink href="/attribute-defs" variant="body2">
            Open Attribute defs
          </GuideTextLink>
        </Typography>
        <GuideTable
          headers={['Field', 'Rule']}
          rows={[
            ['Code', 'Permanent. a-z, 0-9, _, ., - only. Cannot change after create.'],
            ['Name', 'Human label: Color, Storage (GB)'],
            ['Data type', 'Prefer text / int / decimal / bool / json'],
            ['Unit', 'Optional: GB, mm, mAh'],
            ['Allowed values', 'Optional. If set, product/variant values must match exactly'],
            ['Status', 'Active']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          Take care
        </Typography>
        <DontList
          items={[
            'Decide codes once — typos become permanent (color vs colour).',
            'Keep units consistent (storage_gb, not sometimes storage).',
            'For pickers, either use allowed values or free text — mixed discipline causes save errors later.'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          What not to do
        </Typography>
        <DontList
          items={[
            'Do not create Color and colour as two codes.',
            'Do not put spaces in codes.',
            'Do not delete a def that products already use.',
            'Do not change data type after products have values.'
          ]}
        />
      </Section>

      <Section title="2. Brands">
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          <GuideTextLink href="/brands" variant="body2">
            Open Brands
          </GuideTextLink>
        </Typography>
        <GuideTable
          headers={['Field', 'Rule']}
          rows={[
            ['Name', 'Title Case: Louis Philippe'],
            ['Slug', 'louis_philippe (edit if auto-slug used hyphens)'],
            ['Sort letter', 'Usually first letter of name (L)'],
            ['Description', 'Clear spelling; no spam keywords'],
            ['Logo', 'Prefer 512 × 512, PNG or WebP, square'],
            ['Status', 'Active']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          Take care
        </Typography>
        <DontList
          items={[
            'Inactive brand hides products that depend on it in customer browse.',
            'Logo must be JPEG / PNG / WebP / GIF.',
            'Bulk-imported brands stay Inactive until approved in Pending catalog → Brands.'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          What not to do
        </Typography>
        <DontList
          items={[
            'Do not upload a stretched or tiny logo and “fix later.”',
            'Do not reuse another brand’s slug or name.',
            'Do not leave name in ALL CAPS unless that is the real trademark style.'
          ]}
        />
      </Section>

      <Section title="3. Categories & Screen Guard">
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          <GuideTextLink href="/categories" variant="body2">
            Open Categories
          </GuideTextLink>
        </Typography>
        <Typography variant="subtitle2" sx={{ mt: 1 }}>
          Root category
        </Typography>
        <GuideTable
          headers={['Field', 'Rule']}
          rows={[
            ['Name', 'Title Case: Screen Guard'],
            ['Slug', 'Screen Guard root must stay screen-guard. Other roots: prefer lower_underscore'],
            ['Parent', 'None'],
            ['Level', '0 (Root)'],
            ['Status', 'Active']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Child category
        </Typography>
        <GuideTable
          headers={['Field', 'Rule']}
          rows={[
            ['Name', 'Parent Child — e.g. Screen Guard Tempered'],
            ['Slug', 'Unique; e.g. screen-guard-tempered'],
            ['Parent', 'Select the parent category'],
            ['Level', '1 (Sub) for direct children'],
            ['Status', 'Active']
          ]}
        />
        <Alert severity="error" sx={{ mt: 2 }}>
          <strong>Screen Guard (critical):</strong> live root slug is <code>screen-guard</code> — do not rename. Put device/type trees as <strong>direct children</strong> only. Grandchildren are generally not treated as Screen Guard for fare, seller visibility, or rider matching.
        </Alert>
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          What not to do
        </Typography>
        <DontList
          items={[
            'Do not create orphan children with no parent when they belong under a root.',
            'Do not set Level 0 on a category that has a parent.',
            'Do not create overlapping names that confuse sellers.',
            'Do not put Screen Guard products under a non-SG category for convenience.'
          ]}
        />
      </Section>

      <Section title="4. Category attributes / axes">
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Links attribute defs to a category and decides PLP filters and variant pickers.{' '}
          <GuideTextLink href="/category-attrs" variant="body2">
            Open Category attrs
          </GuideTextLink>
        </Typography>
        <GuideTable
          headers={['Field', 'Meaning']}
          rows={[
            ['Category', 'Attrs apply here; children inherit axes from parents'],
            ['Attribute code', 'Must already exist in Attribute defs'],
            ['Required', 'Must be filled when used'],
            ['Variant axis', 'Shopper chooses this to pick a variant (Color, Storage, …)'],
            ['Filterable / Searchable', 'Browse/search behaviour']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Axis rules
        </Typography>
        <DontList
          items={[
            'Maximum 3 variant axes per category (hard limit).',
            'Set axes before adding many variants.',
            'Product/variant attribute codes must be allowed on the product’s category or an ancestor.'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          What not to do
        </Typography>
        <DontList
          items={[
            'Do not mark more than 3 axes.',
            'Do not mark every attribute as an axis (only true choice dimensions).',
            'Do not add variant attributes for codes not linked to the category chain.',
            'Do not change axes after hundreds of variants without a cleanup plan.'
          ]}
        />
      </Section>

      <Section title="5. Products & variants">
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          <GuideTextLink href="/products" variant="body2">
            Open Products
          </GuideTextLink>
        </Typography>
        <GuideTable
          headers={['Field', 'Rule']}
          rows={[
            ['Name', 'Title Case product name'],
            ['Slug', 'lowercase + underscores (edit auto-hyphen if needed)'],
            ['Brand', 'Select existing Active brand'],
            ['Category', 'Most specific category (prefer child over root)'],
            ['Description', 'Accurate; no fake claims'],
            ['Images', 'JPEG/PNG/WebP/GIF; set one primary'],
            ['Status', 'Active when ready to sell']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Then on product detail
        </Typography>
        <DontList
          items={[
            'Product attributes — specs the same for all variants.',
            'Add variant(s) — each sellable SKU.',
            'Open each variant → Variant attributes — especially axis values.'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Variants
        </Typography>
        <GuideTable
          headers={['Field', 'Rule']}
          rows={[
            ['SKU', 'Unique across the whole catalog'],
            ['MRP / Sale price', 'Catalog anchors only — store listing price is what customers pay'],
            ['Barcode / GTIN', 'Optional; unique if set'],
            ['Status', 'Active'],
            ['Tax', 'Grocery prices include GST. Restaurant dishes have their own GST, added at checkout.']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          What not to do
        </Typography>
        <DontList
          items={[
            'Do not create a product with no category/brand “to fill later” if it will go live.',
            'Do not put axis values only in the description — use variant attributes.',
            'Do not create duplicate products for each color; use one product + many variants.',
            'Do not leave the product Active while all variants are Inactive.',
            'Do not reuse SKUs or leave axis attributes empty.',
            'Do not expect admin-only MRP to sell the item — seller must list it.'
          ]}
        />
      </Section>

      <Section title="6. How category “axis” works">
        <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
          {[
            'Define attributes once (color_name, storage_gb, …).',
            'Attach them to a category and tick Variant axis for the ones shoppers choose.',
            'Each variant gets concrete values for those axes.',
            'The app builds the picker from those axes (e.g. Color × Storage).',
            'Child categories can reuse parent axes so you do not re-link everything.'
          ].map((t) => (
            <Typography key={t} component="li" variant="body2" sx={{ mb: 0.75 }}>
              {t}
            </Typography>
          ))}
        </Box>
        <Alert severity="warning" sx={{ mt: 1.5 }}>
          If axes are wrong, filters and “choose options” screens break even if names look fine.
        </Alert>
      </Section>

      <Section title="7. Bulk import & pending catalog">
        <Alert severity="info" sx={{ mb: 1.5 }}>
          Bulk import creates catalog rows as Inactive. They do not go live until you approve them.
        </Alert>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          <GuideTextLink href="/catalog-bulk-import" variant="body2">
            Open Bulk import
          </GuideTextLink>
          {' · '}
          <GuideTextLink href="/catalog-pending" variant="body2">
            Open Pending catalog
          </GuideTextLink>
        </Typography>
        <GuideTable
          headers={['Step', 'What']}
          rows={[
            ['File', 'ZIP with catalog.csv + images/, or CSV alone if every image is an http(s) URL. Queue the job — you can leave the page.'],
            ['Result', 'New brands, categories, products, and variants are Inactive. Duplicate SKUs fail that row only. Download the result/errors CSV from the jobs list.'],
            ['Approve', 'Pending catalog hub — tabs: Brands, Categories, Products, Variants, Images.'],
            ['Tabs', '/catalog-pending?tab=brands (or categories / products / variants / images). Old /catalog-pending/brands URLs redirect.'],
            ['Access', 'You need Modify on the matching resource (brand / category / product) to see that tab.']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          What not to do
        </Typography>
        <DontList
          items={[
            'Do not skip Pending catalog after an import — Inactive items stay hidden in apps.',
            'Do not re-import the same SKUs to “fix” a failed row; fix the CSV and retry only failed rows.',
            'Do not approve a product while its brand, category, or images are still pending.'
          ]}
        />
      </Section>

      <Section title="8. Seller listing & store variant CSV">
        <Alert severity="info" sx={{ mb: 1.5 }}>
          Admin catalog ≠ buyable inventory. Customers need a store listing with price + stock.
        </Alert>
        <GuideTable
          headers={['Step', 'Who', 'What']}
          rows={[
            ['Catalog', 'Admin', 'Brand, category, product, variants, attrs, images — Active (or approved from pending)'],
            ['Listing', 'Seller app or admin', 'Store + variant → price + stock + listing Active'],
            ['SG permission', 'Admin on store/seller', 'Enable can_sell_screen_guard for Screen Guard sellers']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Admin bulk update (existing listings only)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          On a live store, open the <strong>Variants</strong> tab.{' '}
          <GuideTextLink href="/stores" variant="body2">
            Open Stores
          </GuideTextLink>
        </Typography>
        <GuideTable
          headers={['Action', 'Rule']}
          rows={[
            ['Filter / page', 'Search, stock (in/out), listing Active/Inactive. Grid paging is for browsing only.'],
            ['Download', 'Queues a CSV of every listing matching the current filters (not just this page). Optional: download selected rows on this page only. Keep the id column — updates match by listing id, not SKU.'],
            ['Edit', 'You may change price_rupee, mrp_rupee, max_per_order, stock_status (in/out), max_order_qty, record_status (1 active / 2 inactive / 3 archived). sku and product_name are labels only.'],
            ['Reupload', 'Queues a background update. Does not create listings. No row cap. Demo stores: download only. Failed rows: Download errors on the CSV jobs list.'],
            ['Bulk add listings', 'Store → Bulk upload. CSV sku, price, mrp creates store_variant rows (does not create catalog products). Same jobs list. Demo stores: no.'],
            ['Price', 'price_rupee is required and > 0. If mrp is set, price cannot exceed MRP. max_per_order 1–50.']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          Take care
        </Typography>
        <DontList
          items={[
            'After creating a new variant, someone must list that SKU — old listings do not auto-cover new variants. CSV update will not add missing SKUs.',
            'Do not drop or rewrite the id column. A new id, or an id from another store, fails that row.',
            'Screen Guard orders need riders flagged for screen-guard work, or assignment can fail (NO_SCREEN_GUARD_RIDER).',
            'Check Stores / Sellers for the can_sell_screen_guard flag when SG catalog is missing in the seller app.'
          ]}
        />
      </Section>

      <Section title="8a. Restaurant menu CSV">
        <Alert severity="info" sx={{ mb: 1.5 }}>
          Restaurant menus are not grocery listings. Use Store → <strong>Menu</strong> tab for CSV — do not use
          Variants bulk download/update or Bulk upload for restaurant dishes.
        </Alert>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          One CSV row = one dish variant. Manual restaurants can import/update; Petpooja-linked stores can
          export only (structure is sync-owned). Sellers also edit dishes in the seller app when{' '}
          <strong>menu_source=manual</strong>.
        </Typography>
        <GuideTable
          headers={['Column', 'Meaning']}
          rows={[
            ['listing_id', 'Store variant UUID. Required for update; leave empty on import create.'],
            ['section', 'Menu section name (created if missing on import/update).'],
            ['dish_name', 'Dish / product name. Import groups rows by section + dish_name.'],
            ['variant_name', 'Half / Full / Regular / free-form name.'],
            ['dietary', 'veg | non-veg | egg'],
            ['price_rupee', 'Selling price in ₹ (> 0). tax_inclusive says whether it includes GST.'],
            ['packing_rupee', 'Per-variant line packing ₹ (in addition to store packing when applicable).'],
            ['gsts', 'GST as name:value, such as cgst:2.5%, sgst:2.5%. Use none for no GST. Required on import; blank keeps the current GST on update.'],
            ['tax_inclusive', 'TRUE if the typed price includes GST, FALSE if not. Needed whenever a price is given. Prices are always saved without GST.'],
            ['description', 'Dish description (same across variants of a dish).'],
            ['stock_status', 'in / out'],
            ['record_status', '1 active / 2 inactive / 3 archived (update).']
          ]}
        />
        <GuideTable headers={['dish_name', 'price_rupee', 'gsts', 'tax_inclusive', 'Saved as']} rows={GST_CSV_EXAMPLES} />
        <GuideTable
          headers={['GST rule', 'Detail']}
          rows={[
            ['GST list', 'Catalog → GST list shows every GST and how many dishes use it. Changing a value changes all those dishes for new orders.'],
            ['Petpooja GST', 'Comes from Petpooja and cannot be edited here. A dish whose tax is missing in Petpooja is hidden from customers.'],
            ['Food GST paid by', 'Store edit. Restaurant: GST goes to its payout. Platform: FlyMyStore keeps the GST and pays it.'],
            ['TCS %', 'Store edit. Deducted from the payout only when the restaurant pays the GST. 0 means no TCS.']
          ]}
        />
        <GuideTable
          headers={['Action', 'Rule']}
          rows={[
            ['Export', 'Store → Menu → Export. Background job; download from restaurant menu CSV jobs list.'],
            ['Update', 'Match by listing_id. Updates price, packing, GST, stock, status, names, section, dietary, description.'],
            ['Import', 'Manual restaurants only. Creates sections/dishes/variants. Empty listing_id.'],
            ['Store packing', 'Order/item packing rule lives on store edit → integration_meta.packing (restaurant stores), separate from per-line packing_rupee.']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          Take care
        </Typography>
        <DontList
          items={[
            'Do not use grocery STORE_VARIANT_* CSV jobs or Bulk upload to create restaurant menu dishes.',
            'Do not import or restructure Petpooja menus via CSV — export is for inspection only.',
            'After an import, check “New GST” in the job summary: a typing mistake such as cgts creates a wrong GST.',
            'Line packing_rupee stacks with store packing when the store rule applies.'
          ]}
        />
      </Section>

      <Section title="9. Fare and pricing">
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Checkout adds platform fee, delivery, optional service/install fee, km surcharge, and payment gateway share — not only item price.{' '}
          <GuideTextLink href="/fare" variant="body2">
            Open Fare
          </GuideTextLink>
        </Typography>
        <GuideTable
          headers={['Type', 'What it controls']}
          rows={[
            ['Category fare', 'Platform fee, delivery, service fee, km slabs, seller %. Default (no category) or one category.'],
            ['Gateway fare', 'Payment gateway % by cart value band. Also required — missing gateway → NO_FARE_RULE.']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Order value bands
        </Typography>
        <DontList
          items={[
            'Half-open range: min ≤ amount < max (₹ in UI; stored as paisa).',
            'No overlapping active bands for the same category (or two defaults), or for gateway.',
            'No gaps from ₹0 — a ₹50 cart with first band starting at ₹100 fails.',
            'Prefer new band + deactivate old (or Clone then edit).'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Default vs category-specific fares
        </Typography>
        <DontList
          items={[
            'Default (category empty): fallback when the product category and its parents have no matching fare band.',
            'Any category fare (phones, accessories, Screen Guard, etc.) forms its own platform/delivery/km/service group.',
            'Lookup for every group: exact category → parents → Default.',
            'An explicit matched row (including ₹0 fees) is kept — it does not keep falling back to parents.'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Mixed cart
        </Typography>
        <DontList
          items={[
            'Customer platform fee & delivery across groups: take the higher (MAX).',
            'Seller platform %: SUM of each group’s (subtotal × %).',
            'Service / install: sum of (fee × qty) per matching rules.'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Who pays what
        </Typography>
        <GuideTable
          headers={['Charge', 'Who']}
          rows={[
            ['Item price', 'Customer → store/seller'],
            ['Customer platform fee', 'Customer → platform'],
            ['Customer delivery', 'Customer → delivery side'],
            ['Service / install fee (× qty)', 'Customer → typically rider'],
            ['Km surcharge', 'Customer (store → delivery address; slabs on the category fare)'],
            ['Gateway %', 'Split per rules (customer and/or seller)'],
            ['Seller platform %', 'Deducted from seller'],
            ['Seller delivery amount', 'Deducted from seller per rules']
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Km surcharge
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Distance is store location → customer delivery address (not device GPS). Max deliverable distance is 40 km; beyond that checkout fails with NOT_DELIVERABLE. Slabs live on the category fare; mixed cart uses the fare with the higher customer delivery.
        </Typography>
        <DontList
          items={[
            'Free until the lowest slab’s Min km — not a hard-coded “always free under 5 km”. First slab Min 5 → ≤ 5 km is ₹0. Slab starting at 1 → free only below 1 km.',
            'Inside a slab: charge that ₹ when distance is above Min km and up to Max km.',
            'Gap between slabs (e.g. 10–30 with no row): previous slab continues until the next slab starts.',
            'Past the last slab’s Max but still ≤ 40 km: previous slab continues.',
            'No km slabs on that fare: surcharge stays ₹0 (base delivery still applies).'
          ]}
        />
        <GuideTable
          headers={['Distance (example)', 'Result']}
          rows={[
            ['≤ 5 km (first Min = 5)', '₹0 free'],
            ['5–7 km', 'First slab ₹'],
            ['7–10 km', 'Second slab ₹'],
            ['10–30 km (no row)', 'Still second slab ₹ (carry forward)'],
            ['30–40 km', 'That slab ₹'],
            ['> 40 km', 'Not deliverable']
          ]}
        />
        <Alert severity="info" sx={{ mt: 2 }}>
          GST on fare is GST-inclusive. The GST % splits tax inside the fee; it does not add extra on top. For gateway, enter the inclusive recovery % you want covered (often ~ gateway fee + GST).
        </Alert>
        <Typography variant="body2" sx={{ mt: 1.5 }}>
          Platform invoice settings (
          <GuideTextLink href="/invoice-settings" variant="body2">
            /invoice-settings
          </GuideTextLink>
          ) are for platform fee invoices — not product item GST.
        </Typography>
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
          What not to do (fare)
        </Typography>
        <DontList
          items={[
            'Do not leave no active default covering low carts — NO_FARE_RULE.',
            'Do not leave no active gateway bands — same error.',
            'Do not create overlapping active bands.',
            'Do not treat GST % as “add 18% on top” of an inclusive fee.',
            'Do not assume only Default/Screen Guard control delivery — any active category fare applies via exact → parents → default.',
            'Do not expect a hard free band of 5 km if lowest slab Min is different — free follows lowest Min km.',
            'Do not leave gaps if you want a new rate there — gaps keep the previous slab; add a row when the rate should change.',
            'Do not rely on km surcharge if store geom or address lat/lng is missing — distance becomes 0 and stays free.'
          ]}
        />
      </Section>

      <Section title="10. Images & uploads">
        <GuideTable
          headers={['Rule', 'Detail']}
          rows={[
            ['Allowed types', 'JPEG, PNG, WebP, GIF only'],
            ['Size', 'Up to 100MB per catalog image (keep logos/product shots reasonable)'],
            ['Count', 'Multi-upload up to 10 files per request'],
            ['Primary', 'Set one primary image per product/variant when selling'],
            ['Avoid', 'HEIC (iPhone default), SVG, PDF as product images — they fail server-side']
          ]}
        />
      </Section>

      <Section title="11. Record status">
        <GuideTable
          headers={['Status', 'Use when', 'App effect']}
          rows={[
            ['Active', 'Live in apps', 'Visible / usable in customer browse & cart'],
            ['Inactive', 'Temporarily hidden', 'Hidden from normal apps; keep data'],
            ['Archived', 'Soft-retired', 'Prefer this over deleting']
          ]}
        />
        <DontList
          items={[
            'Fare also needs is_active on (not only Active status).',
            'Store listings have a separate Active/Inactive listing status.'
          ]}
        />
      </Section>

      <Section title="12. Common problems → what to check">
        <GuideTable
          headers={['Symptom', 'Check']}
          rows={[
            ['Product not in customer app', 'Product / variant / brand / category / images all Active? Correct category?'],
            ['Can’t buy / no price', 'Store listing exists? Listing Active? Stock > 0? This exact variant listed?'],
            ['Checkout NO_FARE_RULE', 'Default category fare + gateway cover this cart value? Both Active + is_active?'],
            ['Km surcharge always ₹0', 'Store geom set? Address lat/lng? Distance above lowest slab Min? Slabs on the delivery fare?'],
            ['Checkout NOT_DELIVERABLE', 'Customer farther than 40 km from store?'],
            ['Options picker empty / wrong', '≤3 axes on category? Axis attrs filled on each variant? Codes linked on category chain?'],
            ['Attribute save rejected', 'Allowed values? Code linked to category? Wrong data type?'],
            ['Image upload fails', 'HEIC/SVG? File too large?'],
            ['Seller can’t see Screen Guard', 'can_sell_screen_guard on? Categories under screen-guard root?'],
            ['Rider not assignable for SG', 'Rider flagged for screen-guard capability?'],
            ['Duplicate create error', 'Search existing slug / SKU / brand name before retry'],
            ['Imported items not in app', 'Pending catalog — still Inactive? Approve brand + category + product + variant + images.'],
            ['Listing CSV “not found”', 'id must be this store’s listing UUID. Do not create new rows; download from Variants, edit, reupload.'],
            ['CSV update ignored SKU', 'sku/product_name are labels. Only id + price/mrp/stock/max fields are written.'],
            ['Menu item missing', 'Role lacks Read on that resource. Super Admin bypasses. Hidden URLs (carts, PLP, etc.) are not in the sidebar on purpose.'],
            ['Cannot approve pending', 'Need Modify on brand/category/product. Tabs you cannot modify are hidden.'],
            ['Cannot Save / Delete', 'Role needs Create / Modify / Delete on that resource — Read-only roles can open the page but not change it.']
          ]}
        />
      </Section>

      <Section title="13. Quick checklist before Save">
        <Typography variant="subtitle2">Brand</Typography>
        <DontList items={['Name Title Case', 'Unique slug', 'Sort letter correct', 'Logo ~512×512, allowed format', 'Status Active']} />
        <Typography variant="subtitle2" sx={{ mt: 1.5 }}>
          Category
        </Typography>
        <DontList
          items={[
            'Name Title Case (child = Parent Child)',
            'Unique slug (SG root stays screen-guard)',
            'Parent + Level correct (SG children = direct under root)',
            'Category attrs / axes set (≤ 3 axes)'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 1.5 }}>
          Product
        </Typography>
        <DontList
          items={[
            'Brand + category set and Active',
            'Product attrs added where needed',
            'At least one Active variant with axis attrs filled',
            'Primary image set',
            'Seller will list on store (price + stock)',
            'If SG: seller has can_sell_screen_guard'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 1.5 }}>
          Bulk import / listings
        </Typography>
        <DontList
          items={[
            'After ZIP/CSV import: approve every pending tab that has rows',
            'Store listing exists for each live SKU',
            'If using Variants CSV: id column intact, live store (not demo). Download/update are background jobs — check the CSV jobs list'
          ]}
        />
        <Typography variant="subtitle2" sx={{ mt: 1.5 }}>
          Fare
        </Typography>
        <DontList
          items={[
            'Default bands cover ₹0+ with no gaps/overlaps',
            'Gateway bands exist similarly',
            'SG fare present if SG fees differ',
            'GST treated as inclusive',
            'Km slabs: free = lowest Min km; gaps carry previous; store + address coords set'
          ]}
        />
      </Section>

      <Section title="14. Roles & permissions">
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Each admin user needs a role. The role is a matrix of resources (Orders, Brands, Stores, …) × Create / Read / Modify / Delete.{' '}
          <GuideTextLink href="/roles" variant="body2">
            Open Roles
          </GuideTextLink>
          {' · '}
          <GuideTextLink href="/users" variant="body2">
            Open Users
          </GuideTextLink>
        </Typography>
        <GuideTable
          headers={['Rule', 'Detail']}
          rows={[
            ['Super Admin', 'Role code SUPER_ADMIN always has full access. Do not strip that role from the last super user.'],
            ['New user', 'Role is required on create. A user with no role cannot use gated screens.'],
            ['Read', 'See the menu item and open the page / list.'],
            ['Create', 'Add button and create APIs (including catalog bulk import).'],
            ['Modify', 'Edit, approve pending catalog, fare, store listing CSV update.'],
            ['Delete', 'Remove / purge.'],
            ['Permission catalog', 'Names are the resource keys the app uses. Do not rename live rows to “fix labels” — edit the description instead.']
          ]}
        />
        <DontList
          items={[
            'If someone cannot see Catalog → Pending, grant Modify on brand, category, or product — not a new menu item.',
            'Demo/tester admins write to demo data only (green header banner). Listing CSV update is download-only on demo stores.'
          ]}
        />
      </Section>

      <Section title="15. App releases & updates">
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          <GuideTextLink href="/app-releases" variant="body2">
            /app-releases
          </GuideTextLink>{' '}
          is the APK download hub (public). Soft / force store update policy is separate at{' '}
          <GuideTextLink href="/app-updates" variant="body2">
            /app-updates
          </GuideTextLink>{' '}
          (login required).
        </Typography>
        <DontList
          items={[
            'Use “Manage history” on the APK hub (or /app-releases/customer, /seller, /rider) to upload builds — those pages require login.',
            'Set minimum supported (force) and recommended (soft) on /app-updates. At or above recommended → no prompt. Do not set recommended to every store release unless you want to nudge everyone.',
            '/downloads is the older public APK URL and still works.'
          ]}
        />
      </Section>

      <Section title="16. When to call engineering">
        <DontList
          items={[
            'Renaming or deleting live slug screen-guard',
            'Changing how fare inheritance or mixed-cart max/sum works',
            'Needing more than 3 variant axes',
            'Changing Screen Guard membership rules (e.g. deep grandchildren)',
            'Renaming permission catalog keys or changing how CRUD maps to APIs'
          ]}
        />
      </Section>

      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
        Follow this guide for every new brand, category, and product. Consistency keeps customer, seller, and rider apps working together.
      </Typography>
    </Stack>
  );
}

export default function AdminDataGuideView() {
  return (
    <MainCard border={false} boxShadow>
      <AdminDataGuideContent />
    </MainCard>
  );
}
