-- Migration: Add profile_picture_url column to users table
-- Run this in your Supabase SQL Editor if the column doesn't exist

-- Add the profile_picture_url column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'users' 
        AND column_name = 'profile_picture_url'
    ) THEN
        ALTER TABLE public.users 
        ADD COLUMN profile_picture_url TEXT;
    END IF;
END $$;
