import GetUserId from "@/components/get-user-id";
import DashboardNavbar from "@/components/dashboard-navbar";
import { SubscriptionCheck } from "@/components/subscription-check";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function GetUserIdPage() {
  return (
    <SubscriptionCheck>
      <div className="min-h-screen bg-gray-50">
        <DashboardNavbar />

        <div className="max-w-2xl mx-auto px-6 py-8">
          <div className="mb-8">
            <Link href="/dashboard/settings">
              <Button
                variant="ghost"
                className="mb-4 text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Settings
              </Button>
            </Link>

            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Get Your User ID
            </h1>
            <p className="text-gray-600">
              Use this page to get your Supabase user ID for the settings
              configuration.
            </p>
          </div>

          <GetUserId />
        </div>
      </div>
    </SubscriptionCheck>
  );
}
