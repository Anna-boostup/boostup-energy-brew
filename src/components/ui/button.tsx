import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-button hover:shadow-lg",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border-2 border-primary bg-transparent text-primary hover:bg-primary hover:text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        hero: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-button hover:shadow-lg text-base font-semibold rounded-full px-8",
        announcement: "bg-foreground text-background rounded-full font-semibold tracking-wide hover:bg-foreground/90",
        flavor: "border-2 rounded-full font-medium transition-all duration-300 hover:scale-105",
        "flavor-lemon": "border-lime bg-lime/10 text-lime-dark hover:bg-lime hover:text-foreground",
        "flavor-red": "border-terracotta bg-terracotta/10 text-terracotta-dark hover:bg-terracotta hover:text-primary-foreground",
        "flavor-green": "border-olive bg-olive/10 text-olive-light hover:bg-olive hover:text-primary-foreground",
        "bu-lime":
          "cta-lead cta-lead-ember !rounded-full border-2 border-forest-deep bg-bu-lime text-forest-deep font-bold hover:-translate-y-0.5 transition-all duration-300 shadow-none",
        forest:
          "cta-lead cta-lead-ember !rounded-full border-2 border-forest-deep bg-forest text-bu-cream font-bold hover:-translate-y-0.5 transition-all duration-300 shadow-none",
        ghostLight:
          "!rounded-full border-2 border-current bg-transparent font-semibold hover:bg-bu-cream hover:text-forest-deep hover:border-bu-cream transition-all duration-300",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-12 rounded-md px-8 text-base",
        xl: "h-14 rounded-md px-10 text-lg",
        icon: "h-10 w-10",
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
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
