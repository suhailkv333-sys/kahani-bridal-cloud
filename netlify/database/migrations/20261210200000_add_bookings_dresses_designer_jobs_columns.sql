-- Forward-only fix: the Bookings, Dress Designs and Outside Designers sections
-- read and write columns that were only ever defined in misplaced fix files
-- (outside netlify/database/migrations/), so they were never created.
-- All columns are nullable with no default, added only if missing: existing
-- rows are untouched and re-running is safe.

-- Bookings section
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS dress_name TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS rental_date DATE;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS amount NUMERIC(12,2);
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS status TEXT;

-- Dress Designs section
ALTER TABLE public.dresses ADD COLUMN IF NOT EXISTS instructions TEXT;
ALTER TABLE public.dresses ADD COLUMN IF NOT EXISTS reference_photo_url TEXT;

-- Outside Designers section
ALTER TABLE public.designer_jobs ADD COLUMN IF NOT EXISTS dress_code TEXT;
ALTER TABLE public.designer_jobs ADD COLUMN IF NOT EXISTS due_date DATE;
ALTER TABLE public.designer_jobs ADD COLUMN IF NOT EXISTS quality_notes TEXT;
