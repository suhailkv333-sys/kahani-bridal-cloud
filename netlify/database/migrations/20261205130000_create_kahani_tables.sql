CREATE TABLE IF NOT EXISTS staff (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales (
  id BIGSERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  phone TEXT,
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash','Card','Bank Transfer','Other')),
  staff_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id BIGSERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  phone TEXT,
  dress_id TEXT,
  event_date DATE,
  return_date DATE,
  rental_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  advance_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'Cash',
  staff_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (advance_amount <= rental_amount)
);

CREATE TABLE IF NOT EXISTS dresses (
  id BIGSERIAL PRIMARY KEY,
  dress_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT,
  rental_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  photo_url TEXT,
  availability TEXT NOT NULL DEFAULT 'Available',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS designer_jobs (
  id BIGSERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  booking_reference TEXT,
  designer_name TEXT NOT NULL,
  instructions TEXT NOT NULL,
  sent_date DATE,
  promised_date DATE,
  event_date DATE,
  status TEXT NOT NULL DEFAULT 'Pending',
  reference_photo_url TEXT,
  returned_photo_url TEXT,
  quality_check TEXT,
  customer_approval TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sales_created_at_idx ON sales(created_at);
CREATE INDEX IF NOT EXISTS bookings_return_date_idx ON bookings(return_date);
CREATE INDEX IF NOT EXISTS designer_jobs_promised_date_idx ON designer_jobs(promised_date);
