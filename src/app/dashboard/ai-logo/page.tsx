"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, Loader2, Palette } from "lucide-react";
import BackToDashboardButton from "@/components/back-to-dashboard-button";

export default function AILogoPage() {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [usedPrompt, setUsedPrompt] = useState("");
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a business description");
      return;
    }

    setIsGenerating(true);
    setError("");
    setLogoUrl(null);
    setUsedPrompt(prompt);

    try {
      const response = await fetch("/api/generate-logo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate logo");
      }

      setLogoUrl(data.result_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!logoUrl) return;

    try {
      const response = await fetch(logoUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ai-logo-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError("Failed to download logo");
    }
  };

  const LoadingSpinner = () => (
    <div className="flex flex-col items-center justify-center p-12">
      <div className="relative">
        <Palette className="w-16 h-16 text-purple-600 animate-pulse" />
        <div className="absolute -top-2 -right-2">
          <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
      <p className="mt-4 text-lg font-medium text-gray-700">
        Generating your AI logo...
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
              AI Logo Generator
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Panel - Input */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-purple-600" />
                  Business Description
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe your business... (e.g., 'Modern tech startup focused on AI solutions, clean and professional')"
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
                      Generating Logo...
                    </>
                  ) : (
                    <>
                      <Palette className="w-4 h-4 mr-2" />
                      Generate Logo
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
                  💡 Tips for Better Logos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>• Describe your business type and industry</li>
                  <li>
                    • Mention preferred style (modern, classic, minimalist)
                  </li>
                  <li>• Include key values or personality traits</li>
                  <li>• Keep descriptions clear and concise</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Output */}
          <div>
            <Card className="h-fit">
              <CardHeader>
                <CardTitle>Generated Logo</CardTitle>
              </CardHeader>
              <CardContent>
                {isGenerating ? (
                  <LoadingSpinner />
                ) : logoUrl ? (
                  <div className="space-y-4">
                    <div className="relative bg-white rounded-lg overflow-hidden border">
                      <img
                        src={logoUrl}
                        alt="Generated Logo"
                        className="w-full h-auto max-h-96 object-contain"
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={handleDownload}
                        className="flex-1"
                        variant="outline"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download Logo
                      </Button>
                      <Button
                        onClick={() => {
                          setLogoUrl(null);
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
                          Description Used:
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
                      <Palette className="w-12 h-12 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      Ready to Create
                    </h3>
                    <p className="text-gray-500 max-w-sm">
                      Enter your business description and click "Generate Logo"
                      to create your professional AI-powered logo.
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
