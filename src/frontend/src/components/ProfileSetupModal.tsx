import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { toast } from "sonner";
import { useSaveCallerUserProfile } from "../hooks/useQueries";

export default function ProfileSetupModal() {
  const [name, setName] = useState("");
  const { mutate: saveProfile, isPending } = useSaveCallerUserProfile();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    saveProfile(
      { name: trimmed },
      {
        onSuccess: () => {
          toast.success("Profile saved. Welcome to StudySprout!");
        },
        onError: () => {
          toast.error("Failed to save profile. Please try again.");
        },
      },
    );
  };

  return (
    <Dialog open>
      <DialogContent
        className="max-w-sm"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Welcome to StudySprout
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Enter your name to set up your account. You'll also receive 10 free
            credits.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-sm font-medium">
              Your name
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Arjun Sharma"
              autoFocus
              required
              className="text-sm"
            />
          </div>
          <Button
            type="submit"
            disabled={isPending || !name.trim()}
            className="w-full text-sm"
          >
            {isPending ? "Saving..." : "Continue"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
