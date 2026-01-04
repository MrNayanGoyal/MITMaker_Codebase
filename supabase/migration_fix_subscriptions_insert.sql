-- Fix: Remove user INSERT/UPDATE policies for subscriptions table
-- Users should NOT be able to create or modify their own subscriptions
-- Subscriptions are managed by:
-- 1. Database trigger (creates 'free' status on signup)
-- 2. RevenueCat webhooks (creates/updates when subscription is purchased/changed/cancelled)

-- Remove any existing INSERT policy (users shouldn't have this)
DROP POLICY IF EXISTS "Users can insert their own subscription" ON public.subscriptions;

-- Remove any existing UPDATE policy (users shouldn't have this)
DROP POLICY IF EXISTS "Users can update their own subscription" ON public.subscriptions;

-- Users can only VIEW their subscription status (SELECT policy already exists)
-- All subscription changes happen server-side via webhooks

