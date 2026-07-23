# WhatsApp Marketing Platform

A professional WhatsApp Marketing SaaS platform built with Next.js 16, TypeScript, and Tailwind CSS v4.

## Features

- **Multi-Tenant SaaS**: Role-based dashboards for Super Admin, Agency Admin, and Tenant users
- **Campaign Management**: Create, schedule, and track WhatsApp template campaigns
- **Real-Time Chat Inbox**: WhatsApp Web-style inbox with live WebSocket push
- **AI Chatbot Management**: Configure per-tenant knowledge base via the WA Chatbot API
- **Media Library**: Upload and manage WhatsApp media assets
- **Template Management**: Browse, create, and sync Meta WhatsApp templates

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## 📁 Project Structure

```
src/
├── app/                          # Next.js App Router (routes only)
│   ├── dashboard/                # Dashboard routes
│   │   ├── (admin)/              # SuperAdmin portal
│   │   │   ├── agencies/
│   │   │   ├── audit-logs/
│   │   │   ├── clients/
│   │   │   └── users/
│   │   ├── (agency)/             # AgencyAdmin portal
│   │   │   └── my-clients/
│   │   ├── (tenant)/             # Tenant/Client portal
│   │   │   ├── campaigns/
│   │   │   ├── ...
│   │   │   └── templates/
│   │   ├── analytics/            # Shared
│   │   ├── settings/             # Shared
│   │   └── layout.tsx            # Modular layout
│   ├── login/                    # Authentication
│   ├── globals.css               # Global styles
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Landing page
│
├── components/                   # React components
│   ├── common/                   # Shared/reusable components
│   │   ├── ...
│   │   └── index.ts
│   ├── dashboard/                # Dashboard-specific components
│   │   ├── Header.tsx            # Extracted Header
│   │   ├── Sidebar.tsx           # Extracted Sidebar
│   │   ├── AgenciesTable.tsx
│   │   └── index.ts
│   ├── forms/                    # Form components
│   ├── landing/                  # Landing page components
│   │   ├── ...
│   │   └── index.ts
│   ├── layout/                   # Layout structure
│   │   ├── Footer.tsx
│   │   ├── LandingNavbar.tsx
│   │   └── index.ts
│   └── modals/                   # Modal dialogs
│       ├── ...
│       └── index.ts
│
├── constants/                    # Application constants
│   ├── routes.ts                 # Route definitions
│   ├── config.ts                 # App configuration
│   └── index.ts
│
├── context/                      # React Context providers
│   └── auth.tsx                  # Authentication context
│
├── hooks/                        # Custom React hooks
│   └── index.ts
│
├── lib/                          # Core utilities
│   ├── api/                      # API client configuration
│   │   ├── client.ts             # Axios instance
│   │   └── index.ts
│   └── utils/                    # Helper functions
│       └── index.ts
│
├── services/                     # Business logic services
│   ├── agencies.ts
│   ├── campaigns.ts
│   ├── chatbot.ts
│   ├── clients.ts
│   ├── contacts.ts
│   ├── dashboard.ts
│   ├── inbox.ts               # Chat Inbox (/inbox/ endpoints + WS base URL)
│   ├── media.ts
│   ├── messages.ts
│   ├── notifications.ts
│   ├── settings.ts
│   ├── templates.ts
│   ├── users.ts
│   ├── wa-chatbot.ts
│   └── index.ts
│
├── modules/                      # Self-contained feature modules
│   └── inbox/                    # Real-time Chat Inbox module
│       ├── components/
│       │   ├── ChatWindow.tsx    # Message thread & send box
│       │   ├── ConversationItem.tsx
│       │   ├── ConversationList.tsx
│       │   ├── MessageBubble.tsx
│       │   └── MessageInput.tsx
│       ├── hooks/
│       │   ├── useInbox.ts       # Conversation & message state
│       │   └── useWebSocket.ts   # Native WS with reconnection
│       ├── types.ts              # InboxConversation, InboxMessage etc.
│       └── index.ts              # Barrel export
│
├── styles/                       # Additional styles
│
└── types/                        # TypeScript type definitions
    ├── agency.ts
    ├── auth.ts
    ├── campaign.ts
    ├── common.ts
    ├── contact.ts
    ├── tenant.ts
    ├── user.ts
    └── index.ts                  # Split by domain for maintainability
```

## 🏗️ Architecture

### Component Organization

- **`components/common/`** - Shared, reusable UI components
- **`components/layout/`** - Page structure (navbars, footers)
- **`components/landing/`** - Marketing page sections
- **`components/dashboard/`** - Dashboard-specific components
- **`components/modals/`** - Modal dialogs and popups

### Service Layer

All business logic is in `src/services/`. Each service handles API calls and data transformation for its domain.

### Import Conventions

Use barrel exports for cleaner imports:

```typescript
// ✅ Good - Using barrel exports
import { Hero, Features, Pricing } from '@/components/landing';
import { ConfirmDialog, Tooltip } from '@/components/common';
import { campaignsService, contactsService } from '@/services';
import { ROUTES, APP_CONFIG } from '@/constants';

// ❌ Avoid - Long import paths
import Hero from '@/components/landing/Hero';
import Features from '@/components/landing/Features';
```

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **State**: React Context
- **API**: Axios with interceptors
- **Real-Time**: Native WebSocket (`useWebSocket` hook)
- **Backend**: Django REST Framework + Django Channels

## 🌱 Environment Variables

Create a `.env.local` file at the project root:

```bash
# Backend REST API base URL (must end with /api)
NEXT_PUBLIC_API_URL=http://localhost:8000/api

# Inbox REST base URL (defaults to NEXT_PUBLIC_API_URL origin + /inbox)
# Set only if the inbox is on a different host
NEXT_PUBLIC_INBOX_API_URL=http://localhost:8000

# WebSocket base URL for the real-time inbox
# e.g. ws://localhost:8001 in dev when running daphne separately
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

> **Note:** `NEXT_PUBLIC_WS_URL` must point to an ASGI server (daphne/uvicorn) that supports WebSockets. The Django gunicorn server does **not** handle WebSocket connections.

## 📚 Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript](https://www.typescriptlang.org/docs/)

## 🚀 Deployment

Deploy using [Vercel](https://vercel.com) for optimal Next.js performance.

```bash
npm run build
```
