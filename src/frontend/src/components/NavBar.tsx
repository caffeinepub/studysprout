import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useGetCredits } from "../hooks/useQueries";

export default function NavBar() {
  const { identity, clear, loginStatus } = useInternetIdentity();
  const queryClient = useQueryClient();
  const location = useLocation();
  const { data: credits } = useGetCredits();

  const isAuthenticated = !!identity;

  const handleLogout = async () => {
    await clear();
    queryClient.clear();
  };

  const navLinks = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/evaluate", label: "Evaluate" },
    { href: "/buy-credits", label: "Buy Credits" },
  ] as const;

  return (
    <header className="bg-background border-b border-border sticky top-0 z-40">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-6">
        {/* Brand */}
        <Link
          to="/dashboard"
          className="font-semibold text-base text-foreground tracking-tight shrink-0"
        >
          StudySprout
        </Link>

        {/* Nav links */}
        {isAuthenticated && (
          <nav className="hidden sm:flex items-center gap-5">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className={`text-sm font-medium ${
                  location.pathname === link.href
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}

        {/* Right side */}
        <div className="flex items-center gap-3 ml-auto">
          {isAuthenticated && credits !== undefined && (
            <>
              <span className="text-xs text-muted-foreground hidden sm:block">
                Credits:
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold bg-foreground text-background">
                {credits.toString()}
              </span>
              <Separator orientation="vertical" className="h-4" />
            </>
          )}
          {isAuthenticated ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              disabled={loginStatus === "logging-in"}
              className="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              Log out
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
