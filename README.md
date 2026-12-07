# UNIQLO Web App (Full-Stack Prototype)

A responsive, interactive React storefront inspired by UNIQLO, with a Node.js/Express backend and a MongoDB Atlas database (via Mongoose). It includes Home, About, Products and Orders pages, user accounts, a server-side wishlist, and a cart that checks out into saved orders.

> **Academic project:** This is a student project and is **not affiliated with, endorsed by, or connected to UNIQLO Co., Ltd. or Fast Retailing**. Brand names, logos, and trademarks belong to their respective owners and are used here for educational purposes only.

---

## ⚠️ Important Notices

- **Demo-grade backend.** It is meant for learning, not for production traffic.
- **No real payments.** Checkout only records an order in the database. No payment, delivery, or email is processed.
- **You need your own database.** The app connects to MongoDB through `MONGODB_URI`. No database is included in the repo, so each person sets up their own free MongoDB Atlas cluster (see below).
- **Never commit `.env`.** It holds your database password and JWT secret. It is already in `.gitignore`.
- **Change the JWT secret.** Without `JWT_SECRET` the server falls back to an insecure development secret (and warns you).
- **Atlas only accepts connections from allowed IP addresses.** If your IP changes (new Wi-Fi, mobile hotspot), add it again under Network Access in Atlas, or the API cannot connect.
- **Sample content.** Product names, prices (₱), sizes, and the company timeline are sample data and may not be accurate. Images may be placeholders until replaced.
- **Features not yet implemented:** product detail pages, password reset / email verification, order cancellation, an admin panel, footer / contact / store locator.
- The cart itself is stored in the browser (`localStorage`) until checkout.

---

## 👤 Project Information

| | |
|---|---|
| **Developer** | Ashton Xavier E. Maitim |
| **School** | National University Manila (NU Manila) |
| **Program** | Bachelor of Science in Information Technology |
| **Block / Section** | INF241 |
| **Course / Subject** | CTINASSL - Information Assurance and Security |
| **Instructor** | Mr. Joseph Martin G. Gojo |
| **Academic Year / Term** | Term 2, AY 2026–2027 |

---

## ✨ Features

**Storefront**
- Sticky navbar with active-link highlighting, mobile hamburger menu, and live cart badge
- Home hero with parallax, scroll-reveal sections, and "Quick add" collection cards
- About page with animated count-up stats and an interactive timeline
- Products page with gender tabs, 8 category filters, search, sort, color swatches, and size selection
- Slide-in cart drawer with quantity controls, free-shipping progress bar, and toast notifications
- Confirmation dialog before logging out

**Backend-powered**
- Register / log in with hashed passwords (bcrypt) and 7-day JWT sessions
- Products, search, and filters served from MongoDB
- Wishlist saved per account, with a "Saved only" filter
- Checkout creates an order document with its items embedded; **prices and totals are recalculated on the server**
- Orders page showing your order history
- Shipping: free over ₱3,000, otherwise ₱150

---

## 🛠️ Tech Stack

| Layer | Tools |
|---|---|
| Frontend | React 18, Vite, React Router v6, plain CSS, Context API |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas via Mongoose |
| Security | `bcryptjs`, `jsonwebtoken`, `express-rate-limit` |

---

## 📁 Project Structure

```
uniqlo-app/
├── server/
│   ├── index.js           # Express app entry point
│   ├── db.js              # MongoDB connection + first-run seeding
│   ├── auth.js            # JWT helpers + requireAuth middleware
│   ├── seedData.js        # Sample product catalog
│   ├── models/            # User, Product, Order, Counter (Mongoose schemas)
│   └── routes/            # auth, products, wishlist, orders
├── src/
│   ├── assets/            # hero.png, logo.png, images/
│   ├── components/        # Navbar, CartDrawer, AuthModal, ConfirmDialog, ProductCard, Toast, Layout
│   ├── context/           # CartContext, AuthContext
│   ├── data/              # images.js, products.js
│   ├── hooks/             # useReveal, useCountUp
│   ├── pages/             # Home, About, Products, Orders
│   ├── utils/api.js       # fetch wrapper with auth token
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── index.html
├── package.json
└── vite.config.js         # proxies /api to the backend in development
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or higher and npm
- A free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) account

### 1. Create the database (MongoDB Atlas)

1. Sign in to Atlas and create a **free (M0)** cluster. Pick the region closest to you.
2. **Database Access → Add New Database User.** Choose a username and a simple password (letters and numbers only avoids encoding problems). Give it the "Read and write to any database" role.
3. **Network Access → Add IP Address.** Click **Add Current IP Address** (or "Allow access from anywhere" for a school project).
4. **Database → Connect → Drivers.** Copy the connection string, which looks like `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`.
5. Replace `<username>` and `<password>`, and **add the database name `uniqlo`** between the host and the `?`:
   `mongodb+srv://myuser:mypass@cluster0.xxxxx.mongodb.net/uniqlo?retryWrites=true&w=majority`

You do not need to create any collections. The server creates them and adds the sample products the first time it starts.

### 2. Install and run

```bash
# Clone the repository
git clone https://github.com/<your-username>/<repo-name>.git
cd <repo-name>

# Install dependencies
npm install

# Create your environment file
cp .env.example .env
# Open .env and set MONGODB_URI (from Atlas) and JWT_SECRET (any long random string)

# Run the frontend and backend together
npm run dev
```

On a successful start the terminal shows `[db] Connected to MongoDB`, then `[db] Seeded 28 products` (first run only) and `UNIQLO API running on http://localhost:4000`. Open the URL Vite prints (usually `http://localhost:5173`).

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts Vite and the API together (API auto-restarts on changes) |
| `npm run dev:web` | Starts only the frontend |
| `npm run server` | Starts only the API |
| `npm run build` | Builds the frontend into `/dist` |
| `npm start` | Builds, then serves the app **and** API from `http://localhost:4000` |

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string (Atlas, or `mongodb://127.0.0.1:27017/uniqlo` for a local MongoDB) |
| `JWT_SECRET` | Recommended (required when `NODE_ENV=production`) | Secret used to sign login tokens |
| `ADMIN_EMAIL` | No | The account with this email becomes an **admin** (see Admin section) |
| `PORT` | No (default `4000`) | API port |

### Troubleshooting

| Problem | Fix |
|---|---|
| `MONGODB_URI is not set` | Create `.env` from `.env.example` and fill it in |
| `bad auth` / `Authentication failed` | Wrong database username or password. Check Database Access in Atlas |
| `Server selection timed out` / `ECONNREFUSED` | Your IP isn't allowed. Add it under Network Access in Atlas |
| `querySrv ENOTFOUND` | Your network blocks the `mongodb+srv` DNS lookup. Try another network, or use Atlas's non-SRV connection string |
| Data goes into a database called `test` | You forgot `/uniqlo` before the `?` in the connection string |
| Postman returns `Session expired` | Old token from a previous database. Log in again |

---

## 🔌 API Reference

All bodies are JSON. 🔒 = requires `Authorization: Bearer <token>`. 👑 = admin only (403 otherwise).

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | Create account `{ name, email, password }` (password min 8 chars) |
| POST | `/api/auth/login` | Log in `{ email, password }` |
| GET | `/api/auth/me` 🔒 | Current user |
| PUT | `/api/auth/me` 🔒 | Change your name `{ name }` |
| PUT | `/api/auth/me/password` 🔒 | Change password `{ currentPassword, newPassword }` |
| DELETE | `/api/auth/me` 🔒 | Delete your account `{ password }` (also removes saved cart and wishlist; past orders are kept) |
| GET | `/api/products` | List products. Query: `gender`, `category`, `q`, `sort` (`low`, `high`, `name`) |
| GET | `/api/products/:id` | Single product |
| POST | `/api/products` 🔒👑 | Create product `{ name, category, price, genders[], colors[], sizes[]?, stock? }` (stock defaults to 50) |
| PUT | `/api/products/:id` 🔒👑 | Update product (same body as POST; leaving `stock` out keeps the current stock) |
| PATCH | `/api/products/:id/stock` 🔒👑 | Set the stock `{ stock }` (whole number, 0 or more) |
| DELETE | `/api/products/:id` 🔒👑 | Delete product (also removed from wishlists) |
| GET | `/api/users` 🔒👑 | List all accounts (no passwords) |
| DELETE | `/api/users/:id` 🔒👑 | Delete a customer account (also removes their saved cart and wishlist; past orders are kept). Admins and yourself are protected |
| GET | `/api/wishlist` 🔒 | Saved product ids |
| POST | `/api/wishlist/:productId` 🔒 | Toggle a saved product |
| GET | `/api/cart` 🔒 | Your saved cart (with current product details) |
| PUT | `/api/cart` 🔒 | Save your cart `{ items: [{ productId, color, size, qty }] }` (replaces the old one) |
| PATCH | `/api/cart/items` 🔒 | Change one line's quantity `{ productId, color, size, qty }` |
| DELETE | `/api/cart/items?productId=&color=&size=` 🔒 | Remove one line from your cart |
| DELETE | `/api/cart` 🔒 | Empty your saved cart |
| GET | `/api/cart/all` 🔒👑 | Every user's saved cart (admin, read-only) |
| POST | `/api/orders` 🔒 | Place order `{ items: [{ productId, color, size, qty }] }` |
| GET | `/api/orders` 🔒 | Your order history |

### 👑 Admin (manage products)

Admins get an **Admin** link in the navbar → `/admin` with three tabs: **Products** (search, add, edit, delete), **Carts** (everyone's saved carts, live) and **Users** (list and delete customer accounts; admin accounts are protected).

1. Add `ADMIN_EMAIL=you@example.com` to `server/.env` (or the project `.env`, wherever your other variables live).
2. Register an account with that email (or, if it already exists, just restart the server — it gets promoted on startup).
3. Log in — the **Admin** link appears.

Alternatively, in Atlas open `users` → your user document → set `role` to `"admin"`.
The role is checked in the database on every admin request and is never accepted from a request body.

### 📦 Stock

Every product has a `stock` number (saved in MongoDB; existing products get 50 the first time the server starts).
- **Admin:** edit it directly in the **Stock** column of Admin → Products (press Enter or click away to save), or in the Add/Edit form. Low stock (5 or fewer) is highlighted amber, 0 red.
- **Shop:** cards show **Only N left** at 5 or fewer and **Out of stock** (button disabled) at 0. You can't add more to the cart than is in stock.
- **Checkout:** the server re-checks stock and deducts it in the same step. If someone else bought the last items first, checkout is refused (409) with a message like "Only 2 of Hooded Puffer Jacket left", and nothing is deducted. If saving the order fails, the stock is given back.
- Stock is per product (all sizes and colors share it).

### 👤 My Account

Logged-in users get an **Account** page (navbar) to change their name, change their password, or delete their account (password required).

### 🛒 Saved carts

While logged in, your cart is saved to MongoDB about a second after every change, so it follows you across devices and browsers.
On login the saved cart is merged with the one in your browser (same item → the larger quantity wins). Placing an order clears it.
Logged-out visitors keep a browser-only cart. Admins can watch everyone's carts live under **Admin → Carts**.
Only the choices (product, color, size, quantity) are stored; prices always come from the products collection.

### Database collections
`users` (wishlist is stored on the user), `products`, `orders` (items embedded), `carts` (one per user), `counters`. View them in Atlas under **Database → Browse Collections**.

---

## 🖼️ Replacing Images

All images are registered in `src/data/images.js`. Replace the file in `src/assets/` **keeping the same file name**, or update the import path there.

| File | Used for |
|---|---|
| `logo.png` | Navbar logo |
| `hero.png` | Home hero background |
| `images/collection-1.jpg` – `collection-3.jpg` | Home collection cards |
| `images/collection-side.jpg` | Home side image |
| `images/about-store.jpg` | About page image |
| `images/products-banner.jpg` | Products page banner |
| `images/cat-*.jpg` | Category cards and product thumbnails |

---

## 🗺️ Roadmap

- [x] Backend and database
- [x] Hosted cloud database (MongoDB Atlas)
- [x] User authentication
- [x] Persistent wishlist
- [x] Order history
- [ ] Product detail pages
- [ ] Real payment integration
- [ ] Admin dashboard for products and orders
- [ ] Footer, contact, and store locator

---

## 📄 License

This project is for educational purposes only. All brand assets remain the property of their respective owners.
