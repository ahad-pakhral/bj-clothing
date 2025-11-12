# Changelog

This file tracks the major features and changes implemented in the StoneMall.pk application.

## Major Conversion: Shoe Store to Jewelry Store (January 2025)

- **Complete Rebrand**: Converted from BRUGSTORE (shoe store) to StoneMall.pk (premium jewelry & gemstones)
- **New Product Catalog**: Updated all products to feature jewelry including rings, necklaces, bracelets, and earrings
- **Jewelry-Specific Categories**: Categories now include Precious Stones, Silver Jewelry, Rings, Bracelets, Necklaces, and Earrings
- **Luxury Collections**: Created collections like Premium Gemstones, Wedding Essentials, and Heirloom Collection
- **New Themes**: Three jewelry-themed designs - Royal Luxury (blue & gold), Elegant Gold, and Classic Platinum
- **Updated Copy**: All product descriptions, FAQs, and site content now reflect jewelry business
- **Gemstone Focus**: Emphasized authentic Pakistani gemstones and heritage craftsmanship

## Admin Panel UI Overhaul: Sidebar Dashboard

- **Refactored Admin UI**: Replaced the card-based navigation with a persistent, collapsible sidebar layout, similar to a WordPress dashboard.
- **Improved Navigation**: All admin sections (Products, Orders, Categories, etc.) are now accessible via the sidebar menu for a more intuitive and efficient workflow.
- **Consistent Theming**: The new sidebar is styled to match the application's overall theme.

## UI/UX Improvement: Instant Route Change Indicators

- **Implemented Global Loading UI**: Added a root `loading.tsx` file to leverage Next.js's built-in instant loading state.
- **Improved User Experience**: Users now see an immediate, full-page loading animation as soon as they click a link to navigate to a new page, eliminating the brief period of inactivity and providing instant feedback that the application is responding.

## Bug Fix: Product Detail Page Crash

- **Resolved Runtime Error**: Fixed a crash on the product detail page (`/products/[id]`) caused by a missing import for the `Label` component.
- **Import Added**: The `Label` component from `@/components/ui/label` is now correctly imported, allowing product options to render properly.

## UI/UX Improvement: Loading Indicators

- **Enhanced Loading Skeletons**: Implemented more comprehensive and representative loading skeletons across the application to improve user experience during data fetching.
- **Homepage**: The homepage now displays skeletons for the hero section content and all potential featured sections (Collection, Drop, Categories) on initial load, preventing layout shifts and providing a better preview of the page structure.
- **Header**: Replaced the loader icon in the header with skeletons for the authentication buttons, ensuring a stable layout while user status is being determined.

## Feature Update: User Profile Editing

- **Editable Display Name**: Users can now edit their display name from their profile page.
- **Edit Profile Dialog**: Implemented a new dialog component for submitting profile changes.
- **Backend Integration**: Changes are persisted to the user's data document.
- **UI Feedback**: The profile page UI updates immediately upon successful name change.

## Core E-commerce Features

- **Product Catalog**: Users can browse all jewelry on a dedicated Shop page.
- **Dynamic Product Pages**: Each product has its own detailed page displaying images, price, description, materials, gemstone information, and options.
- **Product Variants**: Jewelry can have multiple variants based on gemstone color and size specifications, each with its own stock level.
- **Shopping Cart**: Fully functional cart to add, remove, update quantities, and clear items.
- **Wishlist**: Users can add and remove favorite jewelry to a persistent wishlist.
- **Guest & User Checkout**: A complete checkout flow that supports both logged-in users and guest users.
- **Order Confirmation**: A dedicated page summarizing order details after a successful checkout.

## User & Authentication

- **User Accounts**: Standard email/password signup and login system.
- **User Profile Page**: Displays the authenticated user's name, email, and role.
- **Admin Role System**: A simple role-based access control system where users with `role: "admin"` gain access to the admin panel.

## Admin Panel & Store Management

A comprehensive admin panel for full store management, accessible at `/admin`.

- **Dashboard**: A central hub providing navigation to all management sections.
- **Product Management**: Full CRUD (Create, Read, Update, Delete) for jewelry products, including management of variants, pricing, gemstone information, images, and associations with categories, collections, and drops.
- **Taxonomy Management**: Full CRUD for:
    -   **Categories** (Rings, Necklaces, Bracelets, etc.)
    -   **Collections** (Premium Gemstones, Wedding Essentials, etc.)
    -   **Drops** (Wedding Collection, Festive Collection, etc.)
- **Order Management**:
    -   View a paginated list of all incoming orders.
    -   Inspect individual order details (customer info, items, shipping address).
    -   Update order status (e.g., Pending, Processing, Shipped).
- **Content Management**:
    -   **FAQs**: Full CRUD for Frequently Asked Questions, including the ability to reorder them for display on the public FAQs page.
- **Coupon System**: Comprehensive discount management with percentage, fixed amount, and free delivery options.
- **Site & Homepage Configuration**:
    -   **Homepage Layout**: Control which sections (Featured Collection, Latest Drop, Featured Categories) appear on the homepage and select which specific items to feature.
    -   **Site-wide Banner**: Set the text and visibility of the announcement banner at the top of the site.
    -   **Contact Information**: Manage the email, phone, and address displayed on the Contact Us page.
    -   **Footer Links**: Control which links appear in the site footer.
    -   **Order Notifications**: Manage a list of admin email addresses that receive new order notifications.
    -   **Theme Management**: Switch between luxury jewelry-themed designs.

## Automated Email Notifications

- **Customer Order Confirmation**: Automatically sends a detailed order confirmation email to the customer upon successful checkout.
- **Admin New Order Notification**: Automatically sends a notification to all configured admin email addresses when a new order is placed.
- **Order Status Updates**: Customers receive emails for processing, shipped, delivered, and cancelled statuses.
- **Integration**: Email system uses Nodemailer with Gmail SMTP.

## Content & Pages

- **Dynamic Content Pages**: The app includes dynamic pages that display jewelry associated with a specific:
    -   Category (`/categories/[id]`)
    -   Collection (`/collections/[id]`)
    -   Drop (`/drops/[id]`)
- **Static & Dynamic Info Pages**:
    -   **Contact Us**: A page that dynamically displays contact info from the Admin Panel.
    -   **FAQs**: A page that dynamically displays all FAQs from the Admin Panel in an accordion.
    -   **About**: Information about StoneMall.pk heritage and craftsmanship.

## General UI/UX

- **Responsive Design**: The application is designed to be usable across desktop and mobile devices.
- **Advanced Filtering**: The Shop page features a sidebar with multi-select filtering for categories, collections, drops, price range, gemstone types, metals, and sizes.
- **Search**: Users can search for jewelry by name from the main header.
- **User Feedback**: Toast notifications provide immediate feedback for actions like adding items to the cart, logging in, or encountering errors.
- **Loading & Error States**: The app uses skeleton loaders and clear error messages to create a smoother user experience during data fetching and on failure.
