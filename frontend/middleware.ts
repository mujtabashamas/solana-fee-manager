import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// JWT secret key should be in environment variables
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-should-be-in-env";

export async function middleware(request: NextRequest) {
  // Check if the request is for the admin dashboard or API
  const isAdminRoute = request.nextUrl.pathname.startsWith("/admin") ||
    (request.nextUrl.pathname.startsWith("/api") &&
      !request.nextUrl.pathname.startsWith("/api/auth"));

  // Skip middleware for non-admin routes and login/logout routes
  if (!isAdminRoute) {
    return NextResponse.next();
  }

  try {
    // Get the token from cookies
    const token = request.cookies.get("admin-token")?.value;

    if (!token) {
      // Redirect to login if no token is found
      return NextResponse.redirect(new URL("/login", request.url));
    }

    // Verify the token
    const textEncoder = new TextEncoder();
    const secretKey = textEncoder.encode(JWT_SECRET);

    try {
      const { payload } = await jwtVerify(token, secretKey);

      // Check if the token has the required claims
      if (!payload.uuid || payload.role !== "admin") {
        throw new Error("Invalid token claims");
      }

      // Token is valid, proceed with the request
      return NextResponse.next();
    } catch (error) {
      // Token verification failed, redirect to login
      return NextResponse.redirect(new URL("/login", request.url));
    }
  } catch (error) {
    console.error("Middleware error:", error);
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

// Configure which paths this middleware will run on
export const config = {
  matcher: [
    // Match all admin routes
    "/admin/:path*",
    // Match all API routes except auth routes
    "/api/:path*",
  ],
};
