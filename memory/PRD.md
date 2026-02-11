# DriveX - Vehicle Rental Marketplace PRD

## Problem Statement
Build an Indian vehicle rental marketplace (DriveX) similar to Zoomcar/Revv with Airbnb-style user-hosted model. Vehicle owners list cars & bikes, users book vehicles for self-drive or with driver.

## Architecture
- **Frontend**: React.js + Tailwind CSS + Shadcn UI + React Router
- **Backend**: FastAPI (Python) + MongoDB (Motor async driver)
- **Auth**: JWT-based with role-based access control
- **Payments**: Mock/structured APIs ready for future integration
- **Theme**: Dark theme (Midnight Highway) with Electric Violet (#7c3aed) primary + Safety Orange (#f97316) accent

## User Personas
1. **Renter (User)**: Young professionals/students (21-45) needing temporary vehicle access
2. **Vehicle Owner**: Individuals or fleet operators wanting passive income from vehicles
3. **Admin**: Platform moderators managing KYC, vehicle approvals, disputes

## Core Requirements
- JWT Authentication with role-based access (user, owner, admin)
- Vehicle CRUD with search/filter (type, city, price, fuel, transmission)
- Booking system with availability, cancellation policies, deposit handling
- KYC verification flow (Aadhaar, DL, Student ID - hashed storage)
- Owner dashboard (vehicles, bookings, earnings)
- Admin dashboard (stats, user management, KYC review, vehicle approval)
- Mock payment system (structured for future Stripe/Razorpay integration)

## What's Been Implemented (Feb 11, 2026)
### Backend (FastAPI)
- Full REST API with 25+ endpoints
- JWT auth with role-based middleware
- MongoDB schemas with indexing (users, vehicles, bookings, kyc_documents, payments, wallets)
- Vehicle search with multi-field filtering + pagination
- Booking engine with cancellation policy (48h free, 24-48h 50%, <24h 0%)
- KYC submission with SHA-256 document hashing
- Mock payment processing
- Seed data endpoint with 5 users, 8 vehicles, 2 bookings

### Frontend (React)
- 9 pages: Home, Search, VehicleDetail, BookingCheckout, Login, Signup, UserDashboard, OwnerDashboard, AdminDashboard
- Premium dark theme with glassmorphism effects
- Outfit + DM Sans typography
- Shadcn UI components (Calendar, Tabs, Select, Dialog, Badge, Table, etc.)
- Auth context with JWT token management
- Responsive design with mobile navigation
- Data-testid on all interactive elements

### Demo Credentials
- Admin: admin@drivex.com / admin123
- User: rahul@test.com / test123
- Owner: vikram@test.com / test123
- Student: priya@test.com / test123

## Test Results
- Backend: 96% pass rate
- Frontend: 85% pass rate

## Prioritized Backlog
### P0 (Critical)
- All core features implemented ✅

### P1 (High)
- Image upload to cloud storage (S3/GCS)
- Real payment gateway integration (Stripe/Razorpay)
- Email/SMS notifications for bookings
- Real OTP verification (Twilio/MSG91)

### P2 (Medium)
- Vehicle reviews & ratings system
- Dispute management
- Subscription plans for fleet owners
- Advanced analytics with charts (recharts)
- Real-time chat between user and owner

### P3 (Low)
- Google Maps integration for pickup locations
- Push notifications
- Multi-language support (Hindi, Kannada, etc.)
- EV charging station locator
- Commercial vehicle category

## Next Tasks
1. Add image upload functionality (cloud storage)
2. Integrate real payment gateway
3. Add vehicle review/rating system
4. Implement email notifications
5. Add subscription plans for fleet owners
