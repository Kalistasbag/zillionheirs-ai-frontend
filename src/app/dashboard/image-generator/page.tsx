"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Download, Star, Clock } from "lucide-react";
import BackToDashboardButton from "@/components/back-to-dashboard-button";

interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  aspectRatio: string;
  timestamp: string;
  isFavorite?: boolean;
}

export default function ImageGeneratorPage() {
  const [prompt, setPrompt] = useState("");
  const [generatedImage, setGeneratedImage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1080x1080");
  const [imageHistory, setImageHistory] = useState<GeneratedImage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  const aspectRatioMap = {
    "1080x1080": {
      width: 1080,
      height: 1080,
      label: "Instagram Carousel (1080x1080)",
    },
    "1080x1920": {
      width: 1080,
      height: 1920,
      label: "Instagram Reel (1080x1920)",
    },
    "1280x720": {
      width: 1280,
      height: 720,
      label: "YouTube Thumbnail (1280x720)",
    },
  };

  // Load image history on component mount
  useEffect(() => {
    loadImageHistory();
  }, []);

  const loadImageHistory = async () => {
    try {
      const response = await fetch("/api/image-history");
      if (response.ok) {
        const history = await response.json();
        setImageHistory(history);
      }
    } catch (error) {
      console.error("Failed to load image history:", error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    setError("");
    setGeneratedImage("");

    try {
      const selectedRatio =
        aspectRatioMap[aspectRatio as keyof typeof aspectRatioMap];

      const res = await fetch("/api/generate-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          aspectRatio,
          width: selectedRatio.width,
          height: selectedRatio.height,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate image");
      }

      setGeneratedImage(data.result_url);

      // Add to image history
      const newImage: GeneratedImage = {
        id: data.id || Date.now().toString(),
        url: data.result_url,
        prompt: prompt,
        aspectRatio: aspectRatio,
        timestamp: new Date().toISOString(),
        isFavorite: false,
      };

      setImageHistory((prev) => [newImage, ...prev]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const resizeImageToAspectRatio = (
    imageUrl: string,
    targetWidth: number,
    targetHeight: number,
  ): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d")!;

        // Calculate scale to fit the image while maintaining aspect ratio
        const scaleX = targetWidth / img.width;
        const scaleY = targetHeight / img.height;
        const scale = Math.max(scaleX, scaleY); // Use max to fill the canvas

        // Calculate centered position
        const scaledWidth = img.width * scale;
        const scaledHeight = img.height * scale;
        const x = (targetWidth - scaledWidth) / 2;
        const y = (targetHeight - scaledHeight) / 2;

        // Fill background with white
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, targetWidth, targetHeight);

        // Draw the scaled image
        ctx.drawImage(img, x, y, scaledWidth, scaledHeight);

        resolve(canvas.toDataURL("image/png"));
      };
      img.src = imageUrl;
    });
  };

  const handleDownload = async () => {
    if (!generatedImage) return;

    try {
      const selectedRatio =
        aspectRatioMap[aspectRatio as keyof typeof aspectRatioMap];

      // Resize the image to exact dimensions before download
      const resizedImageData = await resizeImageToAspectRatio(
        generatedImage,
        selectedRatio.width,
        selectedRatio.height,
      );

      // Convert data URL to blob
      const response = await fetch(resizedImageData);
      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `generated-image-${selectedRatio.width}x${selectedRatio.height}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error("Download failed:", err);
      // Fallback to original download method
      try {
        const response = await fetch(generatedImage);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `generated-image-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } catch (fallbackErr) {
        console.error("Fallback download also failed:", fallbackErr);
      }
    }
  };

  const toggleFavorite = (imageId: string) => {
    setImageHistory((prev) =>
      prev.map((img) =>
        img.id === imageId ? { ...img, isFavorite: !img.isFavorite } : img,
      ),
    );
  };

  const downloadHistoryImage = async (
    imageUrl: string,
    prompt: string,
    aspectRatio: string,
  ) => {
    try {
      const selectedRatio =
        aspectRatioMap[aspectRatio as keyof typeof aspectRatioMap];
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${prompt.substring(0, 30).replace(/[^a-zA-Z0-9]/g, "_")}-${selectedRatio?.width || "1080"}x${selectedRatio?.height || "1080"}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error("Download failed:", err);
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60),
    );

    if (diffInHours < 1) {
      return "Just now";
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <div className="bg-white min-h-screen">
      <BackToDashboardButton />
      <div className="max-w-4xl mx-auto py-10 px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            AI Image Generator
          </h1>
          <p className="text-gray-600">
            Create stunning images from text descriptions using advanced AI
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* LEFT: Prompt & Button */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Generate Your Image</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Textarea
                    className="min-h-[120px] resize-none"
                    placeholder="Describe your image in detail (e.g., 'A majestic mountain landscape at sunset with snow-capped peaks, vibrant orange and pink sky, photorealistic, 4K quality')"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Aspect Ratio
                  </label>
                  <Select value={aspectRatio} onValueChange={setAspectRatio}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select aspect ratio" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1080x1080">
                        Instagram Carousel (1080x1080)
                      </SelectItem>
                      <SelectItem value="1080x1920">
                        Instagram Reel (1080x1920)
                      </SelectItem>
                      <SelectItem value="1280x720">
                        YouTube Thumbnail (1280x720)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  onClick={handleGenerate}
                  disabled={isLoading || !prompt.trim()}
                  className="w-full"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    "Generate Image"
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* RIGHT: Image and History */}
          <div className="space-y-6">
            {/* Generated Image */}
            <Card>
              <CardHeader>
                <CardTitle>Generated Image</CardTitle>
                {generatedImage && (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDownload}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center h-80">
                    <div className="text-center">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
                      <p className="text-sm text-gray-600">
                        Generating your image...
                      </p>
                    </div>
                  </div>
                ) : generatedImage ? (
                  <div className="space-y-4">
                    <div className="rounded-lg overflow-hidden">
                      <img
                        src={generatedImage}
                        alt="AI Generated"
                        className="w-full h-auto rounded-lg shadow-lg"
                        style={{
                          aspectRatio:
                            aspectRatio === "1080x1080"
                              ? "1/1"
                              : aspectRatio === "1080x1920"
                                ? "9/16"
                                : aspectRatio === "1280x720"
                                  ? "16/9"
                                  : "auto",
                          objectFit: "cover",
                        }}
                      />
                    </div>
                    <div className="text-center">
                      <Badge variant="secondary" className="text-xs">
                        {
                          aspectRatioMap[
                            aspectRatio as keyof typeof aspectRatioMap
                          ]?.width
                        }
                        x
                        {
                          aspectRatioMap[
                            aspectRatio as keyof typeof aspectRatioMap
                          ]?.height
                        }
                      </Badge>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-600 font-medium mb-1">
                        Prompt used:
                      </p>
                      <p className="text-sm text-gray-800">{prompt}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-80 border-2 border-dashed border-gray-300 rounded-lg">
                    <div className="text-center text-gray-500">
                      <p className="text-lg mb-2">
                        Your generated image will appear here
                      </p>
                      <p className="text-sm">
                        Enter a prompt and click generate to start
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Image History */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Image History
                  {imageHistory.length > 0 && (
                    <Badge variant="outline" className="ml-auto">
                      {imageHistory.length}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingHistory ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                  </div>
                ) : imageHistory.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <p className="text-sm">No images generated yet</p>
                    <p className="text-xs mt-1">
                      Your generated images will appear here
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {imageHistory.map((image, index) => (
                      <div
                        key={image.id}
                        className="flex gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="relative flex-shrink-0">
                          <img
                            src={image.url}
                            alt={`Generated ${index + 1}`}
                            className="w-16 h-16 rounded-lg object-cover shadow-sm"
                          />
                          <Badge
                            variant="secondary"
                            className="absolute -top-1 -right-1 text-xs px-1 py-0 h-5"
                          >
                            {image.aspectRatio.split("x")[0] ===
                            image.aspectRatio.split("x")[1]
                              ? "1:1"
                              : image.aspectRatio === "1080x1920"
                                ? "9:16"
                                : "16:9"}
                          </Badge>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate mb-1">
                            {image.prompt.length > 60
                              ? `${image.prompt.substring(0, 60)}...`
                              : image.prompt}
                          </p>
                          <p className="text-xs text-gray-500 mb-2">
                            {formatTimestamp(image.timestamp)}
                          </p>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() =>
                                downloadHistoryImage(
                                  image.url,
                                  image.prompt,
                                  image.aspectRatio,
                                )
                              }
                            >
                              <Download className="h-3 w-3 mr-1" />
                              Download
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`h-7 px-2 text-xs ${image.isFavorite ? "text-yellow-600 hover:text-yellow-700" : "text-gray-400 hover:text-gray-600"}`}
                              onClick={() => toggleFavorite(image.id)}
                            >
                              <Star
                                className={`h-3 w-3 ${image.isFavorite ? "fill-current" : ""}`}
                              />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {error && (
          <Alert className="mt-4 border-red-200 bg-red-50">
            <AlertDescription className="text-red-800">
              {error}
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}
