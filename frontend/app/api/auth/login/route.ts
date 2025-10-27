import { type NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"

// JWT secret key should be in environment variables
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-should-be-in-env"

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()

    // Hardcoded credentials for now
    const adminUsername = process.env.ADMIN_USERNAME
    const adminPassword = process.env.ADMIN_PASSWORD
    const adminUUID = process.env.ADMIN_UUID

    if (username === adminUsername && password === adminPassword && adminUUID) {
      // Create JWT token with admin UUID
      const token = jwt.sign(
        { 
          uuid: adminUUID,
          role: "admin"
        },
        JWT_SECRET,
        { expiresIn: "24h" }
      )

      const response = NextResponse.json({ success: true })

      // Set JWT token as an HTTP-only cookie
      response.cookies.set("admin-token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 60 * 60 * 24, // 24 hours
      })

      return response
    } else {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
