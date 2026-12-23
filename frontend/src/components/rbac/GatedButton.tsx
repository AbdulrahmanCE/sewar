import * as React from "react";
import { Button, type ButtonProps, Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@solvfast/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useApp } from "@/contexts/AppContext";

interface GatedButtonProps extends ButtonProps {
  action: string;
  reason?: string;
}

/** A Button that disables itself (with an explanatory tooltip) when the user lacks `action` permission. */
export const GatedButton = React.forwardRef<HTMLButtonElement, GatedButtonProps>(
  ({ action, reason, children, ...rest }, ref) => {
    const { can } = useAuth();
    const { t } = useApp();
    if (can(action)) return <Button ref={ref} {...rest}>{children}</Button>;
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0}>
              <Button ref={ref} {...rest} disabled className="pointer-events-none opacity-50">{children}</Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>{reason || t("unauthorized_desc")}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
);
GatedButton.displayName = "GatedButton";
