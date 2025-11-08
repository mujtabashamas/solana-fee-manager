import { type NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"

// JWT secret key should be in environment variables
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-should-be-in-env"

export async function GET(request: NextRequest) {
  try {
    // Get the token from cookies
    const token = request.cookies.get("admin-token")?.value

    if (!token) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    // Verify the token
    const decoded = jwt.verify(token, JWT_SECRET) as { uuid: string; role: string }

    // Check if the token has the required claims
    if (!decoded.uuid || decoded.role !== "admin") {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    // Return authentication status and user info
    return NextResponse.json({
      authenticated: true,
      user: {
        uuid: decoded.uuid,
        role: decoded.role
      }
    })
  } catch (error) {
    console.error("Auth check error:", error)
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
}
