# Course Platform

A full-stack platform where users can enroll in video courses and learn at their own
pace, and admins can manage all course content.

Built as an internship project with the MERN stack.

## Project Highlights

- Full-stack MERN application with separate frontend and backend.
- Secure authentication with email verification.
- Role-based access for users and administrators.
- Complete course enrollment and learning workflow.
- Secure payment confirmation with a test payment gateway.
- Admin dashboard for managing courses, modules, lessons and users.
- Responsive interface for a smooth learning experience.

## Features

**Authentication**
- User registration and login with JWT
- Email verification with a 6-digit OTP sent to the user's inbox
- Forgot password with a 6-digit OTP sent by email
- OTP codes expire after 10 minutes, allow 5 wrong attempts, and can be resent after 60 seconds

**User dashboard**
- View all available courses
- Search, filter by category and price, and sort
- Course details page with title, description, price, modules and lessons

**Enrollment flow**
1. Select a course
2. Click "Enroll Now"
3. Complete the payment
4. On success the course is added to "My Learning"

**Learning system**
- Access enrolled courses only
- Modules and lessons structure
- Video playback (YouTube links or direct video files)
- Mark lessons as completed
- Progress tracking in percent

**Admin panel**
- Add, edit and delete courses
- Add, edit and delete modules and lessons
- View all users and all enrollments

**Notifications**
- Email on registration (with the verification code)
- Email on successful enrollment

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React (Vite), React Router, Axios |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| Email | Nodemailer (SMTP, for example Gmail) |
| Payments | Test payment gateway, with Razorpay support in the code |

## Payment note

The task asked for Razorpay in test mode. Razorpay does not onboard businesses in
Pakistan, so this project includes a built-in **test payment gateway**
(`PAYMENT_MODE=mock`). No real money is charged.

It follows the same steps as a real gateway:
1. The server creates an order (the price always comes from the database, never from the browser).
2. The user pays in a payment window.
3. The server confirms the payment and marks it as paid.
4. Only then the enrollment is created and the confirmation email is sent.

The real Razorpay flow, including signature verification, is also in the code. To use it,
set `PAYMENT_MODE=razorpay` and add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to
`server/.env`.

## Email note

Emails are sent through SMTP. For Gmail, turn on 2-Step Verification, create an
App Password and use it as `SMTP_PASS`. For a company site, use an email service on the
company domain; only the SMTP values in `.env` change.

For local development without real emails, set `EMAIL_MODE=console` and the emails are
printed in the server terminal instead.

## Getting started

### Requirements
- Node.js (LTS version)
- A MongoDB Atlas database (free tier is enough)
- A Gmail account with an App Password (or any SMTP service)

### 1. Backend

```
cd server
npm install
```

Create `server/.env` by copying `server/.env.example`, then fill in the values:

| Variable | Description |
|---|---|
| `PORT` | Server port, for example 5000 |
| `MONGO_URI` | MongoDB Atlas connection string (include the database name) |
| `JWT_SECRET` | A long random text used to sign login tokens |
| `CLIENT_URL` | Frontend address, for example http://localhost:5173 |
| `PAYMENT_MODE` | `mock` (test gateway) or `razorpay` |
| `EMAIL_MODE` | Set to `console` to print emails instead of sending them |
| `SMTP_HOST` | For Gmail: smtp.gmail.com |
| `SMTP_PORT` | For Gmail: 465 |
| `SMTP_USER` | Your email address |
| `SMTP_PASS` | Your App Password |
| `EMAIL_FROM` | Sender name and address |
| `RAZORPAY_KEY_ID` | Only for `PAYMENT_MODE=razorpay` |
| `RAZORPAY_KEY_SECRET` | Only for `PAYMENT_MODE=razorpay` |

Add the sample courses and the admin account, then start the server:

```
npm run seed
npm run dev
```

The API runs on http://localhost:5000

Warning: `npm run seed` deletes all courses and enrollments before adding the sample
data. Use it only on a new or development database.

### 2. Frontend

```
cd client
npm install
```

Create `client/.env` by copying `client/.env.example`:

```
VITE_API_URL=http://localhost:5000/api
```

Start the app:

```
npm run dev
```

The app runs on http://localhost:5173

Both the server and the client must be running at the same time.

## Admin account

`npm run seed` creates an admin with the email `admin@example.com`.
Change the password in `server/seed.js` before running the seed, and never keep the
default password on a public website.

Admins see an "Admin" link in the navigation bar. Normal users cannot open admin pages,
and the server also blocks admin requests from non-admin users.

## Folder structure

```
course-platform
├── server
│   ├── config/         database connection
│   ├── models/         User, Course, Enrollment, Payment
│   ├── controllers/    auth, course, admin, payment, enrollment
│   ├── routes/         API routes
│   ├── middleware/     login and admin checks
│   ├── utils/          email sending
│   ├── seed.js         sample data
│   └── server.js
└── client
    └── src
        ├── pages/        Courses, CourseDetails, MyLearning, LearnPage, Admin, ...
        ├── components/   Navbar, CourseCard, PaymentModal, ProtectedRoute, ...
        ├── context/      AuthContext (login state)
        ├── api.js        Axios setup (sends the token with every request)
        └── utils.js
```

## API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/verify-email`, `POST /api/auth/resend-verification`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` |
| Courses | `GET /api/courses` (search, category, minPrice, maxPrice, sort), `GET /api/courses/categories`, `GET /api/courses/:id` |
| Payments | `POST /api/payments/create-order`, `POST /api/payments/confirm-mock`, `POST /api/payments/verify` (Razorpay) |
| Enrollments | `GET /api/enrollments/my`, `GET /api/enrollments/:courseId`, `POST /api/enrollments/:courseId/lessons/:lessonId/toggle` |
| Admin | `/api/admin/courses` (create, edit, delete), modules and lessons under each course, `GET /api/admin/users`, `GET /api/admin/enrollments` |

## Security

- Passwords are encrypted with bcrypt.
- Login uses JWT tokens that expire after 7 days.
- OTP codes are stored only as hashes, expire after 10 minutes, and are limited to 5 attempts.
- The forgot password response is the same whether the email exists or not.
- Video links are sent only to users who are enrolled in the course.
- Course prices are read from the database on the server, never trusted from the browser.
- Admin routes are protected on the server, not only in the interface.
- Secrets live in `.env` files, which are not uploaded to GitHub.

## Credits

The sample course videos are from the freeCodeCamp.org YouTube channel and their
instructors. They are linked (embedded) from YouTube, not copied. Admins can replace any
lesson video with their own link from the Admin panel.

## Author

Muqaddas Mazhar, BSCS student at the Islamia University of Bahawalpur (IUB).

- GitHub: https://github.com/muqaddasmazhar200-sketch
- LinkedIn: https://www.linkedin.com/in/muqaddas-mazhar-6859b3377/