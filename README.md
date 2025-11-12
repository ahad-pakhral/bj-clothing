
# BJ CLOTHING - Premium Fashion & Apparel E-commerce

This is a full-stack e-commerce application built with Next.js, React, and Tailwind CSS. BJ CLOTHING is your premier destination for stylish clothing and premium fashion, featuring a complete customer-facing storefront and a comprehensive admin panel for store management.

---

## Core E-commerce Features

- **Product Catalog**: Users can browse all clothing items on a dedicated Shop page.
- **Dynamic Product Pages**: Each product has its own detailed page displaying images, price, description, materials, sizing information, and options.
- **Product Variants**: Clothing items can have multiple variants based on color and size specifications, each with its own stock level.
- **Shopping Cart**: A fully functional cart allows users to add, remove, update quantities, and clear items.
- **Wishlist**: Users can add and remove their favorite clothing items to a persistent wishlist.
- **Checkout**: A complete checkout flow supports both logged-in users and guest users.
- **Order Confirmation**: A dedicated page summarizes order details after a successful checkout.

---

## User & Authentication

- **User Accounts**: Standard email/password signup and login system.
- **User Profile Page**: Displays the authenticated user's name, email, and role, with the ability to edit their display name.
- **Admin Role System**: A simple role-based access control system where users with `role: "admin"` in their user document gain access to the admin panel.

---

## Admin Panel & Store Management

A comprehensive admin panel with a modern sidebar dashboard, accessible at `/admin`.

- **Product Management**: Full CRUD (Create, Read, Update, Delete) for clothing products, including management of variants, pricing, size information, and images.
- **Taxonomy Management**: Full CRUD for **Categories** (e.g., T-Shirts, Dresses, Pants), **Collections** (e.g., Summer Collection, Premium Fashion), and **Drops** (e.g., Spring Collection 2024).
- **Order Management**: View all orders, inspect individual order details, and update the order status.
- **User Management**: View all users and manage their roles (promote to admin or demote to user).
- **Content Management**: Full CRUD for **FAQs**, including the ability to reorder them for display.
- **Coupon System**: Comprehensive discount management with flexible conditions, limits, and discount types (percentage, fixed amount, free delivery).
- **Site & Homepage Configuration**:
    - **Homepage Layout**: Control which sections (Featured Collection, Latest Drop, etc.) appear on the homepage.
    - **Site-wide Banner**: Set the text and visibility of the announcement banner.
    - **Contact Information**: Manage the email, phone, and address for the Contact Us page.
    - **Footer Links**: Control which links appear in the footer.
    - **Order Notifications**: Manage a list of admin emails that receive new order notifications.
    - **Theme Management**: Switch between modern fashion-themed designs.

---

## Automated Email Notifications

- **Customer Order Confirmation**: Automatically sends a detailed order confirmation email to the customer upon successful checkout.
- **Admin New Order Notification**: Automatically sends a notification to all configured admin emails when a new order is placed.
- **Order Status Updates**: Customers receive emails for status changes (processing, shipped, delivered, cancelled).
- **Integration**: Email system uses Nodemailer with Gmail SMTP service.

### Setting Up Email Notifications

The email system uses **Nodemailer** with the **Gmail SMTP service**. To enable it, you must create a `.env` file in the root of the project and provide your Gmail credentials.

1. **Copy the example file**:
   ```bash
   cp .env.example .env
   ```

2. **Enable 2-Step Verification** for your Google Account. This is required to generate an App Password.

3. **Generate an App Password**:
   - Go to your Google Account security settings: [https://myaccount.google.com/security](https://myaccount.google.com/security)
   - Under "Signing in to Google," click on "App passwords".
   - Select "Mail" for the app and "Other (Custom name)" for the device. Give it a name like "BJ Clothing App".
   - Google will generate a 16-character password. **Copy this password immediately.**

4. **Edit your `.env` file**:
   - Set `MAIL_USER` to your full Gmail address (e.g., `your_email@gmail.com`).
   - Set `MAIL_PASS` to the 16-character App Password you just generated (without spaces).

---

## Content & Pages

- **Dynamic Content Pages**: The app includes dynamic pages that display clothing items associated with a specific Category, Collection, or Drop.
- **Static & Dynamic Info Pages**:
    - **Contact Us**: A page that dynamically displays contact info from the Admin Panel.
    - **FAQs**: A page that dynamically displays all FAQs from the Admin Panel in an accordion.
    - **About**: Information about BJ CLOTHING and our mission.

---

## Themes & Design

Modern fashion-themed designs available for a contemporary shopping experience.

---

## General UI/UX

- **Responsive Design**: The application is designed to be usable across desktop and mobile devices.
- **Advanced Filtering**: The Shop page features a sidebar with multi-select filtering for categories, collections, price range, colors, sizes, materials, and more.
- **Search**: Users can search for clothing items by name from the main header.
- **User Feedback**: Toast notifications provide immediate feedback for actions like adding items to the cart, logging in, or encountering errors.
- **Loading & Error States**: The app uses skeleton loaders and clear error messages to create a smoother user experience.
- **Instant Loading UI**: Provides immediate visual feedback when navigating between pages, eliminating perceived lag.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + shadcn/ui
- **Data Storage**: JSON files (local storage)
- **Email**: Nodemailer
- **Image Processing**: react-easy-crop
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod validation

---

## Getting Started

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables (see Email Notifications section above)

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

---

## Data Management

- All product, order, user, and configuration data is stored in JSON files in `src/data/`
- Media files are stored in `public/media/` and can be exported/imported via the admin panel
- Changes to data files require a restart of the development server

---

## License

Private - All rights reserved