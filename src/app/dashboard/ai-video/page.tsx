"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, Loader2, Zap } from "lucide-react";
import BackToDashboardButton from "@/components/back-to-dashboard-button";
import { createClient } from "../../../../supabase/client";

export default function AIVideoPage() {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [usedPrompt, setUsedPrompt] = useState("");
  const [error, setError] = useState("");
  const [user, setUser] = useState<any>(null);
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
    };
    getUser();
  }, []);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a prompt");
      return;
    }

    if (!user) {
      setError("Please log in to generate videos");
      return;
    }

    setIsGenerating(true);
    setError("");
    setVideoUrl(null);
    setUsedPrompt(prompt);

    try {
      // Get the current session and token
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error("Authentication required. Please log in again.");
      }

      const response = await fetch("/api/generate-video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          userId: user.id,
        }),
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ message: "Unknown error" }));
        throw new Error(
          `Failed to generate video: ${response.status} - ${errorData.message || "Unknown error"}`,
        );
      }

      const result = await response.json();

      if (result.status === "error") {
        throw new Error(result.message || "Video generation failed");
      }

      if (result.videoUrl || result.video_url) {
        setVideoUrl(result.videoUrl || result.video_url);
      } else {
        throw new Error("No video URL received from server");
      }
    } catch (err) {
      console.error("Video generation error:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!videoUrl) return;

    try {
      const a = document.createElement("a");
      a.href = videoUrl;
      a.download = `ai-video-${Date.now()}.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      setError("Failed to download video");
    }
  };

  const LoadingSpinner = () => (
    <div className="flex flex-col items-center justify-center p-12">
      <div className="relative">
        <Zap className="w-16 h-16 text-purple-600 animate-pulse" />
        <div className="absolute -top-2 -right-2">
          <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
      <p className="mt-4 text-lg font-medium text-gray-700">
        Generating your AI video...
      </p>
      <p className="text-sm text-gray-500 mt-2">This may take a few minutes</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <BackToDashboardButton />
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold text-gray-900">
              AI Video Creator
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Panel - Input */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-purple-600" />
                  Video Prompt
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the video you want to create... (e.g., 'A cat licking ice cream in slow motion')"
                  className="min-h-[120px] resize-none"
                  disabled={isGenerating}
                />

                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating || !prompt.trim()}
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating Video...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-2" />
                      Generate Video
                    </>
                  )}
                </Button>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tips Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  💡 Tips for Better Results
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>• Be specific about actions, objects, and settings</li>
                  <li>
                    • Include details about lighting, camera angles, or mood
                  </li>
                  <li>
                    • Mention duration or pacing (e.g., "slow motion", "quick
                    cuts")
                  </li>
                  <li>
                    • Keep prompts clear and descriptive but not overly complex
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Output */}
          <div>
            <Card className="h-fit">
              <CardHeader>
                <CardTitle>Generated Video</CardTitle>
              </CardHeader>
              <CardContent>
                {isGenerating ? (
                  <LoadingSpinner />
                ) : videoUrl ? (
                  <div className="space-y-4">
                    <div className="relative bg-black rounded-lg overflow-hidden">
                      <video
                        src={videoUrl}
                        controls
                        className="w-full h-auto max-h-96"
                        poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%236b7280'%3EGenerated Video%3C/text%3E%3C/svg%3E"
                      >
                        Your browser does not support the video tag.
                      </video>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={handleDownload}
                        className="flex-1"
                        variant="outline"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download Video
                      </Button>
                      <Button
                        onClick={() => {
                          if (videoUrl) {
                            URL.revokeObjectURL(videoUrl);
                          }
                          setVideoUrl(null);
                          setUsedPrompt("");
                          setPrompt("");
                        }}
                        variant="outline"
                      >
                        Generate New
                      </Button>
                    </div>

                    {usedPrompt && (
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm font-medium text-gray-700 mb-1">
                          Prompt Used:
                        </p>
                        <p className="text-sm text-gray-600 italic">
                          "{usedPrompt}"
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-12 text-center">
                    <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                      <Zap className="w-12 h-12 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      Ready to Create
                    </h3>
                    <p className="text-gray-500 max-w-sm">
                      Enter a prompt and click "Generate Video" to create your
                      AI-powered video.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
