"use client";

import { useState, useEffect } from "react";
import { createClient } from "../../supabase/client";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Copy, User } from "lucide-react";

export default function GetUserId() {
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function fetchUserId() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setUserId(user.id);
      }
      setIsLoading(false);
    }

    fetchUserId();
  }, []);

  const copyToClipboard = () => {
    if (userId) {
      navigator.clipboard.writeText(userId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Your User ID
        </CardTitle>
      </CardHeader>
      <CardContent>
        {userId ? (
          <div className="space-y-4">
            <div className="p-3 bg-gray-50 rounded-lg font-mono text-sm break-all">
              {userId}
            </div>
            <Button
              onClick={copyToClipboard}
              variant="outline"
              className="w-full"
            >
              <Copy className="h-4 w-4 mr-2" />
              {copied ? "Copied!" : "Copy User ID"}
            </Button>
            <p className="text-sm text-gray-600">
              Copy this ID and replace the placeholder in your settings page
              code.
            </p>
          </div>
        ) : (
          <p className="text-red-600">
            Unable to fetch user ID. Please make sure you're logged in.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
