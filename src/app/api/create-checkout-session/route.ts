import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

// Debug environment variable
console.log("STRIPE_SECRET_KEY exists:", !!process.env.STRIPE_SECRET_KEY);
console.log("STRIPE_SECRET_KEY type:", typeof process.env.STRIPE_SECRET_KEY);
console.log(
  "STRIPE_SECRET_KEY starts with sk_:",
  process.env.STRIPE_SECRET_KEY?.startsWith("sk_"),
);

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY environment variable is not set");
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
});

export async function POST(request: NextRequest) {
  // Payment requirement removed - return error to prevent usage
  return NextResponse.json(
    {
      error:
        "Payment requirement has been removed. AI Twin training is now free.",
    },
    { status: 410 }, // Gone - indicates the resource is no longer available
  );
}
