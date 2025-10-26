# ChatConnect - Modern Messaging & Calling Application

## Overview

ChatConnect is a real-time messaging and voice calling application built with a modern full-stack architecture. The application enables users to communicate through instant messaging with WebSocket-powered real-time updates, manage contacts, and make voice calls using WebRTC technology. It features a WhatsApp/Signal-inspired interface emphasizing clarity, speed, and familiar messaging patterns.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- **React 18** with TypeScript for type-safe component development
- **Vite** as the build tool and development server for fast HMR and optimized builds
- **Wouter** for lightweight client-side routing
- **TanStack Query (React Query)** for server state management, caching, and data fetching

**UI Component System**
- **Radix UI** primitives for accessible, unstyled component foundations
- **shadcn/ui** component library with the "new-york" style variant
- **Tailwind CSS** for utility-first styling with custom design tokens
- **CVA (Class Variance Authority)** for component variant management
- Design system follows the `design_guidelines.md` with Inter/System UI fonts and specific spacing primitives

**State Management**
- Authentication state managed through React Context (`AuthProvider`)
- WebSocket connection state via dedicated context provider (`WebSocketProvider`)
- Server state cached and synchronized via TanStack Query
- Local storage for authentication persistence (JWT tokens and user data)

**Real-Time Communication**
- WebSocket connection for instant message delivery and online status updates
- Event-driven message handling with type-based routing
- Automatic reconnection and authentication on WebSocket connect
- WebRTC peer connections for voice calling functionality

### Backend Architecture

**Server Framework**
- **Express.js** running on Node.js with TypeScript
- HTTP server wrapped with WebSocket server using the `ws` library
- Custom middleware for request logging and JSON body parsing
- Development-only Vite middleware for HMR integration

**Authentication & Security**
- **JWT (JSON Web Tokens)** for stateless authentication
- **bcrypt** for password hashing with configurable salt rounds
- Bearer token authentication middleware for protected routes
- Session secret from environment variables

**API Structure**
- RESTful endpoints for user registration, login, contacts, and messages
- WebSocket `/ws` endpoint for real-time bidirectional communication
- Token-based authentication required for all protected endpoints
- Structured error handling with consistent JSON responses

**WebSocket Message Protocol**
- Type-based message routing (`auth`, `message`, `online_status`, `call_offer`, `call_answer`, `ice_candidate`, `call_end`)
- User-to-WebSocket connection mapping for targeted message delivery
- Automatic online status broadcasting on connect/disconnect
- Real-time message delivery between authenticated users

### Data Storage

**Database System**
- **Neon Serverless PostgreSQL** as the primary database
- **Drizzle ORM** for type-safe database queries and migrations
- Connection pooling via `@neondatabase/serverless` with WebSocket support (using `ws` adapter)
- Database URL from environment variable with validation

**Schema Design**

*Users Table*
- UUID primary keys with automatic generation
- Email and phone uniqueness constraints
- Bcrypt-hashed passwords
- User profile information (name)

*Contacts Table*
- Represents bidirectional user relationships
- Foreign keys to users table with cascade deletion
- Tracks when contacts were added

*Messages Table*
- Sender and receiver foreign keys to users
- Message text content
- Timestamp tracking
- Read/unread status flags

*Online Status Table*
- User-keyed table for presence tracking
- Boolean online flag
- Last seen timestamp

**Data Access Layer**
- Storage interface (`IStorage`) defining all database operations
- `DatabaseStorage` implementation using Drizzle ORM
- Type-safe queries with Drizzle's query builder
- Relations defined for join operations (contacts with user details, messages with user info)

### External Dependencies

**Third-Party Services**
- **Neon Database**: Serverless PostgreSQL hosting (requires `DATABASE_URL` environment variable)
- **Google STUN Servers**: WebRTC ICE server configuration for NAT traversal (`stun.l.google.com:19302`, `stun1.l.google.com:19302`)

**Key NPM Packages**
- `@neondatabase/serverless`: Database client with WebSocket support
- `drizzle-orm` & `drizzle-kit`: ORM and migration tooling
- `ws`: WebSocket server implementation
- `bcrypt`: Password hashing
- `jsonwebtoken`: JWT authentication
- `@tanstack/react-query`: Client-side data fetching and caching
- `@radix-ui/*`: Accessible UI component primitives
- `tailwindcss`: Utility-first CSS framework
- `react-hook-form` with `@hookform/resolvers`: Form validation
- `zod`: Runtime type validation and schema definition

**Development Tools**
- **TypeScript**: Type safety across frontend and backend
- **tsx**: TypeScript execution for development server
- **esbuild**: Production backend bundling
- **Replit plugins**: Development banners, error overlays, and cartographer integration

**Build & Deployment**
- Vite builds frontend to `dist/public`
- esbuild bundles backend to `dist/index.js`
- Production server serves static frontend files alongside API routes
- Environment-based configuration for development vs production