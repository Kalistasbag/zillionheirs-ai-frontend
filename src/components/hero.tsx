import Link from "next/link";
import { ArrowUpRight, Check, Sparkles, Zap, Crown } from "lucide-react";

export default function Hero() {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-gray-50 via-white to-ios-blue-50/30">
      {/* Background gradient with iOS-inspired mesh */}
      <div className="absolute inset-0 bg-gradient-to-br from-ios-purple-50/40 via-white to-ios-blue-50/40" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-ios-blue-100/20 via-transparent to-transparent" />

      <div className="relative pt-32 pb-40 sm:pt-40 sm:pb-48">
        <div className="container mx-auto px-6">
          <div className="text-center max-w-5xl mx-auto animate-fade-in">
            <div className="flex items-center justify-center gap-3 mb-8">
              <div className="p-2 rounded-2xl bg-gradient-to-r from-ios-purple-500 to-ios-blue-500 shadow-ios-button">
                <Crown className="w-6 h-6 text-white" />
              </div>
              <span className="text-lg font-semibold bg-gradient-to-r from-ios-purple-600 to-ios-blue-600 bg-clip-text text-transparent">
                Zillionheirs AI Portal
              </span>
            </div>

            <h1 className="ios-title text-6xl sm:text-7xl lg:text-8xl text-gray-900 mb-8 animate-fade-in-up">
              Create{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-ios-purple-600 via-ios-blue-600 to-ios-teal-500 animate-bounce-subtle">
                Stunning Content
              </span>
              <br className="hidden sm:block" />
              with AI Power
            </h1>

            <p
              className="ios-subtitle text-xl sm:text-2xl text-gray-600 mb-16 max-w-3xl mx-auto leading-relaxed animate-fade-in-up"
              style={{ animationDelay: "0.2s" }}
            >
              The ultimate AI-powered content creation platform for digital
              entrepreneurs. Generate images, videos, voiceovers, and AI twins
              from one intuitive dashboard.
            </p>

            <div
              className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-20 animate-fade-in-up"
              style={{ animationDelay: "0.4s" }}
            >
              <Link
                href="/dashboard"
                className="inline-flex items-center px-10 py-5 text-white bg-gradient-to-r from-ios-purple-500 to-ios-blue-500 rounded-3xl hover:from-ios-purple-600 hover:to-ios-blue-600 transition-all duration-300 text-lg font-semibold shadow-ios-lg hover:shadow-ios-xl transform hover:scale-105 hover:-translate-y-1 active:scale-95"
              >
                <Sparkles className="mr-3 w-6 h-6" />
                Start Creating Now
                <ArrowUpRight className="ml-3 w-6 h-6" />
              </Link>

              <Link
                href="#pricing"
                className="inline-flex items-center px-10 py-5 text-gray-700 bg-white/80 backdrop-blur-sm border-2 border-gray-200/50 rounded-3xl hover:border-ios-blue-300 hover:bg-white hover:shadow-ios transition-all duration-300 text-lg font-semibold transform hover:scale-105 active:scale-95"
              >
                View Pricing
              </Link>
            </div>

            <div
              className="flex flex-col sm:flex-row items-center justify-center gap-12 text-base text-gray-600 animate-fade-in-up"
              style={{ animationDelay: "0.6s" }}
            >
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/60 backdrop-blur-sm shadow-ios-card">
                <div className="p-1 rounded-full bg-ios-green-100">
                  <Check className="w-5 h-5 text-ios-green-600" />
                </div>
                <span className="font-medium">Free tier available</span>
              </div>
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/60 backdrop-blur-sm shadow-ios-card">
                <div className="p-1 rounded-full bg-ios-blue-100">
                  <Zap className="w-5 h-5 text-ios-blue-600" />
                </div>
                <span className="font-medium">No setup required</span>
              </div>
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/60 backdrop-blur-sm shadow-ios-card">
                <div className="p-1 rounded-full bg-ios-purple-100">
                  <Crown className="w-5 h-5 text-ios-purple-600" />
                </div>
                <span className="font-medium">Premium features</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
