# BURDA

Responsive React landing page and contact page for BURDA executive car hire.

## Development

```sh
npm install
npm run dev
```

Create a production build with `npm run build` and run the linter with `npm run lint`.

The contact page is available at `/contact.html`, the fleet page at `/fleet.html`, and the about page at `/about.html`.

## Booking preview

Homepage booking actions open a three-step vehicle, journey and customer-details preview. Submitting the preview only displays a confirmation mockup; it does not send or store a booking.

## Services and operations previews

The Services navigation opens a dedicated responsive services page. Its booking links use the existing booking preview, and its corporate inquiry dialog is informational only; it does not send a message.

The footer's Operations preview link opens sample Overview, Vehicles and Bookings screens. Changes are temporary in-page demonstrations only; there is no authentication, live administration backend, persistence or customer notification.
