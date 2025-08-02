"use client";

import { createClient } from "../../../../supabase/client";
import { useRouter } from "next/navigation";
import DashboardNavbar from "@/components/dashboard-navbar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Image,
  Video,
  Mic,
  Users,
  Download,
  ExternalLink,
  Search,
  Filter,
  Calendar,
  Trash2,
  Eye,
  MoreHorizontal,
  X,
  Archive,
  Palette,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useState, useEffect } from "react";

declare global {
  interface Window {
    JSZip: any;
  }
}

interface AIResult {
  id: string;
  generator_type: string;
  prompt: string | null;
  result_url: string | null;
  status: string;
  model_used: string;
  created_at: string;
  metadata: any;
}

export default function ProjectsPage() {
  const [aiResults, setAiResults] = useState<AIResult[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(
    new Set(),
  );
  const [downloadFormat, setDownloadFormat] = useState<string>("original");
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      const supabase = createClient();

      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      if (!currentUser) {
        router.push("/sign-in");
        return;
      }

      setUser(currentUser);

      // Fetch user's AI results
      const { data: projects, error } = await supabase
        .from("ai_results")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching projects:", error);
      }

      setAiResults(projects || []);
      setIsLoading(false);
    }

    fetchData();
  }, [router]);

  // Group projects by type for stats
  const projectStats = {
    total: aiResults.length,
    images: aiResults.filter((p) => p.generator_type === "image").length,
    videos: aiResults.filter((p) => p.generator_type === "video").length,
    logos: aiResults.filter((p) => p.generator_type === "logo").length,
    twins: aiResults.filter((p) => p.generator_type === "twin").length,
  };

  const handleSelectProject = (projectId: string) => {
    const newSelected = new Set(selectedProjects);
    if (newSelected.has(projectId)) {
      newSelected.delete(projectId);
    } else {
      newSelected.add(projectId);
    }
    setSelectedProjects(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedProjects.size === aiResults.length) {
      setSelectedProjects(new Set());
    } else {
      setSelectedProjects(new Set(aiResults.map((p) => p.id)));
    }
  };

  const handleBulkDownload = async () => {
    const selectedItems = aiResults.filter((project) =>
      selectedProjects.has(project.id),
    );

    if (selectedItems.length === 0) return;

    try {
      // Create a zip file with all selected items
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();

      for (const project of selectedItems) {
        if (project.result_url) {
          try {
            const response = await fetch(project.result_url);
            const blob = await response.blob();
            const extension =
              project.generator_type === "image"
                ? ".jpg"
                : project.generator_type === "video"
                  ? ".mp4"
                  : project.generator_type === "audio"
                    ? ".mp3"
                    : ".file";
            const filename = `${project.prompt?.slice(0, 50) || "untitled"}_${project.id}${extension}`;
            zip.file(filename, blob);
          } catch (error) {
            console.error(`Failed to download ${project.id}:`, error);
          }
        }
      }

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = `zillionheirs-projects-${new Date().toISOString().split("T")[0]}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Clear selection after download
      setSelectedProjects(new Set());
    } catch (error) {
      console.error("Bulk download failed:", error);
      alert("Download failed. Please try again.");
    }
  };

  const clearSelection = () => {
    setSelectedProjects(new Set());
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "image":
        return <Image className="h-4 w-4" />;
      case "video":
        return <Video className="h-4 w-4" />;
      case "logo":
        return <Palette className="h-4 w-4" />;
      case "twin":
        return <Users className="h-4 w-4" />;
      default:
        return <Image className="h-4 w-4" />;
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case "image":
        return "bg-pink-100 text-pink-700 border-pink-200";
      case "video":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "logo":
        return "bg-green-100 text-green-700 border-green-200";
      case "twin":
        return "bg-purple-100 text-purple-700 border-purple-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading projects...</p>
        </div>
      </div>
    );
  }

  return (
      <div className="min-h-screen bg-gray-50">
        <DashboardNavbar />

        {/* Bulk Actions Bar */}
        {selectedProjects.size > 0 && (
          <div className="bg-primary/10 border-b border-primary/20 px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={selectedProjects.size === aiResults.length}
                    onCheckedChange={handleSelectAll}
                  />
                  <span className="text-sm font-medium text-primary">
                    {selectedProjects.size} of {aiResults.length} selected
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearSelection}
                  className="text-primary hover:text-primary/80"
                >
                  <X className="h-4 w-4 mr-1" />
                  Clear
                </Button>
              </div>
              <div className="flex items-center gap-3">
                <Select
                  value={downloadFormat}
                  onValueChange={setDownloadFormat}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="original">Original Format</SelectItem>
                    <SelectItem value="zip">ZIP Archive</SelectItem>
                    <SelectItem value="pdf">PDF Collection</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  onClick={handleBulkDownload}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download Selected ({selectedProjects.size})
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="flex h-screen bg-gray-50">
          {/* Left Sidebar */}
          <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Zillionheirs AI
              </h2>
            </div>

            <nav className="flex-1 px-4 pb-4 space-y-1">
              <a
                href="/dashboard"
                className="text-gray-700 hover:bg-gray-100 flex items-center px-3 py-2 text-sm font-medium rounded-lg"
              >
                <Image className="mr-3 h-5 w-5" />
                Dashboard
              </a>
              <a
                href="#"
                className="text-gray-700 hover:bg-gray-100 flex items-center px-3 py-2 text-sm font-medium rounded-lg"
              >
                <Image className="mr-3 h-5 w-5" />
                AI Image Generator
              </a>
              <a
                href="/dashboard/ai-video"
                className="text-gray-700 hover:bg-gray-100 flex items-center px-3 py-2 text-sm font-medium rounded-lg"
              >
                <Video className="mr-3 h-5 w-5" />
                AI Video Creator
              </a>
              <a
                href="/dashboard/ai-logo"
                className="text-gray-700 hover:bg-gray-100 flex items-center px-3 py-2 text-sm font-medium rounded-lg"
              >
                <Palette className="mr-3 h-5 w-5" />
                AI Logo Generator
              </a>
              <a
                href="#"
                className="text-gray-700 hover:bg-gray-100 flex items-center px-3 py-2 text-sm font-medium rounded-lg"
              >
                <Users className="mr-3 h-5 w-5" />
                AI Twin Studio
              </a>

              <Separator className="my-4" />

              <a
                href="/dashboard/projects"
                className="bg-primary/10 text-primary border-r-2 border-primary flex items-center px-3 py-2 text-sm font-medium rounded-l-lg"
              >
                <Image className="mr-3 h-5 w-5" />
                My Projects
              </a>
              <a
                href="#"
                className="text-gray-700 hover:bg-gray-100 flex items-center px-3 py-2 text-sm font-medium rounded-lg"
              >
                <Image className="mr-3 h-5 w-5" />
                Billing & Plan
              </a>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 overflow-auto">
            <div className="p-8">
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  My Projects
                </h1>
                <p className="text-gray-600">
                  Manage and organize all your AI-generated content
                </p>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
                <Card className="bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-700">
                      Total Projects
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-gray-900">
                      {projectStats.total}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-pink-50 to-pink-100 border-pink-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-pink-700 flex items-center gap-2">
                      <Image className="h-4 w-4" />
                      Images
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-pink-900">
                      {projectStats.images}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-blue-700 flex items-center gap-2">
                      <Video className="h-4 w-4" />
                      Videos
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-blue-900">
                      {projectStats.videos}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-green-700 flex items-center gap-2">
                      <Palette className="h-4 w-4" />
                      Logos
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-900">
                      {projectStats.logos}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-purple-700 flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      AI Twins
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-purple-900">
                      {projectStats.twins}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Filters and Search */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={
                      selectedProjects.size === aiResults.length &&
                      aiResults.length > 0
                    }
                    onCheckedChange={handleSelectAll}
                  />
                  <span className="text-sm text-gray-600">Select All</span>
                </div>
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input placeholder="Search projects..." className="pl-10" />
                </div>
                <Select defaultValue="all">
                  <SelectTrigger className="w-full sm:w-48">
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="image">Images</SelectItem>
                    <SelectItem value="video">Videos</SelectItem>
                    <SelectItem value="logo">Logos</SelectItem>
                    <SelectItem value="twin">AI Twins</SelectItem>
                  </SelectContent>
                </Select>
                <Select defaultValue="newest">
                  <SelectTrigger className="w-full sm:w-48">
                    <Calendar className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="oldest">Oldest First</SelectItem>
                    <SelectItem value="type">By Type</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Projects Grid */}
              {aiResults.length === 0 ? (
                <Card className="p-12 text-center">
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                      <Image className="h-8 w-8 text-gray-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        No projects yet
                      </h3>
                      <p className="text-gray-600 mb-4">
                        Start creating amazing content with our AI tools
                      </p>
                      <Button asChild>
                        <a href="/dashboard">Create Your First Project</a>
                      </Button>
                    </div>
                  </div>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {aiResults.map((project) => (
                    <Card
                      key={project.id}
                      className={`group hover:shadow-lg transition-all ${
                        selectedProjects.has(project.id)
                          ? "ring-2 ring-primary bg-primary/5"
                          : ""
                      }`}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={selectedProjects.has(project.id)}
                              onCheckedChange={() =>
                                handleSelectProject(project.id)
                              }
                            />
                            {getTypeIcon(project.generator_type)}
                            <Badge
                              variant="outline"
                              className={getTypeBadgeColor(
                                project.generator_type,
                              )}
                            >
                              {project.generator_type}
                            </Badge>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>
                                <Eye className="mr-2 h-4 w-4" />
                                View
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Download className="mr-2 h-4 w-4" />
                                Download
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <ExternalLink className="mr-2 h-4 w-4" />
                                Open in New Tab
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <CardTitle className="text-base line-clamp-2">
                          {project.prompt || "Untitled Project"}
                        </CardTitle>
                        <CardDescription className="text-xs">
                          {formatDate(project.created_at)}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {project.result_url && (
                          <div className="mb-4">
                            {project.generator_type === "image" ? (
                              <img
                                src={project.result_url}
                                alt={project.prompt || "Generated content"}
                                className="w-full h-32 object-cover rounded-lg"
                              />
                            ) : project.generator_type === "video" ? (
                              <video
                                src={project.result_url}
                                className="w-full h-32 object-cover rounded-lg"
                                controls={false}
                                muted
                              />
                            ) : (
                              <div className="w-full h-32 bg-gray-100 rounded-lg flex items-center justify-center">
                                {getTypeIcon(project.generator_type)}
                              </div>
                            )}
                          </div>
                        )}
                        <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                          <span>Model: {project.model_used}</span>
                          <Badge
                            variant={
                              project.status === "completed"
                                ? "default"
                                : "secondary"
                            }
                            className="text-xs"
                          >
                            {project.status}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" className="flex-1">
                            <Eye className="mr-2 h-3 w-3" />
                            View
                          </Button>
                          <Button size="sm" variant="outline">
                            <Download className="h-3 w-3" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
