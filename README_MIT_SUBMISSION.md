# 10M Anti-Procrastination App - Codebase Submission

This repository contains the complete source code for a mobile productivity application built with React Native (Expo), TypeScript, Supabase, and AI integration.

## Project Overview

**10M Anti-Procrastination App** is a mobile application that helps users overcome procrastination by:
- Generating a single, actionable first step to start any task using AI
- Optionally enforcing focus through Lock-In Mode (blocks distracting apps)
- Verifying task completion through AI-powered proof verification
- Tracking progress and completion statistics

## Technology Stack

- **Frontend**: React Native (Expo) with TypeScript
- **Backend**: Supabase (PostgreSQL database, authentication, storage)
- **AI Integration**: DeepSeek API (for step generation and proof verification)
- **Platforms**: iOS and Android
- **State Management**: React Context API
- **Navigation**: Expo Router (file-based routing)

## Codebase Structure

```
MITMaker_Codebase/
├── app/                    # Application screens and routing
│   ├── (auth)/            # Authentication flow (login, signup)
│   ├── (tabs)/            # Main app screens (home, profile)
│   ├── first-step.tsx     # First step generation and task completion screen
│   └── _layout.tsx        # Root layout with authentication guard
│
├── components/            # Reusable UI components
│   ├── ui/               # UI primitives
│   └── themed-*.tsx      # Theme-aware components
│
├── services/             # Business logic and API integrations
│   ├── auth.ts          # Authentication service (Supabase)
│   ├── database.ts      # Database operations
│   ├── deepseek.ts      # AI API integration (step generation, verification)
│   ├── screentime.ts    # iOS Screen Time API integration
│   └── storage.ts       # File storage operations
│
├── contexts/            # React Context providers
│   └── AuthContext.tsx  # Global authentication state
│
├── hooks/               # Custom React hooks
│   └── use-*.ts        # Reusable hooks for theming, etc.
│
├── lib/                # Library configurations
│   └── supabase.ts     # Supabase client initialization
│
├── supabase/           # Database schema and migrations
│   ├── schema.sql      # Complete database schema with RLS policies
│   └── *.sql          # Migration scripts
│
├── constants/          # App constants (themes, etc.)
├── plugins/            # Expo config plugins
└── scripts/            # Build and utility scripts
```

## Key Features Implementation

### 1. Authentication System
- **Location**: `services/auth.ts`, `contexts/AuthContext.tsx`, `app/(auth)/`
- Email/password authentication via Supabase
- Persistent sessions with secure token management
- Protected routes using authentication context

### 2. AI-Powered First Step Generation
- **Location**: `services/deepseek.ts`, `app/(tabs)/index.tsx`
- Integrates with DeepSeek API to generate actionable first steps
- Custom prompt engineering for minimal, concrete actions
- Time-constrained step generation (5, 10, or 15 minutes)

### 3. Task Completion Verification
- **Location**: `services/deepseek.ts`, `app/first-step.tsx`
- Image upload for proof of completion
- AI-powered verification using vision capabilities
- Status tracking (pending, verified, failed)

### 4. Lock-In Mode (iOS Screen Time Integration)
- **Location**: `services/screentime.ts`, `plugins/with-family-controls.js`
- iOS Family Controls API integration
- Blocks social media and game apps during focus sessions
- Requires native development build

### 5. Database Architecture
- **Location**: `supabase/schema.sql`, `services/database.ts`
- PostgreSQL database with Row-Level Security (RLS)
- Tables: users, tasks, task_completions, lock_sessions, subscriptions
- Automatic user profile creation via database triggers
- Comprehensive RLS policies for data security

### 6. Progress Tracking
- **Location**: `app/(tabs)/profile.tsx`, `services/database.ts`
- Statistics for today, 7 days, and 30 days
- Completion history and verification status tracking

## Configuration Files

- `package.json` - Dependencies and scripts
- `tsconfig.json` - TypeScript configuration
- `app.json` - Expo configuration (app metadata, plugins)
- `eslint.config.js` - Code linting rules
- `.gitignore` - Excludes sensitive files (env files, node_modules, etc.)

## Documentation

- `README.md` - Setup and development instructions
- `Requirements.md` - Complete project requirements and specifications
- `SUPABASE_SETUP.md` - Detailed Supabase setup guide
- `SCREENTIME_SETUP.md` - iOS Screen Time API setup instructions

## Database Schema Highlights

The database schema (`supabase/schema.sql`) demonstrates:
- Proper relational design with foreign keys
- Row-Level Security (RLS) policies for multi-tenant data isolation
- Database triggers for automatic user profile creation
- Indexes for query optimization
- Timestamp management with automatic `updated_at` updates

## Security Features

- Row-Level Security (RLS) on all database tables
- Secure API key management (environment variables)
- Token-based authentication
- User data isolation through RLS policies
- Input validation and content filtering

## Notable Implementation Details

1. **Type Safety**: Full TypeScript implementation with strict type checking
2. **Error Handling**: Comprehensive error handling with user-friendly messages
3. **Responsive Design**: Theme-aware components supporting light/dark modes
4. **Native Integration**: Custom Expo config plugins for iOS Screen Time API
5. **File-based Routing**: Modern Expo Router implementation
6. **State Management**: Context API for global state (authentication)

## Development Setup

1. Install dependencies: `npm install`
2. Set up environment variables (see `README.md`)
3. Set up Supabase database (see `SUPABASE_SETUP.md`)
4. Start development server: `npx expo start`

## What This Codebase Demonstrates

This codebase showcases:
- **Full-stack mobile development** (React Native, TypeScript, PostgreSQL)
- **AI integration** (DeepSeek API for generation and verification)
- **Database design** (relational schema, RLS, triggers)
- **Native platform integration** (iOS Screen Time API)
- **Authentication and authorization** (Supabase Auth with RLS)
- **Production-ready architecture** (error handling, type safety, security)

---

**Note**: This codebase excludes sensitive configuration files (`.env` files with API keys) and generated/build artifacts as per standard security practices.


