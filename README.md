# BURDA

Responsive React website for BURDA executive car hire.

## Development

```sh
npm install
npm run dev
```

The development command starts Vite and the Node API. Build with `npm run build`,
run checks with `npm test` and `npm run lint`, and serve the production build with
`npm start`.

The contact page is available at `/contact.html`, the fleet page at `/fleet.html`,
and the about page at `/about.html`. Customer registration and login are at
`/register.html` and `/login.html`. The protected admin sign-in is at
`/admin/login`; the dashboard is at `/admin`.

Admins can add vehicles, edit their public details, rates, capacity and availability,
and hide or restore vehicles without deleting records referenced by past bookings.
The public home, fleet and booking pages load active vehicle records from Neon and
do not substitute a hard-coded fleet when the database is unavailable.
The Website content section controls the public page copy, FAQs, service descriptions,
contact details, shared footer, logo and favicon; its saved content is stored in Neon.

Vehicle creation uses the admin-only `POST /api/admin/vehicles` endpoint and requires
an administrator bearer token. Supply the vehicle name, picture (an HTTPS image URL
or a path under `/images/`), daily price in USD, category, group, description, image
description, passenger and bag capacity, transmission, and availability. The API
accepts `picture` and `price`; `image` and `rate` remain supported for compatibility.

## Neon database and server

1. Copy `.env.example` to `.env.local`.
2. Set `DATABASE_URL` to the Neon connection string, including `sslmode=require`.
   After linking the project with Neon CLI, `neon env pull --env DATABASE_URL
   --file .env.local` can fetch it directly. Keep this value on the server; never
   expose it in a `VITE_` variable.
3. Run [`db/schema.sql`](./db/schema.sql) in the Neon SQL Editor. It creates the
   fleet, customer account, session, booking, contact inquiry, and website content
   tables and seeds the initial fleet.
4. Configure the Supabase values below for admin access, then run `npm run dev`.

The Node API stores customer accounts, sessions, booking requests, and contact
inquiries in Neon. A booking is written when the customer submits the completed
request; the admin dashboard can review those records. A request is not a confirmed
reservation, and no payment or email notification is processed.

Customer sign-up details (name, email, phone, and a scrypt password hash) are stored
in `customer_accounts`; plaintext passwords are never stored. Customer log-in uses
the phone number and password. Sessions are stored as token hashes in
`customer_sessions`, and each submitted booking is linked to its account in
`bookings`. The protected admin dashboard shows bookings and includes a customer
directory for name, email, phone, and sign-up date; account records can also be
reviewed in the Neon SQL Editor.

The API hashes customer passwords with scrypt and stores only session-token hashes.
Customer sessions use HTTP-only cookies. In production, serve the site over HTTPS so
the cookies are secure. The API keeps database credentials out of browser code.

The Node server requires Node.js 22.5 or later. For deployment, use a Node host that
can run `npm start` after `npm run build`, and configure `DATABASE_URL`,
`VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` as environment values. Do not deploy
this as a static-only site: the API and its server-side database connection are
required.

## Admin authentication

The admin sign-in uses Supabase Auth. Set `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` in `.env.local` from the Supabase project settings. The
URL must be the project root (not a `/rest/v1` endpoint). Use only the publishable
key or legacy anon key in `VITE_SUPABASE_ANON_KEY`; never put a Supabase secret or
service-role key in a `VITE_` variable or in client code. If a secret key was
previously used there, rotate it in Supabase.

For local development, copy `.env.example` to `.env.local`, fill in the Supabase
values and `DATABASE_URL`, then restart `npm run dev`. Admin email and password are
Supabase Auth credentials; do not put them in `.env.local`.
For local invitation and password-reset links, set the Supabase Auth Site URL to
`http://localhost:5173` and allow `http://localhost:5173/**` under Redirect URLs.
The development server must be running on the same computer when the email link is
opened. Admin invite and recovery callbacks open `/admin/set-password`.

Create the administrator account in Supabase Auth using the email in
[`supabase/admin-role.sql`](./supabase/admin-role.sql), then run that script in the
Supabase SQL Editor using a trusted project-owner account (not Neon). Have the
administrator sign in again after changing the role. Do not assign this role from
user-editable metadata.
Disable public Supabase sign-ups unless required. Customer account registration is
separate and uses the Neon-backed account API.

## Services and footer

The Services navigation opens a dedicated responsive services page. Its corporate
inquiry form and the Contact page submit messages to Neon for review in the protected
admin dashboard. The shared footer is used across public pages and presents its links
in a centered horizontal row.
