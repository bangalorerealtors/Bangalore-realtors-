# Bulk-upload fixes

Copy these files over the same paths in your project (they are all inside `src/`), then run `npm run dev` / redeploy.

## New files
- `src/lib/bulkImport.ts` – CSV parsing + cleaning rules (tested against your data)
- `src/lib/propertyCategories.ts` – one shared list of categories (apartment, villa, plot, office space, residential)

## Changed files
| File | What changed |
|---|---|
| `src/app/admin/properties/bulk/page.tsx` | Rewritten importer (see below) |
| `src/components/Admin/PropertyForm.tsx` | Category values now match the site's filters (it saved `villa`, the site filters on `luxury-villa`); same SBA / config parsing as the importer; image `referrerPolicy` |
| `src/app/(site)/properties/page.tsx` | Adds the **Plot** filter; the homepage search's *status* and *BHK* choices now actually filter |
| `src/app/(site)/properties/[slug]/page.tsx` | Shows the price text when there is no numeric range (it showed "Price on Request"); label "Super Built-up Area"; single-value area; image `referrerPolicy` |
| `src/app/admin/properties/page.tsx` | No longer crashes on empty builder/area; shows the price text; image `referrerPolicy` |
| `src/components/Home/Hero/index.tsx` | Property-type dropdown uses the shared categories |
| `src/components/Home/Properties/index.tsx` | "New Launches" now includes Under Construction and hides sold-out projects |
| `src/components/Properties/PropertyCard/index.tsx`, `src/components/Home/FeaturedProperty/FeaturedCarousel.tsx` | Image `referrerPolicy="no-referrer"` |
| `src/types/property.ts` | Adds `'plot'` category |

## What was wrong in the old importer
1. **Header mismatch** – a UTF-8 BOM (added by Excel) made the first header `\uFEFFBUILDER NAME`; headers had to match exactly; quoted multi-line cells broke the line splitter.
2. **Image URLs** – any URL containing `?id=` was rewritten as a Google Drive thumbnail (breaks normal image URLs).
3. **Plots** were saved as `plot`, which the site's types/filters did not know.
4. **Empty builder** was saved as `null` → the admin Properties page crashed on `.toLowerCase()`.
5. **SBA** used the 2nd number as the max (`2120, 2527, 2941` → max 2527) and could send decimals (`2353.06`) to an integer column.
6. **Re-importing wiped manual edits** (description, pros/cons, amenities, featured flag…).
7. Errors from the gallery-image insert were ignored and error messages were cut off on screen.

## New importer behaviour
- Tolerant headers (case/spacing/BOM/aliases), `;` or tab delimited files, embedded newlines.
- Cleans `&amp;`, glued `…CrSold out`, config lists (`1, 2, 2.5 and 3 BHK` → `1 BHK, 2 BHK, 2.5 BHK, 3 BHK`), SBA ranges.
- City read from LOCATION; option to skip projects outside Bangalore (on by default).
- Option to import sold-out projects as hidden (off by default).
- Existing slug → **update** (only the columns present in the CSV, empty cells never blank existing data). New slug → inserted in batches.
- Preview shows each image thumbnail and flags URLs that do not load.
- Per-row results with the full database error message.
