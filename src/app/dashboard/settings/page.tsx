"use client";

import { useState, useEffect } from "react";
import DashboardNavbar from "@/components/dashboard-navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Globe,
  Settings,
  Check,
  AlertCircle,
  ExternalLink,
  Copy,
  ArrowLeft,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SubscriptionCheck } from "@/components/subscription-check";
import { createClient } from "../../../../supabase/client";

export default function SettingsPage() {
  const router = useRouter();
  const [customDomain, setCustomDomain] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [domainStatus, setDomainStatus] = useState<
    "pending" | "verified" | "failed" | null
  >(null);
  const [currentDomain, setCurrentDomain] = useState("ai.zillionheirs.com");
  const [isOwner, setIsOwner] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Replace this with your actual user ID - visit /get-user-id to find yours
  const OWNER_USER_ID = "33503416-7b97-4f84-afb6-1f1e62fbbbdf";

  useEffect(() => {
    async function checkOwnership() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setIsOwner(user.id === OWNER_USER_ID);
      }
      setIsLoading(false);
    }

    checkOwnership();
  }, []);

  const handleDomainSubmit = async () => {
    if (!customDomain) return;

    setIsVerifying(true);
    setDomainStatus("pending");

    // Simulate domain verification process
    setTimeout(() => {
      setIsVerifying(false);
      setDomainStatus("verified");
      setCurrentDomain(customDomain);
    }, 3000);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  if (isLoading) {
    return (
      <SubscriptionCheck>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
        </div>
      </SubscriptionCheck>
    );
  }

  return (
    <SubscriptionCheck>
      <div className="min-h-screen bg-gray-50">
        <DashboardNavbar />

        <div className="max-w-4xl mx-auto px-6 py-8">
          {/* Header */}
          <div className="mb-8">
            <Button
              variant="ghost"
              onClick={() => router.push("/dashboard")}
              className="mb-4 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>

            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-[#8146FF] rounded-lg">
                <Settings className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
            </div>
            <p className="text-gray-600">
              Manage your account settings and domain configuration
            </p>
            {!isOwner && (
              <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> Custom domain features are only
                  available to the platform owner. If you need to update the
                  owner ID, visit{" "}
                  <Link
                    href="/get-user-id"
                    className="underline hover:text-blue-900"
                  >
                    /get-user-id
                  </Link>{" "}
                  to get your user ID.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-6">
            {/* Only show domain features to the owner */}
            {isOwner && (
              <>
                {/* Current Domain Status */}
                <Card className="bg-white/80 backdrop-blur-sm border-gray-200">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Globe className="h-5 w-5 text-[#8146FF]" />
                      <CardTitle>Current Domain</CardTitle>
                    </div>
                    <CardDescription>
                      Your app is currently accessible at this domain
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="font-medium text-gray-900">
                          {currentDomain}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-green-600 border-green-200"
                        >
                          <Check className="h-3 w-3 mr-1" />
                          Active
                        </Badge>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            copyToClipboard(`https://${currentDomain}`)
                          }
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            window.open(`https://${currentDomain}`, "_blank")
                          }
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Custom Domain Setup */}
                <Card className="bg-white/80 backdrop-blur-sm border-gray-200">
                  <CardHeader>
                    <CardTitle>Custom Domain</CardTitle>
                    <CardDescription>
                      Connect your own domain to your AI content creation
                      platform
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Domain Input */}
                    <div className="space-y-2">
                      <Label htmlFor="domain">Domain Name</Label>
                      <div className="flex gap-3">
                        <Input
                          id="domain"
                          placeholder="yourdomain.com"
                          value={customDomain}
                          onChange={(e) => setCustomDomain(e.target.value)}
                          className="flex-1"
                        />
                        <Button
                          onClick={handleDomainSubmit}
                          disabled={!customDomain || isVerifying}
                          className="bg-[#8146FF] hover:bg-[#8146FF]/90"
                        >
                          {isVerifying ? "Verifying..." : "Add Domain"}
                        </Button>
                      </div>
                    </div>

                    {/* Domain Status */}
                    {domainStatus && (
                      <div className="p-4 rounded-lg border">
                        {domainStatus === "pending" && (
                          <div className="flex items-center gap-3 text-yellow-600">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-600"></div>
                            <span>Verifying domain configuration...</span>
                          </div>
                        )}
                        {domainStatus === "verified" && (
                          <div className="flex items-center gap-3 text-green-600">
                            <Check className="h-4 w-4" />
                            <span>Domain verified successfully!</span>
                          </div>
                        )}
                        {domainStatus === "failed" && (
                          <div className="flex items-center gap-3 text-red-600">
                            <AlertCircle className="h-4 w-4" />
                            <span>
                              Domain verification failed. Please check your DNS
                              settings.
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    <Separator />

                    {/* DNS Configuration Instructions */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-gray-900">
                        DNS Configuration
                      </h3>
                      <p className="text-sm text-gray-600">
                        To connect your custom domain, add the following DNS
                        records to your domain provider:
                      </p>

                      <div className="space-y-3">
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <span className="font-medium text-gray-700">
                                Type:
                              </span>
                              <p className="text-gray-900">CNAME</p>
                            </div>
                            <div>
                              <span className="font-medium text-gray-700">
                                Name:
                              </span>
                              <p className="text-gray-900">www</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <div>
                                <span className="font-medium text-gray-700">
                                  Value:
                                </span>
                                <p className="text-gray-900">
                                  zillionheirs.com
                                </p>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  copyToClipboard("zillionheirs.com")
                                }
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 bg-gray-50 rounded-lg">
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <span className="font-medium text-gray-700">
                                Type:
                              </span>
                              <p className="text-gray-900">A</p>
                            </div>
                            <div>
                              <span className="font-medium text-gray-700">
                                Name:
                              </span>
                              <p className="text-gray-900">@</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <div>
                                <span className="font-medium text-gray-700">
                                  Value:
                                </span>
                                <p className="text-gray-900">76.76.19.123</p>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyToClipboard("76.76.19.123")}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-start gap-3">
                          <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                          <div className="text-sm">
                            <p className="font-medium text-blue-900 mb-1">
                              Important Notes:
                            </p>
                            <ul className="text-blue-800 space-y-1 list-disc list-inside">
                              <li>
                                DNS changes can take up to 24-48 hours to
                                propagate
                              </li>
                              <li>
                                Make sure to remove any existing A or CNAME
                                records for your domain
                              </li>
                              <li>
                                SSL certificates will be automatically
                                provisioned once DNS is configured
                              </li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    </SubscriptionCheck>
  );
}
