import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AuthProvider } from "@/contexts/AuthContext";
import { MantleWalletProvider } from "@/contexts/MantleWalletContext";
import { ErrorDialogProvider } from "@/components/shared/ErrorDialog";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import Index from "./pages/Index";
import RoleSelection from "./pages/auth/RoleSelection";
import Signup from "./pages/auth/Signup";
import Login from "./pages/auth/Login";
import PendingApproval from "./pages/PendingApproval";
import PlasticFi from "./pages/PlasticFi";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";

// Yield Pages
import StakingDashboard from "./pages/yield/StakingDashboard";
import AMMSwap from "./pages/yield/AMMSwap";
import GreenVault from "./pages/yield/GreenVault";
import FutureYieldMarket from "./pages/yield/FutureYieldMarket";
import TradeFinance from "./pages/yield/TradeFinance";

// Recycler Pages
import RecyclerOverview from "./pages/recycler/Overview";
import NewRecyclingEvent from "./pages/recycler/NewEvent";
import CreditHistory from "./pages/recycler/CreditHistory";
import OffsetRequestsPage from "./pages/recycler/OffsetRequests";
import NGOMarketplacePage from "./pages/recycler/NGOMarketplace";

// Company Pages
import CompanyOverview from "./pages/company/Overview";
import DeclareOutput from "./pages/company/DeclareOutput";
import RequestOffset from "./pages/company/RequestOffset";
import PurchasedCredits from "./pages/company/PurchasedCredits";

// NGO Pages
import NGOOverview from "./pages/ngo/Overview";
import ListPlastic from "./pages/ngo/ListPlastic";
import NGORequests from "./pages/ngo/Requests";
import DeliveryTrackerPage from "./pages/ngo/DeliveryTracker";

// Admin Pages
import AdminOverview from "./pages/admin/Overview";
import UserManagementPage from "./pages/admin/UserManagement";
import VerificationQueuePage from "./pages/admin/VerificationQueue";
import MintingCenterPage from "./pages/admin/MintingCenter";
import ReportsPage from "./pages/admin/Reports";
import StoragePage from "./pages/admin/Storage";

// Trader Pages
import TraderOverview from "./pages/trader/Overview";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <MantleWalletProvider>
        <ErrorDialogProvider>
          <ErrorBoundary>
            <TooltipProvider>
              <div className="min-h-screen bg-background">
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <Routes>
                    {/* Public routes */}
                    <Route path="/" element={<Index />} />
                    <Route
                      path="/role-selection"
                      element={
                        <AuthGuard requireAuth={false}>
                          <RoleSelection />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/signup"
                      element={
                        <AuthGuard requireAuth={false}>
                          <Signup />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/login"
                      element={
                        <AuthGuard requireAuth={false}>
                          <Login />
                        </AuthGuard>
                      }
                    />

                    {/* Protected routes */}
                    <Route
                      path="/pending"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={false}>
                          <PendingApproval />
                        </AuthGuard>
                      }
                    />

                    {/* Recycler routes */}
                    <Route
                      path="/recycler/overview"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['recycler']}>
                          <RecyclerOverview />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/recycler/new-event"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['recycler']}>
                          <NewRecyclingEvent />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/recycler/credit-history"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['recycler']}>
                          <CreditHistory />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/recycler/offset-requests"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['recycler']}>
                          <OffsetRequestsPage />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/recycler/ngo-marketplace"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['recycler']}>
                          <NGOMarketplacePage />
                        </AuthGuard>
                      }
                    />

                    {/* Company routes */}
                    <Route
                      path="/company/overview"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['company']}>
                          <CompanyOverview />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/company/declare-output"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['company']}>
                          <DeclareOutput />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/company/request-offset"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['company']}>
                          <RequestOffset />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/company/purchased-credits"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['company']}>
                          <PurchasedCredits />
                        </AuthGuard>
                      }
                    />

                    {/* NGO routes */}
                    <Route
                      path="/ngo/overview"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['ngo']}>
                          <NGOOverview />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/ngo/list-plastic"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['ngo']}>
                          <ListPlastic />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/ngo/requests"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['ngo']}>
                          <NGORequests />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/ngo/delivery-tracker"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['ngo']}>
                          <DeliveryTrackerPage />
                        </AuthGuard>
                      }
                    />

                    {/* Admin routes */}
                    <Route
                      path="/admin/overview"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['admin']}>
                          <AdminOverview />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/admin/users"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['admin']}>
                          <UserManagementPage />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/admin/verification"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['admin']}>
                          <VerificationQueuePage />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/admin/minting"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['admin']}>
                          <MintingCenterPage />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/admin/reports"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['admin']}>
                          <ReportsPage />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/admin/storage"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['admin']}>
                          <StoragePage />
                        </AuthGuard>
                      }
                    />

                    {/* Trader routes */}
                    <Route
                      path="/trader/overview"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true} allowedRoles={['trader']}>
                          <TraderOverview />
                        </AuthGuard>
                      }
                    />

                    {/* PlasticFi route */}
                    <Route
                      path="/plasticfi"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true}>
                          <PlasticFi />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/plasticfi/staking"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true}>
                          <StakingDashboard />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/plasticfi/amm"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true}>
                          <AMMSwap />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/plasticfi/vault"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true}>
                          <GreenVault />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/plasticfi/futures"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true}>
                          <FutureYieldMarket />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/plasticfi/trade-finance"
                      element={
                        <AuthGuard requireAuth={true} requireVerified={true}>
                          <TradeFinance />
                        </AuthGuard>
                      }
                    />

                    {/* Profile route */}
                    <Route
                      path="/profile"
                      element={
                        <AuthGuard requireAuth={true}>
                          <Profile />
                        </AuthGuard>
                      }
                    />
                    <Route
                      path="/settings"
                      element={
                        <AuthGuard requireAuth={true}>
                          <Settings />
                        </AuthGuard>
                      }
                    />

                    {/* Catch all - redirect to home */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </BrowserRouter>
              </div>
            </TooltipProvider>
          </ErrorBoundary>
        </ErrorDialogProvider>
      </MantleWalletProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;