"use client";
import { useFormStatus } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { useAppearance } from "@/client/appearance/provider";
import { Button, IconButton } from "@/components/ui/button";

export function LoginThemeToggle() {
  const { toggleMode } = useAppearance();
  return (
    <IconButton label="Toggle light and dark mode" onClick={toggleMode}>
      <Sun size={19} className="sun-icon" />
      <Moon size={19} className="moon-icon" />
    </IconButton>
  );
}
export function GoogleSignInButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="google-button" disabled={pending}>
      <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.7 4.7 0 0 1-2 3.1l3.2 2.5c1.9-1.8 3-4.4 3-7.5Z"
        />
        <path
          fill="currentColor"
          fillOpacity=".75"
          d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1l-3.3 2.5A10 10 0 0 0 12 22Z"
        />
        <path
          fill="currentColor"
          fillOpacity=".5"
          d="M6.4 14a6 6 0 0 1 0-4L3.1 7.5a10 10 0 0 0 0 9l3.3-2.5Z"
        />
        <path
          fill="currentColor"
          d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.8A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.9 5.5L6.4 10C7.2 7.7 9.4 5.9 12 5.9Z"
        />
      </svg>
      {pending ? "Connecting to Google…" : "Continue with Google"}
    </Button>
  );
}
