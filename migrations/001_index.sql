CREATE INDEX IF NOT EXISTS idx_products_tenant_status_created_id
  ON products (tenant_id, status, created_at DESC, id DESC);
