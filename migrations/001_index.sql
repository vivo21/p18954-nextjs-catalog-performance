CREATE INDEX IF NOT EXISTS idx_products_tenant_status_created_id
  ON products (tenant_id, status, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_products_tenant_status_category_created_id
  ON products (tenant_id, status, category_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_products_category_id
  ON products (category_id);

CREATE INDEX IF NOT EXISTS idx_products_lower_name
  ON products (lower(name));

CREATE INDEX IF NOT EXISTS idx_product_tags_product_id_position
  ON product_tags (product_id, position);
