-- Forward-only fix: the Sales form inserts staff_name and notes, but neither
-- column was ever created (earlier fix files were placed outside the migrations
-- directory and never applied). Both columns are nullable and added only if
-- missing, so existing rows are untouched and re-running is safe.
ALTER TABLE public.sales ADD COLUMN IF NOT EXISTS staff_name TEXT;
ALTER TABLE public.sales ADD COLUMN IF NOT EXISTS notes TEXT;
