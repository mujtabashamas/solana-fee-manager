import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

// JWT secret key should be in environment variables
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-should-be-in-env";
const API_KEY = process.env.APP_ADMIN_API_KEY || "REDACTED";
const BASE_URL = process.env.APP_ADMIN_API_URL || "https://example.com";

// Helper function to verify JWT token
async function verifyToken(request: NextRequest) {
  try {
    const token = request.cookies.get("admin-token")?.value;

    if (!token) {
      return { verified: false, error: "No token provided" };
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { uuid: string; role: string };

    if (!decoded.uuid || decoded.role !== "admin") {
      return { verified: false, error: "Invalid token claims" };
    }

    return { verified: true, user: decoded };
  } catch (error) {
    console.error("Token verification error:", error);
    return { verified: false, error: "Invalid token" };
  }
}

// GET handler for fetching whitelist
export async function GET(request: NextRequest) {
  // Verify JWT token
  const tokenResult = await verifyToken(request);

  if (!tokenResult.verified) {
    return NextResponse.json(
      { error: tokenResult.error, data: null, message: "Authentication failed" },
      { status: 401 }
    );
  }

  try {
    // Make API call to external whitelist endpoint
    const response = await fetch(`${BASE_URL}/whitelist?key=${API_KEY}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`);
    }

    const data = await response.json();

    // Ensure we return the expected structure
    if (data && typeof data === 'object') {
      return NextResponse.json({
        data: Array.isArray(data.data) ? data.data : [],
        message: data.message || "Whitelist fetched successfully",
        error: data.error || null
      });
    } else {
      // Fallback if external API returns unexpected format
      return NextResponse.json({
        data: [],
        message: "Whitelist fetched successfully",
        error: null
      });
    }
  } catch (error) {
    console.error("Whitelist GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch whitelist", data: null, message: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST handler for updating whitelist
export async function POST(request: NextRequest) {
  // Verify JWT token
  const tokenResult = await verifyToken(request);

  if (!tokenResult.verified) {
    return NextResponse.json(
      { error: tokenResult.error, data: null, message: "Authentication failed" },
      { status: 401 }
    );
  }

  try {
    // Get request body
    const body = await request.json();

    // Validate request body
    if (!body.email || !body.action || !["add", "remove"].includes(body.action)) {
      return NextResponse.json(
        { error: "Invalid request body", data: null, message: "Email and valid action (add/remove) are required" },
        { status: 400 }
      );
    }

    // Prepare payload for external API
    const payload = {
      key: API_KEY,
      email: body.email,
      action: body.action
    };

    // Make API call to external whitelist endpoint
    const response = await fetch(`${BASE_URL}/whitelist`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`);
    }

    const data = await response.json();

    // Ensure we return the expected structure
    if (data && typeof data === 'object') {
      return NextResponse.json({
        data: Array.isArray(data.data) ? data.data : [],
        message: data.message || "Whitelist updated successfully",
        error: data.error || null
      });
    } else {
      // Fallback if external API returns unexpected format
      return NextResponse.json({
        data: [],
        message: "Whitelist updated successfully",
        error: null
      });
    }
  } catch (error) {
    console.error("Whitelist POST error:", error);
    return NextResponse.json(
      { error: "Failed to update whitelist", data: null, message: "Internal server error" },
      { status: 500 }
    );
  }
}