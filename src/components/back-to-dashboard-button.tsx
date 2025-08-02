"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "./ui/button";

interface BackToDashboardButtonProps {
  className?: string;
}

export default function BackToDashboardButton({
  className = "",
}: BackToDashboardButtonProps) {
  return (
    <Link href="/dashboard">
      <Button
        size="sm"
        className={`
          fixed top-4 left-4 z-50 
          bg-[#8146FF] hover:bg-[#8146FF]/90 
          text-white border-0
          shadow-lg hover:shadow-xl 
          rounded-2xl transition-all duration-200 
          ${className}
        `}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Button>
    </Link>
  );
}
