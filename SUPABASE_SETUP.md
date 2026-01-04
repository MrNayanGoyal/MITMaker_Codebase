# Supabase Setup Guide

This guide will help you set up Supabase for the anti-procrastination app.

## Step 1: Create Supabase Account and Project

1. Go to [https://supabase.com/](https://supabase.com/)
2. Sign up for a free account
3. Click "New Project"
4. Fill in your project details:
   - Name: `10m-antiprocrastination-app` (or your preferred name)
   - Database Password: Choose a strong password (save it!)
   - Region: Choose the closest region to you
5. Wait for the project to be created (takes 1-2 minutes)

## Step 2: Get Your API Credentials

1. In your Supabase project dashboard, go to **Settings** (gear icon) → **API**
2. You'll find:
   - **Project URL**: Copy this value
   - **anon public** key: Copy this value (under "Project API keys")
3. Add these to your `.env` file:
   ```
   EXPO_PUBLIC_SUPABASE_URL=your_project_url_here
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
   ```

## Step 3: Set Up Database Schema

1. In your Supabase dashboard, go to **SQL Editor** (left sidebar)
2. Click **New Query**
3. Open the file `supabase/schema.sql` from this project
4. Copy the entire contents
5. Paste it into the SQL Editor
6. Click **Run** (or press Ctrl/Cmd + Enter)
7. You should see "Success. No rows returned" - this means the schema was created successfully!

**Important:** If you already ran the schema and are getting RLS policy errors, run the migration fix:
1. Open `supabase/migration_fix_subscriptions_insert.sql`
2. Copy and paste it into SQL Editor
3. Run it to add the missing INSERT policy for subscriptions

## Step 4: Verify Tables Were Created

1. Go to **Table Editor** in the left sidebar
2. You should see the following tables:
   - `users` - User profiles
   - `tasks` - User tasks
   - `task_completions` - Completed tasks tracking
   - `lock_sessions` - Lock-in mode sessions
   - `subscriptions` - User subscription status

## Step 5: Disable Email Confirmation (Important!)

To allow users to sign up and log in immediately without email verification:

1. Go to **Authentication** → **Providers** in the left sidebar
2. Click on the **Email** provider (or find it in the list)
3. Look for **"Confirm Email"** option/toggle
4. **Turn OFF** the "Confirm Email" toggle
5. Click **Save** to apply changes
6. This allows users to sign up and log in immediately without verifying their email

**Alternative location:** If you don't see it under Providers, try:
- **Authentication** → **Settings** → Look for email-related toggles
- Or check **Authentication** → **Email Templates** → "Confirm signup" template

**Note:** For production apps, you may want to keep email confirmation enabled for security. For development and testing, disabling it makes the flow smoother.

## Step 6: Verify Row Level Security (RLS)

1. Go to **Authentication** → **Policies** in the left sidebar
2. You should see policies for each table ensuring users can only access their own data

## Database Schema Overview

### Tables

#### `users`
- Extends Supabase's built-in `auth.users` table
- Stores additional user profile information
- Automatically created when a user signs up (via trigger)

#### `tasks`
- Stores user tasks with descriptions and time limits
- Links to user via `user_id`
- Includes generated first step

#### `task_completions`
- Tracks when tasks are completed
- Includes verification status and proof images
- Used for statistics (today, 7 days, 30 days)

#### `lock_sessions`
- Tracks active lock-in mode sessions
- Links to tasks and users

#### `subscriptions`
- Stores subscription status (free/active/canceled/past_due)
- Links to Stripe customer/subscription IDs (for future RevenueCat integration)

## Security Features

- **Row Level Security (RLS)**: Enabled on all tables
- **Policies**: Users can only view/edit their own data
- **Automatic User Creation**: Trigger creates user profile on signup
- **Automatic Timestamps**: `updated_at` fields are automatically maintained

## Testing the Setup

1. Start your Expo app: `npx expo start`
2. Try signing up with a new account
3. Check Supabase dashboard → **Authentication** → **Users** to see your new user
4. Check **Table Editor** → **users** to see the user profile was created
5. Create a task in the app
6. Check **Table Editor** → **tasks** to see your task was saved

## Troubleshooting

### "User not authenticated" errors
- Make sure you're logged in through the app
- Check that RLS policies are enabled
- Verify the user exists in `auth.users` table

### Tables not appearing
- Make sure you ran the entire `schema.sql` file
- Check for any SQL errors in the SQL Editor
- Try refreshing the Table Editor

### API connection issues
- Verify your `.env` file has the correct values
- Make sure you restarted Expo after adding environment variables
- Check that your Supabase project is active (not paused)

## Next Steps

Once Supabase is set up:
- Users can create accounts and sign in
- Tasks are automatically saved to the database
- Completion statistics are tracked
- Subscription status can be managed (for future RevenueCat integration)

