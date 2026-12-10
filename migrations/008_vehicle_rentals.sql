-- Seller-listed rental vehicles (any type) with admin approval
create table if not exists rental_vehicles (
  id text primary key,
  seller_user_id text not null references customers(id) on delete cascade,
  title text not null,
  vehicle_type text not null
    check (vehicle_type in ('car', 'bike', 'auto', 'tempo', 'bus', 'other')),
  description text not null default '',
  seats integer not null default 4 check (seats >= 1 and seats <= 80),
  rate_per_km numeric(10,2) not null check (rate_per_km >= 0),
  min_charge numeric(10,2) not null default 0 check (min_charge >= 0),
  includes_driver boolean not null default true,
  fuel_policy text not null default 'extra'
    check (fuel_policy in ('included', 'extra', 'customer')),
  image_url text not null default '',
  image_url_2 text not null default '',
  base_location text not null default '',
  status text not null default 'pending_approval'
    check (status in ('pending_approval', 'approved', 'rejected', 'paused')),
  rejection_reason text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rental_vehicles_seller_idx
  on rental_vehicles (seller_user_id, updated_at desc);
create index if not exists rental_vehicles_public_idx
  on rental_vehicles (status, active, vehicle_type);

-- Customer bookings against approved vehicles
create table if not exists rental_bookings (
  id text primary key,
  vehicle_id text not null references rental_vehicles(id) on delete restrict,
  seller_user_id text not null references customers(id) on delete cascade,
  customer_user_id text not null references customers(id) on delete cascade,
  customer_name text not null,
  customer_phone text not null default '',
  customer_email text not null default '',
  pickup_address text not null,
  pickup_point text not null default '',
  drop_destination text not null,
  passengers integer not null default 1 check (passengers >= 1 and passengers <= 80),
  pickup_at timestamptz not null,
  distance_km numeric(10,2) not null check (distance_km >= 0),
  estimated_fare numeric(10,2) not null check (estimated_fare >= 0),
  rate_per_km numeric(10,2) not null,
  min_charge numeric(10,2) not null,
  includes_driver boolean not null default true,
  fuel_policy text not null default 'extra',
  status text not null default 'requested'
    check (status in ('requested', 'accepted', 'rejected', 'completed', 'cancelled')),
  seller_notes text not null default '',
  rejection_reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rental_bookings_seller_idx
  on rental_bookings (seller_user_id, created_at desc);
create index if not exists rental_bookings_customer_idx
  on rental_bookings (customer_user_id, created_at desc);
create index if not exists rental_bookings_vehicle_idx
  on rental_bookings (vehicle_id, pickup_at);
