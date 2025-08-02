import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-2xl text-sm font-semibold transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ios-blue-500/50 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ios-button-hover",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-ios-blue-500 to-ios-blue-600 text-white shadow-ios-button hover:from-ios-blue-600 hover:to-ios-blue-700 hover:shadow-ios-hover",
        destructive:
          "bg-gradient-to-r from-ios-red-500 to-ios-red-600 text-white shadow-ios-button hover:from-ios-red-600 hover:to-ios-red-700",
        outline:
          "border-2 border-gray-200 bg-white/80 backdrop-blur-sm shadow-ios-card hover:bg-white hover:border-ios-blue-300 hover:shadow-ios text-gray-700",
        secondary:
          "bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800 shadow-ios-card hover:from-gray-200 hover:to-gray-300",
        ghost:
          "hover:bg-gray-100/80 hover:backdrop-blur-sm text-gray-700 rounded-xl",
        link: "text-ios-blue-500 underline-offset-4 hover:underline font-medium",
        ios: "bg-gradient-to-r from-ios-blue-500 to-ios-purple-500 text-white shadow-ios-button hover:from-ios-blue-600 hover:to-ios-purple-600 hover:shadow-ios-hover",
        success:
          "bg-gradient-to-r from-ios-green-500 to-ios-teal-500 text-white shadow-ios-button hover:from-ios-green-600 hover:to-ios-teal-600",
        warning:
          "bg-gradient-to-r from-ios-orange-500 to-ios-yellow-500 text-white shadow-ios-button hover:from-ios-orange-600 hover:to-ios-yellow-600",
      },
      size: {
        default: "h-11 px-6 py-2.5",
        sm: "h-9 rounded-xl px-4 text-xs font-medium",
        lg: "h-14 rounded-2xl px-10 text-base",
        xl: "h-16 rounded-3xl px-12 text-lg",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
