# ChorBazaar

Online marketplace for handmade stuff (crochet, jewellery, candles, art etc). CS 370 project.

Team: Syed Hassan Askari Zaidi (frontend), Hiba Aiman Ali (backend), Nofil Khalid Khan (database)

## Stack

- Frontend: React (Vite), React Router, plain CSS
- Backend: Node.js + Express
- Database: MongoDB, with a JSON file fallback if `MONGO_URI` isn't set
- Auth: JWT + bcrypt
- Hosting: Render (`render.yaml`), or the frontend on Vercel (`client/vercel.json`)

## Running locally

```
npm run install:all
cp server/.env.example server/.env    # set JWT_SECRET, and MONGO_URI if you want mongo
npm run server    # localhost:4000
npm run client    # localhost:5173
```

The database gets sample data on first run. Password for all sample accounts is `fairy123`:

- buyer: ayesha@chorbazaar.pk (also zara@)
- seller: ummi@chorbazaar.pk (also mehr@, sana@, hamza@)
- admin: admin@chorbazaar.pk

To reset the JSON db: `npm run reset --prefix server`

## Folder structure

```
client/          react app
  src/pages/       one file per page
  src/components/  layout, ui bits, customizer
  src/api/         api calls
  src/lib/         auth/cart context, helpers
server/          express api
  index.js         app setup
  routes/          auth, products, orders, requests, admin
  middleware/      jwt check, error handler
  db/              mongo + json adapters
shared/          used by both client and server
  services.js      main logic + validation
  customizer.js    yarn/bead customizer templates and validation
  seed.js          sample data
```

`shared/` is there so the client can also run without the backend (`npm run build:demo` builds a single html file that keeps data in localStorage). We used that for quick previews.

## Features

Buyer
- register/login
- browse, search, filter by category and price, sort
- product pages and seller pages
- cart and checkout (cash on delivery). A cart with items from more than one seller is split into separate orders
- order history and an order page with the seller's progress photos
- custom requests (the "Wishing Well", see below)
- reviews (only after the order is delivered)
- yarn/bead customizer on products that support it

Seller
- register/login, shop profile with a story
- add/edit/delete listings with up to 4 photos
- update order status (pending → shipped → delivered)
- bid on custom requests
- turn on the customizer for a listing and pick which colours/bead styles they offer
- post work-in-progress photos on an order

Admin
- see all users, listings and requests
- remove users and listings, cancel requests

### Wishing Well (custom requests)

If something isn't listed, a buyer posts a request with a budget, a deadline and how long bidding stays open. Sellers bid a price, the number of days they need and a note. They can change or withdraw their bid while bidding is open. The buyer can accept any bid (even after bidding closes), which turns it into a normal COD order.

### Yarn palette customizer

Products can have a customizer. The seller picks a template (bunny, bear, bucket hat, cardigan, bracelet, choker or earrings), which of the 12 yarn colours they have, which bead styles they do, and an extra charge. On the product page the buyer clicks a part of the SVG and picks a colour (and a bead style for jewellery). The design is saved on the order item as `{ template, config }`. The server checks it against what the seller offers.

### WIP photo timeline

On the order page the seller can upload progress photos with a stage and a caption, up to 12 per order. The buyer sees them in a timeline along with the status changes and can heart them. Photos are resized in the browser and stored as base64 in the order. Mongo has a 16mb document limit, so the server rejects uploads once an order has around 10mb of photos.

## API

All routes are under `/api`. Send `Authorization: Bearer <token>` for anything that needs login.

| Method | Route | Who |
|---|---|---|
| POST | /auth/register, /auth/login | anyone |
| GET | /auth/me | logged in |
| PATCH | /users/me | logged in |
| GET | /sellers, /sellers/:id | anyone |
| GET | /products?q=&category=&min=&max=&sort= | anyone |
| GET | /products/:id | anyone |
| POST/PATCH/DELETE | /products, /products/:id | seller (own listings), admin |
| POST | /products/:id/reviews | buyer (delivered orders only) |
| GET/POST | /orders | buyer, seller |
| GET | /orders/:id | buyer or seller of that order |
| PATCH | /orders/:id/status | seller, or buyer cancelling a pending order |
| POST | /orders/:id/wip | seller |
| DELETE | /orders/:id/wip/:wipId | seller |
| POST | /orders/:id/wip/:wipId/heart | buyer |
| GET | /requests, /requests/:id | anyone |
| POST | /requests, /requests/:id/cancel | buyer |
| POST | /requests/:id/bids | seller |
| DELETE | /bids/:id | seller |
| POST | /bids/:id/accept | buyer |
| GET | /admin/overview | admin |
| DELETE | /admin/users/:id | admin |

Errors come back as `{ "error": "..." }`.

## Collections

- users: name, email, passwordHash, role, shopName, story, location
- products: sellerId, title, description, category, price, stock, leadDays, images, customizer
- orders: buyerId, sellerId, items (with custom designs), total, status, address, phone, history, wip
- reviews: productId, buyerId, rating, text
- requests: buyerId, title, description, category, budget, neededInDays, closesAt, status
- bids: requestId, sellerId, price, days, note, status

## Deploying

Render: make a free MongoDB Atlas cluster. Then on Render go to New → Blueprint, pick the repo and paste the Atlas connection string into `MONGO_URI`. This serves the API and the site from one URL. Don't rely on the JSON fallback on Render, because the disk gets wiped on each deploy.

Vercel (optional, frontend only): import the repo with root directory `client` and set `VITE_API_URL=https://<render-app>.onrender.com/api`. Then set `CLIENT_ORIGIN` on Render to the Vercel URL so CORS allows it.
