"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DashboardNavbar from "@/components/dashboard-navbar";
import BackToDashboardButton from "@/components/back-to-dashboard-button";
import {
  BookOpen,
  Download,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Calendar,
  Trash2,
  MoreVertical,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Chapter {
  title: string;
  content: string;
  preview: string;
}

interface EBook {
  id: string;
  topic: string;
  tone: string;
  title: string;
  chapters: Chapter[];
  coverImageUrl: string;
  createdAt: Date;
  pdfUrl?: string;
}

export default function AIEBookGenerator() {
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("professional");
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentEBook, setCurrentEBook] = useState<EBook | null>(null);
  const [expandedChapters, setExpandedChapters] = useState<string[]>([]);
  const [ebookHistory, setEbookHistory] = useState<EBook[]>([
    {
      id: "1",
      topic: "How to start a lash business in college",
      title: "The Ultimate Guide to Starting a Lash Business in College",
      tone: "Professional",
      chapters: [
        {
          title: "Getting Started with Your Lash Business",
          content:
            "Starting a lash business while in college can be an incredibly rewarding venture that not only provides financial independence but also sets the foundation for a thriving career in the beauty industry. This comprehensive guide will walk you through every step of the process, from initial planning to scaling your business.\n\nThe beauty industry has experienced tremendous growth over the past decade, with lash extensions becoming one of the most sought-after services. As a college student, you have unique advantages including flexibility in scheduling, access to a diverse client base, and the energy to build something from the ground up.",
          preview:
            "Starting a lash business while in college can be an incredibly rewarding venture that not only provides financial independence but also sets the foundation for a thriving career in the beauty industry.",
        },
        {
          title: "Understanding the Beauty Industry Market",
          content:
            "The beauty industry is a multi-billion dollar market that continues to grow year over year. Understanding market trends, customer demographics, and competitive landscape is crucial for success.",
          preview:
            "The beauty industry is a multi-billion dollar market that continues to grow year over year.",
        },
        {
          title: "Essential Equipment and Supplies",
          content:
            "Quality equipment is the foundation of any successful lash business. From tweezers to adhesives, every tool plays a crucial role in delivering professional results.",
          preview:
            "Quality equipment is the foundation of any successful lash business.",
        },
        {
          title: "Building Your Skills and Certification",
          content:
            "Professional certification and continuous skill development are essential for building credibility and delivering exceptional service to your clients.",
          preview:
            "Professional certification and continuous skill development are essential for building credibility.",
        },
        {
          title: "Setting Up Your Business Structure",
          content:
            "Establishing the right business structure, obtaining necessary licenses, and setting up proper accounting systems are crucial first steps.",
          preview:
            "Establishing the right business structure, obtaining necessary licenses, and setting up proper accounting systems.",
        },
        {
          title: "Marketing to College Students",
          content:
            "College campuses offer unique marketing opportunities. Learn how to effectively reach and engage your target demographic.",
          preview: "College campuses offer unique marketing opportunities.",
        },
        {
          title: "Pricing Your Services Competitively",
          content:
            "Setting the right prices is crucial for profitability while remaining competitive in your local market.",
          preview:
            "Setting the right prices is crucial for profitability while remaining competitive.",
        },
        {
          title: "Managing Time Between Studies and Business",
          content:
            "Balancing academic responsibilities with business operations requires careful planning and time management strategies.",
          preview:
            "Balancing academic responsibilities with business operations requires careful planning.",
        },
        {
          title: "Building a Client Base",
          content:
            "Developing a loyal customer base through exceptional service, referral programs, and strategic networking.",
          preview:
            "Developing a loyal customer base through exceptional service and strategic networking.",
        },
        {
          title: "Scaling Your Business for Growth",
          content:
            "Learn strategies for expanding your services, hiring staff, and growing your business beyond college.",
          preview:
            "Learn strategies for expanding your services, hiring staff, and growing your business.",
        },
      ],
      coverImageUrl:
        "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400&q=80",
      createdAt: new Date("2024-01-15"),
      pdfUrl: "/sample-ebook.pdf",
    },
    {
      id: "2",
      topic: "Digital Marketing for Small Businesses",
      title: "Digital Marketing Mastery for Small Business Owners",
      tone: "Conversational",
      chapters: [
        {
          title: "Digital Marketing Fundamentals",
          content:
            "Hey there, fellow entrepreneur! Let's talk about digital marketing – but not in that boring, textbook way. We're going to dive into the real, practical stuff that actually works for small businesses like yours.",
          preview:
            "Hey there, fellow entrepreneur! Let's talk about digital marketing in a practical way.",
        },
        {
          title: "Building Your Online Presence",
          content:
            "Your online presence is your digital storefront. It's often the first impression potential customers have of your business.",
          preview:
            "Your online presence is your digital storefront and first impression.",
        },
        {
          title: "Social Media Strategy That Works",
          content:
            "Social media isn't just about posting pretty pictures. It's about building relationships and driving real business results.",
          preview:
            "Social media isn't just about posting pretty pictures – it's about building relationships.",
        },
        {
          title: "Content Marketing Essentials",
          content:
            "Content marketing is the art of creating valuable, relevant content that attracts and engages your target audience.",
          preview:
            "Content marketing is the art of creating valuable, relevant content.",
        },
        {
          title: "Email Marketing for Small Business",
          content:
            "Email marketing remains one of the highest ROI marketing channels when done correctly.",
          preview:
            "Email marketing remains one of the highest ROI marketing channels.",
        },
        {
          title: "Search Engine Optimization (SEO)",
          content:
            "SEO helps your business get found online when people are searching for what you offer.",
          preview:
            "SEO helps your business get found online when people are searching.",
        },
        {
          title: "Pay-Per-Click Advertising",
          content:
            "PPC advertising can provide immediate visibility and traffic when organic reach isn't enough.",
          preview:
            "PPC advertising can provide immediate visibility and traffic.",
        },
        {
          title: "Analytics and Measurement",
          content:
            "What gets measured gets managed. Learn how to track and analyze your marketing performance.",
          preview:
            "What gets measured gets managed – learn to track your marketing performance.",
        },
        {
          title: "Customer Relationship Management",
          content:
            "Building and maintaining strong customer relationships is the key to long-term business success.",
          preview:
            "Building strong customer relationships is key to long-term success.",
        },
        {
          title: "Automation Tools and Systems",
          content:
            "Marketing automation can help you scale your efforts and provide consistent customer experiences.",
          preview:
            "Marketing automation helps you scale your efforts and provide consistent experiences.",
        },
      ],
      coverImageUrl:
        "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&q=80",
      createdAt: new Date("2024-01-10"),
      pdfUrl: "/sample-ebook-2.pdf",
    },
  ]);
  const [selectedEbooks, setSelectedEbooks] = useState<string[]>([]);

  const toneOptions = [
    { value: "professional", label: "Professional" },
    { value: "conversational", label: "Conversational" },
    { value: "inspirational", label: "Inspirational" },
    { value: "storytelling", label: "Storytelling" },
  ];

  const handleGenerate = async () => {
    if (!topic.trim()) return;

    setIsGenerating(true);
    setProgress(0);
    setCurrentEBook(null);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + Math.random() * 15;
      });
    }, 200);

    try {
      // TODO: Replace with actual NAN backend API call
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Generate auto title if not provided
      const autoTitle = topic.trim()
        ? `The Complete Guide to ${topic.charAt(0).toUpperCase() + topic.slice(1)}`
        : "Your AI-Generated E-Book";

      // Generate chapters with content
      const generateChapters = (topic: string, tone: string) => {
        const baseChapters = [
          {
            title: `Introduction to ${topic}`,
            content: `Welcome to your comprehensive guide on ${topic}. This chapter introduces the fundamental concepts and sets the foundation for your journey.`,
            preview: `Welcome to your comprehensive guide on ${topic}.`,
          },
          {
            title: "Getting Started - The Fundamentals",
            content:
              "Understanding the basic principles is crucial before diving into implementation. This chapter covers all the essential knowledge you need.",
            preview:
              "Understanding the basic principles is crucial before diving into implementation.",
          },
          {
            title: "Essential Concepts and Principles",
            content:
              "Deep dive into the core concepts that will guide your decision-making and strategy development throughout your journey.",
            preview:
              "Deep dive into the core concepts that will guide your decision-making.",
          },
          {
            title: "Step-by-Step Implementation Guide",
            content:
              "A practical, actionable guide that walks you through the implementation process from start to finish.",
            preview:
              "A practical, actionable guide that walks you through the implementation process.",
          },
          {
            title: "Advanced Strategies and Techniques",
            content:
              "Once you've mastered the basics, these advanced strategies will help you take your skills to the next level.",
            preview:
              "Advanced strategies will help you take your skills to the next level.",
          },
          {
            title: "Common Challenges and Solutions",
            content:
              "Learn from common pitfalls and discover proven solutions to overcome the most frequent obstacles.",
            preview:
              "Learn from common pitfalls and discover proven solutions.",
          },
          {
            title: "Best Practices and Pro Tips",
            content:
              "Industry secrets and best practices that professionals use to achieve exceptional results.",
            preview:
              "Industry secrets and best practices that professionals use.",
          },
          {
            title: "Tools and Resources You Need",
            content:
              "A comprehensive overview of the essential tools, resources, and platforms that will support your success.",
            preview:
              "A comprehensive overview of essential tools and resources.",
          },
          {
            title: "Real-World Case Studies",
            content:
              "Learn from real examples and case studies that demonstrate successful implementation in various scenarios.",
            preview:
              "Learn from real examples and case studies of successful implementation.",
          },
          {
            title: "Measuring Success and Results",
            content:
              "Discover how to track progress, measure success, and optimize your approach based on data and results.",
            preview: "Discover how to track progress and measure success.",
          },
        ];
        return baseChapters;
      };

      const newEBook: EBook = {
        id: Date.now().toString(),
        topic,
        title: autoTitle,
        tone:
          toneOptions.find((t) => t.value === tone)?.label || "Professional",
        chapters: generateChapters(topic, tone),
        coverImageUrl: `https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&q=80`, // Generic book/knowledge image
        createdAt: new Date(),
        pdfUrl: `/generated-ebook-${Date.now()}.pdf`,
      };

      setProgress(100);
      setCurrentEBook(newEBook);
      setEbookHistory((prev) => [newEBook, ...prev]);
    } catch (error) {
      console.error("Error generating e-book:", error);
    } finally {
      clearInterval(progressInterval);
      setIsGenerating(false);
    }
  };

  const handleDownload = (ebook: EBook) => {
    // TODO: Implement actual download functionality
    console.log("Downloading:", ebook.topic);
    // For now, just simulate download
    const link = document.createElement("a");
    link.href = ebook.pdfUrl || "#";
    link.download = `${ebook.topic.replace(/\s+/g, "-").toLowerCase()}.pdf`;
    link.click();
  };

  const toggleChapterExpansion = (chapterId: string) => {
    setExpandedChapters((prev) =>
      prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId],
    );
  };

  const handleBulkDownload = () => {
    selectedEbooks.forEach((id) => {
      const ebook = ebookHistory.find((e) => e.id === id);
      if (ebook) handleDownload(ebook);
    });
    setSelectedEbooks([]);
  };

  const handleDeleteEbook = (id: string) => {
    setEbookHistory((prev) => prev.filter((e) => e.id !== id));
    setSelectedEbooks((prev) => prev.filter((ebookId) => ebookId !== id));
  };

  const toggleEbookSelection = (id: string) => {
    setSelectedEbooks((prev) =>
      prev.includes(id)
        ? prev.filter((ebookId) => ebookId !== id)
        : [...prev, id],
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <BackToDashboardButton />
      <DashboardNavbar />

      <div className="max-w-6xl mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="text-center space-y-4 mb-12">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="p-4 bg-gradient-to-r from-blue-500 to-purple-600 rounded-3xl shadow-lg">
              <BookOpen className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
              Generate Your E-Book with AI
            </h1>
          </div>
          <p className="text-gray-600 text-xl max-w-4xl mx-auto leading-relaxed">
            Type in your topic, and we'll create a 10-chapter e-book, complete
            with a designer-level cover and downloadable PDF — all in minutes.
          </p>
        </div>

        {/* Input Section */}
        <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-sm">
          <CardContent className="p-12">
            <div className="max-w-2xl mx-auto space-y-8">
              <div className="space-y-4">
                <label className="text-lg font-semibold text-gray-800 block">
                  Enter Your E-Book Topic
                </label>
                <Input
                  placeholder="Example: How to Start a Passive Income Business"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="text-xl h-16 border-2 border-gray-200 focus:border-blue-500 rounded-2xl px-6 shadow-sm"
                  disabled={isGenerating}
                />
              </div>

              <div className="space-y-4">
                <label className="text-lg font-semibold text-gray-800 block">
                  Tone of Voice (Optional)
                </label>
                <Select
                  value={tone}
                  onValueChange={setTone}
                  disabled={isGenerating}
                >
                  <SelectTrigger className="h-14 border-2 border-gray-200 rounded-2xl text-lg px-6">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {toneOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Generate Button */}
        <div className="flex justify-center">
          <Button
            onClick={handleGenerate}
            disabled={!topic.trim() || isGenerating}
            size="xl"
            className="h-20 px-16 text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-3xl shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-105"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-4 h-7 w-7 animate-spin" />
                Generating E-Book...
              </>
            ) : (
              <>
                <FileText className="mr-4 h-7 w-7" />
                Generate E-Book
              </>
            )}
          </Button>
        </div>

        {/* Loading Progress */}
        {isGenerating && (
          <Card className="border-0 shadow-2xl bg-gradient-to-br from-blue-50 to-purple-50">
            <CardContent className="p-12">
              <div className="max-w-2xl mx-auto space-y-8">
                <div className="text-center">
                  <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Loader2 className="h-10 w-10 text-white animate-spin" />
                  </div>
                  <h3 className="text-3xl font-bold text-gray-800 mb-4">
                    Your e-book is being written, designing your cover, and
                    formatting your PDF...
                  </h3>
                  <p className="text-xl text-gray-600">hang tight.</p>
                </div>
                <Progress value={progress} className="h-4 bg-white/50" />
                <p className="text-center text-lg text-gray-600 font-medium">
                  {progress < 30
                    ? "Analyzing your topic..."
                    : progress < 60
                      ? "Researching content..."
                      : progress < 90
                        ? "Writing chapters..."
                        : "Finalizing your e-book..."}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* E-Book Success + Preview + Download */}
        {currentEBook && (
          <Card className="border-0 shadow-2xl bg-gradient-to-br from-green-50 to-emerald-50">
            <CardHeader className="pb-8">
              <CardTitle className="text-4xl font-bold text-center text-gray-800 flex flex-col items-center gap-4">
                <div className="bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-full w-20 h-20 flex items-center justify-center text-3xl shadow-lg">
                  ✓
                </div>
                <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                  Your e-book has been generated!
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-12">
              {/* Cover Image and Details */}
              <div className="flex flex-col lg:flex-row gap-12 items-start">
                {/* 3D Cover Image */}
                <div className="flex-shrink-0 mx-auto lg:mx-0">
                  <div className="relative transform rotate-3 hover:rotate-0 transition-transform duration-300">
                    <div className="absolute inset-0 bg-black/20 rounded-3xl transform translate-x-2 translate-y-2"></div>
                    <img
                      src={currentEBook.coverImageUrl}
                      alt={`Cover for ${currentEBook.title}`}
                      className="relative w-80 h-96 object-cover rounded-3xl shadow-2xl border-8 border-white transform hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent rounded-3xl" />
                    <div className="absolute bottom-6 left-6 right-6 text-white">
                      <h3 className="font-bold text-xl leading-tight mb-2">
                        {currentEBook.title}
                      </h3>
                      <Badge
                        variant="secondary"
                        className="bg-white/20 text-white border-white/30 text-sm px-3 py-1"
                      >
                        {currentEBook.tone} Tone
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Chapter List with Accordion */}
                <div className="flex-1 space-y-6">
                  <div className="text-center lg:text-left">
                    <Button
                      onClick={() => handleDownload(currentEBook)}
                      size="xl"
                      className="h-16 px-12 text-xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-3xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 mb-8"
                    >
                      📕 Download Your E-Book as PDF
                    </Button>
                  </div>

                  <div>
                    <h4 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                      <BookOpen className="h-6 w-6 text-blue-600" />
                      Chapter List
                    </h4>
                    <div className="space-y-3">
                      {currentEBook.chapters.map((chapter, index) => {
                        const chapterId = `${currentEBook.id}-chapter-${index}`;
                        const isExpanded = expandedChapters.includes(chapterId);

                        return (
                          <div
                            key={index}
                            className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
                          >
                            <button
                              onClick={() => toggleChapterExpansion(chapterId)}
                              className="w-full flex items-center justify-between p-6 text-left hover:bg-gray-50 transition-colors"
                            >
                              <div className="flex items-center gap-4">
                                <span className="bg-blue-100 text-blue-600 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">
                                  {index + 1}
                                </span>
                                <div>
                                  <h5 className="font-semibold text-gray-800 text-lg">
                                    {chapter.title}
                                  </h5>
                                  <p className="text-gray-600 text-sm mt-1">
                                    {chapter.preview}
                                  </p>
                                </div>
                              </div>
                              {isExpanded ? (
                                <ChevronDown className="h-5 w-5 text-gray-400" />
                              ) : (
                                <ChevronRight className="h-5 w-5 text-gray-400" />
                              )}
                            </button>
                            {isExpanded && (
                              <div className="px-6 pb-6 pt-0">
                                <div className="bg-gray-50 rounded-xl p-4 ml-12">
                                  <p className="text-gray-700 leading-relaxed">
                                    {chapter.content}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <Separator className="my-8" />

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
                <Button
                  onClick={() => {
                    setCurrentEBook(null);
                    setTopic("");
                    setProgress(0);
                    setExpandedChapters([]);
                  }}
                  variant="outline"
                  size="lg"
                  className="h-16 px-12 text-lg font-semibold rounded-3xl border-2 border-gray-300 hover:border-blue-400 w-full sm:w-auto"
                >
                  <RefreshCw className="mr-3 h-6 w-6" />
                  Generate Another E-Book
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Your E-Book Library */}
        {ebookHistory.length > 0 && (
          <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-sm">
            <CardHeader className="pb-8">
              <div className="flex items-center justify-between">
                <CardTitle className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                  <BookOpen className="h-8 w-8 text-blue-600" />
                  Your E-Book Library
                </CardTitle>
                {selectedEbooks.length > 0 && (
                  <Button
                    onClick={handleBulkDownload}
                    variant="outline"
                    size="lg"
                    className="rounded-2xl border-2 h-12 px-6"
                  >
                    <Download className="mr-2 h-5 w-5" />
                    Download Selected ({selectedEbooks.length})
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {/* iPhone-style Grid Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {ebookHistory.map((ebook) => (
                  <div
                    key={ebook.id}
                    className={cn(
                      "group relative bg-white rounded-3xl shadow-lg border-2 transition-all duration-300 hover:shadow-2xl hover:scale-105 overflow-hidden",
                      selectedEbooks.includes(ebook.id)
                        ? "border-blue-400 ring-4 ring-blue-100"
                        : "border-gray-200 hover:border-gray-300",
                    )}
                  >
                    {/* Selection Checkbox */}
                    <div className="absolute top-4 left-4 z-10">
                      <Checkbox
                        checked={selectedEbooks.includes(ebook.id)}
                        onCheckedChange={() => toggleEbookSelection(ebook.id)}
                        className="bg-white/90 backdrop-blur-sm border-white shadow-lg"
                      />
                    </div>

                    {/* Cover Image */}
                    <div className="relative aspect-[3/4] overflow-hidden">
                      <img
                        src={ebook.coverImageUrl}
                        alt={`Cover for ${ebook.title}`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                      {/* Actions Menu */}
                      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="bg-white/90 backdrop-blur-sm hover:bg-white rounded-full shadow-lg"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              onClick={() => setCurrentEBook(ebook)}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              Preview Full E-Book
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDownload(ebook)}
                            >
                              <Download className="mr-2 h-4 w-4" />
                              Download PDF
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDeleteEbook(ebook.id)}
                              className="text-red-600 focus:text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete E-Book
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Title Overlay */}
                      <div className="absolute bottom-4 left-4 right-4 text-white">
                        <h3 className="font-bold text-lg leading-tight mb-2 line-clamp-2">
                          {ebook.title}
                        </h3>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="secondary"
                            className="bg-white/20 text-white border-white/30 text-xs"
                          >
                            {ebook.tone}
                          </Badge>
                          <Badge
                            variant="secondary"
                            className="bg-white/20 text-white border-white/30 text-xs"
                          >
                            {ebook.chapters.length} Chapters
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Content Info */}
                    <div className="p-6">
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                        {ebook.topic}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {ebook.createdAt.toLocaleDateString()}
                        </span>
                        <Button
                          onClick={() => handleDownload(ebook)}
                          size="sm"
                          className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 rounded-xl text-xs px-4 py-2"
                        >
                          📕 Download PDF
                        </Button>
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
