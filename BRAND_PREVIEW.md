# Form & Field preview

This branch is a separate, provisional storefront for home lighting. The shopper journeys use React, Vite, React Router and the existing Redux cart and wishlist reducers. Catalog data lives in src/brand/catalog.js. Product imagery uses the generic lighting photos bundled with the repository.

## Run or publish

Run npm ci and npm run dev from this checkout. Run npm run build for a static build. npm run deploy publishes to the preview/form-field directory on the existing GitHub Pages publishing branch. The prefix and hash routes let the preview coexist with the original storefront. A full replacement of the publishing branch can remove the preview directory, so publish it again after such a deployment.

## Prepare a future brand

Update the name, catalog, images, typography and copy in src/brand, then set the title and description in index.html. Add the real brand's contact and policy information once available. Use an independent preview path and a different Redux persistence key for a different brand.

The preview uses sample stock and prices plus browser-local demo orders. Connect a future live store to an isolated Express and MongoDB deployment, with the correct Clerk and Razorpay environments. Keep existing product IDs and order snapshots compatible when migrating. Store image URLs or storage keys in MongoDB and serve the images separately. A product document can carry category, price, stock and optional specifications. Add only indexes needed by measured catalog queries and monitor database usage against the 250 MB budget.
