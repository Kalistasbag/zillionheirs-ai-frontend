"use client";

import Hero from "@/components/hero";
import Navbar from "@/components/navbar";
import PricingCard from "@/components/pricing-card";
import Footer from "@/components/footer";
import { createClient } from "../../supabase/client";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Zap,
  Shield,
  Image,
  Video,
  Mic,
  UserCheck,
  Palette,
  Paintbrush,
  Globe,
  Download,
  BarChart3,
} from "lucide-react";

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const supabase = createClient();

      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      setUser(currentUser);

      const { data: plansData, error } = await supabase.functions.invoke(
        "supabase-functions-get-plans",
      );

      if (!error && plansData) {
        setPlans(plansData);
      }

      setIsLoading(false);
    }

    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      <Navbar />
      <Hero />

      {/* AI Tools Section */}
      <section className="py-32 bg-gradient-to-br from-white to-gray-50/50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="ios-title text-4xl md:text-5xl font-bold mb-6 text-gray-900">
              Powerful AI Creation Tools
            </h2>
            <p className="ios-subtitle text-xl text-gray-600 max-w-3xl mx-auto">
              Everything you need to create professional content with AI. From
              images to videos, voiceovers to digital twins.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: <Image className="w-8 h-8" />,
                title: "Image Generator",
                description:
                  "Create stunning visuals with AI-powered image generation",
                gradient: "from-ios-pink-500 to-ios-red-500",
                bgGradient: "from-ios-pink-50 to-ios-red-50",
              },
              {
                icon: <Video className="w-8 h-8" />,
                title: "Video Creator",
                description: "Generate professional videos from text prompts",
                gradient: "from-ios-purple-500 to-ios-indigo-500",
                bgGradient: "from-ios-purple-50 to-ios-indigo-50",
              },
              {
                icon: <Palette className="w-8 h-8" />,
                title: "Generate Logos with AI",
                description:
                  "Custom, high-quality logos in seconds — no designer needed",
                gradient: "from-ios-blue-500 to-ios-teal-500",
                bgGradient: "from-ios-blue-50 to-ios-teal-50",
              },
              {
                icon: <UserCheck className="w-8 h-8" />,
                title: "AI Twin Maker",
                description: "Create your digital avatar for content creation",
                gradient: "from-ios-green-500 to-ios-teal-500",
                bgGradient: "from-ios-green-50 to-ios-teal-50",
              },
            ].map((tool, index) => (
              <div
                key={index}
                className="group p-8 bg-white/80 backdrop-blur-sm rounded-3xl shadow-ios-card hover:shadow-ios-lg transition-all duration-300 border border-gray-100/50 hover:border-gray-200/50 ios-card-hover"
              >
                <div className={`relative mb-8`}>
                  <div
                    className={`absolute inset-0 bg-gradient-to-r ${tool.bgGradient} rounded-2xl opacity-20 group-hover:opacity-30 transition-opacity`}
                  />
                  <div
                    className={`relative w-18 h-18 rounded-2xl bg-gradient-to-r ${tool.gradient} flex items-center justify-center text-white shadow-ios-button group-hover:scale-110 group-hover:shadow-ios-hover transition-all duration-300`}
                  >
                    {tool.icon}
                  </div>
                </div>
                <h3 className="text-xl font-bold mb-4 text-gray-900 group-hover:text-gray-800 transition-colors">
                  {tool.title}
                </h3>
                <p className="text-gray-600 leading-relaxed font-medium">
                  {tool.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-32 bg-gradient-to-br from-gray-50/50 to-ios-blue-50/30">
        <div className="container mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="ios-title text-4xl md:text-5xl font-bold mb-6 text-gray-900">
              Built for Digital Entrepreneurs
            </h2>
            <p className="ios-subtitle text-xl text-gray-600 max-w-3xl mx-auto">
              Advanced features designed to scale your content creation
              business.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: <BarChart3 className="w-7 h-7" />,
                title: "Usage Analytics",
                description: "Track your content generation and credit usage",
                color: "ios-blue",
              },

              {
                icon: <Globe className="w-7 h-7" />,
                title: "Custom Domains",
                description:
                  "Use your own domain for a professional experience",
                color: "ios-green",
              },
              {
                icon: <Download className="w-7 h-7" />,
                title: "Bulk Downloads",
                description: "Download multiple assets in various formats",
                color: "ios-orange",
              },
              {
                icon: <Shield className="w-7 h-7" />,
                title: "Enterprise Security",
                description: "Bank-grade encryption and data protection",
                color: "ios-red",
              },
            ].map((feature, index) => (
              <div
                key={index}
                className="group p-8 bg-white/80 backdrop-blur-sm rounded-3xl shadow-ios-card hover:shadow-ios-lg transition-all duration-300 border border-gray-100/50 ios-card-hover"
              >
                <div
                  className={`p-4 rounded-2xl bg-${feature.color}-100 text-${feature.color}-600 mb-6 w-fit group-hover:scale-110 transition-transform shadow-ios-card`}
                >
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-3 text-gray-900">
                  {feature.title}
                </h3>
                <p className="text-gray-600 leading-relaxed font-medium">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-32 bg-gradient-to-r from-ios-purple-500 via-ios-blue-500 to-ios-teal-500 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10" />
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/5 to-transparent" />
        <div className="container mx-auto px-6 relative">
          <div className="text-center mb-16">
            <h2 className="ios-title text-4xl md:text-5xl font-bold mb-6">
              Trusted by Digital Creators Worldwide
            </h2>
            <p className="ios-subtitle text-xl text-white/80 max-w-3xl mx-auto">
              Join thousands of entrepreneurs who are scaling their content
              creation with AI
            </p>
          </div>
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div className="p-8 rounded-3xl bg-white/10 backdrop-blur-sm border border-white/20 shadow-ios-card">
              <div className="text-5xl font-bold mb-3">10M+</div>
              <div className="text-white/80 font-medium text-lg">
                Content Pieces Generated
              </div>
            </div>
            <div className="p-8 rounded-3xl bg-white/10 backdrop-blur-sm border border-white/20 shadow-ios-card">
              <div className="text-5xl font-bold mb-3">50K+</div>
              <div className="text-white/80 font-medium text-lg">
                Active Creators
              </div>
            </div>
            <div className="p-8 rounded-3xl bg-white/10 backdrop-blur-sm border border-white/20 shadow-ios-card">
              <div className="text-5xl font-bold mb-3">99.9%</div>
              <div className="text-white/80 font-medium text-lg">
                Uptime Guaranteed
              </div>
            </div>
            <div className="p-8 rounded-3xl bg-white/10 backdrop-blur-sm border border-white/20 shadow-ios-card">
              <div className="text-5xl font-bold mb-3">24/7</div>
              <div className="text-white/80 font-medium text-lg">
                AI-Powered Support
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-24 bg-white" id="pricing">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">
              Choose Your Creative Power Level
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              From hobbyist to enterprise - we have the perfect plan to fuel
              your content creation journey.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {isLoading ? (
              <div className="col-span-full text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-gray-600">Loading plans...</p>
              </div>
            ) : (
              plans?.map((item: any) => (
                <PricingCard key={item.id} item={item} user={user} />
              ))
            )}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 bg-gradient-to-br from-gray-50/50 to-ios-purple-50/30">
        <div className="container mx-auto px-6 text-center">
          <h2 className="ios-title text-4xl md:text-5xl font-bold mb-6 text-gray-900">
            Ready to Transform Your Content Creation?
          </h2>
          <p className="ios-subtitle text-xl text-gray-600 mb-12 max-w-3xl mx-auto">
            Join the AI revolution and start creating professional content in
            minutes, not hours.
          </p>
          <a
            href="/dashboard"
            className="inline-flex items-center px-12 py-6 text-white bg-gradient-to-r from-ios-purple-500 to-ios-blue-500 rounded-3xl hover:from-ios-purple-600 hover:to-ios-blue-600 transition-all duration-300 shadow-ios-lg hover:shadow-ios-xl transform hover:scale-105 hover:-translate-y-1 active:scale-95 text-xl font-semibold"
          >
            Start Creating for Free
            <ArrowUpRight className="ml-3 w-6 h-6" />
          </a>
        </div>
      </section>

      <Footer />
    </div>
  );
}
