import { Toaster } from "@/components/ui/sonner";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import Footer from "./components/Footer";
import NavBar from "./components/NavBar";
import ProfileSetupModal from "./components/ProfileSetupModal";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import { useGetCallerUserProfile } from "./hooks/useQueries";
import BuyCreditsPage from "./pages/BuyCreditsPage";
import DashboardPage from "./pages/DashboardPage";
import EvaluatePage from "./pages/EvaluatePage";
import LoginPage from "./pages/LoginPage";

// ── Root Route ────────────────────────────────────────────────────────────────
function RootComponent() {
  return (
    <>
      <Outlet />
      <Toaster position="top-right" />
    </>
  );
}

const rootRoute = createRootRoute({
  component: RootComponent,
});

// ── Protected Layout ──────────────────────────────────────────────────────────
function ProtectedLayoutComponent() {
  const { identity } = useInternetIdentity();
  const navigate = useNavigate();
  const {
    data: userProfile,
    isLoading: profileLoading,
    isFetched,
  } = useGetCallerUserProfile();

  const isAuthenticated = !!identity;

  if (!isAuthenticated) {
    void navigate({ to: "/login" });
    return null;
  }

  const showProfileSetup =
    isAuthenticated && !profileLoading && isFetched && userProfile === null;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <NavBar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      {showProfileSetup && <ProfileSetupModal />}
    </div>
  );
}

const protectedLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "protected",
  component: ProtectedLayoutComponent,
});

// ── Public Layout ─────────────────────────────────────────────────────────────
function PublicLayoutComponent() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Outlet />
      <Footer />
    </div>
  );
}

const publicLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "public",
  component: PublicLayoutComponent,
});

// ── Pages ─────────────────────────────────────────────────────────────────────
const loginRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: "/login",
  component: LoginPage,
});

const dashboardRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: "/dashboard",
  component: DashboardPage,
});

const evaluateRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: "/evaluate",
  component: EvaluatePage,
});

const buyCreditsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: "/buy-credits",
  component: BuyCreditsPage,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
  component: () => null,
});

// ── Router ────────────────────────────────────────────────────────────────────
const routeTree = rootRoute.addChildren([
  publicLayoutRoute.addChildren([loginRoute]),
  protectedLayoutRoute.addChildren([
    dashboardRoute,
    evaluateRoute,
    buyCreditsRoute,
  ]),
  indexRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
