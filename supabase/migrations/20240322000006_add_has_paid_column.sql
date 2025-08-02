-- Add has_paid column to users table for AI twin payment tracking
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS has_paid boolean DEFAULT false;

-- Enable realtime for users table
alter publication supabase_realtime add table users;
