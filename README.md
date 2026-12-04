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
- **Host tools** — edit or delete your event and see the guest list
- **Host events** — create, edit, and delete events you organize
- **Comment on events** — attendees can leave comments on an event's page
- **Two dashboards** — "Hosting" for events you organize, "Attending" for events you've joined
- **Guided event form** — labelled fields with hints, date and time pickers, character counter and live cover-image preview
- **Authentication** — register/login with hashed passwords and JWT-based sessions; only an event's organizer can edit or delete it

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
| GET | `/api/events/:id/guests` | Guest list *(host only)* |
| POST | `/api/events/:id/comments` | Comment on an event *(auth required)* |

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
