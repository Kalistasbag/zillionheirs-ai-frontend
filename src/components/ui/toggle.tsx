import * as React from "react";
import * as TogglePrimitive from "@radix-ui/react-toggle";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../../lib/utils";

const toggleVariants = cva(
  "inline-flex items-center justify-center rounded-2xl text-sm font-medium transition-all duration-200 ease-out hover:bg-gray-100/80 hover:backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ios-blue-500/50 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-gradient-to-r data-[state=on]:from-ios-blue-500 data-[state=on]:to-ios-purple-500 data-[state=on]:text-white data-[state=on]:shadow-ios-button ios-button-hover",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border-2 border-gray-200 bg-white/80 backdrop-blur-sm shadow-ios-card hover:bg-white hover:border-ios-blue-300 hover:shadow-ios",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 px-3 rounded-xl",
        lg: "h-12 px-5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const Toggle = React.forwardRef<
  React.ElementRef<typeof TogglePrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root> &
    VariantProps<typeof toggleVariants>
>(({ className, variant, size, ...props }, ref) => (
  <TogglePrimitive.Root
    ref={ref}
    className={cn(toggleVariants({ variant, size, className }))}
    {...props}
  />
));

Toggle.displayName = TogglePrimitive.Root.displayName;

export { Toggle, toggleVariants };
