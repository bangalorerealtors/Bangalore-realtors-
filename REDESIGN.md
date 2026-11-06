# Redesign + properties filters

Run `npm install` (no new dependencies) then `npm run dev`. Nothing in the database changes.

## Design direction
- Colours come from the logo: ink black, antique gold (#A58450, sampled from the swoosh) and deep forest green for buttons and dark surfaces. The old mint green came from the template, not the brand.
- Newsreader (serif, headlines and prices) + Figtree (interface and body). Both load through `next/font/google`.
- One signature shape: arch-topped photos in the hero, with the logo's gold swoosh beneath them. Everything else is deliberately quiet.
- Light and dark themes both work. Colours are CSS variables in `src/app/globals.css`; change a value there and the whole site follows.
- New logo files: `public/images/header/logo-ink.png` and `logo-light.png` (the old `logo-dark.png` is an opaque white rectangle, and `logo.png` is black, so dark mode showed a black logo on a dark background).

## Properties page filters (`/properties`)
Search, property type, locality, bedrooms, budget, possession status, "possession by" year, size (sq ft), builder, hide sold out, sort, pagination (24 per page).
- Every option shows a live count, and counts react to the other filters. Options with no matching projects are not offered.
- State lives in the URL, so a filtered view can be bookmarked or sent on WhatsApp.
- Old links keep working (`?area=Whitefield`, `?bhk=2 BHK`, `?status=ready-to-move`, `?category=plot`).
- Mobile gets a "Filters" bottom sheet. An empty result suggests which single filter to remove.

How it works with your data:
- **Locality** groups the raw location text (e.g. "Hadosiddapura, off Sarjapur Road") into 13 recognisable areas. Rules are in `src/lib/localities.ts`; add a keyword there to move a project.
- **Budget** is read from the price text (`₹1.01 Cr to ₹1.51 Cr`) because `price_min/max` are empty after a CSV import. Projects with no price are left out when a budget is chosen.
- **Builder** merges spellings of the same builder ("SOBHA Limited" / "Sobha Developers"). "Not listed" is treated as no builder.
- The catalogue is fetched once and cached for 60 seconds (`src/lib/catalog.ts`), so filtering does not hit Supabase on every click.

## Decisions you may want to change
- **Sold-out projects.** About half of your listings are sold out. They show by default, sorted last, with a one-click "Hide sold out" switch. To hide them by default set `HIDE_SOLD_OUT_BY_DEFAULT = true` in `src/lib/propertyFilters.ts`.
- **Removed:** the Buy/Rent tab in the hero search (there are no rental listings), the footer newsletter box (it submitted nowhere), and the autoplay Pexels video and ticker strip. "Map view" is kept in the header.
- **Homepage localities** now show live counts and starting prices from your data. The old cards had made-up numbers ("240+ Properties").
- The About page copy is unchanged.

## Footer
"Designed by Unitechlabs" links to https://unitechlabs.io (opens in a new tab).

## Also fixed
- `src/lib/bulkImport.ts` did not recognise Mumbai, Goa or Coimbatore, so 7 projects outside Bangalore were imported as Bangalore. They are now detected (and skipped by "Skip projects outside Bangalore"). Rows already imported stay until you hide them.

## Things to know
- Listing photos are loaded from homznspace.com. If that site blocks hotlinking, photos will be replaced by a neutral placeholder rather than a broken image. Hosting your own copies (e.g. Supabase Storage) is the safer long-term option.
- Admin screens are untouched apart from inheriting the new button colour.

## Files
New: `src/lib/{localities,propertyFilters,catalog}.ts`, `src/components/Properties/Catalog/*`, `src/components/shared/CoverImage.tsx`, `src/components/Home/Hero/Finder.tsx`.
Rewritten: `globals.css`, root `layout.tsx`, Header, Footer, all Home sections, `PropertyCard`, properties list + detail pages, About, Contact, 404, accordion; popups restyled.
