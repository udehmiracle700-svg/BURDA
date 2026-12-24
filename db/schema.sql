CREATE SEQUENCE IF NOT EXISTS booking_reference_sequence START WITH 1043;

CREATE TABLE IF NOT EXISTS customer_accounts (
  id text PRIMARY KEY,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  password_hash text NOT NULL,
  password_salt text NOT NULL,
  consented_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS customer_accounts_email_idx
  ON customer_accounts (lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS customer_accounts_phone_idx
  ON customer_accounts (phone);

CREATE TABLE IF NOT EXISTS customer_sessions (
  token_hash text PRIMARY KEY,
  customer_id text NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS customer_sessions_customer_idx
  ON customer_sessions (customer_id);

CREATE TABLE IF NOT EXISTS vehicles (
  id text PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL,
  group_name text NOT NULL,
  description text NOT NULL,
  image text NOT NULL,
  alt text NOT NULL,
  max_passengers integer NOT NULL CHECK (max_passengers BETWEEN 1 AND 12),
  max_bags integer NOT NULL CHECK (max_bags BETWEEN 0 AND 20),
  transmission text NOT NULL DEFAULT 'Automatic',
  daily_rate numeric(10, 2) NOT NULL CHECK (daily_rate > 0),
  availability text NOT NULL DEFAULT 'Available'
    CHECK (availability IN ('Available', 'Reserved', 'Maintenance')),
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookings (
  id text PRIMARY KEY DEFAULT
    ('BRD-' || nextval('booking_reference_sequence')::text),
  customer_id text REFERENCES customer_accounts(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  booking_for text NOT NULL,
  company_name text,
  service_type text NOT NULL,
  passengers integer NOT NULL CHECK (passengers BETWEEN 1 AND 12),
  vehicle_id text NOT NULL REFERENCES vehicles(id),
  vehicle_name text NOT NULL,
  pickup_location text NOT NULL,
  return_location text NOT NULL,
  pickup_date date NOT NULL,
  pickup_time time NOT NULL,
  return_date date NOT NULL,
  return_time time NOT NULL,
  duration_days integer NOT NULL CHECK (duration_days > 0),
  daily_rate numeric(10, 2) NOT NULL CHECK (daily_rate > 0),
  total numeric(10, 2) NOT NULL CHECK (total > 0),
  special_requests text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Pending review'
    CHECK (status IN ('Pending review', 'Confirmed', 'Completed', 'Cancelled')),
  consented_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((pickup_date, pickup_time) < (return_date, return_time))
);

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  inquiry_type text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Responded')),
  consented_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_content (
  id text PRIMARY KEY CHECK (id = 'main'),
  content jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS consented_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS customer_id text REFERENCES customer_accounts(id) ON DELETE SET NULL;
ALTER TABLE contact_inquiries
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'New'
    CHECK (status IN ('New', 'Responded'));
ALTER TABLE contact_inquiries
  ADD COLUMN IF NOT EXISTS consented_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS bookings_created_at_idx ON bookings (created_at DESC);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON bookings (status);
CREATE INDEX IF NOT EXISTS bookings_customer_idx ON bookings (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS contact_inquiries_created_at_idx ON contact_inquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS contact_inquiries_status_idx ON contact_inquiries (status);

INSERT INTO vehicles (
  id, name, category, group_name, description, image, alt,
  max_passengers, max_bags, transmission, daily_rate, availability, sort_order
)
VALUES
  (
    'executive-sedan', 'Executive sedan', 'EXECUTIVE CLASS', 'executive',
    'A composed choice for airport transfers, business meetings and city travel.',
    '/images/cinematic-executive-sedan.png',
    'Silver executive sedan in a softly lit studio',
    4, 2, 'Automatic', 150, 'Available', 1
  ),
  (
    'premium-suv', 'Premium SUV', 'SUV COLLECTION', 'suv',
    'Extra room and a confident ride for longer journeys and weekend escapes.',
    '/images/feature-suv.jpg',
    'Black premium SUV in a softly lit studio',
    6, 4, 'Automatic', 220, 'Available', 2
  ),
  (
    'executive-van', 'Executive van', 'GROUP TRAVEL', 'van',
    'Comfortable shared travel for families, teams and small groups.',
    '/images/vehicle-van.png',
    'Silver executive passenger van photographed against a dramatic evening skyline',
    7, 6, 'Automatic', 250, 'Available', 3
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  group_name = EXCLUDED.group_name,
  description = EXCLUDED.description,
  image = EXCLUDED.image,
  alt = EXCLUDED.alt,
  max_passengers = EXCLUDED.max_passengers,
  max_bags = EXCLUDED.max_bags,
  transmission = EXCLUDED.transmission,
  daily_rate = EXCLUDED.daily_rate,
  availability = EXCLUDED.availability,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();
