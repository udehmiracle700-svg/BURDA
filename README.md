# BURDA

Responsive React landing page and contact page for BURDA executive car hire.

## Development

```sh
npm install
npm run dev
```

The development command starts the Vite site and the account/booking API. Open the Vite URL printed in the terminal; the API listens at `http://127.0.0.1:3001/api`.

Create a production build with `npm run build`, then serve the built site and API together with `npm start`. The API listens on `PORT` (default `3001`) and stores account and booking records in `data/burda.sqlite`. Set `HOST=0.0.0.0` when the deployment platform needs an externally reachable listener, and set `BURDA_DATA_DIR` to persistent storage. Production deployments must use HTTPS so session cookies are secure.

Run the API tests with `npm test` and the linter with `npm run lint`. Node.js 22.5 or later is required.

The contact page is available at `/contact.html`, the fleet page at `/fleet.html`, the about page at `/about.html`, the registration page at `/register.html`, and the login page at `/login.html`.

## Accounts and bookings

Booking actions open the account-choice screen. Sign-up creates a persistent account and signs the user in; login accepts the account phone number and password. Passwords are stored as salted scrypt hashes, and the server issues an HTTP-only session cookie.

Signed-in customers can submit booking requests. Requests are stored with a `Received` status and can be reviewed from the application database; submitting a request does not itself confirm vehicle availability or collect payment.

## Services and operations previews

The Services navigation opens a dedicated responsive services page. Its booking links use the existing booking preview, and its corporate inquiry dialog is informational only; it does not send a message.

The footer's Operations preview link opens sample Overview, Vehicles and Bookings screens. Changes are temporary in-page demonstrations only; there is no authentication, live administration backend, persistence or customer notification.
