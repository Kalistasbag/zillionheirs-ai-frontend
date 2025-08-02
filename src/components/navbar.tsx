"use client";

import Link from "next/link";
import { createClient } from "../../supabase/client";
import { Button } from "./ui/button";
import { User, UserCircle } from "lucide-react";
import UserProfile from "./user-profile";
import { useEffect, useState } from "react";

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchUser() {
      const supabase = createClient();
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      setUser(currentUser);
      setIsLoading(false);
    }

    fetchUser();
  }, []);

  return (
    <nav className="w-full border-b border-gray-100/50 bg-white/80 backdrop-blur-ios py-4 sticky top-0 z-50">
      <div className="container mx-auto px-6 flex justify-between items-center">
        <Link
          href="/"
          prefetch
          className="flex items-center gap-3 text-xl font-bold transition-transform hover:scale-105"
        >
          <div className="w-10 h-10 bg-gradient-to-r from-ios-purple-500 to-ios-blue-500 rounded-2xl flex items-center justify-center shadow-ios-button">
            <span className="text-white font-bold text-lg">Z</span>
          </div>
          <span className="bg-gradient-to-r from-ios-purple-600 to-ios-blue-600 bg-clip-text text-transparent">
            Zillionheirs
          </span>
        </Link>
        <div className="flex gap-4 items-center">
          {isLoading ? (
            <div className="w-24 h-10 bg-gray-200/50 animate-pulse rounded-2xl"></div>
          ) : user ? (
            <>
              <Link href="/dashboard">
                <Button variant="ios" size="default">
                  Dashboard
                </Button>
              </Link>
              <UserProfile />
            </>
          ) : (
            <>
              <Link href="/sign-in">
                <Button variant="ghost" size="default" className="font-medium">
                  Sign In
                </Button>
              </Link>
              <Link href="/sign-up">
                <Button variant="ios" size="default">
                  Sign Up
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
