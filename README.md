# EventHub

A full-stack MERN event management platform — organizers create and run events, attendees discover events and get tickets. Built end-to-end: REST API, auth, database, and a React frontend.

**Backend (Render + MongoDB Atlas):** live
**Frontend (Vercel):** deployingg

---

## What it does

- **Browse & search events** — filter by category, keyword, or date range (this week / this month / upcoming)
- **Tickets** — one ticket per person, a unique ticket code, tickets claimed / left shown live, and a sold-out state when the allocation runs out
- **Safe under heavy use** — claiming is atomic and a unique database index blocks duplicates, so many people can book at the same moment without overselling
- **Luma-style event page** — cover photo, hosted by, date and time range, optional location link (map or Zoom/Meet), ticket price and "About event"
- **Default cover** — events without a photo get a "You are invited" cover
- **Host tools** — edit or delete your event, see the guest list, check guests in at the door, export the list as CSV and delete comments
- **Paid tickets with manual payment** — the host adds a payment QR; attendees scan, pay and upload a screenshot; the request stays *pending* until the host checks the payment and accepts (ticket is issued) or rejects it
- **Pending payments dashboard** — hosts see every request with the screenshot, reference and referrer, and can accept, reject or message the attendee
- **Referrals** — every logged-in user gets a personal link per event (copy, WhatsApp, Facebook, share); hosts and referrers are notified and hosts see who referred whom
- **Notifications and direct messages** — joins, payment requests, approvals and referrals show up in a notification tab; attendees can message the host about an event
- **Multi-day events** — start and end date (end date defaults to the start date)
- **Admin panel** — admins can delete inappropriate events and comments and suspend accounts
- **Email (Brevo)** — welcome email, ticket confirmation with code, payment request / accepted / rejected emails, new-message email, forgot-password and password-changed emails; users can switch notification emails off
- **Add to calendar** — one-click Google Calendar link on every event
- **Host events** — create, edit, and delete events you organize
- **Comment on events** — attendees can leave comments on an event's page
- **Two dashboards** — "Hosting" for events you organize, "Attending" for events you've joined
- **Guided event form** — labelled fields with hints, date and time pickers, character counter and live cover-image preview
- **Authentication** — register/login with hashed passwords and JWT-based sessions; only an event's organizer can edit or delete it

## Finishing touches

A friendly 404 page, a "Reload" screen instead of a blank page if something crashes, scroll-to-top and a proper browser-tab title on every page, a "Today / Tomorrow / In 3 days" label on events, a skip-to-content link for keyboard users, and a note while a sleeping free server wakes up.

## Settings and languages

The person icon in the navbar opens a menu with Settings, Help and FAQ, Privacy policy, Terms of use, quick theme and language switches and Log out.

- **Theme:** light, dark, or match the device. **Text size:** normal or large. **Language:** English or Nepali (नेपाली). All three are saved in the browser, so they work without an account.
- **Account (logged in):** change your name, change your password (other devices are logged out), log out of all other devices, switch notification emails on or off.
- **Translations** live in `client/src/locales/ne.js`. The English text is the key, so a missing Nepali string just shows in English. Event names and descriptions stay in whatever language the host wrote. Server error messages and the admin panel are English only.
- **Link previews:** `client/index.html` has the Open Graph tags and `client/public/og-image.png` is the 1200x630 picture shown when the site is shared. If your site address changes, update the two `eventhub-project-two.vercel.app` addresses in `index.html`.
- **Legal pages:** the text is in `client/src/content/legal.js` and the contact address in `client/src/config.js`. They are plain-language pages for a student project, so have them reviewed before relying on them for a real business.

## Design

The interface is a "flyer wall": a flag-blue wall, events as flyers pinned to it, and prayer-flag bunting under the header. Each category has its own flag colour (the colour is information, used on cards, filters and the event page). Headlines use Archivo (condensed), body text uses Mukta, which also covers Devanagari for Nepali event titles. Icons are drawn in `client/src/components/Icon.jsx`.

**Event page background:** the host can put their own picture behind an event page (Page background card on the event page, with a darkness slider). The image is shrunk in the browser, stored in MongoDB, and served from `GET /api/events/:id/background` with a one-year cache.

## Security

- Passwords hashed with bcrypt (cost 12), minimum 8 characters, wrong email and wrong password look identical and take the same time
- JWT tokens pinned to HS256 and expire after 7 days; the client logs out automatically when a token is rejected
- Rate limiting: 300 requests per 15 minutes overall, 20 failed logins per 15 minutes, 20 writes per minute
- `helmet` security headers, 10 KB request body limit, CORS limited to your own site
- MongoDB operator injection blocked (`$` and `.` keys rejected), query values must be plain text
- Only an allow-list of event fields can be edited; ticket counts change only through atomic database updates
- Links are accepted only if they start with http(s); CSV exports are protected against spreadsheet formulas
- Server errors are logged privately and the browser only sees a generic message

## Tech stack

**Client**
- React 19 + Vite
- React Router
- Axios (with an auth interceptor that attaches the JWT to every request)
- Context API for global auth state

**Server**
- Node.js + Express 5
- MongoDB Atlas + Mongoose
- JWT (jsonwebtoken) for auth, bcryptjs for password hashing
- CORS configured for the deployed frontend origin

## Project structure

```
EventHub/
├── server/
│   ├── config/db.js          # MongoDB connection
│   ├── models/                # User, Event (with embedded comments)
│   ├── routes/                # /api/auth, /api/events
│   ├── middleware/auth.js     # JWT verification
│   └── server.js              # App entry point
│
└── client/
    └── src/
        ├── pages/              # Home, Login, Register, Dashboard, CreateEvent, EditEvent, EventDetails
        ├── components/         # Navbar, EventCard, CommentSection, ProtectedRoute
        ├── context/            # AuthContext (login, register, logout, current user)
        └── utils/api.js        # Axios instance + auth header interceptor
```

## API overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, receive a JWT |
| GET | `/api/auth/me` | Get the logged-in user |
| GET | `/api/events` | List events — supports `?search=`, `?category=`, `?when=week\|month` |
| GET | `/api/events/:id` | Get a single event (with organizer + comments populated) |
| POST | `/api/events` | Create an event *(auth required)* |
| PUT | `/api/events/:id` | Update an event *(organizer only)* |
| DELETE | `/api/events/:id` | Delete an event *(organizer only)* |
| GET | `/api/events/my/hosting` | Events you organize *(auth required)* |
| GET | `/api/events/my/attending` | Events you hold a ticket for *(auth required)* |
| POST | `/api/events/:id/tickets` | Get your ticket (one per person) *(auth required)* |
| DELETE | `/api/events/:id/tickets` | Cancel your ticket *(auth required)* |
| GET | `/api/events/:id/guests` | Approved guests with referrer and check-in *(host only)* |
| PATCH | `/api/auth/profile` | `{name}` change your name *(auth required)* |
| POST | `/api/auth/change-password` | `{currentPassword, newPassword}`, returns a fresh token *(auth required)* |
| POST | `/api/auth/logout-all` | Log out every other device *(auth required)* |
| GET | `/api/events/:id/background` | The event page background image (public, cached) |
| PUT | `/api/events/:id/background` | `{image?, dim?}` set picture and/or darkness *(host only)* |
| DELETE | `/api/events/:id/background` | Remove the picture *(host or admin)* |
| GET | `/api/events/:id/payment-qr` | Payment QR and instructions for a paid event *(auth required)* |
| GET | `/api/events/my/requests` | Pending payment requests for your events *(host)* |
| GET | `/api/events/:id/requests/:ticketId/proof` | Payment screenshot *(host only)* |
| PATCH | `/api/events/:id/requests/:ticketId` | `{action: "approve" \| "reject"}` *(host only)* |
| PATCH | `/api/events/:id/tickets/:code/checkin` | Check a guest in *(host only)* |
| DELETE | `/api/events/:id/comments/:commentId` | Delete a comment *(author, host or admin)* |
| POST | `/api/auth/forgot-password` | Email a password-reset link |
| POST | `/api/auth/reset-password` | `{token, password}` set a new password |
| PATCH | `/api/auth/preferences` | `{emailNotifications: boolean}` *(auth required)* |
| GET | `/api/notifications` | Your notifications *(auth required)* |
| GET | `/api/notifications/summary` | Unread counts for the navbar *(auth required)* |
| POST | `/api/notifications/read` | Mark all as read *(auth required)* |
| GET | `/api/messages/threads` | Your conversations *(auth required)* |
| GET / POST | `/api/messages/event/:eventId` | Read / send messages about an event *(auth required)* |
| GET | `/api/admin/events`, `/comments`, `/users` | Moderation lists *(admin only)* |
| PATCH | `/api/admin/users/:id/ban` | Suspend or restore an account *(admin only)* |
| POST | `/api/events/:id/comments` | Comment on an event *(auth required)* |

## Email

Emails are sent through [Brevo](https://www.brevo.com)'s HTTP API (free plan: 300 emails a day; normal SMTP is blocked on Render's free tier). Email is optional: without the settings below the site works exactly the same, it just doesn't send emails.

1. Create a free Brevo account and **add and verify a sender** (Senders, Domains & IPs > Senders). Brevo emails you a link to confirm the address.
2. Create an **API key** (SMTP & API > API Keys).
3. Add these environment variables (Render: **Environment**; local: `server/.env`):

```
BREVO_API_KEY=xkeysib-...
MAIL_FROM=your-verified-sender@gmail.com
MAIL_FROM_NAME=EventHub
```

`MAIL_FROM` must be the verified sender. Links inside emails use `SITE_URL`, or the first address in `CLIENT_URL`.

Send yourself a test email:

```bash
npm run test-email --prefix server -- you@gmail.com
```

Password reset: a one-hour link is emailed (only a hash of the token is stored, the link works once, and changing the password logs out older sessions). Reset requests are rate limited and never reveal whether an email has an account.

## Making an admin

Admin rights can only be given from the terminal, never from the website.
Register the account normally first, then run (from the `server` folder or with
`--prefix server`):

```bash
npm run make-admin -- you@example.com
```

It uses `MONGO_URI` from `server/.env`. To make the admin on your **live**
database, set `MONGO_URI` to your Atlas string for that one command
(PowerShell: `$env:MONGO_URI="..."` then run the command).

## How paid tickets work

1. The host sets a ticket price and uploads a payment QR (eSewa, Khalti, bank...).
2. An attendee scans the QR, pays, then uploads a screenshot and sends a request.
3. The host checks the payment in **Dashboard > Pending payments** and accepts or rejects it.
4. Accepting issues the ticket (and takes a seat atomically, so the event can't oversell). Pending requests do not hold a seat.
5. Everyone involved gets a notification, and the attendee and host can chat.

Images are shrunk in the browser and stored in MongoDB, so no extra storage service is needed.

## Running it locally

**Quick start (3 commands)**
```bash
cd EventHub
npm run setup      # installs root, server and client dependencies
npm run dev        # starts the API (port 5000) and the site (port 5173) together
```
Then open **http://localhost:5173**.

**Database:** `server/.env` points to a local MongoDB (`mongodb://127.0.0.1:27017/eventhub`) by default.
If you don't have MongoDB installed, paste your MongoDB Atlas connection string into `MONGO_URI` instead,
or start a local one with Docker:
```bash
docker run -d --name eventhub-mongo -p 27017:27017 mongo:7
```

**Environment files** (already created for you, copy from the `.env.example` files if you need to recreate them)

`server/.env`
```
MONGO_URI=mongodb://127.0.0.1:27017/eventhub
JWT_SECRET=change_me_to_a_long_random_string
PORT=5000
CLIENT_URL=http://localhost:5173
```

`client/.env`
```
VITE_APP_URL=http://localhost:5000/api
```

**Run the two apps separately (optional)**
```bash
# terminal 1
cd server && npm run dev

# terminal 2
cd client && npm run dev
```

## Deployment

- **Backend** is deployed on [Render](https://render.com), connected to a MongoDB Atlas cluster.
- **Frontend** is being deployed on [Vercel](https://vercel.com) — set `VITE_APP_URL` to the Render API URL in the Vercel project's environment variables, and `CLIENT_URL` on Render to the Vercel domain once it's live.

## Author

Built by [Ankit Wosti](https://github.com/Ankit-4234) — [portfolio](https://myportfolio4234.vercel.app) · [LinkedIn](https://www.linkedin.com/in/ankit-wosti-28584a410/)
