"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Navbar from "@/components/navbar";
import { createClient } from "../../../supabase/client";

export default function SuccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isTraining, setIsTraining] = useState(false);
  const [trainingStarted, setTrainingStarted] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState<any>(null);

  const username = searchParams.get("username");
  const userId = searchParams.get("userId");

  useEffect(() => {
    async function initializeTraining() {
      if (!username || !userId || trainingStarted) return;

      try {
        const supabase = createClient();
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();

        if (!currentUser) {
          router.push("/sign-in");
          return;
        }

        setUser(currentUser);
        setIsTraining(true);
        setTrainingStarted(true);

        // Get session for authentication
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session?.access_token) {
          throw new Error("Authentication required. Please log in again.");
        }

        // Start AI twin training
        const zipUrl = `https://${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/ai-twin-zips/${userId}.zip`;

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/supabase-functions-train-ai-twin`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({
              username,
              zipUrl,
              userId,
            }),
          },
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to start training");
        }

        const result = await response.json();
        console.log("Training started:", result);

        // Training started successfully
        setIsTraining(false);
      } catch (error: any) {
        console.error("Training initialization error:", error);
        setError(
          error.message ||
            "Failed to start AI twin training. Please try again.",
        );
        setIsTraining(false);
      }
    }

    initializeTraining();
  }, [username, userId, router, trainingStarted]);

  if (isTraining) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <Loader2 className="h-12 w-12 text-purple-500 animate-spin" />
              </div>
              <CardTitle className="text-2xl font-bold">
                Starting AI Twin Training...
              </CardTitle>
              <CardDescription>
                Please wait while we initialize your AI twin training.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <p className="text-center text-muted-foreground">
                This may take a few moments. Please don't refresh the page.
              </p>
            </CardContent>
          </Card>
        </main>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold text-red-600">
                Training Failed
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <Alert className="border-red-200 bg-red-50">
                <AlertDescription className="text-red-700">
                  {error}
                </AlertDescription>
              </Alert>
              <div className="flex gap-4">
                <Button asChild variant="outline">
                  <Link href="/dashboard/ai-twin">Try Again</Link>
                </Button>
                <Button asChild>
                  <Link href="/dashboard">View Dashboard</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            </div>
            <CardTitle className="text-2xl font-bold">
              Payment Successful!
            </CardTitle>
            <CardDescription>
              Your AI twin training has been started successfully.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 w-full">
              <p className="text-center text-yellow-800 font-medium">
                🎯 Training in progress... Please wait 15 minutes and don't
                refresh.
              </p>
              <p className="text-center text-yellow-700 text-sm mt-2">
                You can safely close this page and return to the AI Twin Studio
                to check your training status.
              </p>
            </div>
            <div className="flex gap-4">
              <Button asChild variant="outline">
                <Link href="/dashboard/ai-twin">Check Training Status</Link>
              </Button>
              <Button asChild>
                <Link href="/dashboard">View Dashboard</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
