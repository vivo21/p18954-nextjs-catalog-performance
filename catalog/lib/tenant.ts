export const DEFAULT_TENANT_ID = "tenant_demo";

export function resolveTenantFromRequest(request: Request): string {
  return request.headers.get("x-tenant-id") || DEFAULT_TENANT_ID;
}
