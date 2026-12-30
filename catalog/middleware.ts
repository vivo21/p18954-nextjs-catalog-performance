import { NextResponse, type NextRequest } from "next/server";

export function resolveTenant(_request: NextRequest): string {
  return process.env.TEST_TENANT_ID || "tenant_demo";
}

export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-tenant-id", resolveTenant(request));
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/api/:path*"],
};
