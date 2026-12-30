CREATE TABLE IF NOT EXISTS categories (
  id integer PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
  id integer PRIMARY KEY,
  tenant_id text NOT NULL,
  category_id integer NOT NULL REFERENCES categories(id),
  name text NOT NULL,
  sku text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  stock integer NOT NULL CHECK (stock >= 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  image_path text,
  created_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS product_tags (
  product_id integer NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  tag text NOT NULL,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  version text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);
