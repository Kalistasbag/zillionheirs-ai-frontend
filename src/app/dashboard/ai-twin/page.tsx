"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardNavbar from "@/components/dashboard-navbar";
import BackToDashboardButton from "@/components/back-to-dashboard-button";
import { createClient } from "../../../../supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Upload,
  CreditCard,
  Wand2,
  Download,
  Eye,
  Trash2,
  MoreVertical,
  CheckCircle,
  Lock,
  AlertCircle,
  Users,
  Image as ImageIcon,
} from "lucide-react";

interface UploadedImage {
  id: string;
  file: File;
  url: string;
}

interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  ratio: string;
  createdAt: string;
}

const aspectRatios = [
  { value: "1:1", label: "Instagram Square (1:1)", dimensions: "1024x1024" },
  { value: "9:16", label: "Instagram Reel (9:16)", dimensions: "576x1024" },
  { value: "16:9", label: "YouTube Thumbnail (16:9)", dimensions: "1024x576" },
];

export default function AITwinStudio() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<any>(null);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [prompt, setPrompt] = useState("");
  const [selectedRatio, setSelectedRatio] = useState("1:1");
  const [isUploading, setIsUploading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasPayment, setHasPayment] = useState(true);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingId, setTrainingId] = useState<string | null>(null);
  const [trainingSuccess, setTrainingSuccess] = useState(false);
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [userFiles, setUserFiles] = useState<any[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [triggerWord, setTriggerWord] = useState("");

  useEffect(() => {
    async function fetchUser() {
      const supabase = createClient();
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      if (!currentUser) {
        router.push("/sign-in");
        return;
      }

      setUser(currentUser);

      // Set default trigger word to username from email
      const defaultTriggerWord = currentUser.email?.split("@")[0] || "user";
      setTriggerWord(defaultTriggerWord);

      // Payment requirement removed - all users can access AI twin
      setHasPayment(true);

      setIsLoading(false);

      // Load existing generated images from localStorage for demo
      const savedImages = localStorage.getItem("ai-twin-images");
      if (savedImages) {
        setGeneratedImages(JSON.parse(savedImages));
      }

      // Load user's files from Supabase storage
      await loadUserFiles();
    }

    fetchUser();
  }, [router]);

  const loadUserFiles = async () => {
    if (!user) return;

    setIsLoadingFiles(true);
    try {
      const supabase = createClient();
      const userId = user.id;

      // List files in user's folder
      const { data: files, error } = await supabase.storage
        .from("ai-twin")
        .list(`${userId}/`, {
          limit: 100,
          offset: 0,
        });

      if (error) {
        console.error("Error loading user files:", error);
        return;
      }

      // Get signed URLs for each file
      const filesWithUrls = await Promise.all(
        (files || []).map(async (file) => {
          const { data: signedUrl } = await supabase.storage
            .from("ai-twin")
            .createSignedUrl(`${userId}/${file.name}`, 3600); // 1 hour expiry

          return {
            ...file,
            signedUrl: signedUrl?.signedUrl,
            fullPath: `${userId}/${file.name}`,
          };
        }),
      );

      setUserFiles(filesWithUrls.filter((f) => f.signedUrl));
    } catch (error) {
      console.error("Error loading user files:", error);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setIsUploading(true);
    setError("");
    setUploadProgress(0);

    try {
      console.log("Starting user-scoped file upload...", {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        userId: user?.id,
      });

      // Check if it's a ZIP file
      if (!file.name.toLowerCase().endsWith(".zip")) {
        throw new Error(
          "Please upload a ZIP file containing exactly 7 selfies",
        );
      }

      const maxSize = 50 * 1024 * 1024; // 50MB for ZIP file
      if (file.size > maxSize) {
        throw new Error("ZIP file must be smaller than 50MB");
      }

      if (!user?.id) {
        throw new Error("User authentication required. Please log in again.");
      }

      const supabase = createClient();
      const userId = user.id;
      const fileName = `training-${Date.now()}.zip`;
      const filePath = `${userId}/${fileName}`;

      setUploadProgress(10);

      // Upload directly to user's folder in Supabase storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("ai-twin")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        console.error("Supabase upload error:", uploadError);
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      setUploadProgress(70);

      // Get signed URL for the uploaded file
      const { data: signedUrlData, error: urlError } = await supabase.storage
        .from("ai-twin")
        .createSignedUrl(filePath, 3600); // 1 hour expiry

      if (urlError || !signedUrlData?.signedUrl) {
        console.error("Signed URL error:", urlError);
        throw new Error("Failed to generate access URL for uploaded file");
      }

      setUploadProgress(90);

      // Verify the file is accessible
      try {
        const verifyResponse = await fetch(signedUrlData.signedUrl, {
          method: "HEAD",
        });
        if (!verifyResponse.ok) {
          throw new Error("Uploaded file is not accessible. Please try again.");
        }
        console.log("File accessibility verified");
      } catch (verifyError) {
        console.error("File verification failed:", verifyError);
        throw new Error("Uploaded file verification failed. Please try again.");
      }

      const zipImage: UploadedImage = {
        id: Math.random().toString(36).substr(2, 9),
        file,
        url: signedUrlData.signedUrl,
      };

      setUploadedImages([zipImage]);
      setUploadProgress(100);

      // Reload user files to show the new upload
      await loadUserFiles();

      // Store the uploaded file info for later use in training
      console.log("ZIP file uploaded successfully, ready for AI twin training");

      console.log("User-scoped file upload completed successfully", {
        path: filePath,
        size: file.size,
        signedUrl: signedUrlData.signedUrl.substring(0, 50) + "...",
      });
    } catch (error: any) {
      console.error("File upload error:", error);
      setError(error.message || "Failed to upload file. Please try again.");
      setUploadProgress(0);
    } finally {
      setIsUploading(false);
    }
  };

  const removeImage = (id: string) => {
    setUploadedImages((prev) => {
      const updated = prev.filter((img) => img.id !== id);
      // Revoke object URL to prevent memory leaks
      const imageToRemove = prev.find((img) => img.id === id);
      if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.url);
      }
      return updated;
    });
  };

  // Payment requirement removed - function no longer needed
  const handlePayment = async () => {
    // No payment required - users can proceed directly to training
    setHasPayment(true);
  };

  const startTraining = async () => {
    if (uploadedImages.length === 0) {
      setError("Please upload a ZIP file with 7 photos to start training");
      return;
    }

    setIsTraining(true);
    setError("");

    try {
      const finalTriggerWord =
        triggerWord || user?.email?.split("@")[0] || user?.id || "user";
      const zipUrl = uploadedImages[0].url;

      console.log("Starting AI twin training with Pica passthrough:", {
        zipUrl,
        triggerWord: finalTriggerWord,
        userId: user?.id,
      });

      // Verify the ZIP URL is accessible before sending to training
      try {
        const verifyResponse = await fetch(zipUrl, { method: "HEAD" });
        if (!verifyResponse.ok) {
          throw new Error(
            "Uploaded file is no longer accessible. Please re-upload your ZIP file.",
          );
        }
        console.log("ZIP file accessibility verified before training");
      } catch (verifyError) {
        console.error("ZIP file verification failed:", verifyError);
        throw new Error(
          "Cannot access uploaded file. Please re-upload your ZIP file.",
        );
      }

      // Get authentication token
      const supabase = createClient();
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error("Authentication required. Please log in again.");
      }

      // Call the new Pica passthrough Edge Function
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/supabase-functions-trigger-ai-twin-training`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            username: finalTriggerWord,
            imageUrls: [zipUrl], // Pass the ZIP URL as an array
            teamId: "4", // Default Make team ID
          }),
        },
      );

      console.log("Pica training response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Pica training error:", {
          status: response.status,
          statusText: response.statusText,
          body: errorText,
        });
        throw new Error(`Training failed: ${errorText}`);
      }

      const data = await response.json();
      console.log("Pica training response:", JSON.stringify(data, null, 2));

      if (data.error) {
        throw new Error(data.error);
      }

      if (data.success) {
        console.log("✅ AI Twin training triggered successfully via Pica!");
        console.log("Message:", data.message);

        // For now, mark training as successful since we've triggered the webhook
        setTrainingSuccess(true);
        setIsTraining(false);

        // You could implement polling here if the webhook returns a training ID
        // if (data.training_id) {
        //   setTrainingId(data.training_id);
        //   pollTrainingStatus(data.training_id);
        // }
      } else {
        throw new Error("Unexpected response from training service");
      }
    } catch (error: any) {
      console.error("Training error:", error);
      setError(`⚠️ Training failed: ${error.message}`);
      setIsTraining(false);
    }
  };

  const pollTrainingStatus = async (id: string) => {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Authentication required");
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/supabase-functions-check-training-status?id=${id}`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to check training status");
      }

      const data = await response.json();

      if (data.status === "succeeded") {
        setIsTraining(false);
        setTrainingSuccess(true);
      } else if (data.status === "failed") {
        setIsTraining(false);
        setError("Training failed. Please try again with different photos.");
      } else {
        // Continue polling every 30 seconds
        setTimeout(() => pollTrainingStatus(id), 30000);
      }
    } catch (error: any) {
      console.error("Status check error:", error);
      setIsTraining(false);
      setError(
        "Failed to check training status. Please refresh and try again.",
      );
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a prompt");
      return;
    }

    setIsGenerating(true);
    setError("");

    try {
      const username =
        triggerWord || user?.email?.split("@")[0] || user?.id || "user";
      const fullPrompt = `An iPhone photo of ${username} ${prompt}`;

      // For demo purposes, create a mock generated image
      // In production, this would call your generation endpoint
      const newImage: GeneratedImage = {
        id: Math.random().toString(36).substr(2, 9),
        url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80",
        prompt: fullPrompt,
        ratio: selectedRatio,
        createdAt: new Date().toISOString(),
      };

      const updatedImages = [newImage, ...generatedImages];
      setGeneratedImages(updatedImages);

      // Save to localStorage for demo
      localStorage.setItem("ai-twin-images", JSON.stringify(updatedImages));

      setPrompt("");
    } catch (error) {
      console.error("Generation error:", error);
      setError("Failed to generate AI twin. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadImage = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error("Download failed:", error);
    }
  };

  const downloadUserFile = async (file: any) => {
    try {
      if (!user?.id) {
        throw new Error("User authentication required");
      }

      const supabase = createClient();

      // Get a fresh signed URL for download
      const { data: signedUrlData, error } = await supabase.storage
        .from("ai-twin")
        .createSignedUrl(file.fullPath, 60); // 1 minute expiry for download

      if (error || !signedUrlData?.signedUrl) {
        throw new Error("Failed to generate download URL");
      }

      // Download the file
      const response = await fetch(signedUrlData.signedUrl);
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error("User file download failed:", error);
      setError(`Download failed: ${error.message}`);
    }
  };

  const deleteUserFile = async (file: any) => {
    try {
      if (!user?.id) {
        throw new Error("User authentication required");
      }

      const supabase = createClient();

      const { error } = await supabase.storage
        .from("ai-twin")
        .remove([file.fullPath]);

      if (error) {
        throw new Error(`Failed to delete file: ${error.message}`);
      }

      // Reload user files
      await loadUserFiles();

      // If this was the uploaded training file, clear it
      if (
        uploadedImages.length > 0 &&
        uploadedImages[0].file.name === file.name
      ) {
        setUploadedImages([]);
      }
    } catch (error) {
      console.error("User file deletion failed:", error);
      setError(`Delete failed: ${error.message}`);
    }
  };

  const deleteGeneratedImage = (id: string) => {
    const updatedImages = generatedImages.filter((img) => img.id !== id);
    setGeneratedImages(updatedImages);
    localStorage.setItem("ai-twin-images", JSON.stringify(updatedImages));
    setSelectedImages((prev) => prev.filter((selectedId) => selectedId !== id));
  };

  const toggleImageSelection = (id: string) => {
    setSelectedImages((prev) =>
      prev.includes(id)
        ? prev.filter((selectedId) => selectedId !== id)
        : [...prev, id],
    );
  };

  const bulkDownload = async () => {
    const imagesToDownload =
      selectedImages.length > 0
        ? generatedImages.filter((img) => selectedImages.includes(img.id))
        : generatedImages;

    for (const image of imagesToDownload) {
      await downloadImage(image.url, `ai-twin-${image.id}.jpg`);
    }
  };

  const runTroubleshootCheck = async () => {
    try {
      console.log("🔍 Starting troubleshoot check...");
      const supabase = createClient();
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        console.error("Session error:", sessionError);
        setError(`Session error: ${sessionError.message}`);
        return;
      }

      if (!session?.access_token) {
        console.error("No access token found");
        setError(
          "Authentication required for troubleshoot check - please log in again",
        );
        return;
      }

      console.log(
        "✓ Authentication verified, calling troubleshoot endpoint...",
      );
      const troubleshootUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/supabase-functions-troubleshoot-connections`;
      console.log("Troubleshoot URL:", troubleshootUrl);

      const response = await fetch(troubleshootUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("Troubleshoot response status:", response.status);
      console.log(
        "Troubleshoot response headers:",
        Object.fromEntries(response.headers.entries()),
      );

      let responseText = "";
      try {
        responseText = await response.text();
        console.log("Troubleshoot response text:", responseText);
      } catch (textError) {
        console.error("Failed to read response text:", textError);
        throw new Error("Failed to read troubleshoot response");
      }

      if (!response.ok) {
        let errorData;
        try {
          errorData = JSON.parse(responseText);
        } catch (parseError) {
          console.error("Failed to parse error response:", parseError);
          throw new Error(
            `Troubleshoot check failed with status ${response.status}: ${responseText}`,
          );
        }

        console.error("Troubleshoot check error response:", errorData);
        const errorMessage = `Troubleshoot check failed (${response.status}): ${errorData.error || "Unknown error"}`;
        setError(errorMessage);

        // Set debug info for troubleshoot errors too
        if (errorData.debug || errorData.stack) {
          setDebugInfo({
            error: true,
            status: response.status,
            message: errorData.error,
            details: errorData.details,
            debug: errorData.debug,
            stack: errorData.stack,
            timestamp: errorData.timestamp,
          });
          setShowDebug(true);
        }
        return;
      }

      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Failed to parse success response:", parseError);
        throw new Error("Invalid response format from troubleshoot service");
      }

      console.log("✓ Troubleshoot check completed successfully:", result);
      setDebugInfo(result);
      setShowDebug(true);
      setError(""); // Clear any previous errors
    } catch (error: any) {
      console.error("Troubleshoot check error:", error);

      let userFriendlyMessage = `Troubleshoot check failed: ${error.message}`;

      if (error.name === "TypeError" && error.message.includes("fetch")) {
        userFriendlyMessage =
          "Network error: Unable to connect to troubleshoot service. Please check your internet connection.";
      } else if (error.message.includes("Failed to fetch")) {
        userFriendlyMessage =
          "Connection failed: Unable to reach the troubleshoot service. Please try again.";
      }

      setError(userFriendlyMessage);
    }
  };

  const runDebugCheck = async () => {
    try {
      console.log("🔧 Starting debug check...");
      const supabase = createClient();
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        console.error("Session error:", sessionError);
        setError(`Session error: ${sessionError.message}`);
        return;
      }

      if (!session?.access_token) {
        console.error("No access token found");
        setError(
          "Authentication required for debug check - please log in again",
        );
        return;
      }

      console.log("✓ Authentication verified, calling debug endpoint...");
      const debugUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/supabase-functions-debug-storage`;
      console.log("Debug URL:", debugUrl);

      const response = await fetch(debugUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("Debug response status:", response.status);
      console.log(
        "Debug response headers:",
        Object.fromEntries(response.headers.entries()),
      );

      let responseText = "";
      try {
        responseText = await response.text();
        console.log("Debug response text:", responseText);
      } catch (textError) {
        console.error("Failed to read response text:", textError);
        throw new Error("Failed to read debug response");
      }

      if (!response.ok) {
        let errorData;
        try {
          errorData = JSON.parse(responseText);
        } catch (parseError) {
          console.error("Failed to parse error response:", parseError);
          throw new Error(
            `Debug check failed with status ${response.status}: ${responseText}`,
          );
        }

        console.error("Debug check error response:", errorData);

        // Show detailed error information
        const errorMessage = `Debug check failed (${response.status}): ${errorData.error || "Unknown error"}`;
        const debugDetails = errorData.debug
          ? JSON.stringify(errorData.debug, null, 2)
          : null;

        setError(errorMessage);

        // Set debug info even for errors to show troubleshooting information
        if (errorData.debug || errorData.troubleshooting) {
          setDebugInfo({
            error: true,
            status: response.status,
            message: errorData.error,
            details: errorData.details,
            debug: errorData.debug,
            troubleshooting: errorData.troubleshooting,
            timestamp: errorData.timestamp,
          });
          setShowDebug(true);
        }

        return;
      }

      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Failed to parse success response:", parseError);
        throw new Error("Invalid response format from debug service");
      }

      console.log("✓ Debug check completed successfully:", result);
      setDebugInfo(result);
      setShowDebug(true);
      setError(""); // Clear any previous errors
    } catch (error: any) {
      console.error("Debug check error:", error);

      let userFriendlyMessage = `Debug check failed: ${error.message}`;

      if (error.name === "TypeError" && error.message.includes("fetch")) {
        userFriendlyMessage =
          "Network error: Unable to connect to debug service. Please check your internet connection.";
      } else if (error.message.includes("Failed to fetch")) {
        userFriendlyMessage =
          "Connection failed: Unable to reach the debug service. Please try again.";
      }

      setError(userFriendlyMessage);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  const canProceedToPayment = uploadedImages.length > 0;
  const canStartTraining =
    canProceedToPayment && hasPayment && !isTraining && !trainingSuccess;
  const canGenerate = trainingSuccess;

  return (
    <div className="min-h-screen bg-gray-50">
      <BackToDashboardButton />
      <DashboardNavbar />

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-ios-button">
              <Users className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              AI Twin Studio
            </h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Transform yourself into any character or scenario with our advanced
            AI twin technology. Upload your photos, pay once, and generate
            unlimited variations.
          </p>
        </div>

        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-700">
              {error}
              <div className="mt-2 space-x-2">
                <Button
                  onClick={runDebugCheck}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                >
                  🔧 Run Debug Check
                </Button>
                <Button
                  onClick={runTroubleshootCheck}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                >
                  🔍 Troubleshoot Connections
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {showDebug && debugInfo && (
          <Alert
            className={`mb-6 ${debugInfo.error ? "border-red-200 bg-red-50" : "border-blue-200 bg-blue-50"}`}
          >
            <AlertCircle
              className={`h-4 w-4 ${debugInfo.error ? "text-red-600" : "text-blue-600"}`}
            />
            <AlertDescription
              className={debugInfo.error ? "text-red-700" : "text-blue-700"}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <strong>
                    {debugInfo.error
                      ? "🚨 Debug Error Information"
                      : "🔧 Debug Information"}
                  </strong>
                  <Button
                    onClick={() => setShowDebug(false)}
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                  >
                    ✕ Close
                  </Button>
                </div>

                {debugInfo.error ? (
                  <div className="space-y-2">
                    <div className="text-sm font-semibold text-red-800">
                      Error: {debugInfo.message}
                    </div>
                    {debugInfo.details && (
                      <div className="text-xs text-red-700">
                        Details: {debugInfo.details}
                      </div>
                    )}
                    {debugInfo.debug?.environmentCheck && (
                      <div className="text-xs font-mono bg-red-100 p-2 rounded">
                        <div className="font-semibold mb-1">
                          Environment Check:
                        </div>
                        {Object.entries(debugInfo.debug.environmentCheck).map(
                          ([key, value]) => (
                            <div
                              key={key}
                              className={
                                value.includes("✓")
                                  ? "text-green-700"
                                  : "text-red-700"
                              }
                            >
                              • {key}: {value as string}
                            </div>
                          ),
                        )}
                      </div>
                    )}
                    {debugInfo.debug?.possibleCauses && (
                      <div className="text-xs">
                        <div className="font-semibold mb-1">
                          Possible Causes:
                        </div>
                        <ul className="list-disc list-inside space-y-1">
                          {debugInfo.debug.possibleCauses.map(
                            (cause: string, idx: number) => (
                              <li key={idx} className="text-red-600">
                                {cause}
                              </li>
                            ),
                          )}
                        </ul>
                      </div>
                    )}
                    {debugInfo.debug?.troubleshooting && (
                      <div className="text-xs">
                        <div className="font-semibold mb-1">
                          Troubleshooting Steps:
                        </div>
                        <ol className="list-decimal list-inside space-y-1">
                          {debugInfo.debug.troubleshooting.map(
                            (step: string, idx: number) => (
                              <li key={idx} className="text-orange-600">
                                {step}
                              </li>
                            ),
                          )}
                        </ol>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs font-mono bg-blue-100 p-3 rounded max-h-60 overflow-y-auto space-y-2">
                    {debugInfo.summary && (
                      <div className="mb-2 p-2 bg-white rounded">
                        <strong>Test Summary:</strong>{" "}
                        {debugInfo.summary.passedTests}/
                        {debugInfo.summary.totalTests} tests passed
                        {debugInfo.summary.failedTests > 0 && (
                          <span className="text-red-600 ml-2">
                            ({debugInfo.summary.failedTests} failed)
                          </span>
                        )}
                      </div>
                    )}

                    <div>
                      <strong>Environment:</strong>
                    </div>
                    {Object.entries(debugInfo.environment || {}).map(
                      ([key, value]) => (
                        <div
                          key={key}
                          className={
                            value.includes("✓")
                              ? "text-green-700"
                              : "text-red-600"
                          }
                        >
                          • {key}: {value as string}
                        </div>
                      ),
                    )}

                    <div className="mt-2">
                      <strong>Storage Tests:</strong>
                    </div>
                    <div>
                      • Buckets found: {debugInfo.storage?.buckets?.length || 0}
                    </div>
                    <div
                      className={
                        debugInfo.storage?.bucketExists
                          ? "text-green-700"
                          : "text-orange-600"
                      }
                    >
                      • AI Twin bucket exists:{" "}
                      {debugInfo.storage?.bucketExists ? "✓" : "✗"}
                    </div>
                    <div
                      className={
                        debugInfo.storage?.canCreateBucket
                          ? "text-green-700"
                          : "text-orange-600"
                      }
                    >
                      • Can create buckets:{" "}
                      {debugInfo.storage?.canCreateBucket ? "✓" : "✗"}
                    </div>

                    {debugInfo.storage?.testResults &&
                      debugInfo.storage.testResults.length > 0 && (
                        <div className="mt-2">
                          <strong>Test Results:</strong>
                          {debugInfo.storage.testResults.map(
                            (test: any, idx: number) => (
                              <div
                                key={idx}
                                className={
                                  test.success
                                    ? "text-green-700"
                                    : "text-red-600"
                                }
                              >
                                • {test.test}: {test.success ? "✓" : "✗"}
                                {test.duration ? `(${test.duration}ms)` : ""}
                                {test.error && ` - ${test.error}`}
                              </div>
                            ),
                          )}
                        </div>
                      )}

                    {debugInfo.storage?.bucketsError && (
                      <div className="text-red-600 mt-2">
                        • Storage Error: {debugInfo.storage.bucketsError}
                      </div>
                    )}

                    <div className="mt-2">
                      <strong>Replicate API:</strong>
                    </div>
                    <div
                      className={
                        debugInfo.replicate?.status?.includes("✓")
                          ? "text-green-700"
                          : "text-red-600"
                      }
                    >
                      • Status: {debugInfo.replicate?.status || "Unknown"}
                    </div>

                    <div className="mt-2">
                      <strong>Recommendations:</strong>
                    </div>
                    {debugInfo.recommendations?.map(
                      (rec: string, idx: number) => (
                        <div key={idx} className="text-orange-600">
                          • {rec}
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Step 1: Upload Training Photos */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  canProceedToPayment
                    ? "bg-green-500 text-white"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                {canProceedToPayment ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  "1"
                )}
              </div>
              Upload a ZIP File with Exactly 7 Clear Selfies
              <Badge variant={canProceedToPayment ? "default" : "secondary"}>
                ZIP Required
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-sm text-gray-600 bg-blue-50 p-4 rounded-lg border border-blue-200">
              <strong>Requirements:</strong> Create a ZIP file containing
              exactly 7 high-quality selfies. Use front-facing images with good
              lighting. Avoid filters, group pics, or sunglasses. Include
              various angles and expressions.
            </div>

            <div className="border-2 border-dashed border-gray-300 rounded-2xl p-8 text-center hover:border-purple-400 transition-colors">
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Drop your ZIP file here or click to browse
              </h3>
              <p className="text-gray-600 mb-4">
                Upload a ZIP file containing exactly 7 selfies (.jpg or .png)
                <br />
                <span className="text-sm text-purple-600">
                  Files are securely stored in your private folder
                </span>
              </p>
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600"
              >
                {isUploading ? "Uploading..." : "Choose ZIP File"}
              </Button>

              {isUploading && uploadProgress > 0 && (
                <div className="mt-4">
                  <Progress value={uploadProgress} className="w-full" />
                  <p className="text-sm text-gray-600 mt-2">
                    Uploading to your secure folder... {uploadProgress}%
                  </p>
                </div>
              )}
            </div>

            {uploadedImages.length > 0 && (
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                  <div>
                    <h3 className="font-semibold text-green-900">
                      ZIP File Uploaded Successfully!
                    </h3>
                    <p className="text-green-700 text-sm">
                      File: {uploadedImages[0].file.name} (
                      {(uploadedImages[0].file.size / (1024 * 1024)).toFixed(2)}{" "}
                      MB)
                    </p>
                  </div>
                  <button
                    onClick={() => removeImage(uploadedImages[0].id)}
                    className="ml-auto w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}

            {uploadedImages.length === 0 && (
              <Alert className="border-amber-200 bg-amber-50">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-700">
                  Please upload a ZIP file containing exactly 7 selfies to
                  proceed.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Step 2: Ready to Train (Payment Removed) */}
        <Card className={`mb-8 ${!canProceedToPayment ? "opacity-50" : ""}`}>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                <CheckCircle className="h-4 w-4" />
              </div>
              Ready to Create Your AI Twin
              <Badge className="bg-green-500">Free Access</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-green-50 p-6 rounded-lg border border-green-200">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-6 w-6 text-green-600" />
                <div>
                  <h3 className="font-semibold text-green-900">
                    No Payment Required!
                  </h3>
                  <p className="text-green-700">
                    Your AI twin training will be triggered via Pica passthrough
                    API and Make webhook integration.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Step 3: Train AI Twin */}
        <Card
          className={`mb-8 ${!canStartTraining && !isTraining && !trainingSuccess ? "opacity-50" : ""}`}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  trainingSuccess
                    ? "bg-green-500 text-white"
                    : isTraining
                      ? "bg-yellow-500 text-white"
                      : canStartTraining
                        ? "bg-purple-500 text-white"
                        : "bg-gray-200 text-gray-600"
                }`}
              >
                {trainingSuccess ? (
                  <CheckCircle className="h-4 w-4" />
                ) : isTraining ? (
                  "⏳"
                ) : canStartTraining ? (
                  "3"
                ) : (
                  <Lock className="h-4 w-4" />
                )}
              </div>
              Train Your AI Twin
              {isTraining && (
                <Badge className="bg-yellow-500">Training...</Badge>
              )}
              {trainingSuccess && (
                <Badge className="bg-green-500">Ready!</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {!isTraining && !trainingSuccess && (
              <>
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-700">
                    <strong>Training Process:</strong> This will trigger your AI
                    twin training via Pica passthrough API and Make webhook. The
                    system will use your uploaded photos and trigger word to
                    create a personalized AI model. Training typically takes
                    10-20 minutes.
                  </p>
                </div>
                <Button
                  onClick={startTraining}
                  disabled={!canStartTraining}
                  className="w-full bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 h-12"
                >
                  <Wand2 className="mr-2 h-5 w-5" />
                  Start AI Twin Training
                </Button>
              </>
            )}

            {isTraining && (
              <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-200">
                <div className="flex items-center gap-3 mb-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-yellow-600"></div>
                  <div>
                    <h3 className="font-semibold text-yellow-900">
                      Training Your AI Twin...
                    </h3>
                    <p className="text-yellow-700">
                      This usually takes 10-20 minutes. You can leave this page
                      and come back later.
                    </p>
                  </div>
                </div>
                {trainingId && (
                  <div className="text-xs text-yellow-600 font-mono bg-yellow-100 p-2 rounded">
                    Training ID: {trainingId}
                  </div>
                )}
              </div>
            )}

            {trainingSuccess && (
              <div className="bg-green-50 p-6 rounded-lg border border-green-200">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                  <div>
                    <h3 className="font-semibold text-green-900">
                      AI Twin Training Complete! 🎉
                    </h3>
                    <p className="text-green-700">
                      Your AI twin is ready! You can now generate unlimited
                      images using the form below.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Step 4: Generate with AI Twin */}
        {trainingSuccess && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center text-sm font-bold text-white">
                  4
                </div>
                Generate Images with Your AI Twin
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Trigger Word (Your AI Twin Name)
                </label>
                <Input
                  value={triggerWord}
                  onChange={(e) => setTriggerWord(e.target.value)}
                  placeholder="Enter your trigger word (e.g., your username)"
                  className="w-full md:w-80"
                />
                <p className="text-xs text-gray-500 mt-1">
                  This is how your AI twin will be referenced in prompts.
                  Default: {user?.email?.split("@")[0] || "username"}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Image Ratio (Optional)
                </label>
                <Select value={selectedRatio} onValueChange={setSelectedRatio}>
                  <SelectTrigger className="w-full md:w-80">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {aspectRatios.map((ratio) => (
                      <SelectItem key={ratio.value} value={ratio.value}>
                        {ratio.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Transformation Prompt
                </label>
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={`Enter your transformation prompt here…
Example: wearing a white fur coat in Paris, ultra realistic, trending on Instagram

Note: Your trigger word "${triggerWord || user?.email?.split("@")[0] || "username"}" will be automatically added`}
                  className="min-h-24 resize-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Your AI twin will be referenced as{" "}
                  {triggerWord || user?.email?.split("@")[0] || "username"} in
                  the prompt
                </p>
              </div>

              <Button
                onClick={handleGenerate}
                disabled={isGenerating || !prompt.trim()}
                className="w-full bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 h-12"
              >
                <Wand2 className="mr-2 h-5 w-5" />
                {isGenerating
                  ? "Generating Your AI Twin Image..."
                  : "Generate Image"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* User Files Manager */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <ImageIcon className="h-6 w-6 text-blue-600" />
              Your Secure File Storage
              <Badge variant="secondary">{userFiles.length} files</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingFiles ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600">
                  Loading your files...
                </span>
              </div>
            ) : userFiles.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <ImageIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No files uploaded yet. Upload your first ZIP file above!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {userFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <ImageIcon className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{file.name}</p>
                        <p className="text-sm text-gray-500">
                          {(file.metadata?.size / (1024 * 1024))?.toFixed(2) ||
                            "0"}{" "}
                          MB •{new Date(file.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadUserFile(file)}
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteUserFile(file)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Twin Gallery */}
        {generatedImages.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-3">
                  <ImageIcon className="h-6 w-6 text-purple-600" />
                  Your AI Twin Gallery
                  <Badge variant="secondary">
                    {generatedImages.length} images
                  </Badge>
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={bulkDownload}
                    disabled={generatedImages.length === 0}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    {selectedImages.length > 0
                      ? `Download Selected (${selectedImages.length})`
                      : "Download All"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {generatedImages.map((image) => (
                  <div
                    key={image.id}
                    className="group relative bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
                  >
                    <div className="relative">
                      <img
                        src={image.url}
                        alt="AI Twin"
                        className="w-full h-64 object-cover"
                      />
                      <div className="absolute top-2 left-2">
                        <Checkbox
                          checked={selectedImages.includes(image.id)}
                          onCheckedChange={() => toggleImageSelection(image.id)}
                          className="bg-white/80 backdrop-blur-sm"
                        />
                      </div>
                      <div className="absolute top-2 right-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="bg-white/80 backdrop-blur-sm hover:bg-white/90"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() =>
                                downloadImage(
                                  image.url,
                                  `ai-twin-${image.id}.jpg`,
                                )
                              }
                            >
                              <Download className="mr-2 h-4 w-4" />
                              Download
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => alert(`Prompt: ${image.prompt}`)}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Prompt
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => deleteGeneratedImage(image.id)}
                              className="text-red-600 focus:text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                        {image.prompt}
                      </p>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <Badge variant="outline">{image.ratio}</Badge>
                        <span>
                          {new Date(image.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
