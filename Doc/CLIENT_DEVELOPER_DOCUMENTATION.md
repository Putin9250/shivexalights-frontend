# Shivexa Lighting Client Developer Documentation

**Source baseline** — `Client/` at commit `77033c6` and `Server/` at `a100f0f`. The source was inspected in the working checkout. Generated `dist/index.html` had an existing local edit. Examples use placeholder identities, keys and records. Paths are relative to the shared `main/` directory unless noted. The companion book covers the server's implementation and exact response codes. [Server Developer Documentation](./SERVER_DEVELOPER_DOCUMENTATION.md)

## Contents

1. [Client introduction](#1-client-introduction)
2. [Folder structure](#2-folder-structure)
3. [Entry point and initialization](#3-entry-point-and-initialization)
4. [Routing and navigation](#4-routing-and-navigation)
5. [Pages and screens](#5-pages-and-screens)
6. [Component architecture](#6-component-architecture)
7. [State management](#7-state-management)
8. [API integration](#8-api-integration)
9. [Forms and validation](#9-forms-and-validation)
10. [Client authentication](#10-client-authentication)
11. [Styles and UI architecture](#11-styles-and-ui-architecture)
12. [Assets and static resources](#12-assets-and-static-resources)
13. [Custom hooks and utilities](#13-custom-hooks-and-utilities)
14. [Interactions and data flow](#14-interactions-and-data-flow)
15. [Source walkthrough](#15-source-walkthrough)
16. [Execution and server integration](#16-execution-and-server-integration)
17. [Setup and deployment](#17-setup-and-deployment)
18. [Debugging guide](#18-debugging-guide)
19. [Extending the client](#19-extending-the-client)
20. [Technical reference and coverage](#20-technical-reference-and-coverage)

## 1. Client introduction

The client is the website code that runs in a browser. It gives shoppers a way to discover lighting, inspect product photos and sizes, manage a cart and wishlist, sign in, place an order, read articles and guides, and contact the shop. An administrator visits `/admin` to manage records and presentation through a separate sign-in flow. These screens share a build but use different layouts and access checks.

React components are functions that return UI. Props are values passed from a parent to a child. State is a value that changes over time and can trigger a rerender. Effects connect components to external systems such as the network, browser state and events. An HTTP API sends data to the browser in JSON, while MongoDB remains behind the server. The UI can calculate a displayed total from its cart, but checkout rechecks stock and amount at the backend.

| Technology or package | Locked version | Verified role |
| --- | --- | --- |
| React and ReactDOM | 18.3.1 each | Components, hooks, rendering and root mount. |
| React Router DOM | 7.18.7 | Browser history, nested layouts, links, route parameters, outlet context, programmatic navigation. |
| Redux Toolkit and react-redux | 2.11.2 and 9.2.0 | Central store for cart and wishlist, actions and selectors. |
| redux-persist | 6.0.0 | Rehydrates those slices from browser storage. |
| Axios | 1.21.1 | Public API client plus separate Axios usage for authenticated operations and newsletter. Native fetch also appears in `App.jsx`. |
| Clerk React | 5.61.12 | Storefront customer identity, modal sign-in and session tokens. |
| EmailJS browser | 4.4.1 | Contact enquiry submission from the contact page. |
| Vite, Vite React plugin, Sass | 6.4.6, 4.7.0, 1.108.2 | Local dev server, React transform, static build and component SCSS compilation. |
| MUI and MUI Icons | 7.3.7 each | Snackbar/Alert and many icons. Emotion React 11.14.0 and Styled 11.14.1 support MUI styling. |
| Framer Motion and React Icons | 12.40.0 and 5.6.0 | In-view animation and icon components. |
| SheetJS `xlsx` | 0.20.3 | Browser-generated spreadsheet downloads and local workbook parsing. The lock uses the SheetJS release tarball. |
| `gh-pages` | 6.3.0 | Pushes the built asset directory to the site branch. |
| ESLint and plugins | 8.57.1; react 7.37.5, hooks 4.6.2, refresh 0.3.5 | Declared lint command. No committed ESLint config was found in Client. |
| React and ReactDOM types | 18.3.27 and 18.3.7 | Editor type information. Runtime source uses JavaScript/JSX. |

Razorpay Checkout is loaded through a remote browser script when needed. SCSS is the main style system. Installed MUI packages provide selected UI building blocks rather than a global MUI layout or theme.

## 2. Folder structure

```text
Client/
├── index.html
├── about/index.html
├── collection/index.html
├── contact/index.html
├── delivery/index.html
├── lighting-size-guide/index.html
├── order/index.html
├── returns/index.html
├── Images/
│   ├── India.svg
│   ├── Logo.png
│   ├── payment.png
│   ├── shivexa-lighting-logo.png
│   ├── shivexa-showroom-hero.jpeg
│   ├── What2.jpeg
│   ├── what.jpg
│   └── what3.{jpeg,jpg,webp}
├── public/
│   ├── 404.html
│   ├── CNAME
│   ├── robots.txt
│   ├── shivexa-lighting-logo.png
│   └── sitemap.xml
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── App.scss
│   ├── makeRequest.js
│   ├── AssetsPhotos/
│   │   ├── logo2.svg
│   │   ├── Hero{1,2,3}.jpeg
│   │   └── {Access,Child,Man,NewSeason,Sale,Women} category images
│   ├── Components/
│   │   ├── BrandStory/
│   │   ├── Cards/
│   │   ├── Cart/
│   │   ├── Categories/             # EditorialCarousel.scss plus Categories.jsx
│   │   ├── CategorySlider/
│   │   ├── Chandelier/
│   │   ├── Checkout/
│   │   ├── Consultation/
│   │   ├── Contact/                # newsletter component
│   │   ├── FAQ's/
│   │   ├── FeaturedProducts/
│   │   ├── FloatingActions/
│   │   ├── Footer/
│   │   ├── LazySection/
│   │   ├── List/
│   │   ├── Locate Us/
│   │   ├── Navbar/
│   │   ├── NotFound/
│   │   ├── Order/
│   │   ├── ProtectedRoute/
│   │   ├── QuoteDivider/
│   │   ├── RandomProducts/
│   │   ├── SEO/
│   │   ├── Search/
│   │   ├── Slider/
│   │   ├── Testimonials/
│   │   ├── TrandingProducts/
│   │   └── Wishlist/
│   ├── Hooks/
│   │   ├── useFetch.js
│   │   ├── useIntersectionObserver.js
│   │   └── useScrollToTop.js
│   ├── Pages/
│   │   ├── About/
│   │   ├── AdminPanel/              # workspace, gate, editors and helpers
│   │   ├── Blog/                    # Blog.jsx, BlogDetail.jsx and shared Blog.scss
│   │   ├── Contact/                 # enquiry page
│   │   ├── Home/
│   │   ├── Product/                 # Product and ProductPhotoViewer
│   │   ├── Products/
│   │   └── ShoppingGuide/
│   ├── config/
│   │   ├── api.js
│   │   ├── shoppingGuides.json
│   │   └── storeContact.js
│   ├── redux/
│   │   ├── cartReducer.js
│   │   ├── store.js
│   │   └── wishlistReducer.js
│   └── utils/
│       └── exportExcel.js
├── .env
├── .env.production.example
├── .gitignore
├── package.json
├── package-lock.json
├── SECURITY-AUDIT.md
├── tsconfig.json
├── vite.config.js
├── dist/                             # Vite output
└── node_modules/                     # installed packages
```

Folder names are exact, including `FAQ's`, `Locate Us`, `TrandingProducts` and `Wishlist/WishList.jsx`. Vite imports and deployment paths must agree on capitalization. Windows can conceal a mismatch that fails on a case-sensitive build host.

Route entries can live under `src/Pages/` or `src/Components/`. `src/App.jsx` is the reliable route map. `src/Components/` contains shared storefront UI and the routed checkout/order screens. Most JSX files import their adjacent SCSS. `src/config/` contains shared infrastructure URLs and fallback content. `src/Hooks/` holds reusable React logic, `redux/` contains persistent global state, and `utils/` contains browser spreadsheet helpers. The component, page, asset and source tables below list important exact files and dependencies. `dist/` is generated and ignored by rule, with `dist/index.html` already tracked historically. Part of the working diff may therefore be generated output.

## 3. Entry point and initialization

1. A browser requests a static HTML entry. Each Vite HTML entry has a `#root` element and points at `/src/main.jsx`. The production build rewrites script and style references to compiled assets.
2. GitHub Pages may serve `public/404.html` for routes with no physical HTML entry. Its script encodes requested path, query and fragment into `/?_route=...`. Root `index.html` restores the route using `history.replaceState` before React takes over. A browser can render a route whose initial raw HTTP request was 404.
3. `src/main.jsx` creates a React 18 root, wraps `App` in StrictMode and the Redux Provider, then uses PersistGate. The literal `loading` text can appear while stored Redux state rehydrates. StrictMode can run setup and cleanup more than once in development, so effects must clean up.
4. `src/App.jsx` constructs `createBrowserRouter` and renders `RouterProvider`. Lazy route modules show `PageLoader` via Suspense while JS loads. This is a code-loading state; component data fetching is separate.
5. Storefront `Layout` mounts Clerk, Navbar, SEO, the route Outlet, Footer and FloatingActions. Its effect calls `warmUpBackend()` and fetches settings with an AbortController. It gives the settings object to the Outlet and shared UI. Admin has a separate layout and uses `AdminGate`.
6. `src/makeRequest.js` creates a public Axios instance from `API_URL`. Checkout and orders add Clerk Authorization per request. AdminGate issues a separate authenticated Axios instance after sign-in. The code does not initialize a global Axios bearer or a custom global theme provider. `App.scss` sets shared scrolling and spacing behavior; individual route/components import visual styles.

Concurrent calls may include warm-up health and catalog GETs, storefront settings and page-specific API reads. A successful warm-up can improve first paint, but it is not a health guarantee for later checkout. Component-level load states should handle normal asynchronous behavior.

## 4. Routing and navigation

| Location | Component and layout | Access and verified data |
| --- | --- | --- |
| `/` | `src/Pages/Home/Home.jsx` under storefront | Public. Layout settings and homepage shelves, testimonials and published visual content. |
| `/delivery` | `src/Pages/ShoppingGuide/ShoppingGuide.jsx` | Public. Route derived from `shoppingGuides.json`. Settings override defaults. |
| `/returns` | Same guide page, returns slug | Public. Footer and contact/order links can refer here. |
| `/lighting-size-guide` | Same guide page, size guide slug | Public. Looks up corresponding settings/default guide. |
| `/collection` and `/collection/:id` | `src/Pages/Products/Products.jsx` | Public product list. Filters use the query string rather than the optional path ID. |
| `/products` and `/products/:id` | Same list | Public route aliases. Product detail is singular `/product/:id`. |
| `/product/:id` | `src/Pages/Product/Product.jsx` | Public. Reads ID with `useParams`, product and recommendations plus published blogs for related articles. |
| `/checkout` | `src/Components/Checkout/Checkout.jsx` | Routable while signed out. Uses persisted cart. Customer authentication is required when submitting purchase. |
| `/order` | `src/Components/Order/Order.jsx` | Displays a sign-in prompt while signed out. Fetches own order records once signed in. |
| `/contact` and explicit `/Contact` | `src/Pages/Contact/Contact.jsx` | Public. Storefront settings and EmailJS. |
| `/about` and explicit `/About` | `src/Pages/About/About.jsx` | Public. Store information and links. |
| `/blogs` | `src/Pages/Blog/Blog.jsx` | Public published article index. |
| `/blog/:id` | `src/Pages/Blog/BlogDetail.jsx` | Public. Parameter may be slug or older document ID. |
| `/admin` | AdminLayout → default export of `src/Pages/AdminPanel/AdminPanel.jsx` → `AdminGate` | Admin email/password UI until a session is valid. Admin-only endpoints enforce authorization on the server. |
| `/admin?tab=...` | Same admin route, workspace-dispatched view | Query controls normal tabs. Detail views use selected row state rather than distinct URLs. |
| `*` | `src/Components/NotFound/NotFound.jsx` under storefront | In-app fallback with home, navigation and contact options. |

```mermaid
flowchart LR
    HTML[Static entry or Pages fallback] --> Router[React Router]
    Router --> Store[Storefront Layout and Clerk]
    Router --> Admin[AdminLayout]
    Store --> Public[Home and public pages]
    Store --> Commerce[Checkout and My orders]
    Store --> Missing[NotFound]
    Commerce --> SignIn[Clerk sign-in when needed]
    Admin --> Gate[AdminGate]
    Gate --> Workspace[AdminPanel tabs after verified sign-in]
```

`useScrollToTop` responds to pathname changes. `Link` changes route without a normal document load, except actual anchors used for external targets. Collection filters call `navigate({search: ...}, {replace:true})`. Checkout navigates to `/order` with `checkoutComplete` history state. It is temporary confirmation UI, not payment proof. A custom `ProtectedRoute.jsx` illustrates older Clerk-based guard logic and has no active route import. Current workspace access belongs to AdminGate and Express middleware.

## 5. Pages and screens

### Home, About and shopping guides

`Home.jsx` reads layout settings. Slider and Chandelier load in the first view. `LazySection` wraps the remaining fragment with Suspense. Featured products, editorial carousel and trending products use dynamic imports. Consultation, two CategorySlider sections, BrandStory, QuoteDivider, Testimonials, FAQ and LocateUs compose the rest. Each shelf handles its own data. Settings flags suppress featured, trending or testimonials when explicitly false. The show-newsletter flag belongs to Footer and therefore applies across storefront routes.

`About.jsx` renders studio information, contact details derived from `storeContact`, internal collection and enquiry links and a map link/optional embed. It has no own API request. The SCSS controls heading, spacing and responsive content.

`ShoppingGuide.jsx` accepts the route's slug, chooses `settings.shoppingGuides[slug]` or the fallback JSON and renders title, description, and sections with optional paragraphs, lists and links. Server-saved guide content updates SEO via the shared SEO effect. Missing optional content is omitted. Every guide is statically built and reachable from Footer.

### Collection and product

`Products.jsx` initializes selection from `categories`, `minPrice`, `maxPrice` and `sort` query parameters. A first-page load requests 12 records and sends `category` only when exactly one is selected. The UI then filters price and any multi-category combination and sorts the incoming page. It can continue loading pages even if the selected filter yielded no matches on the first page. The count comes from the server's pre-client-filter total. In-page sorting cannot globally order records across pages. One label helper prettifies the names featured and trending, while the list fetch path sends an exact category when one is selected. Check a shelf's link and the stored category before assuming a featured or trending link used an API flag.

A second request reads up to 100 product rows to discover categories. An explicit settings array, including an empty array, takes precedence. Desktop sidebar and mobile filter sheet share the same state. Applying/clearing categories and price, choosing ascending/descending price, removing chips and loading more all update local state and the visible list. The screen shows loading, error, empty or mapped `List` results. See Section 15 for the two effect directions between URL and local filters.

`Product.jsx` loads product detail by ID. It displays a loading placeholder, error copy or not-found state if needed. It computes usable sizes, selected size price and stock, and four possible image locations. Selecting a size or new product recalculates availability. Product quantity and the cart reducer enforce UI inventory bounds before checkout reconfirms. Wishlist toggling stores a product summary. Share calls Web Share when available or attempts to copy the URL and displays a snackbar. ProductPhotoViewer opens a native modal for photo navigation and zoom. Recommendations prefer populated curated products and may fall back to catalog results. Related article links are selected by matching published blog `relatedProducts` IDs. Mobile styles reflow gallery and details. The page also sets product metadata and JSON-LD.

### Checkout and My orders

`Checkout.jsx` reads the Redux cart. Empty cart shows a browse link. A shopper can deselect a line without removing it from Redux. Profile display name and primary email prefill editable delivery inputs. The page composes a trimmed address, enforces digit lengths and requires a selected payment method. Signed-out shoppers open the Clerk dialog. In flight, controls are disabled and a ref prevents duplicate submission. COD builds a cash reference, obtains a token and sends the order. Online mode first loads the payment SDK, creates a gateway order, opens the modal, then saves the order after gateway success. Saving successfully removes only purchased quantities and navigates to history. Failure after capture displays a payment reference for support rather than starting another purchase. Checkout uses stacked sections at smaller widths.

`Order.jsx` waits for Clerk and joins the history fetch to the current user ID. A change of user or retry aborts the prior request. It renders signed-out, loading, error/retry, no-orders or receipts. `OrderReceipt` reads historical ID and image variants, formats currency/dates, links products when possible, and includes delivery/payment details in a collapsible section. Values come from the order snapshot. It provides a contact link and optional short-lived confirmation from navigation state.

### Editorial and contact

`Blog.jsx` loads the public article list and filters by submitted text against title, excerpt, author and tags. Draft search input and applied query are independent. It falls back to an external cover and uses slug, then ID for links. It renders loading, API error, empty publication and empty search states. Cards use a responsive grid.

`BlogDetail.jsx` loads one slug or ID. It uses title/SEO text and updates meta tags. It renders text paragraphs split on double newlines as escaped React text. There is no HTML renderer in this path. Aside panels show latest articles and related products if provided. A related product displays the cheapest available finite size price in its summary or base price. It handles missing images visually and renders an unavailable state on errors.

`Pages/Contact/Contact.jsx` derives store information from outlet settings and sends the enquiry directly to EmailJS. Full form behavior is in Section 9. A separate `Components/Contact/Contact.jsx` is the footer newsletter form. It sends to Express. The same component name in different folders is intentional in the current source and is a common navigation mistake when editing these screens.

### Admin workspace

| Tab/view | Data and behavior |
| --- | --- |
| `dashboard` | Loads orders, products, blogs, testimonials and subscribers. Metrics, recent orders, attention cards and analytics use the fetched arrays with development-only fixtures where configured. |
| `orders` / `order-detail` | List filters by name/email/ID/phone/PIN and normalized status. Detail uses selected row state. Status update uses PATCH. The delete confirmation triggers archival through DELETE. Export reflects filtered real rows. |
| `products` / `product-detail` | Page through API data in groups of 100 to assemble the catalog. Client filters by title/ID, category and incomplete SEO. Detail editor saves product summary, variants, image URLs and recommendation IDs. |
| `add` | New product form, size rows, categories, flags, metadata and recommendations. SheetJS template and import with two-pass write. |
| `storefront` / `seo` | `StorefrontSettings.jsx` renders regular settings or only metadata. Reads public settings with authenticated instance and writes via admin PUT. The normal editor loads category options across all catalog pages. |
| `blog` / `blog-editor` | Read full articles including drafts, search locally, select edit/create, associate up to eight catalog products, set publication and metadata, delete through confirmation. |
| `testimonials` | List/search, add with author/role/rating/comment/avatar and feature flag, export/delete. |
| `newsletter` | Search and export subscriber emails, delete through confirmation. |
| `shopping-guides` | Select guide slug and edit title, paragraph and list sections and supported internal links. Saves one guide at a time. |

The collapsible navigation includes menu filtering. `AdminListPagination` changes visible slices at 10, 20 or 100 rows per page. Many fetches share a boolean loading state and catch errors into generic notification copy. The workspace displays in-app feedback and uses a native confirmation dialog. Responsive styles adapt menus, tables and forms. Admin app starts from a clean set of arrays after a new gate mount, so backend data and selected UI records repopulate over time.

## 6. Component architecture

Pages orchestrate route-level behavior. Layouts provide shared surroundings and context. Hooks share stateful logic. Utilities transform data, create links and serialize workbooks. Providers set context values for descendants. JavaScript prop types below are inferred from implementation and usage, since there are no formal PropTypes for these components.

| Component and exact path | Props, local behavior and consumers |
| --- | --- |
| `src/Components/Navbar/Navbar.jsx` | `settings?: object`. In public Layout. Controls navigation, tagline, mobile menu and one search/cart/wishlist drawer. Reads Redux totals and Clerk UI, restores scroll and closes on Escape. |
| `src/Components/Footer/Footer.jsx` | `settings: object`. Store links, guide links, contact, logo, optional newsletter. Public Layout. |
| `src/Components/Search/Search.jsx` | `onClose: function`. Drawer text query, loading/error/results, debounce and per-term cache. Links to product and invokes close. |
| `src/Components/Cart/Cart.jsx` | `onClose: function`. Redux products and quantity actions. Clears/removes rows and closes or navigates. |
| `src/Components/Wishlist/WishList.jsx` | `onClose: function`. Redux wishlist, toggle remove, product links and description fetch fallback for older summaries. |
| `src/Components/Cards/Cards.jsx` | `item?: product object`. Product link, labels, images and fallback, title, description and price. Used by List and some shelves. It is a display component; shelf wrappers manage cart/wishlist actions. |
| `src/Components/List/List.jsx` | `products: array`. Maps products to Cards and handles empty input. Collection. |
| `src/Components/Slider/Slider.jsx` | `settings?: object`. Three hero slides and optional desktop/mobile first-slide settings plus second/third mobile overrides. Touch/keyboard/buttons and timed transitions. Home. |
| `src/Components/Chandelier/Chandelier.jsx` | No props. Fetches first batch, displays up to eight, paginates visible number based on width and supports swipe and timed movement. Home. |
| `src/Components/Categories/Categories.jsx` | No props. Exports `EditorialCarousel`, a static slide set with automatic and manual navigation. Styled by `EditorialCarousel.scss`. Home. |
| `src/Components/CategorySlider/CategorySlider.jsx` | `category/title/description: strings`, `randomize=false`. Category fetch and exact client comparison, visible slice, scroll controls and favorite/cart actions. Home uses exact catalog strings. |
| `src/Components/FeaturedProducts/FeaturedProducts.jsx` | No consumed props. Fetch featured products, manages card shelf load and scroll, and quick cart/save actions. Home passes `type` but the component has no parameter for it. |
| `src/Components/TrandingProducts/TrendingProducts.jsx` | No props. Fetch trending products and render local shelf with quick actions and more controls. Home. |
| `src/Components/RandomProducts/RandomProducts.jsx` | `count=8`, `currentProductId?: string`, `selectedProducts=[]`. Picks curated recommendations when supplied or randomly orders catalog fallback excluding current product. Product detail. |
| `src/Components/Testimonials/Testimonials.jsx` | No props. Fetches reviews, renders stars/avatar/text and horizontal scroll via ref. Home toggle controls mount; data isn't filtered by `isFeatured` at the API. |
| `src/Components/BrandStory/BrandStory.jsx` | No props. Editorial brand copy and imagery, Motion in-view effects. Home. |
| `src/Components/Consultation/Consultation.jsx` | No props. Promotional lighting advice and enquiry navigation. Home. |
| `src/Components/QuoteDivider/QuoteDivider.jsx` | No props. Text section revealed via a local IntersectionObserver. Home. |
| `src/Components/FAQ's/FAQ's.jsx` | No props. Static question list, open question index and toggle. Home. |
| `src/Components/Locate Us/LocateUs.jsx` | `settings: object`. Reads resolved address/contact/map, uses a local observer for visual reveal. Home. |
| `src/Components/FloatingActions/FloatingActions.jsx` | `settings: object`. Scroll listener toggles return-to-top button after 300px and creates a WhatsApp link from resolved number. Public Layout. |
| `src/Components/Contact/Contact.jsx` | No props. Footer newsletter email, response and status. |
| `src/Components/SEO/SEO.jsx` | `noIndex=false`, optional `settings`. Updates document metadata, canonical and local business structured data. Layouts plus `applyPageMeta` export for product details. |
| `src/Components/NotFound/NotFound.jsx` | No props. Route fallback with links and back navigation. |
| `src/Components/LazySection/LazySection.jsx` | `children: React node`, `fallback=null`. Suspense wrapper for Home. |
| `src/Components/ProtectedRoute/ProtectedRoute.jsx` | `children: React node`, `adminOnly=false`. Uses Clerk `useUser` and static email comparisons for older redirects. No active importer. |
| `src/Pages/Product/ProductPhotoViewer.jsx` | `images: string[]`, `initialIndex: number`, `title/fallback: string`, `onClose: function`. Native modal scroll/zoom/photo control. Product. |
| `src/Pages/AdminPanel/AdminGate.jsx` | `Dashboard: component`. Passes verified Axios instance and logout callback to it. Manages session, pending, form validation, API feedback and retry time. |
| `src/Pages/AdminPanel/AdminConfirm.jsx` | `action: {title,label,detail,run}`, `onClose: function`. Dialog and one-shot confirmation control. |
| `src/Pages/AdminPanel/AdminAnalytics.jsx` | `orders/products/subscribers: arrays`. Computes metrics locally, handles month, selected metric and chart focus/pointer. |
| `src/Pages/AdminPanel/AdminListPagination.jsx` | `list: pagination object`, `label: string`. Renders controls backed by exported `useListPagination(items,filter)`. |
| `src/Pages/AdminPanel/MetaFields.jsx` | `value: object`, `onChange: function`, `title="Search appearance"`, `fallback: object`. Inputs for SEO with counters and preview; exports shared field definitions. |
| `src/Pages/AdminPanel/StorefrontSettings.jsx` | `api: Axios instance`, `seo=false`. Fetches and writes settings, optionally gathers categories. Also used for SEO-only form. |
| `src/Pages/AdminPanel/ShoppingGuideEditor.jsx` | `api: Axios instance`. Guide drafts and editing state, maps human-entered list text to server shape. |

## 7. State management

| Owner | Initial value and lifecycle | Readers and writers |
| --- | --- | --- |
| `src/redux/store.js` | Two reducers combined as `cart` and `wishlist`. redux-persist uses browser local storage, key `root`, to save both. Excludes Redux Persist's protocol actions from serializability checks. | `main.jsx`'s Provider and PersistGate then store consumers. |
| `cart.products` | Empty array. Rows carry `_id`, title, price, quantity, size, image and known stock. `addToCart` matches ID and size, rejects unavailable, updates/clamps stock, accumulates quantity. `updateQuantity` clamps or removes a zero-stock row. `removeItem` can remove all sizes by ID or one size by object. `removePurchasedItems` subtracts bought quantities by line key. `resetCart` clears. | Navbar, Cart, Checkout, Product and product shelves. |
| `wishlist.products` | Empty array. `toggleWishlist` deduplicates by ID, `removeFromWishlist` removes ID, `resetWishlist` clears. Active UI typically toggles. | Navbar, Wishlist, Product and product shelves. |
| Public server-data cache | `useFetch` attempts `sessionStorage` initialization. Key is `shivexa_cache_` plus the URL, with data kept per tab and refreshed on mount/URL change. Startup warm-up writes matching keys. No TTL on those browser entries. | Product, home shelves, blogs and testimonials. The server's list cache is separate. |
| Layout settings | Starts `{}`. Fetch on storefront mount, use defaults on read failure. | Navbar, Footer, FloatingActions, `SEO` and `useOutletContext` in pages. |
| Clerk state | SDK `isLoaded`, `isSignedIn`, `user` and token retrieval. Provider scopes to the public layout. | Navbar, Checkout, Orders and older unused guard. SDK manages customer session, not Redux. |
| Admin session | Restored from tab storage if token format and expiry valid. `session` is null until verification succeeds. Expiry timer or 401 clears it, and logout calls the server. | AdminGate manages it, Dashboard receives a bearer-bound API client. |
| Admin lists and forms | Arrays empty, draft objects populated with empty values/default date or flags as defined by each form. Fetches replace or merge. Individual mutations update only corresponding local records. Development fixtures are appended when deriving displayed lists/metrics. | AdminPanel and children. Runtime rows and fixture rows are distinguished by `sample`. |
| Checkout local state | `excludedItems` starts empty, `draft` empty over profile defaults, `method`, `pending`, `error` and `paymentReference` empty. Refs guard the active attempt and remember COD fingerprint/reference. | Only Checkout UI. Redux changes on successful save. |
| Collection local state | Query-derived price/categories/sort, booleans for filter panel and expanding choices, data objects/arrays for list, total, page, categories, progress and errors. `pageRef` avoids reading a stale number. | Products list and filter UI. URL changes and user filters drive reloads. |
| Product local state | Image index 0, photo modal closed, quantity 1, size unset until product effect, notification null. | Product details/buttons/thumbnail/zoom. Cross-page Redux actions only for cart and wishlist. |

```mermaid
flowchart LR
    Storage[Browser local storage] <-->|persist and rehydrate| Redux[Redux cart and wishlist]
    Action[Product or cart action] --> Reducer --> Redux
    Redux --> UI[Navbar, drawers and checkout]
    Http[Public GETs] --> Cache[Per-tab browse cache]
    Cache --> Views[Catalog and editorial views]
    Clerk --> Customer[Account state and per-call token]
    AdminAPI[Server admin session] --> Tab[Bearer and expiry in tab storage]
    Tab --> Gate[Backend checked restore]
    Customer --> UI
```

`getCartLineKey(item)` serializes `[_id || documentId || id, size || null]`. Checkout uses the same identity to include/exclude and remove purchased units. Cart reducer's add/update compare `_id` and `size` exactly. Keep any migration between legacy identifiers and variants aligned to those callers.

## 8. API integration

`src/config/api.js` chooses `API_URL` with an `/api` suffix. Production builds hard-code the Render endpoint. Development uses `VITE_API_URL` when available and otherwise also falls back to Render. `API_UPLOAD_URL` is a separate host base for legacy image object paths. It is not a file upload API. `src/makeRequest.js` creates an Axios instance with the API base. Public GETs through `useFetch` use no auth header. The public layout uses native fetch and tests `response.ok`. Admin creates a private Axios instance with default admin bearer and a 401 response interceptor. Checkout/history obtain fresh Clerk tokens using `getToken()`. Neither system puts a password in an API URL.

### Public reads and newsletter

Paths shown here include `/api`. Paths passed to `useFetch` or to the Axios instance typically omit that prefix. The server book records status/error details for each route.

| Function and file | Method and path / request | Response and next step |
| --- | --- | --- |
| `warmUpBackend` in `src/App.jsx` | GET `/api/health`, five catalog query combinations and `/api/testimonials`. No inputs except query. | Ignores health result. Caches successful catalog and testimonial data under `shivexa_cache_<relative-url>`. Fetch errors are suppressed. |
| `Layout` in same file | GET `/api/storefront-settings` with abort signal. | Public object or fallback `{}`. Sets layout context/state; failures keep fallback. |
| `Products` and `handleLoadMore` in `src/Pages/Products/Products.jsx` | GET `/api/products` with page, limit 12 and optional single category. Another mount call uses `limit=100`. | Envelope drives list/paging, categories derived from first batch. Errors set local error except category discovery failure. |
| `doSearch` in `src/Components/Search/Search.jsx` | GET `/api/products?limit=100` on debounced search term. Search term stays in browser. | Supports envelope or legacy array. Filters title/category/subcategory and groups by first category. No dedicated search endpoint. |
| `Chandelier`, `FeaturedProducts`, `TrendingProducts` and `CategorySlider` | GET `/api/products?category=chandelier&limit=12`, `?featured=true&limit=8`, `?trending=true&limit=12`, and `?category=<encoded-category>&limit=12` respectively via `useFetch`. | Envelope supports shelf rendering and empty/loading/error handling; Chandelier renders nothing without rows. |
| `RandomProducts` in its component file | GET `/api/products` with server default page/limit, even if curated input is available. | Envelope supplies fallback choices. Curated populated data takes priority. |
| `Product` and `RelatedProductArticles` in `src/Pages/Product/Product.jsx` | GET `/api/products/:id` and `/api/blogs` via `useFetch`. | Product with populated recommendations. Public blog list supplies reverse filter by product ID. |
| Wishlist description effect in `src/Components/Wishlist/WishList.jsx` | GET `/api/products/:id` for an older row with missing description. Encoded ID, abortable. | Reads description locally. Failure leaves fallback display. |
| `Blog` and `BlogDetail` in `src/Pages/Blog/` | GET `/api/blogs` and `/api/blogs/:slugOrId`. | Published list or full article plus related products/latest articles. Errors render unavailable. |
| `Testimonials` in `src/Components/Testimonials/Testimonials.jsx` | GET `/api/testimonials`. | Array populates testimonial cards. |
| Newsletter `handleSubmit` in `src/Components/Contact/Contact.jsx` | POST `/api/subscribe` with JSON `{email}`. | `{message}`, clears input on success; upstream or generic failure displayed to visitor. |

### Customer operations

| Function and file | Method and path / inputs | Response and handling |
| --- | --- | --- |
| `Checkout.placeOrder` in `src/Components/Checkout/Checkout.jsx` | POST `/api/orders/create-razorpay-order` for online. `{products,amount}` where amount is integer paise. Product payload includes IDs, quantity, size and browser snapshots. | `{id,currency,amount,key}`. Server recalculates from product database. Client opens Razorpay with these values. |
| Nested `saveOrder(payment)` in checkout | POST `/api/orders` with `{data:{name,email,phoneNumber,address,pin,products,totalAmount,...payment}}`. Total rupees. Cash includes stable-for-attempt `paymentId` and `orderStatus:"COD"`. Online includes payment ID, order ID and signature. | Successful order ID response triggers `/order` and subtraction of purchased quantities. Direct failure displays server message or generic. After payment succeeds, final save error displays the payment reference. |
| History effect in `src/Components/Order/Order.jsx` | GET `/api/orders/user/:userId`. Path encodes current verified profile ID, `Authorization` uses Clerk token, abort signal. | Array of own nonarchived order snapshots, or generic retry message. Checks result's user ID when rendering to avoid showing previous user's state. |

Example gateway request from a valid test checkout

```json
{"products":[{"documentId":"650000000000000000000001","quantity":1,"size":null}],"amount":120000}
```

This data represents ₹1,200, and stock and size must match the test catalog. Browser requests may include optional presentation fields, which the server ignores for pricing. Express offers `POST /api/orders/validate`; it is documented in the server book and has no current client call site.

### Administrator operations

AdminGate uses public POST login with `{email,password}`, a 15-second timeout and a response `{token,expiresIn}`. GET `/api/admin/session` uses a saved bearer and returns remaining seconds. POST `/api/admin/logout` sends a bearer and expects 204. AdminPanel requests below use that same session client. Public endpoints called via it remain public at the server.

| Function and source | Method and endpoint / inputs | Result and use |
| --- | --- | --- |
| `fetchOrders`, `updateOrderStatus`, `deleteOrder` in `src/Pages/AdminPanel/AdminPanel.jsx` | GET `/api/orders`, PATCH `/api/orders/:id` with `{status}`, DELETE same ID path. | Orders array, updated row or delete message. Replace selected row or remove archived row and notify. |
| `fetchProducts` and `loadCategories` in `StorefrontSettings.jsx` | GET `/api/products` with `limit=100` and tracked page. | Iterate by totalPages. Workspace deduplicates by ID, settings derive unique categories. |
| `handleAddProduct`, `handleProductImport` | POST `/api/products` with typed product data. Import then PUT `/api/products/:id` per created row to resolve recommendations. | Saved product. Browser merges into state and shows results. Errors may leave a partial import. |
| `saveProductChanges`, `deleteProduct` | PUT or DELETE `/api/products/:id`. Update uses assembled payload with price, flags, URLs, sizes, metadata, recommendations. | Updated product or delete message. Updates array and draft/selected row. |
| `fetchBlogs` | GET `/api/admin/blogs`. | Complete article array including drafts. |
| `handleBlogSubmit`, `deleteBlog` | POST `/api/blogs` or PUT `/api/blogs/:id` with article and tags/recommendations; DELETE `/api/blogs/:id`. | Add/replace/remove workspace rows, reset editor state on successful save. |
| `fetchTestimonials`, `handleTestimonialSubmit`, `deleteTestimonial` | GET/POST `/api/testimonials`, DELETE `/api/testimonials/:id`. POST sends review draft. | Read array, add returned row, or delete local row. |
| `fetchSubscribers` and `deleteSubscriber` | GET `/api/subscribers`, DELETE `/api/subscribers/:id`. | Subscriber array, removed row/message. |
| `StorefrontSettings` GET/save and `ShoppingGuideEditor` GET/save | GET `/api/storefront-settings`, PUT same. Storefront/SEO writes authorized partial settings. Guide writes one slug. | Returned public projection updates drafts. Validation detail can be shown. Missing settings endpoint gets update hint. |

### Non-Express integrations

| Service | Source and data flow |
| --- | --- |
| Clerk | `App.jsx` initializes `ClerkProvider` with configured browser publishable key or checked-in development fallback. Navbar, Orders and Checkout delegate sign-in to Clerk UI. Tokens are retrieved at request time. |
| Razorpay Checkout | `Checkout.loadPaymentScript` loads the gateway JS from Razorpay once per successful module lifetime, with 12-second timeout and retry after failure. The modal takes returned order ID/key/amount/currency plus delivery prefill. Its success callback supplies identifiers and signature for Express. |
| EmailJS | `Contact.sendEmail` invokes `emailjs.sendForm` with the configured browser service, template and public identifier plus the form ref. Resolve reports success, reject logs and reports failure. No Express contact-request route. |
| Maps/WhatsApp/media | `storeContact` constructs tel and WhatsApp data, map links and iframe source. Remote product/catalog/cover and design images are loaded by the browser. Browser links, not internal API calls. |
| Google Fonts | Remote CSS imports in stylesheets. Typeface fallback applies when network/font preload is unavailable. |
| SheetJS | Parses a local workbook and creates download bytes in browser. Product import writes JSON per row. There is no file upload API for the workbook. |

## 9. Forms and validation

| Form | Inputs and local validation | Submission and result |
| --- | --- | --- |
| Admin login | Labeled email and password, HTML required, email type, size caps. Show/Hide toggles input type. Pending and ref prevent repeat submits. Retry UI uses visible `Retry-After` seconds. | POST login. Clears password on completion and starts session on success. Configuration failures, invalid credentials and rate limits render inline. |
| Customer auth | Clerk modal from navbar, history or checkout. | Vendor handles login/registration forms, enabled methods, verification and token lifecycle. |
| Checkout | Full name, email, 10-digit phone, address line 1, optional line 2, locality, default editable city, 6-digit PIN. Numeric fields strip non-digits. Radio for COD or online. Selected cart rows required. | `placeOrder` checks signer, draft, exact phone/PIN and method. Uses server errors or generic fallback. No reset before success. |
| Store enquiry | Contact page form with native required fields, email, constrained mobile input and message. `mobile` controlled; remaining input submitted using form ref. | Calls EmailJS, sets sending status, clears form/mobile only on success and clears status after timeout. |
| Newsletter | Footer email controlled with type email and required. | POST subscribe, success clears email, shows message, error retains address. |
| Blog search | Input draft changes separately from applied query. Empty input clears active query. | Search submit changes state only. No network request. |
| Catalog add/edit | Title, description, price, old price, stock, category text, image URLs, flags, sizes, SEO and selected recommendations. Empty title or missing price triggers notification. Numeric values converted and blank sizes skipped. | POST or PUT, returns server product. Add resets values and goes to products. Edit replaces draft/detail with saved data. |
| Admin blog | Title/content required, a required slug field normalizing lower case and spaces to hyphens, excerpt, author, cover URL, comma-separated tags, publication controls, SEO text and up to eight related items. | POST or PUT; editor resets on success. |
| Review | Name/comment required; role, numeric rating, avatar and featured flag. | POST, add saved row and reset on success. |
| Settings/SEO | Controlled strings, visibility booleans, category choices, URL fields and meta lengths. | PUT partial settings; show validation or connectivity errors; saved settings replace draft from response. |
| Shopping guide | One slug at a time, title and description, 1–8 sections in UI with paragraphs or lists, optional destination and label. List text splits by newline, at most 10 of ≤240 characters each. | PUT for selected guide and hydrate from response. Show a helpful error if old backend omits saved guide. |
| Excel import | Browser file chooser, `readProductImportFile` reads first worksheet and rejects absence, empty file, missing title or invalid price. | POST rows, then PUT reference updates. Partial failure can leave created products. File chooser value reset immediately. |

For checkout, `9876543210` and `110001` demonstrate correctly shaped phone and PIN values. Checkout's shipping area copy is currently presentation; the server checks the shape of delivery fields. For spreadsheet variants, `Small:1200:3, Large:1800:2` demonstrates the parser's numeric unit price and optional stock fields. Keep examples synthetic.

## 10. Client authentication

### Customer account

The Clerk provider is mounted under storefront Layout. `useUser` yields readiness, sign-in status and profile. `UserButton` supplies the signed-in account UI; `openSignIn()` and `SignInButton` provide the modal in relevant screens. The page bundle configures a publishable key. Server verification uses the matching issuer and RSA public key. Clerk runs registration, session refresh and logout behavior, subject to its configured instance and provider settings. The client does not persist customer JWTs in Redux or create its own refresh token. Avoid manually extracting provider session cookies or sharing OAuth callback URLs. Checkout obtains an Authorization bearer immediately before calling protected endpoints. My Orders does the same.

### Admin account

`AdminGate` is independent of Clerk. A successful backend sign-in returns an opaque random server session token and seconds remaining. `shivexa.adminSession` in `sessionStorage` contains token and expiry. It applies to the current browser tab. Upon reload, AdminGate parses and validates saved shape, checks `GET /api/admin/session` before rendering the dashboard, updates local expiry with the returned duration, and passes the authenticated client to `Dashboard`. The server validates token membership and lifetime on each protected request. A 401 clears the corresponding saved session and prompts sign-in. Timer expiry clears local state. Logout clears browser state before calling the server. Server restarts invalidate its memory map.

```mermaid
sequenceDiagram
    participant Page as AdminGate
    participant Tab as Tab storage
    participant API as Express
    Page->>API: Sign in with administrator email and password
    API-->>Page: Opaque token and expiresIn
    Page->>Tab: Save token and expiry
    Note over Page: Page reload
    Page->>Tab: Read saved token
    Page->>API: Check admin session using bearer
    API-->>Page: Remaining seconds or 401
    Page->>Page: Render dashboard or sign-in
    Page->>API: Admin calls use saved bearer
    Page->>Tab: Clear on logout, expiry or rejected session
```

The only roles visible in the app are shopper and configured workspace administrator. There is no independent admin registration or reset page, and browser navigation alone grants no API privileges. `ProtectedRoute.jsx` is disconnected legacy code. Production customer OAuth configuration and provider identities should be maintained in the Clerk dashboard.

## 11. Styles and UI architecture

The project uses component SCSS compiled by Vite and Sass. It uses nested selectors and module-local Sass variables rather than one centralized token file. Global CSS is limited in `src/App.scss`, but imported SCSS selectors still participate in the same browser cascade. A selector prefix inside a component is a convention, not automatic isolation. New style names should avoid collisions with generic classes such as `left`, `title` or `active`.

| Layer | Source and patterns |
| --- | --- |
| Global browser behavior | `src/App.scss` sets scroll behavior, fixed-header scroll padding, `.app` link defaults, and overscroll/viewport rules for drawers and mobile filtering. It includes compact mobile spacing rules. |
| Public typography and colors | Inter and system fallbacks for body. Playfair Display, Cormorant Garamond and Josefin Sans appear in editorial and showroom sections. Montserrat and Roboto appear in some feature styles. Warm white/cream, dark text surfaces and gold accents recur as local Sass values. |
| Admin | `AdminPanel.scss` defines base workspace, related tables/forms and visual treatments. `AdminWorkspace.scss` is imported afterward for shell/layout, compact tables, charts and mobile overrides. `AdminGate.scss` owns the unauthenticated split screen and session-check layout. `ShoppingGuideEditor.scss` defines its editing fields/sections. |
| Components | Individual SCSS files style card grids, filters, drawers, hero, carousels, blog and receipt layouts. Checkout and Order keep distinct semantics/styles. |
| Animation | CSS keyframes animate reveal, skeleton shimmer, drawer transitions and display movement. BrandStory and Contact use Motion for in-view variants. Slider and some carousels use timers. Chandelier honors reduced motion and hidden tabs for auto-advance. Drawer CSS includes reduced-motion rules. |
| Icons and controls | MUI icons and React Icons (including Feather and Font Awesome sets) supply vector icons. MUI Snackbar/Alert supplies product UI feedback. Native controls include form inputs, details panels, dialog and output elements. |

### Responsive behavior to preserve

- Navbar desktop/mobile transition occurs around 1024px, with additional rules at 768px and 480px. Its JS media query uses a desktop minimum of 1025px and collapses mobile menu on transition. Drawer height uses dynamic viewport units.
- Collection moves to a mobile filter sheet below desktop width and refines grid controls at 768px. Card listing maintains compact columns on phones where the style allows. Empty, loading and pagination feedback stays in the scrollable content area.
- Checkout changes its summary/form layout at 845px and adjusts fields at 480px and 410px. Test that delivery validation and item-selection controls remain reachable when stacked.
- Admin form and workspace use separate mobile thresholds. Sidebar defaults to closed at up to 800px per JS. The gate collapses its visual split around 760px and keeps the login form reachable with reduced padding.
- Chandelier computes 1, 2, 3, 5 or 6 visible cards from 480, 768, 1100 and 1440px thresholds. It also responds to resize. Test responsive behavior against JS conditions as well as CSS.
- Product photo dialog, blog aside, contact columns and footer groups have their own responsive rules. Use the component's stylesheet as the source for breakpoint changes.

Maintain keyboard focus outlines, labels, alert roles and individual button names when restyling. Desktop hover visual affordances still need a touch equivalent. For a drawer, check the backdrop and exit transition in addition to its dimensions.

## 12. Assets and static resources

| Path or category | Loading/usage |
| --- | --- |
| `Images/shivexa-showroom-hero.jpeg` | Bundled import in Slider and AdminGate. Gate uses a desktop source with the illustration hidden on mobile. |
| `Images/shivexa-lighting-logo.png` | Bundled admin workspace and sign-in brand mark. Public copy in `public/` is used by document metadata and simple absolute URLs. |
| `Images/What2.jpeg` and `Images/what3.jpg` | Additional default hero images. Slider source spells the former `what2.jpeg`. Verify exact on-disk filename case when building on Linux or adjusting assets. |
| `src/AssetsPhotos/logo2.svg` | Actual Navbar and Footer logo import. Other names in AssetsPhotos are listed in the inventory and have no active imports found. |
| Other `Images/` files | India flag SVG, payment graphic, alternate logo and additional image encodings are bundled repository assets. Only imported or referenced assets enter a given Vite output. |
| Product and content URLs | Catalog/browser receives remote URLs; settings can replace hero/mobile images, newsletter/guide visibility and map URLs. Blog covers and card fallbacks may use Unsplash or other remote assets. |
| Relative image objects | Some components accept legacy objects with `url` and prefix `API_UPLOAD_URL`. Active Express schemas ordinarily return strings. Some display components handle string URLs only, so test existing data. |
| Public SEO and hosting | `public/CNAME` declares the custom site domain. `public/robots.txt` excludes admin and points to the static sitemap. `public/sitemap.xml` lists selected routes and blog slugs. `public/404.html` restores deep paths via the main entry redirect. |
| Fonts | Google Fonts CSS imports appear in component stylesheets, including BrandStory; local files did not define font binaries. Components specify fallbacks. |
| Offline workbook artifact | The shared `main/create_product_import_workbook.mjs` generates a sample workbook and previews for a developer. It is independent of the in-app workbook helper and not imported into Client. |

Vite imports turn an asset into a built URL. Files directly under `public/` copy unchanged into the site root. Product images live in remotely hosted storage by URL. Image fallbacks differ across components: `ProductImage` swaps to a data URI and suppresses skeleton; wishlist/receipt imagery hides a failed image; Cards tracks failed primary/hover images. Distinguish an HTTP image error from the product JSON call failing.

## 13. Custom hooks and utilities

| API and exact file | Inputs, outputs and mechanics |
| --- | --- |
| `useFetch(url)` in `src/Hooks/useFetch.js` | Takes relative API path and query, returns `{data,loading,error}`. Reads session storage for initial state, then revalidates with Axios. State updates only while mounted; cleanup flips a guard. In-flight network operation is not aborted. Successful response writes serialized data; status failures set boolean error. Key includes exact path string and query order. Prefer it for public read views only. |
| `useIntersectionObserver(options = {})` in `src/Hooks/useIntersectionObserver.js` | Returns `[ref,isVisible]`. Defaults threshold 0.1 and rootMargin 300px. Marks true once and disconnects. Effect does not rerun on option change. No active importer found; some components use their own observers. |
| `ScrollToTop()` in `src/Hooks/useScrollToTop.js` | Uses `useLocation` and resets scroll on pathname changes. Returns null. Called by both layouts. Query-only updates do not scroll by this hook. |
| `storeContact(settings)` in `src/config/storeContact.js` | Resolves defaults and overrides, creates a maps search URL from a custom address when needed, removes default embed when replaced address/map has no override, computes `phoneHref` and normalized WhatsApp digits. Shared by public presentation and structured data. |
| `applyPageMeta({title,description,keywords})` and `setMeta(...)` in `src/Components/SEO/SEO.jsx` | Create/update head elements. `SEO` resolves per-route metadata, applies relevant settings and publishes canonical URL, robots and local business JSON-LD. Product applies record-specific overrides and its own Product JSON-LD. |
| `getCartLineKey(item)` in `src/redux/cartReducer.js` | Shared serialized variant key. Checkout selection and completion use it. |
| `useListPagination(items, filter = "")` in `src/Pages/AdminPanel/AdminListPagination.jsx` | 10 rows by default. Derives count, start/end and slice. Filter changes use page zero; changing size resets page. `go` and `resize` return in same helper object. |
| `downloadProductImportTemplate()` in `src/utils/exportExcel.js` | Browser exports sample `Products` and `Instructions` sheets with normalized column widths. |
| `readProductImportFile(file)` in same file | Reads `file.arrayBuffer()` and parses the first worksheet into row structs `{payload,recommendations,rowNumber}`. Uses `getCell` for normalized header aliases, `asNumber` for formatted numeric cells, `asBoolean` for true/yes/y/1, and `splitValues` for comma/pipe lists. Invalid titles/prices across the workbook are collected, then up to six errors are thrown together before mutations. Malformed size entries can be omitted. |
| `exportRowsToExcel({fileName,sheetName,rows})` in same file | Returns false for zero rows. Uses headers from first row, fits widths from values, sanitizes file name through `safeFilePart` and saves XLSX. Admin prepares export rows and filters out samples. |
| `adminSampleData.js` in `src/Pages/AdminPanel/` | `makeRows` generates in-memory rows only when Vite `DEV` is true, with synthetic IDs, `sample` flag and generated recent dates from `sampleDate`. Produces 4 products, 124 orders, 2 articles, 2 reviews and 18 subscribers. Production provides empty arrays. |

## 14. Interactions and data flow

| Interaction | Actual sequence |
| --- | --- |
| Browse with filters | Sidebar or sheet selection → state → URL query replacement and first-page request → envelope → browser filtering/sorting → List and Cards. Load more requests a next page and appends. |
| Open drawers | Navbar sets selected drawer name and prevents concurrent mobile menu. Scroll lock uses fixed body at current offset and restores after exit. Overlay click, Escape or child callback initiates close. Closing state allows exit animation before removing it. |
| Search products | Text input → 350ms debounce → fetch first 100 rows on cache miss → case-insensitive local matching and groups → click product link → close. |
| Wishlist | Toggle by product ID → slice add/remove → persistence → drawer rendering. Older record without description triggers read-only product request. |
| Change cart quantity | Cart row identifies ID and size → `updateQuantity` → stored stock clamp → recomputed subtotal/badge. Clearing and removing dispatch actions immediately. |
| Buy selected rows | Checkout derives selected IDs/sizes and editable delivery draft → validate Clerk/account, fields and method → authorized API → backend recalculation and persistence → receipt navigation and per-line subtraction. |
| Photo modal | Click hero image zoom control → mount dialog with current photo → change image, zoom or pan → close returns to product. Keyboard/focus behavior uses native dialog plus controls. |
| Browse editorial | Blog search button applies a draft term locally → choose article slug/ID → fetch article and related panels → link back to published catalog/blog routes. |
| Manage records | Admin nav state and query select a tab → fetch and derive rows → apply local filters/paging → submit a field change or confirm delete → authorized request → local updated state/message. |
| Import spreadsheet | Select local workbook → parse headers/types and assemble array → create products sequentially → resolve references → update products sequentially → report success/failure. Downloads happen inside browser. |
| Subscribe or enquire | Footer newsletter posts to Express, Contact page sends directly to EmailJS. Each owns its own input/success state. |
| Scroll interactions | Navbar, FloatingActions, hero and shelves have browser event hooks. Scroll-to-top uses smooth behavior for the button and instant/auto for pathname resets. |

No UI routing event by itself creates an order. Each gateway order and the final confirmation crosses the API boundary separately. Admin exports include order/contact data and should be handled according to who has access to the exported files.

## 15. Source walkthrough

### `src/main.jsx`, `src/App.jsx` and configuration

- `main.jsx` mounts exactly one root. `Provider` exposes the Redux store and `PersistGate` delays descendant mount until persisted store hydration. Moving the router outside Provider would break pages that use Redux selectors.
- `App.jsx` uses eager imports for layout/support UI and admin, and `lazy()` for most route pages. `PageLoader` is a generic Suspense fallback. `warmUpBackend()` requests `/health`, predefined shelf URLs and testimonials, then stores successful JSON per path. The cache prefix must match `useFetch`. Warm-up is opportunistic and ignores failed requests.
- `Layout()` loads settings and passes the same object to SEO, Navbar, Outlet, Footer and FloatingActions. Its abort controller prevents an older fetch from updating an unmounted tree. The Clerk provider wraps customers' UI. `AdminLayout()` uses separate no-index metadata and hides storefront UI by rendering only its outlet under the fallback.
- `config/api.js` selects known base URLs. `makeRequest.js` uses that base for public reads. To point a built preview at another API, account for the production branch in the configuration; an env-only edit does not override that branch today.
- `config/shoppingGuides.json` is fallback content and a route registry. A registered key affects navigation, SEO defaults and the editor links. `config/storeContact.js` unifies consumer contact fields and links.
- `public/404.html` reconnects GitHub Pages deep links to browser routing. Restore handling in `index.html` checks a leading slash before replacing history. Keep app base and Pages routing in sync when changing how the site is hosted.

### Browse screens and shared layout

- `Navbar.jsx` separates state for announcement, shop dropdown, mobile menu and drawer. `openDrawer(name)` closes the mobile menu before mounting one drawer. `closeDrawer()` marks it closing; animation end removes it. The layout effect captures scroll position and restores body CSS and location-sensitive scroll at cleanup. Retain cleanup for the resize, Escape, custom mobile-menu event and announcement timers when editing. Clerk provides signed-in account controls and signed-out modal entry. Categories are a hard-coded set of route links containing exact category query strings.
- `Search.jsx` uses `doSearch(q)` and `handleChange(e)`. It normalizes case and trims search terms, avoids server work for empty terms, and caches matches by term for the drawer. Each uncached request fetches the same first batch. Results group by first category. `clearQuery()` clears text/results and restores focus. Desktop focus is delayed until enter animation. There is no cancellation/stale response sequencing on active requests. A future full catalog search should coordinate backend pagination, rather than assuming 100 rows cover it.
- `Cart.jsx` reads Redux, computes display totals, uses `handleQty` to dispatch quantity changes, supports exact line removal and clearing. `handleCheckout` goes to `/checkout` and closes the panel. Escape and parent closing behavior should still leave the navbar unlock intact.
- `WishList.jsx` iterates saved records; its nested description logic calls the detail endpoint for older records that lack display text. It passes an abort signal, shows current data when supplied, and handles missing record/image gracefully. Removal toggles the saved product.
- `Cards.jsx` normalizes images and handles error fallback. Visual labels apply from the product flags. `truncateText` bounds description display. It links to singular product detail. `List.jsx` maps rows and supports no-results UI. Do not mix card links with nested interactive quick-action markup.
- `Products.jsx` observes `location.search` to apply shared filter URLs and writes current filters back as a replace navigation. When filters change, its effect uses a cancellation boolean and resets page and error before commit. `handleLoadMore()` reads `pageRef`, requests page N+1, filters/sorts then appends. It has no abort controller in that handler. `clearAllFilters` restores min 0/max 500000 and no sort/category. `toggleCategory` creates a new array. Mobile filter open flag and visible-category count do not affect the API until controls change filters. Add server filtering and a test for total and global sort if changing the HTTP contract.
- `SEO.jsx` uses layout effects so head changes happen with the route render. `pageMeta` supplies defaults; homepage and public guides can override from settings. Canonical URLs include the current query. `setMeta` ensures needed elements exist. Local business JSON-LD is removed and rebuilt where appropriate, separated from Product's JSON-LD. Preserve cleanup when adding per-page structured data.

### Home components

| File | Implementation details and extension points |
| --- | --- |
| `src/Pages/Home/Home.jsx` | Imports immediate hero/gallery and lazy product/editorial sections. `LazySection` supplies fallback. Layout settings control three optional sections. Use stable category strings and fallback behavior when adding shelves. |
| `src/Components/Slider/Slider.jsx` | Builds three slide objects. First hero title/subtitle/image can come from settings; each slide can have one mobile image setting. `prevSlide/nextSlide` wrap indices. Autoplay uses 4s interval with pause flag; touch displacement over 50px and arrow keys advance. Clear interval/listener via cleanup. |
| `src/Components/Chandelier/Chandelier.jsx` | `getVisibleCards` maps viewport widths to card counts, `currentPage` clamps on data/size changes, `firstVisible` handles end overlap, `move(direction)` wraps pages, `endSwipe` distinguishes horizontal movement. Auto advance occurs every five seconds when appropriate. It renders links without checkout controls. |
| `src/Components/Categories/Categories.jsx` | A static editorial slide collection with `startAutoSlide`, hover pause/resume, intersection reveal, numbered navigation and touch start/end. `goToPrev`, `goToNext` and `goToSlide` coordinate interval resets. A changed slide object affects both media and link. |
| `src/Components/CategorySlider/CategorySlider.jsx` | Fetch category page and memoize exact category matches. `shuffleArray` supports randomized arrangement. Visible count starts eight. Scroll refs and measured edges update left/right controls; quick actions either remove an existing item or dispatch an add/save. Test variant products because quick actions may not carry an explicit selected size. |
| `src/Components/FeaturedProducts/FeaturedProducts.jsx` | Fetch eight flagged items, verify flag in UI and display initial six. `handleLoadMore` expands local visible count. Uses scroll controls through container measurement and state, with cart/wishlist actions and conditional error/loading/empty copy. |
| `src/Components/TrandingProducts/TrendingProducts.jsx` | Fetch twelve trending, show initial eight. Local more mechanism and quick actions mirror featured shelf, while rendered trending layout differs by breakpoint. Preserve flag check and category link semantics. |
| `src/Components/BrandStory/BrandStory.jsx` | Static showroom/brand sections with Framer Motion in-view and interactive presentation. Asset and text changes are source changes here. |
| `src/Components/QuoteDivider/QuoteDivider.jsx` and `src/Components/Locate Us/LocateUs.jsx` | Local IntersectionObserver watches layout section and flips visibility for animation. Quote is static. LocateUs resolves settings and displays map/contact or a link. Observer cleans up. |
| `src/Components/Consultation/Consultation.jsx` and `src/Components/FAQ's/FAQ's.jsx` | Consultation links to contact. FAQ maintains one open question index with toggle. Its text is local JSX data. |
| `src/Components/Testimonials/Testimonials.jsx` | `useFetch` reads arrays. `scrollSlider` moves ref horizontally, cards render stars from rating and fallback avatar/text. Public list comes from server sorted by creation. |

### Product detail and viewing

`Product.jsx` works in blocks:

1. `ProductImage` uses local loaded state, an image ref to handle already-complete images, and `onLoad/onError`. It shows a skeleton and switches to fallback when needed.
2. `RelatedProductArticles` reads published blog summaries and scans their product refs, accepting either populated IDs or strings. At most three related links appear; failed or empty data yields no section.
3. `Product` reads the route ID, product request state and wishlist. When a product changes, an effect resets image/viewer/quantity and chooses the first available size, falling back to the first. Core fields include derived price and finite numeric stock. `selectSize` keeps requested quantity within updated stock bounds. UI stock can be stale; the server wins at checkout.
4. Product metadata effect confirms fetched ID is the path ID. It sets title, description and keywords. A second effect creates a Product offer JSON-LD script and deletes it on cleanup. Updating displayed price or availability should consider product structured data too.
5. `getImageUrl` supports strings and legacy URL objects. `handleShare` first tries browser sharing, then clipboard if unsupported, with snackbar feedback. `handleAddToCart` rejects unavailable stock or missing selected size and dispatches full product/variant snapshot. Wishlist action uses Redux by product ID rather than cart line size.
6. Render contains thumbnails, main stage, viewer trigger, price/stock/variant controls, policy/recommendation and related content. `RandomProducts` uses catalog data even where curated input is available; it filters out the current product and serves up to the requested count. Change order and fallback behavior deliberately.

`ProductPhotoViewer.jsx` opens `dialog.showModal()`, stores index and zoom, recalculates scroll around a normalized anchor in `useLayoutEffect`, clamps zoom between 1× and 3×, and resets on photo change. `startDrag` captures a left mouse pointer only when zoomed and over the stage. `moveDrag` updates scroll and pointer cleanup clears the ref. Previous/next are bounds-disabled. Dialog close returns control to Product. It uses image error fallback and output announcing zoom.

### Checkout and order receipts

- `CheckoutItem` renders a checkbox tied to line identity, a product link where ID is present, quantity, per-item price, image and line total. It receives `item,selected,disabled,onToggle` from Checkout.
- `loadPaymentScript` caches a promise at module scope. It returns immediately if Razorpay already exists, creates a script otherwise, rejects on error or 12s timeout, and resets the promise after failure so a subsequent attempt can fetch again.
- `Checkout` derives `selectedProducts` from `excludedItems`, applies account defaults, and keeps checkout state local. `toggleItem` clones its Set on updates. `finish` clears the in-flight ref and pending string. A submission can return before network work for a loading account, missing cart selections, active attempt, sign-in, required fields or invalid digits.
- `placeOrder` computes `purchased` and normalizes browser product fields and address. Nested `authHeaders` gets a current token and returns request config. Nested `saveOrder` wraps the payload in `data`; only a successful request triggers navigation and `removePurchasedItems`.
- COD associates a random UUID with a hash-equivalent form fingerprint kept in a ref, reusing its cash reference for matching retries on the same mounted page. An independent page reload is not persistent checkout idempotency on the client. The backend records a unique checkout key.
- Online obtains a server-created gateway order, opens Razorpay with server values, and uses `paymentReceived` to avoid duplicate handling in the same modal. Dismiss before payment clears pending. After successful payment it awaits final save. If save fails, it records an identifier for operator recovery and disables repeat submit.
- `Orders` gets a current user, keeps results associated with their ID, and cancels requests at effect cleanup. `attempt` controls retry. `OrderReceipt` displays copied product/order fields and supports historical `productId`, `_id`, `id` or `documentId`. It formats dates and creates visible reference labels locally, so don't confuse short display labels with underlying DB IDs. The order-state confirmation uses history state and is independent of the fetched receipt list.

### Content pages and helper UI

- `Blog.jsx` and `BlogDetail.jsx` share a stylesheet but have independent data fetching and duplicated brand formatting helpers. List state applies local search on submit, while detail uses the route ID and a metadata effect. Detail treats content as text paragraphs, with `latestBlogs` and populated products driving optional asides. For rich-text changes, define a safe content-rendering contract across editor, backend and frontend.
- `About.jsx` and `ShoppingGuide.jsx` rely on outlet settings and fallbacks. `storeContact` normalizes links. `ShoppingGuide` maps sections into paragraphs, lists and internal links. Changing a slug crosses JSON, build input, routing, backend allowlist and all inbound links.
- `Pages/Contact/Contact.jsx` uses a form DOM ref for EmailJS and local status/mobile/sending states. `sendEmail` manages the promise and resets only after success. Marker, phone, email and social links are separate navigation. Motion variant objects provide animation.
- `Components/Contact/Contact.jsx` represents signup only. `handleSubmit` sends the input to Express. `Footer.jsx` decides whether to mount it and composes the site's editorial, account and shopping guide links.
- `FloatingActions.jsx` binds a passive scroll listener, shows a top control only past 300px, derives WhatsApp contact and removes the listener on cleanup. `NotFound.jsx` renders in-app back/home/collection actions. `LazySection.jsx` wraps children with a configurable fallback. `ProtectedRoute.jsx` is disconnected and should be evaluated as legacy if encountered while changing auth.

### Admin gate and workspace

`AdminGate.jsx` stores the tab token under `ADMIN_SESSION_KEY`. `savedAdminSession()` reads/parses storage, validates hex token and future expiry, and removes invalid entries when possible. The first effect calls `/admin/session` when a saved token exists. A cancelled flag suppresses state updates after unmount, and a missing/invalid response yields login or retry guidance. `useMemo` creates an Axios client with that session's bearer and an interceptor to clear the matching session on 401. Expiry and rate wait each manage their timers in effects with cleanup. `login(event)` prevents concurrent submits, derives displayed wait from the server's numeric `Retry-After` header when available, validates the returned token and expiration, and stores them. `logout()` removes tab credentials before attempting server revocation. Keep storage writes scoped to this gate. The server always verifies requests, even if a browser retains display state.

`AdminPanel.jsx` is the largest module. Its default export mounts the internal `AdminPanel` via `AdminGate`. The workspace takes `api` and `onLogout` props. Its layout uses `navGroups`, `tabDescriptions`, `Icon` and `StatCard`. `activeTab` comes from the URL and defaults to dashboard. `goToTab` updates query and closes sidebar on mobile. Detail selections use `openOrderDetail` and `openProductDetail` with local row state. Shared loading/message/confirmation state supports the current views. `notify` writes a short-lived feedback object; multiple overlapping operations can affect the shared boolean and notices.

| Block or function | Implementation, side effects and considerations |
| --- | --- |
| `fetchOrders`, `fetchProducts`, `fetchBlogs`, `fetchTestimonials`, `fetchSubscribers` | Fetch based on active tab and on dashboard mount. Product page crawl loops through `totalPages` and deduplicates IDs. Other arrays replace local state. Changes to response shapes propagate to metrics, list filters and workbook columns. |
| GET lifecycle and fields | Data state initializes with empty arrays. Text filters start empty, status starts `all`, selection/draft starts null. Products, blogs, orders, reviews and subscribers derive separate filtered arrays. `useListPagination` uses filter signatures to reset slices on search edits. |
| `updateOrderStatus`, `deleteOrder` and `openOrderDetail` | PATCH replaces record in list and in selected detail if matched. Server DELETE archives; list removes row after success. Detail panel derives labels from `getOrderStatus` and `getPaymentMethod` and reads legacy receipt fields. |
| `openProductDetail`, `saveProductChanges` and `deleteProduct` | Clone selected product into editor draft, serialize category and size arrays to text, then parse them into normalized payload for PUT. Recommendation list caps at eight and excludes selected product. Mutations update local array and edit snapshot; delete requires action confirmation. |
| `handleAddProduct` | Draft starts blank with three flags false, size rows start with one blank row, recommendations empty. Build numeric prices/stock, categories, complete sizes and recommendation IDs. POST then reset and go to products. |
| `handleProductImport` | Read first chosen workbook, validate initial structure/rows, POST each row and accumulate successes/failures. Build maps of existing/new products by ID and case-insensitive title, then PUT each created row with resolved recommendations. The two passes are ordinary calls and not transactionally grouped across products. An update failure may leave created rows, so refetch and reconcile before reimporting. |
| `handleBlogSubmit`, `editBlog` and `deleteBlog` | Draft with defaults for author, publication and SEO. Current editor or existing selection determines POST vs PUT. Tags split/trim, related product picker stores IDs. Editing converts tags to text and hydrates optional fields. Success resets editor. Deletion removes local record on success. The slug input is required in the editor and normalizes case and whitespace on change. Old URLs can use the document ID. |
| `handleTestimonialSubmit`, `deleteTestimonial` and `deleteSubscriber` | Review object defaults role, rating 5 and featured true. Name/comment required in client. Save returns row and resets, delete removes by ID after server success. Subscribers are read/delete/export in admin. |
| Search/filter helpers and exports | Order status normalizes capitalization and unknown status falls back to Pending. SEO missing means missing trimmed meta title or description. `formatDate` and INR formatting produce display/export values. `exportOrders`, `exportProducts`, `exportTestimonials` and `exportSubscribers` build per-sheet columns from filtered rows excluding sample records. |
| Dashboard render | Derives counts and latest rows from fetched data plus development fixtures. Incomplete custom product metadata links to filtered list. `AdminAnalytics` receives arrays and calculates charts locally. |

`AdminAnalytics.jsx` contains `ActivityChart({days,series})` and `Breakdown({title,counts})`. Month offset defaults zero and covers each day up to today for current month, or all days in historical month. It iterates orders to count per day, value excluding cancellations and normalized status labels. Subscriber counts use `subscribedAt`; category ranking uses all-time catalog data, unique trimmed categories per row and top eight. `ActivityChart.inspect` maps mouse X to selected day and `navigate` handles keyboard arrows/home/end; the SVG line/bar representation scales using the largest value. `Breakdown` sorts counts, computes percentages and shows meters.

`AdminConfirm.jsx` opens a native dialog, prevents repeat confirmation while executing `action.run`, closes after the promise and clears its state. It uses the passed label/detail. `AdminListPagination.jsx` derives slice, page count and controls. `MetaFields.jsx` exports shared SEO field names/labels/lengths and renders on-change controls, counters and preview with fallback.

`StorefrontSettings.jsx` fetches settings with cancellation, builds a local merged draft, tracks category discovery separately, and when applicable walks all product list pages for unique trimmed categories. An unset category override is represented separately from explicit selection; preserve distinction between default categories and empty list. The `seo` prop switches between metadata-only and general fields. Save uses permitted field keys, then replaces draft from server response. `ShoppingGuideEditor.jsx` builds one draft per supported slug via `makeDraft`, converts array items to newline text for the editor, maps back on save, applies `updateDraft` and `updateSection` immutably, and updates only the selected slug after the PUT confirms it.

## 16. Execution and server integration

```mermaid
flowchart LR
    Shop[Customer storefront in browser] -->|HTTPS JSON with customer bearer where required| API[Express API on Render]
    Admin[Admin workspace in browser] -->|HTTPS JSON with admin bearer| API
    Shop -->|Sign in and get session token| Clerk[Clerk]
    API -->|Verify with configured public key| Auth[Customer authentication]
    API -->|Mongoose queries and transactions| DB[(MongoDB)]
    API -->|Create and verify payments| Razorpay[Razorpay]
    Shop -->|Payment modal| Razorpay
    Shop -->|Image and map reads| Media[Remote media and Maps]
    Shop -->|Contact form delivery| EmailJS[EmailJS]
```

```mermaid
flowchart TD
    HTML[HTML and main.jsx] --> Root[React root]
    Root --> Redux[Redux Provider and PersistGate]
    Redux --> Router[App and RouterProvider]
    Router --> Page[Layout and Page]
    Page --> Controls[Components and event handlers]
    Controls --> State[Local or Redux state]
    Controls --> APIClient[Fetch or Axios]
    APIClient --> Response[Server response]
    Response --> State
    State --> Render[React commits new UI]
```

The UI owns transient state: chosen size, active filter, selected chart day, entered address and cart selection. Browser Redux owns cart and saved products. MongoDB owns canonical catalog, public settings and logged orders. Clerk owns customer identity. Express arbitrates ownership, inventory and final order state. Razorpay owns financial state. One round trip starts in a component, may use `makeRequest` or a protected Axios call, hits a server route supplied in Section 8, and updates local state when the response is accepted. Status and payload type determine whether success or fallback UI appears. User-correctable checkout and settings errors can propagate server text. List and history often report generic errors. React catches module-loading delay via Suspense, while custom data states handle server response timing.

The earlier Strapi `API/` checkout has overlapping legacy paths and image forms. The active app uses Express response patterns such as `{products,total,hasMore}` and recognizes a few legacy data shapes for display. It does not run Strapi on the frontend. For server contracts and legacy mapping see the companion book. [Server Developer Documentation](./SERVER_DEVELOPER_DOCUMENTATION.md)

## 17. Setup and deployment

### Local development

1. Install Git, npm and compatible Node. Use Node 20.19+ on the Node 20 line to satisfy the locked Sass, router, and server dependencies. The source analysis used 20.20.1.
2. Open `Client/` and install dependencies with `npm ci`. Start Express separately when testing backend features.
3. Create or edit `Client/.env` locally. Use the variables below. Production build URLs are described separately.
4. Run `npm run dev` and open the Vite URL shown in the console. Use port `5173` for compatibility with the server's default development origin list. If it changes, align `CLIENT_ORIGIN` on the backend.
5. For checkout, configure a matching Clerk verifier on Express, a disposable database and test gateway keys. A frontend sign-in modal alone does not prove checkout configuration.

```dotenv
VITE_API_URL=http://127.0.0.1:5001/api
VITE_API_UPLOAD_URL=http://127.0.0.1:5001
VITE_SITE_URL=http://localhost:5173
VITE_CLERK_PUBLISHABLE_KEY=pk_test_replace_with_browser_key
```

| Setting | Reader and effect |
| --- | --- |
| `VITE_API_URL` | `config/api.js` dev branch. Defaults to Render if blank. Stop and restart Vite after env changes. |
| `VITE_API_UPLOAD_URL` | Dev legacy URL prefix for `img.url`, not upload destination. Defaults to Render host if blank. |
| `VITE_SITE_URL` | `SEO.jsx` canonical and structured data base, fallback browser origin. Optional for local dev. |
| `VITE_CLERK_PUBLISHABLE_KEY` | `App.jsx` Clerk init. Use the correct test or production publishable key. Source fallback is development-mode. |
| Vite `PROD`, `DEV` | Provided by Vite build tooling. `PROD` selects pinned API bases; `DEV` controls admin sample data. |

Values exposed through used `VITE_` variables are part of the browser bundle. Server keys, JWTs, admin hashes, password and database secrets belong in backend config. Historical variables `VITE_ADMIN_PASSWORD` and `VITE_RAZORPAY_KEY_ID` can be found in old local envs but have no active source reader. Browser Razorpay key ID is returned by gateway-order creation. Do not document local or provider secret values in an example.

### Build and publish

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Run commands from `Client/`. `npm run build` puts production artifacts in `dist/`. It builds root, collection, about, contact, order, delivery, returns and lighting-size-guide HTML inputs. Dynamic routes, checkout, blogs and admin rely on fallback navigation on static hosting. `npm run preview` previews **production output**, so current API targets Render. A plain production build always pins the API to the configured frontend source URL, regardless of `VITE_API_URL`. `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_SITE_URL` must be set in the environment building production assets if defaults are unsuitable.

`npm run deploy` triggers `predeploy`, which builds, followed by `gh-pages -d dist --repo ...` defined in `package.json`. It publishes to the GitHub Pages branch. Source push and Pages publish are separate operations. `public/CNAME` governs the configured domain. Client and Render deployments are separate. Ensure server endpoints/configuration are available before publishing consumers that need them. Do not commit generated `dist/index.html` by accident, since it remains tracked despite the ignore rule.

### Verification

The repo has no committed unit/E2E test suite or npm test script. `npm run lint` is declared, but a fresh clone appears to lack project ESLint config. Use a production build to check imports and Sass. Verify boot with local routes, order auth/checkout with a disposable catalog and provider test mode, and admin sign-in, dashboard, logout and refresh. Smoke-test a deep link directly on the deployed host and by clicking from an existing page. Check small phone and desktop versions of drawers, collection, product dialog, admin tables and checkout. These are recommended manual checks, not an existing test runner.

## 18. Debugging guide

| Symptom | Where to look |
| --- | --- |
| Page still serves old behavior after push | A source commit does not publish GitHub Pages. Check built asset revision and the actual deployed branch and URL. Build plus publish when authorized. |
| Direct URL appears 404 in an HTTP client | GitHub Pages serves `404.html`. In a browser the script restores the path from `_route`. Inspect the result after redirect and check the requested route exists. |
| Install or build version error | Use compatible Node and `npm ci`. Verify lockfile registry and SheetJS tarball access. Windows can conceal image path casing mismatches. |
| Gh-pages checkout blocked by changed build file | Understand whether it refers to the deployment clone/cache or source tree. Inspect both before changing files. Earlier `dist/index.html` can be a generated tracked edit. Preserve real edits. |
| No products / stale data | Compare request URL, category case, network envelope and persisted tab data. `useFetch` shows cached value until a new response and server list data may also have public caching. Sorting/filtering on a fetched page may yield sparse results. |
| Product or blog broken link | Inspect singular product ID against DB. Article link uses slug or older ID and requires published content. Check direct-route fallback too. |
| Saved cart price or stock differs | Cart stores a browser snapshot. Reload Product for latest stock/size before retry. Server rejects mismatched checkout totals or insufficient stock. |
| Checkout `Customer authentication is unavailable.` | Server verifier configuration is missing/unusable. Match Clerk frontend instance with server issuer and PEM and redeploy backend environment. |
| Google sign-in returns unauthorized | Check Clerk current instance, deployment mode and provider configuration. Inspect the public origin and provider error without copying callback URLs/token data. Provider-side causes cannot be confirmed from client source alone. |
| Sign-in UI works, Orders cannot load | Check outgoing API origin, verified token presence, exact user path and HTTP status. Relevant distinctions are 401, 403 and 503. |
| Admin sign-in 429 | Current form shows exact retry time and disables submit if it can read `Retry-After`. If missing, check backend CORS exposed-header version and the specific throttle response. |
| Admin loses valid session on refresh | Check the two builds agree about `GET /api/admin/session`. Ensure tab storage works and compare session expiration and backend restart time. Redux clearing is unrelated. |
| Admin chart or list shows synthetic rows | Vite development mode includes sample data. The production build does not append these records. Check whether the current URL is a dev server. |
| Settings fail to load or save | Verify the Express route and deployment, JSON auth header, settings error value and existing slug/categories. One editor can save a subset of public settings. |
| Styling or scrolling problem | Use Computed style and device emulation. Inspect nesting/cascade and body scroll locks. Check CSS and JS breakpoints together, and verify dialog/drawer focus restoration. |
| EmailJS form fails | Look at the browser request and provider status. Verify template fields `name`, `email`, `mobile`, `subject` and `message` against configured template. Express subscriber health is unrelated. |

Use DevTools Network to follow the actual method and endpoint, HTTP status and body shape. Check `Payload` and `Response` using synthetic data. Use React DevTools to inspect components, props and local state and Redux DevTools to see cart/wishlist actions and resulting state. Verify `sessionStorage` keys selectively. Don't export session storage, API Authorization headers or user data into bug reports. Verify browser history `Replace` events when debugging filter URL loops.

## 19. Extending the client

1. **Add a page and route.** Create a component in `src/Pages/<Feature>/` and add its SCSS nearby. Import it lazily in `App.jsx` if appropriate, choose the public or admin layout, include metadata and navigation, and decide whether a built HTML entry and static sitemap link are needed. Test direct navigation after deployment.
2. **Add a reusable component.** Put feature-independent behavior in `src/Components/<Name>/` with a small prop contract. Lift cross-screen state to shared Redux only if there are multiple readers/writers. Keep per-widget state inside it and include loading/empty/error states for its data.
3. **Change existing UI.** Trace imports and call sites before changing props or data assumptions. A Card change touches collection and shelves. A checkout line key change affects persisted actions and order removal. Keep older local storage records in mind.
4. **Add API calls.** Use `makeRequest` for public reads and existing feature client for authentication. Coordinate exact path, method, query, shape and errors with Express. Use a current Clerk bearer for customer APIs and AdminGate API for workspace endpoints. Keep secret provider operations on the backend.
5. **Add a form and validation.** Start with accessible labels and native required/format rules, then feature validation. Preserve user input until a successful response, disable repeat submissions while pending and render accessible errors. Backing route must validate inputs independently.
6. **Write a hook.** In `src/Hooks/` return a documented interface and respect unmount cleanup. Make request cancellation behavior explicit and avoid caching protected data in the public cache. Add tests once there is a test approach in the repository.
7. **Change global state.** Modify a Redux slice when state is genuinely shared. Add action/selector usage, handle persisted legacy values and update `getCartLineKey` consumers together if line identity changes. Avoid putting API clients, tokens or non-serializable refs in persisted Redux.
8. **Add a modal or drawer.** Model lifecycle after AdminConfirm or ProductPhotoViewer for native focus containment. For drawers use the existing Navbar owner/close mechanics. Ensure Escape, Escape with animation, and return-focus cases work with scroll locking.
9. **Add a table or list.** Specify exact record columns and loading/empty/error states. Use `useListPagination` for small fetched arrays. Server-side pagination is a separate contract for large data. Reconcile local filtering totals with backend counts.
10. **Extend search/filtering.** Preserve URL read/write behavior and exact category casing. Treat actual API result count separately from local matches. If implementing complete catalog search, coordinate server query parameters, stable order and cursor/page tracking. Confirm stale requests cannot overwrite a newer search.
11. **Update styles.** Scope changes to component classes. Check CSS import order and browser computed sessions. Respect reduced-motion settings where animation is used and verify at relevant breakpoints. Test asset filename case on a case-sensitive build environment.
12. **Deliver a new vertical feature.** Track server ownership/schema, request contract, browser auth, navigation, form state, error copy and styling as one change. Use safe test data, verify API and browser outcomes, and publish when dependencies on both builds are met. Update both reference books if the integration changes.

### Maintenance findings and proposals

| Current observation | Possible change |
| --- | --- |
| Shop keyword search considers first 100 records; browse price and multi-category sort/filter operate on each fetched page. | Add a backend-powered search/filter/sort contract and request sequencing. |
| A combined admin loading boolean spans concurrent requests. | Track loading and errors by panel or resource, preserving previous data and fallback messages. |
| Some product shelves share similar quick-action/scroll code, with different queried flags and initial counts. | Extract shared behavior only after preserving number of items, responsive layout and variant selection expectations. |
| Clerk development fallback can reach a production build. | Set production publishable key with matching Render verifier and establish a user migration plan before switching live identities. |
| Older guard, custom observer and some artwork are disconnected from current route composition. | Review before deleting. Avoid confusing client UI checks with backend authorization. |
| Static sitemap, runtime head modifications and backend SEO endpoints operate independently. | Align crawlable URLs, deployed frontend route handling and content updates in an explicit contract. |
| Public cache uses tab and URL only. | Consider base- and age-aware cache policies and cancellable network requests during environment/route switches. |
| Online payment success can precede DB save. | Coordinate confirmed capture recovery with the server and provider before introducing an automatic retry. |

## 20. Technical reference and coverage

| Index | Navigation |
| --- | --- |
| Initialization, configuration, entry HTML and providers | Sections 2–3 and 17 |
| All URL routes, layout choices and access | Section 4 |
| Home, collection, product, checkout, history, articles, contact, guides, admin | Section 5 |
| Reusable component list | Section 6 |
| Cart, wishlist, persisted state, context and server data | Section 7 |
| Public, customer, administrator and third-party requests | Section 8 |
| Forms and account flows | Sections 9–10 |
| SCSS architecture, assets and static resources | Sections 11–12 |
| Hooks, helper exports and workbook parsing | Section 13 |
| Important file/source index | Section 15 and appendix below |
| Architecture and integration diagrams | Sections 4, 7, 10 and 16 |
| Backend contracts and status codes | [Server Developer Documentation](./SERVER_DEVELOPER_DOCUMENTATION.md) |

| Term | Meaning |
| --- | --- |
| API base URL | Address prepended to endpoint paths by the configured client. Includes `/api` here. |
| Browser history | Browser stack and state backing client-side routing. |
| Canonical URL | Preferred page URL indicated to crawlers. |
| Controlled input | React state drives value and onChange updates it. |
| Debounce | Delay search until typing pauses briefly. |
| Effect | Logic that synchronizes React with network, document or events after render. |
| JSX | JavaScript syntax used for components and markup. |
| Lazy import / Suspense | Load page JS when needed and render temporary fallback while waiting. |
| Outlet | Placeholder where a child route renders within its shared layout. |
| Persistence / hydration | Write state to browser storage and read it back at startup. |
| Prop / state | Value passed by parent / value owned by a changing component or store. |
| Selector | Function reading a value from Redux state. |
| SCSS | Sass syntax used to author CSS. |
| Session storage | Browser storage scoped by tab and origin. |
| SPA | An application using one browser runtime for navigation between many screens. |
| Variant | One product size with a possible separate price and stock. |

### Coverage checklist

- [x] Reviewed Client route tree, source and manifest structure, component imports and public/build files.
- [x] Traced catalog requests, metadata/content rendering, cart/wishlist state, complete checkout and both authentication flows.
- [x] Mapped active HTTP request sites to the Express handlers and documented external browser services and locally generated workbooks.
- [x] Documented major screens, forms, components, source helpers, variables, responsive conventions, deployment and debugging.
- [x] Recorded disconnected implementations, stale environment names, and deployment limitations separately from working runtime behavior.
- [ ] Generated `dist/` outputs, third-party `node_modules/` internals, raster asset binaries and provider dashboards were outside the source walkthrough. Asset paths and consumers were inventoried. Actual private env values are excluded.
- [ ] Production payment, fulfillment and external form delivery were not initiated as part of documentation. The browser and backend contracts were traced in source.

### Appendix. Tracked source and content index

The index below enumerates checked-in source and content paths. The major file responsibilities are in Sections 2, 5, 6, 8, 11–13 and 15. SCSS files belong to their same-folder components unless the section describes an explicit shared import.

#### Build and configuration

- [.env.production.example](<../Client/.env.production.example>)
- [.gitignore](<../Client/.gitignore>)
- [SECURITY-AUDIT.md](<../Client/SECURITY-AUDIT.md>)
- [index.html](<../Client/index.html>)
- [package-lock.json](<../Client/package-lock.json>)
- [package.json](<../Client/package.json>)
- [tsconfig.json](<../Client/tsconfig.json>)
- [vite.config.js](<../Client/vite.config.js>)

#### Images

- [Images/India.svg](<../Client/Images/India.svg>)
- [Images/Logo.png](<../Client/Images/Logo.png>)
- [Images/What2.jpeg](<../Client/Images/What2.jpeg>)
- [Images/payment.png](<../Client/Images/payment.png>)
- [Images/shivexa-lighting-logo.png](<../Client/Images/shivexa-lighting-logo.png>)
- [Images/shivexa-showroom-hero.jpeg](<../Client/Images/shivexa-showroom-hero.jpeg>)
- [Images/what.jpg](<../Client/Images/what.jpg>)
- [Images/what3.jpeg](<../Client/Images/what3.jpeg>)
- [Images/what3.jpg](<../Client/Images/what3.jpg>)
- [Images/what3.webp](<../Client/Images/what3.webp>)

#### about

- [about/index.html](<../Client/about/index.html>)

#### collection

- [collection/index.html](<../Client/collection/index.html>)

#### contact

- [contact/index.html](<../Client/contact/index.html>)

#### delivery

- [delivery/index.html](<../Client/delivery/index.html>)

#### lighting-size-guide

- [lighting-size-guide/index.html](<../Client/lighting-size-guide/index.html>)

#### order

- [order/index.html](<../Client/order/index.html>)

#### public

- [public/404.html](<../Client/public/404.html>)
- [public/CNAME](<../Client/public/CNAME>)
- [public/robots.txt](<../Client/public/robots.txt>)
- [public/shivexa-lighting-logo.png](<../Client/public/shivexa-lighting-logo.png>)
- [public/sitemap.xml](<../Client/public/sitemap.xml>)

#### returns

- [returns/index.html](<../Client/returns/index.html>)

#### Application entry and styles

- [src/App.jsx](<../Client/src/App.jsx>)
- [src/App.scss](<../Client/src/App.scss>)
- [src/main.jsx](<../Client/src/main.jsx>)
- [src/makeRequest.js](<../Client/src/makeRequest.js>)

#### src/AssetsPhotos/Access_Cat.jpeg

- [src/AssetsPhotos/Access_Cat.jpeg](<../Client/src/AssetsPhotos/Access_Cat.jpeg>)

#### src/AssetsPhotos/Child_Cat.webp

- [src/AssetsPhotos/Child_Cat.webp](<../Client/src/AssetsPhotos/Child_Cat.webp>)

#### src/AssetsPhotos/Hero1.jpeg

- [src/AssetsPhotos/Hero1.jpeg](<../Client/src/AssetsPhotos/Hero1.jpeg>)

#### src/AssetsPhotos/Hero2.jpeg

- [src/AssetsPhotos/Hero2.jpeg](<../Client/src/AssetsPhotos/Hero2.jpeg>)

#### src/AssetsPhotos/Hero3.jpeg

- [src/AssetsPhotos/Hero3.jpeg](<../Client/src/AssetsPhotos/Hero3.jpeg>)

#### src/AssetsPhotos/Man_Cat.jpeg

- [src/AssetsPhotos/Man_Cat.jpeg](<../Client/src/AssetsPhotos/Man_Cat.jpeg>)

#### src/AssetsPhotos/NewSeason_Cat.jpeg

- [src/AssetsPhotos/NewSeason_Cat.jpeg](<../Client/src/AssetsPhotos/NewSeason_Cat.jpeg>)

#### src/AssetsPhotos/Sale_Cat1.jpeg

- [src/AssetsPhotos/Sale_Cat1.jpeg](<../Client/src/AssetsPhotos/Sale_Cat1.jpeg>)

#### src/AssetsPhotos/Women_Cat.jpeg

- [src/AssetsPhotos/Women_Cat.jpeg](<../Client/src/AssetsPhotos/Women_Cat.jpeg>)

#### src/AssetsPhotos/logo2.svg

- [src/AssetsPhotos/logo2.svg](<../Client/src/AssetsPhotos/logo2.svg>)

#### src/Components/BrandStory

- [src/Components/BrandStory/BrandStory.jsx](<../Client/src/Components/BrandStory/BrandStory.jsx>)
- [src/Components/BrandStory/BrandStory.scss](<../Client/src/Components/BrandStory/BrandStory.scss>)

#### src/Components/Cards

- [src/Components/Cards/Cards.jsx](<../Client/src/Components/Cards/Cards.jsx>)
- [src/Components/Cards/Cards.scss](<../Client/src/Components/Cards/Cards.scss>)

#### src/Components/Cart

- [src/Components/Cart/Cart.jsx](<../Client/src/Components/Cart/Cart.jsx>)
- [src/Components/Cart/Cart.scss](<../Client/src/Components/Cart/Cart.scss>)

#### src/Components/Categories

- [src/Components/Categories/Categories.jsx](<../Client/src/Components/Categories/Categories.jsx>)
- [src/Components/Categories/EditorialCarousel.scss](<../Client/src/Components/Categories/EditorialCarousel.scss>)

#### src/Components/CategorySlider

- [src/Components/CategorySlider/CategorySlider.jsx](<../Client/src/Components/CategorySlider/CategorySlider.jsx>)
- [src/Components/CategorySlider/CategorySlider.scss](<../Client/src/Components/CategorySlider/CategorySlider.scss>)

#### src/Components/Chandelier

- [src/Components/Chandelier/Chandelier.jsx](<../Client/src/Components/Chandelier/Chandelier.jsx>)
- [src/Components/Chandelier/chandelier.scss](<../Client/src/Components/Chandelier/chandelier.scss>)

#### src/Components/Checkout

- [src/Components/Checkout/Checkout.jsx](<../Client/src/Components/Checkout/Checkout.jsx>)
- [src/Components/Checkout/Checkout.scss](<../Client/src/Components/Checkout/Checkout.scss>)

#### src/Components/Consultation

- [src/Components/Consultation/Consultation.jsx](<../Client/src/Components/Consultation/Consultation.jsx>)
- [src/Components/Consultation/Consultation.scss](<../Client/src/Components/Consultation/Consultation.scss>)

#### src/Components/Contact

- [src/Components/Contact/Contact.jsx](<../Client/src/Components/Contact/Contact.jsx>)
- [src/Components/Contact/Contact.scss](<../Client/src/Components/Contact/Contact.scss>)

#### src/Components/FAQ's

- [src/Components/FAQ's/FAQ's.jsx](<../Client/src/Components/FAQ's/FAQ's.jsx>)
- [src/Components/FAQ's/FAQ's.scss](<../Client/src/Components/FAQ's/FAQ's.scss>)

#### src/Components/FeaturedProducts

- [src/Components/FeaturedProducts/FeaturedProducts.jsx](<../Client/src/Components/FeaturedProducts/FeaturedProducts.jsx>)
- [src/Components/FeaturedProducts/FeaturedProducts.scss](<../Client/src/Components/FeaturedProducts/FeaturedProducts.scss>)

#### src/Components/FloatingActions

- [src/Components/FloatingActions/FloatingActions.jsx](<../Client/src/Components/FloatingActions/FloatingActions.jsx>)
- [src/Components/FloatingActions/FloatingActions.scss](<../Client/src/Components/FloatingActions/FloatingActions.scss>)

#### src/Components/Footer

- [src/Components/Footer/Footer.jsx](<../Client/src/Components/Footer/Footer.jsx>)
- [src/Components/Footer/Footer.scss](<../Client/src/Components/Footer/Footer.scss>)

#### src/Components/LazySection

- [src/Components/LazySection/LazySection.jsx](<../Client/src/Components/LazySection/LazySection.jsx>)

#### src/Components/List

- [src/Components/List/List.jsx](<../Client/src/Components/List/List.jsx>)
- [src/Components/List/List.scss](<../Client/src/Components/List/List.scss>)

#### src/Components/Locate Us

- [src/Components/Locate Us/LocateUs.jsx](<../Client/src/Components/Locate Us/LocateUs.jsx>)
- [src/Components/Locate Us/LocateUs.scss](<../Client/src/Components/Locate Us/LocateUs.scss>)

#### src/Components/Navbar

- [src/Components/Navbar/Navbar.jsx](<../Client/src/Components/Navbar/Navbar.jsx>)
- [src/Components/Navbar/Navbar.scss](<../Client/src/Components/Navbar/Navbar.scss>)

#### src/Components/NotFound

- [src/Components/NotFound/NotFound.jsx](<../Client/src/Components/NotFound/NotFound.jsx>)
- [src/Components/NotFound/NotFound.scss](<../Client/src/Components/NotFound/NotFound.scss>)

#### src/Components/Order

- [src/Components/Order/Order.jsx](<../Client/src/Components/Order/Order.jsx>)
- [src/Components/Order/Order.scss](<../Client/src/Components/Order/Order.scss>)

#### src/Components/ProtectedRoute

- [src/Components/ProtectedRoute/ProtectedRoute.jsx](<../Client/src/Components/ProtectedRoute/ProtectedRoute.jsx>)

#### src/Components/QuoteDivider

- [src/Components/QuoteDivider/QuoteDivider.jsx](<../Client/src/Components/QuoteDivider/QuoteDivider.jsx>)
- [src/Components/QuoteDivider/QuoteDivider.scss](<../Client/src/Components/QuoteDivider/QuoteDivider.scss>)

#### src/Components/RandomProducts

- [src/Components/RandomProducts/RandomProducts.jsx](<../Client/src/Components/RandomProducts/RandomProducts.jsx>)
- [src/Components/RandomProducts/RandomProducts.scss](<../Client/src/Components/RandomProducts/RandomProducts.scss>)

#### src/Components/SEO

- [src/Components/SEO/SEO.jsx](<../Client/src/Components/SEO/SEO.jsx>)

#### src/Components/Search

- [src/Components/Search/Search.jsx](<../Client/src/Components/Search/Search.jsx>)
- [src/Components/Search/Search.scss](<../Client/src/Components/Search/Search.scss>)

#### src/Components/Slider

- [src/Components/Slider/Slider.jsx](<../Client/src/Components/Slider/Slider.jsx>)
- [src/Components/Slider/Slider.scss](<../Client/src/Components/Slider/Slider.scss>)

#### src/Components/Testimonials

- [src/Components/Testimonials/Testimonials.jsx](<../Client/src/Components/Testimonials/Testimonials.jsx>)
- [src/Components/Testimonials/Testimonials.scss](<../Client/src/Components/Testimonials/Testimonials.scss>)

#### src/Components/TrandingProducts

- [src/Components/TrandingProducts/TrendingProducts.jsx](<../Client/src/Components/TrandingProducts/TrendingProducts.jsx>)
- [src/Components/TrandingProducts/TrendingProducts.scss](<../Client/src/Components/TrandingProducts/TrendingProducts.scss>)

#### src/Components/Wishlist

- [src/Components/Wishlist/WishList.jsx](<../Client/src/Components/Wishlist/WishList.jsx>)
- [src/Components/Wishlist/Wishlist.scss](<../Client/src/Components/Wishlist/Wishlist.scss>)

#### src/Hooks/useFetch.js

- [src/Hooks/useFetch.js](<../Client/src/Hooks/useFetch.js>)

#### src/Hooks/useIntersectionObserver.js

- [src/Hooks/useIntersectionObserver.js](<../Client/src/Hooks/useIntersectionObserver.js>)

#### src/Hooks/useScrollToTop.js

- [src/Hooks/useScrollToTop.js](<../Client/src/Hooks/useScrollToTop.js>)

#### src/Pages/About

- [src/Pages/About/About.jsx](<../Client/src/Pages/About/About.jsx>)
- [src/Pages/About/About.scss](<../Client/src/Pages/About/About.scss>)

#### src/Pages/AdminPanel

- [src/Pages/AdminPanel/AdminAnalytics.jsx](<../Client/src/Pages/AdminPanel/AdminAnalytics.jsx>)
- [src/Pages/AdminPanel/AdminConfirm.jsx](<../Client/src/Pages/AdminPanel/AdminConfirm.jsx>)
- [src/Pages/AdminPanel/AdminGate.jsx](<../Client/src/Pages/AdminPanel/AdminGate.jsx>)
- [src/Pages/AdminPanel/AdminGate.scss](<../Client/src/Pages/AdminPanel/AdminGate.scss>)
- [src/Pages/AdminPanel/AdminListPagination.jsx](<../Client/src/Pages/AdminPanel/AdminListPagination.jsx>)
- [src/Pages/AdminPanel/AdminPanel.jsx](<../Client/src/Pages/AdminPanel/AdminPanel.jsx>)
- [src/Pages/AdminPanel/AdminPanel.scss](<../Client/src/Pages/AdminPanel/AdminPanel.scss>)
- [src/Pages/AdminPanel/AdminWorkspace.scss](<../Client/src/Pages/AdminPanel/AdminWorkspace.scss>)
- [src/Pages/AdminPanel/MetaFields.jsx](<../Client/src/Pages/AdminPanel/MetaFields.jsx>)
- [src/Pages/AdminPanel/ShoppingGuideEditor.jsx](<../Client/src/Pages/AdminPanel/ShoppingGuideEditor.jsx>)
- [src/Pages/AdminPanel/ShoppingGuideEditor.scss](<../Client/src/Pages/AdminPanel/ShoppingGuideEditor.scss>)
- [src/Pages/AdminPanel/StorefrontSettings.jsx](<../Client/src/Pages/AdminPanel/StorefrontSettings.jsx>)
- [src/Pages/AdminPanel/adminSampleData.js](<../Client/src/Pages/AdminPanel/adminSampleData.js>)

#### src/Pages/Blog

- [src/Pages/Blog/Blog.jsx](<../Client/src/Pages/Blog/Blog.jsx>)
- [src/Pages/Blog/Blog.scss](<../Client/src/Pages/Blog/Blog.scss>)
- [src/Pages/Blog/BlogDetail.jsx](<../Client/src/Pages/Blog/BlogDetail.jsx>)

#### src/Pages/Contact

- [src/Pages/Contact/Contact.jsx](<../Client/src/Pages/Contact/Contact.jsx>)
- [src/Pages/Contact/Contact.scss](<../Client/src/Pages/Contact/Contact.scss>)

#### src/Pages/Home

- [src/Pages/Home/Home.jsx](<../Client/src/Pages/Home/Home.jsx>)
- [src/Pages/Home/Home.scss](<../Client/src/Pages/Home/Home.scss>)

#### src/Pages/Product

- [src/Pages/Product/Product.jsx](<../Client/src/Pages/Product/Product.jsx>)
- [src/Pages/Product/Product.scss](<../Client/src/Pages/Product/Product.scss>)
- [src/Pages/Product/ProductPhotoViewer.jsx](<../Client/src/Pages/Product/ProductPhotoViewer.jsx>)
- [src/Pages/Product/ProductPhotoViewer.scss](<../Client/src/Pages/Product/ProductPhotoViewer.scss>)

#### src/Pages/Products

- [src/Pages/Products/Products.jsx](<../Client/src/Pages/Products/Products.jsx>)
- [src/Pages/Products/Products.scss](<../Client/src/Pages/Products/Products.scss>)

#### src/Pages/ShoppingGuide

- [src/Pages/ShoppingGuide/ShoppingGuide.jsx](<../Client/src/Pages/ShoppingGuide/ShoppingGuide.jsx>)
- [src/Pages/ShoppingGuide/ShoppingGuide.scss](<../Client/src/Pages/ShoppingGuide/ShoppingGuide.scss>)

#### src/config/api.js

- [src/config/api.js](<../Client/src/config/api.js>)

#### src/config/shoppingGuides.json

- [src/config/shoppingGuides.json](<../Client/src/config/shoppingGuides.json>)

#### src/config/storeContact.js

- [src/config/storeContact.js](<../Client/src/config/storeContact.js>)

#### src/redux/cartReducer.js

- [src/redux/cartReducer.js](<../Client/src/redux/cartReducer.js>)

#### src/redux/store.js

- [src/redux/store.js](<../Client/src/redux/store.js>)

#### src/redux/wishlistReducer.js

- [src/redux/wishlistReducer.js](<../Client/src/redux/wishlistReducer.js>)

#### src/utils/exportExcel.js

- [src/utils/exportExcel.js](<../Client/src/utils/exportExcel.js>)
