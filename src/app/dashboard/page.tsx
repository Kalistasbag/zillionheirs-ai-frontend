"use client";

import DashboardNavbar from "@/components/dashboard-navbar";
import { createClient } from "../../../supabase/client";
import {
  Image,
  Video,
  Users,
  BookOpen,
  Download,
  Eye,
  Trash2,
  MoreVertical,
  Filter,
  Calendar,
  Palette,
  Zap,
  Activity,
  CreditCard,
  Target,
  TrendingUp,
  LogIn,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SubscriptionCheck } from "@/components/subscription-check";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";

interface Asset {
  id: string;
  type: "image" | "video" | "logo" | "ebook" | "ai-twin";
  title: string;
  thumbnail: string;
  createdAt: string;
  prompt?: string;
  downloadUrl?: string;
  metadata?: {
    aspectRatio?: string;
    tone?: string;
    dimensions?: string;
  };
}

interface UserStats {
  totalAssets: number;
  assetsThisWeek: number;
  aiToolsUsed: number;
  totalSessions: number;
  imageCount: number;
  videoCount: number;
  ebookCount: number;
  aiTwinCount: number;
  logoCount: number;
  creditsUsedThisMonth: number;
  totalMonthlyCredits: number;
  subscription: string;
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [firstName, setFirstName] = useState("Creator");
  const [isLoading, setIsLoading] = useState(true);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [filteredAssets, setFilteredAssets] = useState<Asset[]>([]);
  const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
  const [filterType, setFilterType] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [userStats, setUserStats] = useState<UserStats | null>(null);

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
      // Extract first name from user metadata or email
      const extractedFirstName =
        currentUser.user_metadata?.full_name?.split(" ")[0] ||
        currentUser.email?.split("@")[0] ||
        "Creator";
      setFirstName(extractedFirstName);
      setIsLoading(false);
    }

    fetchUser();
  }, [router]);

  useEffect(() => {
    // Load user-specific assets and stats from database
    loadAssets();
    loadUserStats();
  }, [user]);

  useEffect(() => {
    // Filter and sort assets
    let filtered = assets;

    // Apply type filter
    if (filterType !== "all") {
      filtered = filtered.filter((asset) => asset.type === filterType);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      if (sortBy === "newest") {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      } else if (sortBy === "oldest") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      } else if (sortBy === "name") {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });

    setFilteredAssets(filtered);
  }, [assets, filterType, sortBy]);

  const loadAssets = async () => {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setAssets([]);
        return;
      }

      // Call the Edge Function to get user-specific assets
      const { data: userAssets, error } = await supabase.functions.invoke(
        "supabase-functions-get-user-assets",
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      );

      if (error) {
        console.error("Error fetching user assets:", error);
        setAssets([]);
        return;
      }

      setAssets(userAssets || []);
    } catch (error) {
      console.error("Error loading assets:", error);
      setAssets([]);
    }
  };

  const loadUserStats = async () => {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setUserStats(null);
        return;
      }

      // Call the Edge Function to get user statistics
      const { data: stats, error } = await supabase.functions.invoke(
        "supabase-functions-get-user-stats",
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      );

      if (error) {
        console.error("Error fetching user stats:", error);
        setUserStats(null);
        return;
      }

      setUserStats(stats);
    } catch (error) {
      console.error("Error loading user stats:", error);
      setUserStats(null);
    }
  };

  const getAssetIcon = (type: string) => {
    switch (type) {
      case "image":
        return <Image className="h-4 w-4" />;
      case "video":
        return <Video className="h-4 w-4" />;
      case "logo":
        return <Palette className="h-4 w-4" />;
      case "ai-twin":
        return <Users className="h-4 w-4" />;
      case "ebook":
        return <BookOpen className="h-4 w-4" />;
      default:
        return <Image className="h-4 w-4" />;
    }
  };

  const getAssetTypeLabel = (type: string) => {
    switch (type) {
      case "image":
        return "Image";
      case "video":
        return "Video";
      case "logo":
        return "Logo";
      case "ai-twin":
        return "AI Twin";
      case "ebook":
        return "E-Book";
      default:
        return "Asset";
    }
  };

  const getAssetRoute = (type: string) => {
    switch (type) {
      case "image":
        return "/dashboard/image-generator";
      case "video":
        return "/dashboard/ai-video";
      case "logo":
        return "/dashboard/ai-logo";
      case "ai-twin":
        return "/dashboard/ai-twin";
      case "ebook":
        return "/dashboard/ai-ebook";
      default:
        return "/dashboard";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60),
    );

    if (diffInHours < 1) {
      return "Just now";
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else if (diffInHours < 168) {
      const days = Math.floor(diffInHours / 24);
      return `${days}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const handleAssetSelect = (assetId: string) => {
    setSelectedAssets((prev) =>
      prev.includes(assetId)
        ? prev.filter((id) => id !== assetId)
        : [...prev, assetId],
    );
  };

  const handleBulkDownload = () => {
    // Download selected assets
    selectedAssets.forEach((assetId) => {
      const asset = assets.find((a) => a.id === assetId);
      if (asset && asset.downloadUrl) {
        // Create a temporary link to download the asset
        const link = document.createElement("a");
        link.href = asset.downloadUrl;
        link.download = `${asset.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.${asset.type === "video" ? "mp4" : "png"}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    });
    setSelectedAssets([]);
  };

  const handleDeleteAsset = (assetId: string) => {
    setAssets((prev) => prev.filter((asset) => asset.id !== assetId));
    setSelectedAssets((prev) => prev.filter((id) => id !== assetId));
  };

  const handleViewAsset = (asset: Asset) => {
    // Open asset in a modal or new tab
    if (asset.downloadUrl || asset.thumbnail) {
      window.open(asset.downloadUrl || asset.thumbnail, "_blank");
    }
  };

  const handleOpenInApp = (asset: Asset) => {
    router.push(getAssetRoute(asset.type));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <SubscriptionCheck>
      <DashboardNavbar />
      <div className="min-h-screen bg-gray-50">
        {/* Left Sidebar Navigation */}
        <div className="fixed left-0 top-16 h-full w-64 bg-white/80 backdrop-blur-sm border-r border-gray-200 z-40">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              AI Tools
            </h2>
            <nav className="space-y-2">
              <button
                onClick={() => router.push("/dashboard/image-generator")}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <Image className="h-5 w-5" />
                <span>AI Image Generator</span>
              </button>
              <button
                onClick={() => router.push("/dashboard/ai-video")}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <Video className="h-5 w-5" />
                <span>AI Video Generator</span>
              </button>
              <button
                onClick={() => router.push("/dashboard/ai-logo")}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <Palette className="h-5 w-5" />
                <span>AI Logo Generator</span>
              </button>
              <button
                onClick={() => router.push("/dashboard/ai-twin")}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <Users className="h-5 w-5" />
                <span>AI Twin Studio</span>
              </button>
              <button
                onClick={() => router.push("/dashboard/ai-ebook")}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <BookOpen className="h-5 w-5" />
                <span>AI Ebook Generator</span>
              </button>
            </nav>
          </div>
        </div>
        <div className="ml-64 max-w-7xl mx-auto px-6 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="mb-6">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Welcome back, {firstName}!
              </h1>
              <p className="text-lg text-gray-600">
                Your personal AI-generated content gallery
              </p>
            </div>

            {/* iOS-Style Stats Section */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-4 mb-8">
              {/* Total Assets Created */}
              <Card className="bg-gradient-to-br from-[#8146FF]/10 to-[#8146FF]/20 border-[#8146FF]/30 hover:shadow-lg transition-all duration-300 rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 bg-[#8146FF] rounded-full mb-2 shadow-md">
                      <Target className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-xs font-medium text-[#8146FF] mb-1">
                      Total Assets
                    </p>
                    <p className="text-xl font-bold text-gray-900">
                      {userStats?.totalAssets || 0}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Assets This Week */}
              <Card className="bg-gradient-to-br from-[#24C089]/10 to-[#24C089]/20 border-[#24C089]/30 hover:shadow-lg transition-all duration-300 rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 bg-[#24C089] rounded-full mb-2 shadow-md">
                      <TrendingUp className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-xs font-medium text-[#24C089] mb-1">
                      This Week
                    </p>
                    <p className="text-xl font-bold text-gray-900">
                      {userStats?.assetsThisWeek || 0}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* AI Tools Used */}
              <Card className="bg-gradient-to-br from-[#3A8DFF]/10 to-[#3A8DFF]/20 border-[#3A8DFF]/30 hover:shadow-lg transition-all duration-300 rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 bg-[#3A8DFF] rounded-full mb-2 shadow-md">
                      <Zap className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-xs font-medium text-[#3A8DFF] mb-1">
                      AI Tools Used
                    </p>
                    <p className="text-xl font-bold text-gray-900">
                      {userStats?.aiToolsUsed || 0}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Total Logins */}
              <Card className="bg-gradient-to-br from-[#8146FF]/10 to-[#8146FF]/20 border-[#8146FF]/30 hover:shadow-lg transition-all duration-300 rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 bg-[#8146FF] rounded-full mb-2 shadow-md">
                      <LogIn className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-xs font-medium text-[#8146FF] mb-1">
                      Total Logins
                    </p>
                    <p className="text-xl font-bold text-gray-900">
                      {userStats?.totalSessions || 0}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Videos Generated */}
              <Card className="bg-gradient-to-br from-[#3A8DFF]/10 to-[#3A8DFF]/20 border-[#3A8DFF]/30 hover:shadow-lg transition-all duration-300 rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 bg-[#3A8DFF] rounded-full mb-2 shadow-md">
                      <Video className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-xs font-medium text-[#3A8DFF] mb-1">
                      Videos
                    </p>
                    <p className="text-xl font-bold text-gray-900">
                      {userStats?.videoCount || 0}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Images Generated */}
              <Card className="bg-gradient-to-br from-[#24C089]/10 to-[#24C089]/20 border-[#24C089]/30 hover:shadow-lg transition-all duration-300 rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 bg-[#24C089] rounded-full mb-2 shadow-md">
                      <Image className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-xs font-medium text-[#24C089] mb-1">
                      Images
                    </p>
                    <p className="text-xl font-bold text-gray-900">
                      {userStats?.imageCount || 0}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* E-Books Generated */}
              <Card className="bg-gradient-to-br from-[#8146FF]/10 to-[#8146FF]/20 border-[#8146FF]/30 hover:shadow-lg transition-all duration-300 rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 bg-[#8146FF] rounded-full mb-2 shadow-md">
                      <BookOpen className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-xs font-medium text-[#8146FF] mb-1">
                      E-Books
                    </p>
                    <p className="text-xl font-bold text-gray-900">
                      {userStats?.ebookCount || 0}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* AI Twins Generated */}
              <Card className="bg-gradient-to-br from-[#3A8DFF]/10 to-[#3A8DFF]/20 border-[#3A8DFF]/30 hover:shadow-lg transition-all duration-300 rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 bg-[#3A8DFF] rounded-full mb-2 shadow-md">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-xs font-medium text-[#3A8DFF] mb-1">
                      AI Twins
                    </p>
                    <p className="text-xl font-bold text-gray-900">
                      {userStats?.aiTwinCount || 0}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Monthly Credit Usage */}
              <Card className="bg-gradient-to-br from-[#24C089]/10 to-[#24C089]/20 border-[#24C089]/30 hover:shadow-lg transition-all duration-300 rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 bg-[#24C089] rounded-full mb-2 shadow-md">
                      <CreditCard className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-xs font-medium text-[#24C089] mb-1">
                      Monthly Credits
                    </p>
                    <p className="text-sm font-bold text-gray-900">
                      {userStats?.creditsUsedThisMonth || 0} /{" "}
                      {userStats?.totalMonthlyCredits || 100}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Filters Only */}
            <div className="flex justify-end gap-3 mb-6">
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-40 h-12 rounded-2xl border-gray-200 focus:border-[#8146FF] focus:ring-[#8146FF]">
                  <Filter className="h-4 w-4 mr-2 text-[#8146FF]" />
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="image">Images</SelectItem>
                  <SelectItem value="video">Videos</SelectItem>
                  <SelectItem value="logo">Logos</SelectItem>
                  <SelectItem value="ai-twin">AI Twins</SelectItem>
                  <SelectItem value="ebook">E-Books</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40 h-12 rounded-2xl border-gray-200 focus:border-[#3A8DFF] focus:ring-[#3A8DFF]">
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                  <SelectItem value="name">Name A-Z</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Bulk Actions */}
            {selectedAssets.length > 0 && (
              <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-2xl p-4 mb-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">
                    {selectedAssets.length} asset
                    {selectedAssets.length > 1 ? "s" : ""} selected
                  </span>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleBulkDownload}
                      className="bg-[#8146FF] hover:bg-[#8146FF]/90 text-white rounded-xl"
                      size="sm"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Selected
                    </Button>
                    <Button
                      onClick={() => setSelectedAssets([])}
                      variant="ghost"
                      size="sm"
                      className="rounded-xl hover:bg-gray-100"
                    >
                      Clear Selection
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Assets Grid */}
          {filteredAssets.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Image className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {filterType !== "all" ? "No assets found" : "No assets yet"}
              </h3>
              <p className="text-gray-600 mb-6">
                {filterType !== "all"
                  ? "Try adjusting your filters"
                  : "Start creating amazing content with our AI tools"}
              </p>
              {filterType === "all" && (
                <Button
                  onClick={() => router.push("/dashboard/image-generator")}
                  className="bg-gradient-to-r from-[#3A8DFF] to-[#8146FF] hover:from-[#3A8DFF]/90 hover:to-[#8146FF]/90 text-white rounded-2xl"
                >
                  Create Your First Asset
                </Button>
              )}
            </div>
          ) : (
            <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-6 space-y-6">
              {filteredAssets.map((asset) => (
                <Card
                  key={asset.id}
                  className="group relative overflow-hidden hover:shadow-ios-lg transition-all duration-300 ios-card-hover bg-white/80 backdrop-blur-sm border-gray-100/50 break-inside-avoid mb-6"
                >
                  <div className="relative">
                    <div className="aspect-auto overflow-hidden">
                      <img
                        src={asset.thumbnail}
                        alt={asset.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>

                    {/* Selection Checkbox */}
                    <div className="absolute top-2 left-2">
                      <Checkbox
                        checked={selectedAssets.includes(asset.id)}
                        onCheckedChange={() => handleAssetSelect(asset.id)}
                        className="bg-white/80 backdrop-blur-sm border-white shadow-sm"
                      />
                    </div>

                    {/* Asset Type Badge */}
                    <div className="absolute top-2 right-2">
                      <Badge
                        className={`text-white border-0 text-xs px-2 py-1 ${
                          asset.type === "image"
                            ? "bg-[#24C089]"
                            : asset.type === "video"
                              ? "bg-[#3A8DFF]"
                              : asset.type === "logo"
                                ? "bg-[#8146FF]"
                                : asset.type === "ai-twin"
                                  ? "bg-[#3A8DFF]"
                                  : "bg-[#8146FF]"
                        }`}
                      >
                        {getAssetIcon(asset.type)}
                        <span className="ml-1">
                          {getAssetTypeLabel(asset.type)}
                        </span>
                      </Badge>
                    </div>

                    {/* Actions Menu */}
                    <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="bg-white/80 backdrop-blur-sm hover:bg-white/90 rounded-full shadow-sm"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem
                            onClick={() => handleViewAsset(asset)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Full Size
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              if (asset.downloadUrl) {
                                const link = document.createElement("a");
                                link.href = asset.downloadUrl;
                                link.download = `${asset.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.${asset.type === "video" ? "mp4" : "png"}`;
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              }
                            }}
                          >
                            <Download className="mr-2 h-4 w-4" />
                            Download
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleOpenInApp(asset)}
                          >
                            {getAssetIcon(asset.type)}
                            <span className="ml-2">
                              Open in {getAssetTypeLabel(asset.type)} Tool
                            </span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDeleteAsset(asset.id)}
                            className="text-red-600 focus:text-red-600"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  <CardContent className="p-4">
                    <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-1">
                      {asset.title}
                    </h3>
                    {asset.prompt && (
                      <p className="text-xs text-gray-600 mb-2 line-clamp-2">
                        {asset.prompt}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(asset.createdAt)}
                      </span>
                      {asset.metadata?.aspectRatio && (
                        <Badge
                          variant="outline"
                          className="text-xs px-1 py-0 h-5 border-[#8146FF]/30 text-[#8146FF]"
                        >
                          {asset.metadata.aspectRatio}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </SubscriptionCheck>
  );
}
