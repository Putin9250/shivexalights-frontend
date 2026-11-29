# Shivexa Lighting Server Developer Documentation

**Source baseline** — `Server/` at commit `a100f0f`, `Client/` at `77033c6` for verified consumers, and the separate `API/` reference checkout at `4881458` with local manifest changes. Paths in this book are relative to the shared `main/` directory unless noted. Configuration examples use placeholders. Runtime permissions, provider dashboards and production records require separate verification.

## Contents

1. [Server introduction](#1-server-introduction)
2. [Folder structure](#2-folder-structure)
3. [Entry point and initialization](#3-entry-point-and-initialization)
4. [Configuration and environment](#4-configuration-and-environment)
5. [Database architecture](#5-database-architecture)
6. [HTTP API reference](#6-http-api-reference)
7. [Routes, controllers and services](#7-routes-controllers-and-services)
8. [Middleware](#8-middleware)
9. [Authentication and authorization](#9-authentication-and-authorization)
10. [Third-party integrations](#10-third-party-integrations)
11. [Business modules](#11-business-modules)
12. [Errors and logging](#12-errors-and-logging)
13. [Tasks and events](#13-tasks-and-events)
14. [Security architecture](#14-security-architecture)
15. [Source walkthrough](#15-source-walkthrough)
16. [Execution and integration](#16-execution-and-integration)
17. [Setup and verification](#17-setup-and-verification)
18. [Debugging guide](#18-debugging-guide)
19. [Extending the server](#19-extending-the-server)
20. [Technical reference and coverage](#20-technical-reference-and-coverage)
21. [Separate Strapi reference checkout](#appendix-separate-strapi-reference-checkout)

## 1. Server introduction

The storefront runs in a shopper's browser. The Express server owns product data, published articles, testimonials, subscriptions, storefront settings, order records, and the checks that make checkout trustworthy. A browser can propose a product and quantity. The server loads the current product, derives the price and available stock, confirms payment when applicable, and writes the order. This keeps outdated catalog information in a browser cart from becoming the price charged by the store.

HTTP is the protocol the browser uses to ask for data or send a change. A route combines an HTTP method and a path. A handler is the function that answers it. Most routes exchange JSON, a data format that represents objects and arrays. Indexing routes return text or XML. MongoDB stores documents, which are records with named fields, and Mongoose maps those documents to JavaScript models.

| Technology | Locked version | Use in this project |
| --- | --- | --- |
| Node.js and ECMAScript modules | Local analysis used Node 20.20.1 | Runs JavaScript on the server. `type: module` lets files use `import` and `export`. Built-in crypto supplies hashing, signature verification, and random identifiers. |
| Express | 5.2.1 | Dispatches requests to inline handlers and sends JSON or text. |
| cors | 2.8.6 | Lets explicitly approved storefront origins read cross-origin responses. |
| dotenv | 17.3.1 | Reads development settings from `Server/.env` into `process.env`. |
| Mongoose | 9.13.1 | Describes MongoDB records, casts fields, queries documents, and runs checkout transactions. |
| node-cache | 5.1.2 | Stores product list responses in one server process. |
| Razorpay | 2.9.6 | Creates gateway orders and retrieves order and payment records for verification. |

`Server/package.json` declares versions as ranges and overrides `body-parser` to `2.4.0` and `qs` to `6.17.1`. `package-lock.json` records resolved dependency versions. The active browser code calls this Express API. The sibling Strapi checkout has a different data model and is covered separately in the appendix.

## 2. Folder structure

```text
main/
├── Server/
│   ├── server.js
│   ├── orders.js
│   ├── security.js
│   ├── storefrontSettings.js
│   ├── models/
│   │   ├── Blog.js
│   │   ├── Order.js
│   │   ├── Product.js
│   │   ├── Subscriber.js
│   │   └── Testimonial.js
│   ├── scripts/
│   │   ├── hashAdminPassword.js
│   │   └── seedTestData.js
│   ├── .env                         # local, ignored
│   ├── .env.production.example
│   ├── .gitignore
│   ├── package.json
│   ├── package-lock.json
│   ├── ADMIN-LOGIN.md
│   ├── ADMIN-PASSWORD-SETUP.md
│   └── node_modules/                # third-party packages
├── Client/                          # separate Git repository
├── API/                             # separate Strapi repository
└── docs/                            # shared developer books
```

The root of `Server/` contains the composition entry point and feature modules. `models/` is the natural place for application-wide MongoDB model definitions. The settings model is an exception and lives beside its two routes. `scripts/` contains commands run by a developer, outside the HTTP request lifecycle. Git metadata, resolved dependency internals, and local environment values are outside these descriptions. The server Git index includes historical `node_modules/` entries despite the ignore rule. Install from the lockfile for a fresh runtime.

| File | Responsibility and dependencies |
| --- | --- |
| `Server/server.js` | Imports every model, builds Express, loads environment, initializes Razorpay and cache, composes middleware, starts MongoDB and HTTP, and owns CRUD handlers. |
| `Server/orders.js` | Registers checkout and customer order history. Uses `Product`, `Order`, `requestLimit`, injected customer authorization, gateway SDK, and cache invalidation. |
| `Server/security.js` | Owns the admin session map, password verification, rate limiting, and Clerk verification. Imported by entry point, settings, orders and hash generator. |
| `Server/storefrontSettings.js` | Owns singleton settings schema, projection, nested guide validation, and settings reads and writes. Imports Mongoose and `requireAdmin`. |
| `Server/models/*.js` | Five explicit Mongoose models. Their complete fields and relationships are in Section 5. |
| `Server/scripts/hashAdminPassword.js` | Reads one password from stdin with `node:fs` and derives a compatible salted hash. Uses the scrypt options exported by `security.js`. |
| `Server/scripts/seedTestData.js` | Developer utility that replaces products in two specified categories with synthetic products. Uses dotenv, Mongoose and `Product`. |
| `Server/.env.production.example` | Template of variable names and safe example configuration. Runtime loads process settings and local `.env`. |
| `Server/package.json`, `Server/package-lock.json`, `Server/.gitignore` | Runtime entry and dependencies, reproducible install graph, and local file exclusions. |
| `Server/ADMIN-LOGIN.md`, `Server/ADMIN-PASSWORD-SETUP.md` | Task guides for sign-in, local setup, and Render credential changes. |

## 3. Entry point and initialization

1. `npm start` runs `node server.js` from the server directory. Module imports evaluate first, so Mongoose model declarations and the top-level admin session map are created before `dotenv.config()` executes.
2. `dotenv.config()` loads local variables. The code creates NodeCache with a 300-second TTL, a 60-second cleanup check, and a Razorpay client with environment credentials. TTL means time to live before an entry becomes stale.
3. It creates Express, treats one reverse-proxy hop as trusted when `RENDER=true`, and disables the framework header. It constructs a set of allowed origins. An origin is the scheme, hostname and port of a page.
4. It installs CORS, response headers, and the JSON body parser in that order. It registers admin authentication, storefront settings and checkout routes. Clerk's public verification key is parsed when the customer middleware is created.
5. It defines field allowlists and SEO handlers. It starts `mongoose.connect(process.env.MONGO_URL)` and attaches success/failure log callbacks.
6. It registers health, newsletter, product, order management, blog and testimonial handlers, then four-argument error middleware.
7. `app.listen()` uses `PORT` or the code default `5000`. The example sets `5001` to match the documented local client configuration. The listener does not await MongoDB. `/api/health` checks the process, while catalog requests exercise the database. Startup logs include the listener port and database connection status.

No signal handler, exported HTTP server, coordinated shutdown hook, or readiness gate is implemented. A process restart discards in-memory sessions, rate limit counters and catalog cache.

## 4. Configuration and environment

| Variable | Code reader | Requirement and format |
| --- | --- | --- |
| `MONGO_URL` | `server.js`, `scripts/seedTestData.js` | Required for database features. MongoDB connection URI such as `mongodb://localhost:27017/shivexa_dev?replicaSet=rs0` for a matching local replica set. Hosted URIs can use `mongodb+srv://` and provider credentials. |
| `PORT` | `server.js` | Optional TCP port. Runtime fallback `5000`. Example `5001`. |
| `NODE_ENV` | `server.js` | `production` excludes local browser origins. Using the production example locally requires overriding this field. |
| `RENDER` | `server.js` | Treats the value `true` as hosted production and sets one trusted proxy hop. Normally injected by Render. |
| `CLIENT_ORIGIN` | `server.js` | Optional additional exact browser origin such as `https://shop.example.com`. The primary storefront origins are built in. Include development port when applicable. |
| `PUBLIC_SITE_URL` | `server.js` | Optional SEO origin such as `https://shop.example.com`. SEO falls back to request protocol and host. |
| `RAZORPAY_KEY_ID` | `server.js`, `orders.js` | SDK key identifier. The create-gateway-order route returns this public identifier to checkout. Use test credentials for development. |
| `RAZORPAY_KEY_SECRET` | `server.js`, `orders.js` | Server credential paired with the key ID and used for payment signature verification. Treat both values as required for the configured gateway and startup. |
| `ADMIN_EMAIL` | `security.js` | Required for admin login. A dedicated admin mailbox such as `admin@example.test`. Trimmed and compared case insensitively. |
| `ADMIN_PASSWORD_HASH` | `security.js` | Required for admin login. Use `scripts/hashAdminPassword.js` to generate a hex salt and 64-byte derived hash separated by a colon. Keep the entire output private. |
| `CLERK_ISSUER` | `security.js` | Required for customer routes. Exact Clerk Frontend API issuer URL for the instance that issued the token. A single trailing slash is stripped. |
| `CLERK_JWT_KEY` | `security.js` | Required for customer routes. Matching RSA public verification key in PEM. Both actual newlines and literal `\n` separators are supported. |

Legacy names such as `STOREFRONT_ADMIN_KEY` and `LOCAL_STOREFRONT_SHORT_KEY` may appear in a private local file. Active server code uses the admin session for settings writes. Environment values are never sent as general runtime configuration to the client. Place production variables on the Render backend service and apply a deployment. Have the backend and Clerk browser configuration point to the same Clerk instance. Render settings are independent of the server's local `.env`. Verify keys and values without printing private environment contents.

## 5. Database architecture

MongoDB persists records beyond process restarts. Mongoose schemas declare field types and defaults, while routes add business rules. MongoDB generates document IDs. Unless stated otherwise below, optional fields have no explicit default, and array paths use Mongoose's normal empty-array default. Explicit schemas enable `timestamps: true` for `createdAt` and `updatedAt`, except the settings schema. Indexes are database structures used for faster lookups or uniqueness. A unique schema option declares an index rather than replacing input validation.

| Registered model | Typical default collection | File | Purpose |
| --- | --- | --- | --- |
| Product | `products` | `Server/models/Product.js` | Catalog and inventory. |
| Order | `orders` | `Server/models/Order.js` | Purchase and historical line snapshots. |
| Blog | `blogs` | `Server/models/Blog.js` | Editorial articles and publication state. |
| Subscriber | `subscribers` | `Server/models/Subscriber.js` | Newsletter email collection. |
| Testimonial | `testimonials` | `Server/models/Testimonial.js` | Display reviews. |
| StorefrontSettings | `storefrontsettings` | `Server/storefrontSettings.js` | One document with the string ID `storefront`. |

### Product

| Field | Type and rules |
| --- | --- |
| `title`, `description` | Strings. No required validator at schema level. Admin add/edit checks title and price on the client. |
| `seoTitle`, `seoDescription`, `seoKeywords` | Trimmed strings of at most 120, 320, 500 characters. |
| `price`, `oldPrice` | Numbers in rupees. Checkout uses current price or current size price, rounds to paise and requires a positive safe integer. |
| `img`, `img2`, `img3`, `img4` | Strings for image locations. Admin enters URLs. |
| `categories`, `subCategories` | String arrays. Product list matches exact category text in the first array. |
| `isNew`, `isFeatured`, `isTrending` | Optional booleans. Only featured and trending have list filters. |
| `stock` | Number, default `0`. Product-level shared stock for lines without numeric size stock. |
| `recommendedProducts` | ObjectId array referencing Product. Product detail populates it. Up to eight is a client rule. |
| `sizes` | Embedded variants with required string `name` and numeric `price` and optional numeric `stock` with minimum zero. Mongoose assigns subdocument IDs. |

Compound indexes cover `{ categories: 1, updatedAt: -1 }`, `{ isFeatured: 1, updatedAt: -1 }` and `{ isTrending: 1, updatedAt: -1 }`. The current list sorts by `_id` ascending. Direction and field order matter when assessing index use with an explain plan.

### Order

| Field | Type and rules |
| --- | --- |
| `name`, `email`, `phoneNumber`, `address`, `pin` | Strings. The checkout handler requires trimmed inputs with length and format restrictions. `email` is delivery contact information. |
| `products` | Generic array. New rows contain `documentId`, `title`, `quantity`, `price`, `img`, `size` from current catalog values. Previous orders may have older field names. |
| `totalAmount` | Number in rupees, based on the server calculation. |
| `paymentId` | String gateway payment ID or COD reference. |
| `checkoutKey` | String with a unique sparse index and `select: false` by default. Sparse permits older records without this field. The key makes repeat submissions converge on an existing order. |
| `archived` | Boolean default `false`. Archive operation flags the document. Admin and customer lists exclude flagged records. |
| `orderStatus` | String. New checkout writes `COD` or `PAID`. Admin route has a separate allowlist and writes title case values. Read older records defensively. |
| `userId` | String Clerk identity from the verified token. |
| `userEmail` | Optional historical field. New checkout writes `email` and `userId`. |

The order keeps a snapshot instead of populating products at receipt time. A product edit or removal therefore does not change the recorded title or price. New write validation happens in the route. It is stronger than the schema by design today.

### Blog, Subscriber and Testimonial

| Model | Fields, constraints and use |
| --- | --- |
| Blog | Required strings `title` and `content`. Optional `slug` is trimmed with a unique sparse index. `excerpt` and `coverImg` are strings. `author` defaults to `Shivexa Lighting Editorial`. `tags` stores strings. `relatedProducts` stores distinct Product IDs with a maximum of eight. `isPublished` defaults to true. `seoTitle` and `seoDescription` default to empty strings. Public reads filter publication status. Admin reads include drafts and the full content. |
| Subscriber | Required unique string `email` and date `subscribedAt` defaulting to now. The subscriber route lowercases, trims and validates email. The admin list sorts by `subscribedAt` descending. |
| Testimonial | Required `name` and `comment` strings. String `role` defaults to `Verified Customer`. Number `rating` defaults to 5 without a schema range. String `avatar` is optional. Boolean `isFeatured` defaults to true. The GET lists all records by newest creation time. |

### StorefrontSettings

`storefrontSettings.js` builds the schema from the configured keys and keeps one document. Used by both storefront and admin editors. Only set fields are returned by `publicSettings()`.

| Field group | Schema and write rules |
| --- | --- |
| Hero and announcement | Strings `announcement` (180), `heroTitle` (100), `heroSubtitle` (280), `heroImage`, `heroMobileImage`, `heroMobileImage2`, `heroMobileImage3` (each URL 2048). |
| Contact | Strings `contactPhone` and `contactWhatsApp` (24 each), `contactEmail` (254), `contactAddress` (300), `contactMapUrl` and `contactMapEmbed` (2048 each). Phone and WhatsApp must have 8–15 digits after stripping formatting. Nonempty email must pass the route pattern. |
| SEO | Strings `seoTitle` (120), `seoDescription` (320) and `seoKeywords` (500). |
| Visibility | Booleans `showAnnouncement`, `showFeatured`, `showTrending`, `showTestimonials`, `showNewsletter`. An omitted key leaves client fallback behavior in place. |
| `filterCategories` | Optional string array. Up to 500 entries. Route rejects blank or overly long entries and trims and deduplicates. An empty selection is valid. |
| `shoppingGuides` | Nested keys `delivery`, `returns` and `lighting-size-guide`. Each optional guide contains a title and description plus sections. A section contains title and optional text, items and forward link. Embedded guides and sections disable IDs. See normalization rules in Section 6. |

```mermaid
erDiagram
    PRODUCT }o..o{ PRODUCT : recommends
    BLOG }o..o{ PRODUCT : references
    ORDER ||--o{ ORDER_LINE_SNAPSHOT : embeds
    PRODUCT ||--o{ VARIANT : embeds
    CLERK_CUSTOMER ||..o{ ORDER : userId
    STOREFRONT_SETTINGS ||--o{ SHOPPING_GUIDE : embeds
    SHOPPING_GUIDE ||--|{ GUIDE_SECTION : embeds
```

Subscriber and Testimonial are independent collections. `ORDER_LINE_SNAPSHOT`, `VARIANT` and `GUIDE_SECTION` in the diagram are embedded data, not additional collections. Product recommendations and blog associations have no cascading delete in the route code. There is no migration runner in `Server/`. Checkout requires multi-document transaction support. Use a replica set or compatible hosted deployment. In a transaction, Mongoose uses one session to read current product data, decrement inventory and save the order. A failed transaction rolls back those database writes.

## 6. HTTP API reference

Paths below are exact. Prepend the Express origin, such as `http://127.0.0.1:5001`. Do not add another `/api` when using the client base. For requests with JSON send `Content-Type: application/json`. For customer or admin routes send `Authorization: Bearer <corresponding-token>`. Indicated handlers are inline unless named. The server normally emits JSON with `error`, while product/blog missing-document messages use `message`. The global body parser may return 400, 413 or 415. Protected routes also have the auth status codes in Sections 8–9. Examples use fictitious content and identifiers.

### Service and SEO

| Method and path | Access, handler and inputs | Success and failure | Consumer |
| --- | --- | --- | --- |
| `GET /` | Public, `server.js`. No input or DB. | 200 text `API is running...`. | Operator or service link. |
| `GET /api/health` | Public, `server.js`. No input or DB. | 200 `{"status":"ok","uptime":12.8,"time":"2026-01-01T12:00:00.000Z"}`, with runtime seconds and current server time. | `App.jsx` warm-up, debugging. |
| `GET /robots.txt` | Public, `server.js` with `publicSiteUrl`. | 200 text with allow rule, disallow `/admin` and sitemap link. | Crawlers hitting backend. Frontend has separate static file. |
| `GET /sitemap.xml` | Public, `server.js` with `publicSiteUrl` and `xmlEscape`. Reads products and published blogs concurrently. | 200 XML with hash-style routes and available `lastmod`. 500 XML `Unable to build sitemap`. | Crawlers hitting backend. Frontend's sitemap is independent. |

Sitemap static entries are home, products, about, contact and blogs. The blog query projects `_id updatedAt`, so the generated blog fragment normally falls back to ID when `slug` is absent from the result. The browser router uses path-based URLs.

### Admin session

| Method and path | Access, handler and inputs | Processing and response | Consumer |
| --- | --- | --- | --- |
| `POST /api/admin/login` | Public entry, `registerAdminAuth` in `security.js`. JSON `email` and `password` strings. Per-IP and aggregate throttles. | Validate configuration, lengths and hash. 200 `{"token":"<opaque-admin-token>","expiresIn":1800}`. 401 invalid credentials. 429 throttle or hash concurrency. 503 configuration unavailable. No database access. | `AdminGate.login`. |
| `GET /api/admin/session` | Admin, same module. Bearer only. | 200 `{"expiresIn":1250}` for remaining seconds, 401 invalid or expired. Does not extend server TTL. | `AdminGate` restores a tab's session. |
| `POST /api/admin/logout` | Admin, same module. Bearer only. | Deletes server token digest. 204 empty. Invalid token gives 401. | `AdminGate.logout`. |

Example JSON request to the login route

```json
{"email":"admin@example.test","password":"<password from password manager>"}
```

### Products

| Method and path | Access, handler and inputs | Database, success and failure | Consumer |
| --- | --- | --- | --- |
| `GET /api/products` | Public `server.js`. `featured=true` and `trending=true` add exact boolean filters. `category` optional exact string length ≤150. `page` 1-based, `limit` default 12 and clamped 1–100. | Cast list pagination with `parseInt`, cache by raw query, `find` ascending by `_id` plus `countDocuments`. 200 envelope below, 400 invalid category, 500 fetch failure. Adds public cache header. | Collection, product search, cards shelves, recommendations, admin inventories and settings. |
| `GET /api/products/:id` | Public `server.js`. MongoDB product ID path. | `findById` populates recommendations. 200 product, 404 `Product not found`, 500 generic on cast or query failure. | Product detail, missing wishlist description. |
| `POST /api/products` | Admin `server.js`. JSON product fields in `productFields` allowlist. | Construct/save Mongoose product, flush list cache. 200 saved product, 500 generic on validation/database errors. | Add product and first pass of Excel import. |
| `PUT /api/products/:id` | Admin `server.js`. ID path and allowed partial fields. | `$set`, validators and return updated doc. Flush cache. 200 product, 404 missing, 500 failed update. | Product editor and recommendation linking after import. |
| `DELETE /api/products/:id` | Admin `server.js`. ID path. | `findByIdAndDelete` and cache flush. 200 `{"message":"Product deleted"}`, including a well-formed missing ID. 500 on failures. | Confirmed deletion from admin products. |

Example request `GET /api/products?category=Pendant%20Light&limit=12&page=1`. MongoDB also serializes fields such as timestamps; this is an abbreviated response showing the envelope.

```json
{
  "products": [{"_id":"650000000000000000000001","title":"Example pendant","price":1200,"stock":4,"categories":["Pendant Light"],"sizes":[]}],
  "total":1,"page":1,"limit":12,"totalPages":1,"hasMore":false
}
```

Example JSON create body `{"title":"Example pendant","description":"A satin finish","price":1200,"stock":4,"categories":["Pendant Light"],"isFeatured":true,"sizes":[]}`. Update example `{"stock":9}`. Stored price, category and image references matter to several pages. There is no product file upload endpoint.

### Checkout and orders

| Method and path | Access, handler and input | Processing, status and response | Consumer |
| --- | --- | --- | --- |
| `POST /api/orders/validate` | Customer, `registerOrders` in `orders.js`. Body `{products:[...]}`. Shared checkout write limiter. | `cartDetails` reads products and validates the cart. 200 `{"valid":true,"amount":120000}` in paise. 400 validation or stock. 503 unexpected failure. | Available API. The current checkout screen does not call it. |
| `POST /api/orders/create-razorpay-order` | Customer, `orders.js`, shared limiter. JSON `products` and numeric paise `amount`. | Waits for Order init. Recomputes and requires amount equality. Sends request to Razorpay with INR, random receipt and notes tying order to customer/cart. 200 `{id,currency,amount,key}`, 400 cart/amount, 503 gateway/database failure. | `Checkout.placeOrder` online branch. |
| `POST /api/orders` | Customer, `orders.js`, shared limiter. Wrapper `{data:{...}}`. Address/contact/cart/total and payment details below. | Validate delivery, validate payment if online, create or reuse a checkout key, transactionally consume inventory and create record, flush cache. 200 `{"_id":"650000000000000000000002"}`, 400 validation, 503 unexpected failure. Duplicate-key recovery may return only the existing ID. | `Checkout.saveOrder` for COD and online. |
| `GET /api/orders/user/:userId` | Customer, `orders.js`. Must match verified Clerk subject. | 200 array of newest nonarchived orders, 403 ownership mismatch, 503 unexpected lookup failure. | `Orders` via personalized Clerk bearer. |
| `GET /api/orders` | Admin `server.js`. No pagination params. | 200 array of nonarchived orders newest first. 500 fetch failure. | Admin list, detail selection and analytics. |
| `PATCH /api/orders/:id` | Admin `server.js`. JSON `{status:"Shipped"}`. | Exact allowlist `Pending`, `COD`, `Paid`, `Processing`, `Shipped`, `Delivered`, `Cancelled`. 200 updated nonarchived order, 400 invalid status, 404 no active order, 500 other failure. | Admin order status dropdown. |
| `DELETE /api/orders/:id` | Admin `server.js`. ID path. | Sets `archived: true`. 200 `{"message":"Order deleted"}` even if a well-formed ID matches no document. 500 on failure. | Admin confirm dialog. |

Cart lines accept `documentId` or `id` with a 24-character MongoDB hex ID, integer `quantity` between 1 and 1000, and optional string `size` up to 120 characters. Cart must have 1–50 distinct product/size lines. Checkout uses current catalog snapshots, not posted titles, prices, images or user IDs. Amount due is the sum of catalog paise per unit times quantity. The posted total is rupees for `POST /api/orders`, paise for creating the gateway order.

```json
{
  "products":[{"documentId":"650000000000000000000001","quantity":1,"size":null}],
  "amount":120000
}
```

A gateway response contains its gateway order ID, `currency: "INR"`, `amount: 120000` and `key: "<public Razorpay key ID>"`. The COD body below illustrates shape only. Submit mutating examples against development data you own.

```json
{
  "data":{
    "name":"Example Shopper","email":"shopper@example.test",
    "phoneNumber":"9000000000","address":"Example Street, New Delhi",
    "pin":"110001","products":[{"documentId":"650000000000000000000001","quantity":1,"size":null}],
    "totalAmount":1200,"paymentId":"COD_00000000-0000-4000-8000-000000000001",
    "orderStatus":"COD"
  }
}
```

The online body uses the same delivery fields and adds `paymentId`, `paymentOrderId` and `paymentSignature` obtained through a completed Razorpay Checkout flow. COD reference must match `COD_` plus 8–40 hex or hyphen characters and requires `orderStatus` equal to `COD`. All other requests use the online validation branch. `addressFields` limits name 120, email 254, phone exactly 10 digits, address 600 and PIN exactly six digits. There is no geographic serviceability check in this server validator. Abbreviated history row

```json
[{"_id":"650000000000000000000002","products":[{"documentId":"650000000000000000000001","title":"Example pendant","quantity":1,"price":1200,"size":null}],"totalAmount":1200,"orderStatus":"COD","createdAt":"2026-01-01T12:00:00.000Z"}]
```

### Editorial, testimonials and newsletter

| Method and path | Access, inputs and database action | Responses | Verified consumer |
| --- | --- | --- | --- |
| `GET /api/blogs` | Public `server.js`. Find published articles newest first. Select title, slug, excerpt, coverImg, author, tags, relatedProducts, createdAt and implicit ID. | 200 array, 500 fetch failure. | Blog list and Product's related article panel. |
| `GET /api/blogs/:slugOrId` | Public. Lookup slug first, then valid ObjectId. Published only. Populate selected product fields and retrieve up to four other published articles. | 200 full article plus `latestBlogs`, 404 `Blog not found`, 500 fetch failure. | Blog detail. |
| `GET /api/admin/blogs` | Admin. Full records, including drafts, newest first. | 200 array, 500 admin blog fetch failure. No-store. | Admin list and dashboard. |
| `POST /api/blogs` | Admin. Allowlisted article fields, required title and content in schema. Save. | 200 saved article, 500 generic including invalid/duplicate fields. | Admin editor create. |
| `PUT /api/blogs/:id` | Admin. ID path, allowlisted partial update with validators and `new: true`. | 200 updated article or `null` if unmatched, 500 generic. | Admin editor update. |
| `DELETE /api/blogs/:id` | Admin. ID path, remove. | 200 `{"message":"Blog deleted"}`, 500 generic. | Admin article deletion. |
| `GET /api/testimonials` | Public. Sort all testimonial documents by creation time descending. | 200 array, 500 fetch failure. | Home testimonial section and Admin. |
| `POST /api/testimonials` | Admin. Allowlist name, role, comment, rating, avatar, isFeatured. Name and comment required by schema. | 200 saved review, 500 generic. | Admin review form. |
| `DELETE /api/testimonials/:id` | Admin. ID path, remove. | 200 `{"message":"Testimonial deleted"}`, 500 generic. | Admin review deletion. |
| `POST /api/subscribe` | Public, IP limiter. Trim and lowercase body `email`, basic pattern and ≤254 characters, upsert with `$setOnInsert`. | 200 `{"message":"Subscribed successfully"}` for new/existing recipient and duplicate-key collision. 400 invalid email, 429 rate limit, 500 DB failure. | Footer newsletter. |
| `GET /api/subscribers` | Admin. Find all sorted newest `subscribedAt` first. | 200 array, 500 fetch failure. | Admin subscribers and dashboard. |
| `DELETE /api/subscribers/:id` | Admin. ID path, remove. | 200 `{"message":"Subscriber removed"}`, 500 generic. | Admin subscribers. |

Public blog list response example `[{"_id":"650000000000000000000003","slug":"hallway-lighting","title":"Hallway lighting","excerpt":"Choose a warm light.","tags":["Lighting"],"relatedProducts":[]}]`. Blog detail adds the full `content` and `latestBlogs` array. Write example `{"title":"Hallway lighting","slug":"hallway-lighting","content":"Start by measuring the hallway.","tags":["Lighting"],"relatedProducts":[],"isPublished":false}`. Testimonial write example `{"name":"Example Reviewer","comment":"The fixture fit the room.","rating":5}`. Newsletter example `{"email":"reader@example.test"}`. Receipt and subscriber payloads can contain personal data, so documentation examples omit live values.

### Storefront settings

| Method and path | Access, handler and inputs | Response and consumer |
| --- | --- | --- |
| `GET /api/storefront-settings` | Public in `registerStorefrontSettings`. Reads singleton `storefront` and projects known fields. | 200 public settings or `{}` when unset, 503 when read fails. Used by the public layout, Storefront/SEO admin and guide editor. |
| `PUT /api/storefront-settings` | Admin in same module. JSON partial update. Ignores unrelated fields and requires at least one recognized valid update. Upserts via `findOneAndUpdate`. | 200 full public settings after update. 400 specific validation error, 503 save failure. Used by three admin editors. |

Example JSON body

```json
{
  "showNewsletter":true,
  "filterCategories":["Pendant Light","Wall Light"],
  "shoppingGuides":{
    "delivery":{
      "title":"Delivery information",
      "description":"Check where this store currently delivers.",
      "sections":[{"title":"Delivery areas","body":"Contact us for delivery options.","link":{"to":"/contact","label":"Contact the store"}}]
    }
  }
}
```

Only supported guide slugs are accepted. Each guide needs a title ≤120 and description ≤320, with 1–8 sections. Section titles ≤120. Body ≤1800 and up to 10 items of ≤240 each. A section needs body or items. A link label ≤70 and a destination of one of the three guide routes, `/contact`, `/order` or `/collection`. A guide update uses dot notation per slug to preserve other guides. Image and map links need credential-free HTTPS. Map embeds require `www.google.com` and a matching Maps embed path. Empty text values allow clearing eligible overrides.

## 7. Routes, controllers and services

`server.js` is a composition root, the entry file that connects dependencies. Routes register directly using Express methods. The callback closest to the route is its effective controller. Product and content controllers use models directly. Checkout and settings keep handlers near helper functions for business logic. The project has no separate Express `routes/`, `controllers/` or `services/` directory.

| Registration | Controller and logic | Dependencies |
| --- | --- | --- |
| Inline `app.get/post/put/patch/delete` in `server.js` | See per-route rows above. Interprets raw inputs, calls Mongoose, returns status and shape. | Models, cache, `pickFields`, `requestLimit`, `requireAdmin`, XML helpers. |
| `registerOrders(app, requireCustomer, gateway, invalidateCache)` | Four order routes close over authorization, SDK and process cache hook. `cartDetails`, `verifyPayment` and `addressFields` encapsulate multi-step logic. | Mongoose transaction, Product/Order, crypto, gateway and limiter. |
| `registerAdminAuth(app)` | Login, session and logout callbacks. | SHA-256, secure random bytes, scrypt, timing-safe comparison and bounded maps. |
| `registerStorefrontSettings(app)` | GET projects singleton. PUT normalizes domains of settings fields. | Internal settings model and validation helpers, `requireAdmin`. |

A route's business logic runs only after prior middleware calls `next()`. Middleware can also return a response directly, e.g. expired token by `requireAdmin`. Express 5 handles rejected promises in async handlers, but most database calls have local `try/catch` with feature-specific responses.

## 8. Middleware

| Middleware and location | Order, data and behavior |
| --- | --- |
| `cors(...)` in `server.js` | First application middleware. Allows no Origin or exact configured origin. Permits GET/POST/PUT/PATCH/DELETE/OPTIONS, Content-Type and Authorization request headers. Exposes `Retry-After` to browser JavaScript. Rejected origin passes an error to Express. A preflight is an OPTIONS request made by some browsers before a cross-origin call. |
| Security response headers in `server.js` | Runs after CORS. HSTS on `req.secure`, MIME sniff protection, deny framing, strict cross-origin referrer policy and Permissions-Policy disabling camera, microphone and geolocation. |
| `express.json({limit:"100kb",inflate:false})` | Parses JSON bodies into `req.body`, caps size, rejects unsupported compressed bodies. Other content types are not parsed as JSON. |
| `requestLimit(max, windowMs, keyFor)` in `security.js` | Closure creates independent fixed-window map. Default key is `req.ip`. Sweeps expired buckets, caps cardinality at 10,000, counts requests and replies 429 when exceeded. Time-window rejection includes `Retry-After` seconds. Saturation can return 429 without a wait. |
| `requireAdmin(req,res,next)` | Reads the bearer, validates format and active server digest. Adds `req.adminSession` and `Cache-Control: no-store`. Otherwise 401. |
| `makeCustomerAuth(allowedOrigins)` | Loads verification config when constructed. Request middleware checks key/issuer, bearer, signature and claims. On success supplies `req.customerId`. 503 for missing verifier, 401 invalid credentials. Adds no-store. |
| Final error handler in `server.js` | Receives rejected request errors. Preserves parser-related 400/413/415 with `Invalid request body.`. Other errors return 500 and generic JSON. Express fallback handles unknown routes. |

Admin login applies 8 attempts per IP and 60 globally per 15 minutes. Newsletter allows 10 per IP per 15 minutes. Checkout validation, gateway creation and save share 30 requests per verified customer per 10 minutes. User history is authenticated but outside the checkout write limiter. Auth headers are checked separately from the origin header.

```mermaid
flowchart LR
    Browser --> CORS
    CORS --> Headers --> JSON[JSON parser]
    JSON --> Policy[Route authentication and limits]
    Policy --> Handler
    Handler --> Model[Mongoose or gateway]
    Model --> Handler --> Reply[Status and response]
    CORS -. error .-> Error[Final error handler]
    JSON -. error .-> Error
    Policy -. protect .-> Reply
```

## 9. Authentication and authorization

Authentication identifies the person making a request. Authorization decides what that identity may do. The project has two independent bearer formats under one Authorization header.

### Admin

There is one environment-based identity. No admin registration, role roster, password reset route, email recovery, or administrator database collection exists in Express. An operator generates a hash with `scripts/hashAdminPassword.js` and updates the environment. The helper accepts 8–16 characters, uses a random 16-byte salt and emits a 64-byte scrypt result. The request validator permits up to 256 input characters for sign-in, so it retains compatibility with older hashes. scrypt is a memory-intensive password derivation function used to make checking password candidates expensive. The options are N 32768, r 8, p 3 and maxmem 48 MiB. Only two derivations run concurrently.

Login normalizes email and verifies with timing-safe comparisons. A 32-byte random token is sent to the UI, while the server stores only its SHA-256 digest and expiry. The session map holds up to 64 entries and prunes expired entries on login. The client keeps the token and expiry in tab `sessionStorage`. `GET /api/admin/session` checks the session after refresh. Sessions expire in 30 minutes and do not renew through verification. Logout deletes the digest. Restart/deploy clears all server sessions. A token granted before a password change will lapse on restart or expiry. Multiple instances would require a shared session store or a deployment architecture that preserves affinity.

```mermaid
sequenceDiagram
    participant UI as AdminGate
    participant API as Express
    participant RAM as Session map
    UI->>API: POST admin login with email and password
    API->>API: Rate limit and verify scrypt hash
    API->>RAM: Store token digest and expiry
    API-->>UI: Opaque bearer and lifetime
    UI->>API: GET admin session on refresh with bearer
    API->>RAM: Find digest and check expiry
    API-->>UI: Remaining seconds or 401
    UI->>API: POST admin logout with bearer
    API->>RAM: Remove digest
```

### Customer

Clerk provides storefront registration, login and logout UI. Verification methods and enabled OAuth providers depend on the Clerk instance, not on Express registration, password reset or email verification endpoints. Express neither issues nor refreshes customer tokens. The client retrieves a session JWT (a signed identity message) using Clerk `getToken()`. The server needs the corresponding public key and exact issuer. It verifies `RS256`, signature, issuer, expiration, not-before (five seconds tolerance), authorized-party origin, subject and session ID formats, and rejects inactive status and actor sessions. Identity comes from `sub`. The app accepts a token for an authorized origin but does not grant administrator access based on that token.

```mermaid
sequenceDiagram
    participant Shopper
    participant UI as Storefront
    participant Clerk
    participant API as Express
    Shopper->>UI: Sign in
    UI->>Clerk: Use Clerk sign-in flow
    UI->>Clerk: Get session token when needed
    UI->>API: Send order request with bearer
    API->>API: Verify signature and claims
    API-->>UI: Data for verified identity or 401/403/503
```

Missing or unparsable verification config returns 503 even for a signed-out call. With valid verifier config, a signed-out call returns 401. Customer history checks the URL user ID against the verified subject, with 403 for a mismatch. Browser DevTools can confirm status without copying a session token or callback URL. Consult the operator's actual Clerk environment when diagnosing sign-in.

## 10. Third-party integrations

| Integration | Entry and data flow | Failure behavior and operations |
| --- | --- | --- |
| MongoDB via Mongoose | `server.js` initiates connection, models operate on the shared connection, `orders.js` uses it for transactions. | Failed connection logged. DB paths usually return 500/503 while process health may still be 200. Verify network permissions, credentials and replica-set support separately. |
| Razorpay Node SDK | `server.js` initializes SDK. `orders.js` calls `orders.create`, `orders.fetch` and `payments.fetch`. Browser opens gateway UI using the returned public key and order ID. | Quote or verified payment mismatches are controlled 400 errors. SDK availability failures generally become checkout 503. The server requires captured INR payments. Shipment status changes do not call Razorpay. |
| Clerk | `security.js` uses one configured public RSA key and issuer to verify locally. `App.jsx` configures browser instance. | No Clerk SDK network request in the Express verifier. Wrong key/issuer/authorized party gives 401, missing verifier gives 503. Key rotation requires corresponding environment change and restart with this design. |
| Cloudinary and remote media | `scripts/seedTestData.js` stores external image URLs. Runtime serves image references from database and settings. Browsers fetch media from the URL. | No Cloudinary upload adapter, SDK, or media bytes passing through the active Express server. Broken remote media is primarily a UI concern. |
| Render and GitHub Pages | Client production API base points to the Render server. Static frontend deploy uses GitHub Pages. | Frontend build and backend environment are independent. Use the correct host when checking deployment. Admin sessions are process-local across redeploys. |

EmailJS, Google Maps, social URLs, and WhatsApp links run in the client. Newsletter subscription only stores emails and has no email vendor delivery action here.

## 11. Business modules

### Catalog and inventory

The catalog accepts editable titles, prices, variant sizes, recommendations, categories, images and merchandising flags. Browser lists receive a page envelope rather than all products. Admin product reads iterate pages. `server.js` caches only the list, keyed by all query parameters. A product create, update, delete or successful checkout flushes the process cache. Previously cached HTTP or tab data can outlast that flush. In collection pages, a single category can be queried by the server. Multi-category filters, price filters and sorting are applied by the browser to fetched pages.

Product-level stock and variant stock are distinct. If a size has its own finite numeric stock, that number is authoritative for that size. Otherwise, every line drawing from the fallback product shares one inventory number. A sized product requires a known size. A product's default schema stock is zero. The cart UI can clamp to the last-known inventory, but checkout verifies the current value.

### Checkout and payment

Cart validation builds a product/size uniqueness key before querying MongoDB. Normalizing IDs to lower case makes the lookup consistent. A `Map` associates object identity with remaining stock, so multiple lines using shared product stock cannot each spend its full amount. Product title and photo are snapshotted from the DB, and gateway amounts are calculated in integer paise. Rupees are used in stored order totals and unit prices.

Online checkout first creates a gateway order tied to the customer and a deterministic fingerprint of the catalog lines. After payment, final checkout retrieves the gateway order and payment, verifies the payment signature, and checks captured status, relationship, amount, currency, refund amount and customer ownership. In the transaction it compares the submitted total and gateway cart fingerprint to the current catalog. Updating stock and writing the order use the same transaction session. An external payment capture is outside MongoDB's transaction and cannot be rolled back by MongoDB.

For repeat requests, cash orders use a customer plus cash reference, and online ones use the Razorpay order ID. The transaction checks for an existing order before consuming stock. The sparse unique index provides collision protection. A duplicate key is re-read for the same customer. Archival preserves that key. The gateway is verified outside the database transaction, so retrying an online save still requires gateway access. The current payment modal instructs the shopper to contact support if the gateway succeeds and the order save fails.

### Order fulfillment

New checkout writes `COD` or `PAID`. Admin changes status through the inline PATCH handler. The server accepts the explicit named values listed in Section 6 without checking transitions between them. Archiving hides a record without deleting its snapshot or freeing its checkout key. Neither archival nor status updates adjust inventory or issue refunds. Customer order history is filtered by the verified user ID even though the URL carries that same ID. Admin reads all nonarchived orders and computes metrics on the client from those records.

### Editorial content and reviews

Admin blog workflows save title, slug if supplied, text content, excerpt, cover, author, tags, SEO overrides, publication state and selected product IDs. Product references help readers move between editorial pages and the catalog. A product page looks up its related articles from the published list. Blog detail loads product summaries and a newest-articles list. The server treats editorial content as a string. Refer to the client book for rendering. Testimonials are independent review documents. Home visibility controls whether their section is shown, while the testimonials API returns all records.

### Storefront settings and shopping guides

The settings document holds public presentation data and never stores credentials. The public layout can render local defaults when a setting is omitted or a read fails. The admin has separate UI for storefront settings, SEO and shopping guides, all using the same PUT. The server constructs a field-level update. Nested guide writes replace one normalized guide at a time. Adding a new guide requires updating the explicit allowed slugs and the client JSON/router/build entry. A new field that the public projection does not include will never appear on a GET.

### Newsletter

Footer posts only the email. The server normalizes the address and upserts, so repeat subscription converges on the same record. The admin list, export and delete are the management workflow. Email delivery, double opt-in, automated follow-up and an unsubscribe workflow would require a separate implementation.

## 12. Errors and logging

| Signal | Meaning and action |
| --- | --- |
| 400 with `Invalid request body.` | Global JSON parser rejected input. Check parsing and content type. A malformed input that reached business logic usually returns a different message. |
| 413 or 415 with `Invalid request body.` | Body exceeds the parser cap or charset/encoding is unsupported. Send compact uncompressed JSON. |
| 400 checkout or settings validation | User action is correctable. Use the feature validation rules and inspect synthetic request fields. |
| 401 | Missing or invalid bearer, stale admin session or invalid credentials. Use the sign-in system appropriate to the route. |
| 403 | Customer order history user ID did not match the authenticated customer. |
| 404 | Missing product/blog/order, or Express route fallback. Determine response shape and host first. |
| 429 | Rate window or concurrent hash cap. Wait for `Retry-After` where present. |
| 500 | Feature DB/validation failure or global unexpected error. Many admin write validations currently use 500. Preserve existing semantics unless coordinating a contract change. |
| 503 checkout/auth/settings | Invalid or missing key/issuer, unexpected checkout failure, or unavailable settings. Read the exact message to distinguish these paths. |

`CheckoutError` is a feature-specific error class. `orderError` exposes its messages with 400. Unknown errors from those handlers receive a generic 503. Other handlers use fixed JSON strings to avoid leaking underlying exception details. `server.js` logs Express start, DB connect and connection errors, product list errors and blog detail errors. Developer scripts use console messages and exit codes. There is no structured logger, request ID, file rotation or distinct per-route audit log. Provider or host logs are operator tools outside the repository. Avoid logging private order contact details, bearer tokens, gateway signatures, connection strings or environment contents.

## 13. Tasks and events

| Runtime activity | Trigger and behavior |
| --- | --- |
| NodeCache expiration | Automatic TTL expiry and periodic cleanup configured at creation. Writes call `flushAll` directly. |
| Admin session maintenance | Tests expiry on protected requests and prunes on successful sign-in. No background session worker. |
| Rate limit bucket cleanup | Opportunistic sweep when a request arrives after the sweep deadline. |
| `scripts/hashAdminPassword.js` | Explicit stdin command. Generates an admin password hash and exits. |
| `scripts/seedTestData.js` | Explicit maintenance command. Connects to the configured database, deletes products in two target categories, inserts randomized fixtures, and exits. A failure between deletion and insert can leave the categories empty. Use only a disposable database. |

The active Express app has no cron jobs, queue workers, webhooks, delivery notification subsystem or scheduled payment reconciliation. Razorpay success is a browser callback followed by a server request. There is no background retry of missed callbacks.

## 14. Security architecture

### Implemented controls

- Backend bearer checks protect admin reads and writes. Customer authorization checks the Clerk identity and order ownership. The app never accepts a browser-provided user ID as the owner of a new order.
- scrypt derives passwords with a random salt. Timing-safe comparisons and a concurrent hash cap reduce timing and workload risks. Raw tokens are held by the browser and only digests are stored in the server.
- CORS uses exact configured origins, which controls browser cross-origin reads. Origin checks are separate from bearer verification. A non-browser caller still needs credentials for protected routes.
- Product, blog and testimonial requests pass allowlists before Mongoose receives documents. Category input requires a string before it becomes a filter. Order IDs, amounts, quantities and sizes are constrained before queries. Settings uses validated field names for MongoDB updates.
- Payment and quantity decisions use canonical catalog data and verified gateway responses. Snapshot and inventory save are transactional, with a unique checkout key to prevent duplicate writes. Client-provided contact details are kept as delivery data.
- Security headers, body size limits, rate limits and no-store on protected access reduce some common exposure. The backend never receives image file uploads in the active design. Settings URL checks apply to configured image and map references. Product image fields permit arbitrary strings at schema level.
- The env file is ignored. See `Client/SECURITY-AUDIT.md` for historical credential exposure and rotation context. Changing a working file cannot revoke a credential copied earlier.

### Recommendations and gaps

These are maintenance proposals, not existing features.

| Area | Evidence and proposed follow-up |
| --- | --- |
| Admin sessions | Process-local state makes deployments and scaling affect login. Consider a shared session store or managed identity with per-admin accounts, MFA and audit history. |
| Risk of JavaScript-readable tokens | Admin uses tab storage. Review script hygiene, CSP and possible same-site cookie design together with static frontend hosting and cross-origin API behavior. |
| Clerk lifecycle | A single configured verification key requires operational rotation. Consider a provider SDK and managed key rotation. Ensure live frontend uses a production Clerk instance and migration preserves customer-to-order identity where needed. |
| Payments | Online capture may succeed before database commit. Add a verified, idempotent webhook and reconciliation workflow. Record retry state and define refund/stock policies before automating recovery. |
| Validation | Some CRUD endpoints accept nullable or loosely typed values through casts. Consider schema required fields, input validators, uniform status codes, strict mixed/array design and max lengths. |
| Data volume | Admin collections are unbounded, and catalog uses skip pagination. Use representative explain plans and measure response sizes before adding pagination or indexes beyond the current design. |
| Logging and readiness | Add safe request tracing and an explicit dependency readiness check. The health route describes the process only. |
| Secret lifecycle | Verify provider rotation and access controls outside the code. Keep all environment values out of Git. Avoid an unrestricted dump of production variables or responses. |

## 15. Source walkthrough

### `Server/server.js`

- Imports and initialization define all shared dependencies once per process. `productFields`, `blogFields` and `testimonialFields` are the recognized write contracts. `pickFields(input, fields)` chooses only owned input fields and returns a new object. Product or content fields added to a model also need an allowlist entry if admin writes should set them.
- `xmlEscape(value)` stringifies individual values and replaces XML special characters. `publicSiteUrl(req)` prefers the configured public website URL before using the incoming protocol and host. Changing this function affects both text SEO endpoints.
- The newsletter handler validates normalized text before `updateOne`. The unique email index and handling of a duplicate key make repeated subscriptions safe. Removing the unique index weakens concurrency protection. `findByIdAndDelete` removes by Mongo ID on the admin route.
- Product list constructs plain filter values, parses and clamps query controls, checks a cache key, resolves page data and total in parallel, assembles the response and records it in the cache. Changing the response from an envelope to a raw array breaks the active collection and admin consumers. If a new product write is introduced, preserve cache invalidation.
- Product detail uses `populate` to replace recommendation IDs with linked objects. When adding response projection, keep fields read by product cards in these objects. Product create saves a model instance. Product update uses validator-aware `$set` and returns the updated object. Deletes return a message even with no match.
- Order management callbacks query records separately from `registerOrders`. The PATCH filter includes `archived: { $ne: true }` to support both explicit false and older documents missing the flag. Admin displays use the returned order to update local state. DELETE performs archival, not physical removal.
- Blog detail finds by slug first, then by valid object ID and publication status, and refuses unpublished articles. `Promise.all` merges related product previews and recent article metadata. Public list projects out most body fields. Admin blog read has full fields for editing. Delete removes the blog only.
- The testimonial routes are create/read/delete. A separate update action would need a new endpoint and UI. The public result includes both featured and nonfeatured reviews.
- The final error handler relies on Express's four-argument convention. Returning after an early response prevents accidental follow-up writes. If moved before the routes it would miss errors from later handlers. The process begins listening even if the asynchronous MongoDB connection fails.

### `Server/orders.js`

- `CheckoutError` enables callers to separate a correctable input problem from unavailable checkout. `orderError` maps that class to 400 and other thrown errors to 503.
- `addressFields(input)` iterates every named delivery field. Missing, oversized or wrong-type values throw before DB write. It applies digit and email patterns after trimming. New delivery fields must also be added to the order model and the browser payload/receipt.
- `cartDetails(items, session = null, consume = false)` validates shape and duplicates, batches catalog lookup, tracks remaining stock per product or size object, rounds unit prices to paise and returns canonical lines, total and SHA-256 fingerprint. Fingerprint rows serialize ID, size, quantity and price and are sorted to make cart ordering irrelevant. `consume` updates tracked entries and saves product documents in the transaction passed in. A quote or validation call leaves inventory alone. Use the same helper if adding a payment method so it uses the same cost and inventory rules.
- `verifyPayment(gateway, input, customer)` validates identifier shapes and signature shape, retrieves the gateway order, checks ownership and currency, verifies the signature, then retrieves payment details and checks relationship, captured status, amount, INR and zero refunds. A request cannot select a paid status directly. Keep gateway credentials server-side and use test-mode credentials in verification exercises.
- `registerOrders(...)` creates one per-customer limiter closure for three checkout POST routes. Validation and gateway order creation call `cartDetails` with nonconsuming defaults. Final order uses `Order.init()` to ensure model initialization, then `mongoose.connection.transaction`. The callback first queries the checkout reference, runs inventory consumption only if new and stores the detached receipt data. It returns the prior or new order ID. After commit it calls the injected cache invalidator. Gateway calls occur outside the MongoDB transaction. The duplicate-key path re-queries by key and customer. If that recovery query itself fails, Express's global error handler handles it.
- The history callback compares path user ID with `req.customerId` before reading. It never looks up by the editable delivery email. Preserve this split if building order detail endpoints.

### `Server/security.js`

- `derive` is the promise wrapper for Node scrypt. `adminScryptOptions` is shared so the generated hash is compatible with login. `activeHashes` counts in-flight derivations and is decremented in `finally`. Hash inputs and derived values are not logged.
- `bearer(req)` extracts the expected capitalized scheme and a single non-space token. `digest(value)` returns SHA-256 hex. `noStore(res)` marks protected responses against caching.
- `requestLimit` keeps one map per middleware instance. It uses the selected key function, creates or resets fixed windows, increments the count before comparison, and supplies the remaining time in seconds. Changing the instance reuse changes whether endpoints share a budget.
- `requireAdmin` checks token length/format, applies digest lookup, purges a found expired entry and attaches the map key to the request for introspection and logout. It denies when the digest is unknown, including after a restart.
- `registerAdminAuth` applies the sign-in limits first. Email, password and configured hash are checked before attempting slow work. `timingSafeEqual` is used against equal-length buffers. Fresh secrets use cryptographic randomness. The short-lived session endpoint reports remaining lifetime, and logout removes the exact digest.
- `makeCustomerAuth` initializes the public key once, then verifies each token signature before relying on payload claims. A string issuer and the CORS/authorized-party set are captured in the closure. It adds `req.customerId` only after verification. If switching signing keys, update the issuer and public key together with the frontend's instance, then restart the service.

### `Server/storefrontSettings.js`

- `textLimits` and `toggles` drive both schema construction and allowed projection. `guideSectionSchema` and `guideSchema` describe nested data. `filter` pins all reads and writes to the singleton. `fields` keeps backend metadata out of the public response.
- `publicSettings(document)` builds a filtered object containing known values, including false and empty strings. `readText(value, limit, required)` accepts only trimmed strings in bounds. `normalizeShoppingGuide(guide)` checks the structure, iterates sections/items, rejects invalid links and returns a normalized object with only populated optional fields.
- `registerStorefrontSettings` installs a public reader and protected writer. In the writer, normalization happens before the database. Text and number-looking fields are intentionally strings, and booleans must actually be booleans. URL parsing checks protocol and credentials; the specific embed check restricts hostname and path. Deduplication of category names follows trimming. `$set` and dot paths allow partial concurrent edits on distinct settings fields. Content written to the same field is last-write-wins.
- To extend, add the field to the registry, matching admin and storefront UI, and validate both omitted and explicit empty/false values. Keep credentials out of this singleton.

### Models and scripts

| File | Implementation details and safe extension |
| --- | --- |
| `Server/models/Product.js` | Compiles `ProductSchema` after declaring indexes and self-references. Changes to variant structure affect the admin size editor, reference import, product page and checkout logic. Keep quantity semantics consistent across them. |
| `Server/models/Order.js` | Loose snapshot fields preserve compatibility with historical shapes. `select: false` hides `checkoutKey` from ordinary queries even though the route can filter by it. Changing the dedupe index needs a migration plan. |
| `Server/models/Blog.js` | Slug uniqueness is an index. Related-product custom validator counts and deduplicates IDs. Article visibility is applied by controllers. If changing publication rules, update public list, detail and sitemap together. |
| `Server/models/Subscriber.js` | Declares unique email and `subscribedAt`. Timestamps are separate creation/update metadata. The controller lowercases, so other future creators must normalize consistently. |
| `Server/models/Testimonial.js` | Stores display review fields and defaults. Add a rating range only with a plan for old stored data and the admin inputs. |
| `Server/scripts/hashAdminPassword.js` | Reads stdin, removes one terminal newline, accepts length 8–16, constructs random salt and derives 64 bytes. Outputs one colon-separated string. Invalid length goes to stderr and sets failure exit. |
| `Server/scripts/seedTestData.js` | `randomInt(min,max)` supplies inclusive fixture numbers. `generateProducts(count)` alternates two category strings, combines title words, and sets images and flags. `seed()` reads count (default 100), rejects invalid counts, connects, deletes matching category documents then bulk inserts and exits. It is a destructive developer fixture job. Running or retrying it can replace records in those categories. |
| `Server/ADMIN-LOGIN.md` and `Server/ADMIN-PASSWORD-SETUP.md` | Explain operator workflows. Update when session duration, storage or hash generation changes. |

## 16. Execution and integration

Both books use this diagram. The admin application is a route of the browser client, with a separate sign-in flow.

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
sequenceDiagram
    participant UI as Checkout
    participant API as Express orders routes
    participant Store as Catalog and orders in MongoDB
    participant Pay as Razorpay
    UI->>API: Request gateway order with selected lines and amount
    API->>Store: Read current catalog and verify stock
    API->>Pay: Create INR gateway order with customer and cart notes
    API-->>UI: Order ID, amount, currency and public ID
    UI->>Pay: Open checkout and complete payment
    Pay-->>UI: Payment identifier and signature
    UI->>API: Submit order details, payment and customer bearer
    API->>Pay: Retrieve and verify order and captured payment
    API->>Store: Transactionally save stock and order snapshot
    API-->>UI: Order ID or actionable failure
    UI->>API: Fetch own order history
```

For COD, the first four payment-related steps are replaced by the browser's cash reference and `POST /api/orders`. MongoDB owns fulfillment status, inventory, receipts and settings. Razorpay owns payment capture state. Clerk owns customer identities, and the server uses the verified identifier to relate them to orders. Redux stores local cart selection/state and preferences, and React renders server data. The customer bearer never substitutes for the admin bearer. The status codes and messages in Section 6 connect the integration across the two books.

## 17. Setup and verification

1. Install Git, Node.js and npm. Node 20.19+ within the 20.x line matches the locked Mongoose and client Sass dependencies. The analyzed machine used Node 20.20.1. Use a supported Node release appropriate for the lockfiles. Arrange a disposable MongoDB deployment with transaction support, test Razorpay keys and a Clerk development instance if exercising checkout.
2. Open the `Server` directory. Run `npm ci`. The package has one script `start`. There is no server transpile/build command.
3. Create a local `.env` from the example and replace placeholders. Use non-production mode and matching local origin for the Vite frontend. Put the app's Mongo URL, Razorpay key pair, Clerk issuer/key and optional admin settings in the server file. The example port is 5001.
4. Generate the admin password hash using `ADMIN-PASSWORD-SETUP.md`. Read the password through a masked prompt. Save the one-line hash in the backend env. Keep admin login and customer Clerk accounts separate.
5. Start with `npm start`. Check the listening log and database connection separately. Start Client from its own directory. On production, configure the backend variables in Render. Deploy using the current server's `npm start` with dependencies installed from the lockfile. The frontend's production base is pinned to the configured Render endpoint in the source.
6. Run read-only smoke checks first, then use a disposable database and test credentials for write paths. There is no server test script, test runner configuration, or committed automated test suite in the app files.

```powershell
# Run in Server
npm ci
npm start
# In a separate PowerShell terminal
Invoke-RestMethod 'http://127.0.0.1:5001/api/health'
Invoke-RestMethod 'http://127.0.0.1:5001/api/products?limit=1'
```

Start with app-specific URLs and inspect status and JSON. Test admin login, refresh and logout with a test admin account. Test customer denial without a token and then with an actual development Clerk session. For test orders, test exact variants, stock at zero, totals after catalog price changes, COD retry of one test purchase, and Razorpay payment in provider test mode. Do not use production orders as fixtures. `node --check server.js` and `node --check orders.js` check syntax but do not confirm DB and payment behavior.

## 18. Debugging guide

| Symptom | Where to look |
| --- | --- |
| Port already in use or old response | Confirm the listener on the intended port and the API base in the browser Network tab. Starting a second process does not replace the existing listener safely. |
| Health 200, products fail | Check the `DB connected` log, MongoDB URI, connection/network permission and database queries. Check the product cache only after verifying DB. |
| `Customer authentication is unavailable.` | Verify `CLERK_ISSUER` and matching PEM public key. Set them in the backend service environment and restart/redeploy. Inspect configuration presence without copying credentials. |
| `Sign in to continue.` | Verify a fresh Clerk token is attached, check exact authorized-party origin and issuer, and make sure the frontend's configured instance is the one the server trusts. |
| 403 order history | Compare Clerk identity with the consumer's encoded URL path and historical order ownership. Changing email does not change owner. |
| Admin configuration error | Verify email and complete compatible password hash in the running environment. Use `ADMIN-PASSWORD-SETUP.md`. |
| Admin repeatedly prompts on reload | Check frontend build has tab session restore and backend has `GET /api/admin/session`. Refresh does not extend lifetime. A backend restart invalidates it. |
| Login 429 | Read `Retry-After` when present. Count includes attempts processed by applicable windows. Avoid repeated clicks while waiting. |
| Checkout 400 | Verify stock, exact variant names, totals in the correct units, and delivery fields. Compare with server catalog, not only persisted cart. |
| Payment succeeds but no order appears | Use the displayed payment reference, check gateway capture and backend logs, and reconcile using operator procedures. Retrying a separate payment can charge again. |
| Checkout 503 after DB connects | Check whether deployment supports transactions, whether order index init succeeded and whether Razorpay is reachable. |
| Storefront settings 400 | Compare payload with the exact fields, URL requirements, allowed guide slugs and section limits. |
| Cross-origin error | Compare scheme, hostname and port. Verify preflight and Authorization handling. The same origin list also supplies Clerk's authorized parties. |

Trace a request by finding its method/path in Section 6, then locating route registration and following validation, model calls and response. Use a debugger on a local development instance or narrowly scoped console diagnostics. For a slow list query, test representative inputs with MongoDB explain tools and compare the actual `_id` sort to the declared indexes. Redact headers and personal data before sharing logs. Configuration changes need to reach the running process, especially when local and production use separate env files.

## 19. Extending the server

1. **Add a route.** Place small feature handlers beside related registrations in `server.js` or create a feature registration function like `registerOrders`. Decide access level, inputs, statuses and response shape before implementing. Register it before the global error handler. Test a successful request plus missing/invalid input and access denial.
2. **Separate a growing controller.** Export a registration function from its module and inject dependencies that connect it to the runtime. Move pure normalization/validation helpers into the same module first. Keep response bodies and status behavior compatible while extracting. A reusable service can take an explicit model or gateway so unit tests can substitute one.
3. **Add a model.** Define a Mongoose schema in `models/`, select types/defaults and required fields, and plan indexes for actual query/sort combinations. Inspect earlier documents before tightening validation. For unique indexes, assess existing duplicates before deploying.
4. **Add a product or blog field.** Update schema plus allowlist, decide public projection, update admin UI and file import/export if relevant, and account for absent values in old documents. Flush catalog lists on product mutations.
5. **Add a settings field or guide.** Update the registry or nested schema, validate length and semantic shape, confirm the read projection, and teach each consumer how to fall back. Keep per-guide partial merges.
6. **Add middleware.** Keep cross-origin and parser behavior ahead of protected routes. Compose `requireAdmin` or `makeCustomerAuth` as appropriate. Apply limiting on authenticated identity where abuse control should be tied to a user. Use one instance when endpoints share a budget.
7. **Integrate an external service.** Introduce server environment variables and safe examples. Keep credentials server-side, validate response fields, document request timeout/retry expectations and ensure retries cannot duplicate a financial or inventory effect.
8. **Change checkout.** Keep quoted and saved calculations in the same helper. Preserve stock scope, INR integer comparisons, the key's uniqueness and transaction integrity. Test concurrent requests and the gateway-versus-database failure boundary using test accounts before release.
9. **Introduce tests.** The project does not ship tests. Start with Node's test runner or a selected framework as an explicit change. Test pure normalization with fixtures, then mounted route registrations with an isolated Express app and a disposable transaction-capable DB. Fake gateway results for branches, and verify one provider test-mode path separately.

## 20. Technical reference and coverage

| Index | Lookup |
| --- | --- |
| Entry, dependency versions, env and filesystem | Sections 1–4 |
| Product, Order, Blog, Subscriber, Testimonial, StorefrontSettings | Section 5 |
| All 33 registered Express method/path pairs | Section 6 |
| `registerAdminAuth`, `registerOrders`, `registerStorefrontSettings`, inline handlers | Sections 6–8, 15 |
| `requestLimit`, `requireAdmin`, `makeCustomerAuth`, global middleware | Sections 8–9 |
| MongoDB, Razorpay, Clerk, remote media and hosting | Sections 10, 16 |
| Console output, developer scripts and cache cleanup | Sections 12–13 |
| Request, data and auth diagrams | Sections 5, 8, 9 and 16 |
| Companion browser book | [Client Developer Documentation](./CLIENT_DEVELOPER_DOCUMENTATION.md) |

| Term | Meaning here |
| --- | --- |
| API | HTTP interface used by the browser and maintenance tools. |
| Bearer | Credential presented in the Authorization header. Possession authorizes requests until validity ends. |
| CORS | Browser origin policy communicated by HTTP headers. |
| Document / embedded document | A MongoDB record / structured data nested inside that record. |
| Idempotency key | A stable key that makes retries of the same checkout reuse the first saved result. |
| JWT | Signed token with claims such as identity, issuer and expiration. |
| ObjectId | MongoDB identifier usually serialized as 24 hexadecimal characters. |
| PEM | Text representation of a public key, surrounded by BEGIN/END markers. |
| Populate | Mongoose resolves references to related model documents. |
| Projection | Selection of only the document fields needed in a query. |
| Paise and rupees | 100 paise equal one INR rupee. Gateway order amounts are paise. |
| Snapshot | Self-contained record of values at the time of purchase. |
| scrypt | Memory-intensive password derivation function. |
| Transaction | Group of writes that commit or roll back together. |

### Coverage checklist

- [x] Inventoried active server entry point, model and script files, manifests, templates and local variable names.
- [x] Mapped all six active model definitions and 33 registered Express endpoint-method pairs.
- [x] Traced customer and admin authorization, catalog/cache updates, settings normalization, and checkout/payment/stock operations.
- [x] Matched actual client consumers and marked the exposed checkout validator without a current consumer.
- [x] Documented error responses, task triggers, environment and setup boundaries, and maintenance gaps separately.
- [x] Inspected the sibling Strapi config and business content definitions and separated its route contracts from Express.
- [ ] Private `.env` values, MongoDB records and indexes in a running deployment, and provider admin configuration are environment-specific. This book describes code and example formats.
- [ ] Generated `node_modules/` contents, Strapi generated types, `.strapi/` and `.tmp/`, logs, binaries and build artifacts are dependency or generated outputs. They were inventoried or excluded from application-level walkthroughs accordingly.
- [ ] No production order was created, no payment was run, and no third-party security state was changed while writing this book.

## Appendix. Separate Strapi reference checkout

`API/` is a third Git checkout. Its manifests and source identify it as Strapi 5.39.0. Its server configuration specifies PostgreSQL via `DATABASE_URL` with provider SSL required and certificate verification disabled in that legacy config. Active `Client/src/config/api.js` points to Express for production and the usual local checkout setup. There is no active client call that expects Strapi's core collection responses. Overlapping endpoint names such as `/api/products` are insufficient for compatibility. This appendix records the checked-in alternative so a developer can identify it when examining old code or data.

```text
API/
├── config/                 # admin, API pagination, PostgreSQL, middleware, plugins, server
├── src/
│   ├── index.js            # empty register and bootstrap lifecycle methods
│   ├── admin/              # example Vite and app customization files
│   ├── extensions/        # placeholder
│   └── api/
│       ├── category/
│       ├── sub-category/
│       ├── product/
│       ├── order/
│       └── order-item/    # each feature has content-types, controllers, routes, services
├── database/migrations/   # placeholder
├── public/                 # robots and uploads placeholder
├── types/generated/       # generated declarations
├── README.md
├── jsconfig.json
├── package.json
├── package-lock.json
├── .env.example
├── .gitignore
└── favicon.png
```

| Files | What is implemented |
| --- | --- |
| `API/config/server.js` | Default host `0.0.0.0`, port `1337`, app keys and configurable relation population for Strapi webhook payloads. This option does not register application webhook handlers. |
| `API/config/database.js` | Explicit PostgreSQL connection string and SSL config; the presence of SQLite/MySQL packages does not select those engines. |
| `API/config/admin.js` | Loads admin JWT secret, API and transfer token salts, encryption key, and telemetry/promotional flags. |
| `API/config/api.js` | Generated REST list paging defaults 25, max 100, count enabled. |
| `API/config/middlewares.js` and `API/config/plugins.js` | Standard Strapi middleware in logger/errors/security/CORS/poweredBy/query/body/session/favicon/public order. Empty custom plugin config. |
| `API/src/index.js`, `API/src/admin/app.example.js` and `API/src/admin/vite.config.example.js` | Empty server register/bootstrap hooks and framework admin customization examples. No active application-specific background job or admin customization inferred from these. |
| `API/src/api/<feature>/content-types/<feature>/schema.json` | Specifications below. All five define collection types with draft/publish enabled. |
| `API/src/api/<feature>/controllers/<feature>.js`, `routes/<feature>.js` and `services/<feature>.js` | Product, category, sub-category and order-item delegate CRUD to `createCoreController`, `createCoreRouter` and `createCoreService`. Order declares explicit routes and a custom gateway controller. |

| Strapi collection | Declared shape |
| --- | --- |
| `products` | `title` string, `desc` text, single `img` and `img2` media, decimal `price`, boolean `isNew` default false, many-to-many `categories` and `sub_categories`, `type` enum normal/featured/trending, required integer-like `OldPrice` (biginteger), optional integer `Stock`. |
| `categories` | `title`, `desc`, media `img`, many-to-many products and subcategories. |
| `sub_categories` | `title`, inverse many-to-many products and categories. |
| `orders` | Required email, name, address, PIN and decimal total; optional payment reference, JSON products, phone, user ID/email and status. |
| `order_items` | Required integer `quantity` and decimal `price`. No declared order relation. |

The core routers supply standard collection list/detail/create/update/delete under Strapi's default `/api` prefix for `products`, `categories`, `sub-categories` and `order-items`. With the default core handlers these are GET and POST on the collection and GET, PUT and DELETE on the document ID path. Their implementation lives in the installed Strapi framework. Runtime role permissions and generated plugin endpoints depend on configuration outside the app files. These were not exercised.

`API/src/api/order/routes/order.js` declares `POST /api/orders` (delegates to inherited create), `GET /api/orders` (inherited find), `GET /api/orders/:id` (inherited findOne), and `POST /api/orders/create-razorpay-order`. The latter calls `createRazorpayOrder(ctx)` in `controllers/order.js`, invokes Razorpay using the body amount and INR, and returns the gateway order or a thrown 500. It is unrelated to the current Express cart validation and payment verification flow. Treat it as legacy reference; review authorization, amount verification and diagnostic logging before considering any reintroduction. Legacy runtime permissions and provider configuration were not inspected.

Legacy env keys referenced in custom files are `DATABASE_URL`, `HOST`, `PORT`, `APP_KEYS`, `WEBHOOKS_POPULATE_RELATIONS`, `ADMIN_JWT_SECRET`, `API_TOKEN_SALT`, `TRANSFER_TOKEN_SALT`, `ENCRYPTION_KEY`, `FLAG_NPS`, `FLAG_PROMOTE_EE`, `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. `JWT_SECRET` appears in the framework template for the users-permissions plugin; no custom reader is declared. Secrets are populated by the deployment operator. The adjacent `main/create_product_import_workbook.mjs` is an offline artifact utility, not server startup. It generates a sample workbook and PNG previews under `outputs/product-import-10/`. The `artifact-work/` and `outputs/` directories contain ancillary materials, not modules imported by Express.
