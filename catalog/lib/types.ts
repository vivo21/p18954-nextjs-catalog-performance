export type SortKey = "created_desc" | "created_asc";

export interface ListProductsParams {
  tenantId: string;
  page: number;
  perPage: number;
  sort: SortKey;
  q?: string;
  categoryId?: number;
  inStock?: boolean;
}

export interface ProductDTO {
  id: number;
  name: string;
  sku: string;
  category_id: number;
  category_name: string;
  price_cents: number;
  stock: number;
  image_url: string | null;
  tags: string[];
  created_at: string;
}

export interface ListProductsResult {
  items: ProductDTO[];
  total: number;
  page: number;
  perPage: number;
  sort: SortKey;
}

export interface CategoryDTO {
  id: number;
  name: string;
  slug: string;
}
