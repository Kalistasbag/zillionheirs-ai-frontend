-- Remove has_paid column from users table as payment requirement is removed
ALTER TABLE public.users DROP COLUMN IF EXISTS has_paid;

-- Enable realtime for users table (only if not already added)
DO $
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND tablename = 'users' 
        AND schemaname = 'public'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.users;
    END IF;
END $;
