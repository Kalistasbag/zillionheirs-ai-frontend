"use client";

import { User } from "@supabase/supabase-js";
import { Button } from "./ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { supabase } from "../../supabase/supabase";

export default function PricingCard({
  item,
  user,
}: {
  item: any;
  user: User | null;
}) {
  // Handle checkout process
  const handleCheckout = async (priceId: string) => {
    if (!user) {
      // Redirect to login if user is not authenticated
      window.location.href = "/login?redirect=pricing";
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke(
        "supabase-functions-create-checkout",
        {
          body: {
            price_id: priceId,
            user_id: user.id,
            return_url: `${window.location.origin}/dashboard`,
          },
          headers: {
            "X-Customer-Email": user.email || "",
          },
        },
      );

      if (error) {
        throw error;
      }

      // Redirect to Stripe checkout
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (error) {
      console.error("Error creating checkout session:", error);
    }
  };

  return (
    <Card
      className={`w-[380px] relative overflow-hidden transition-all duration-300 ${item.popular ? "border-2 border-ios-blue-500/50 shadow-ios-xl scale-105 bg-gradient-to-br from-ios-blue-50/30 to-ios-purple-50/30" : "border border-gray-100/50 shadow-ios-lg hover:shadow-ios-xl hover:scale-102"}`}
    >
      {item.popular && (
        <div className="absolute inset-0 bg-gradient-to-br from-ios-blue-50/40 via-white/80 to-ios-purple-50/40" />
      )}
      <CardHeader className="relative">
        {item.popular && (
          <div className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-ios-blue-500 to-ios-purple-500 rounded-2xl w-fit mb-6 shadow-ios-button">
            Most Popular
          </div>
        )}
        <CardTitle className="text-3xl font-bold tracking-tight text-gray-900 mb-3">
          {item.name}
        </CardTitle>
        <CardDescription className="flex items-baseline gap-2 mt-4">
          <span className="text-5xl font-bold bg-gradient-to-r from-ios-blue-600 to-ios-purple-600 bg-clip-text text-transparent">
            ${item?.amount / 100}
          </span>
          <span className="text-gray-600 text-lg font-medium">
            /{item?.interval}
          </span>
        </CardDescription>
      </CardHeader>
      <CardFooter className="relative">
        <Button
          onClick={async () => {
            await handleCheckout(item.id);
          }}
          variant={item.popular ? "ios" : "outline"}
          size="lg"
          className="w-full py-6 text-lg font-semibold"
        >
          Get Started
        </Button>
      </CardFooter>
    </Card>
  );
}
