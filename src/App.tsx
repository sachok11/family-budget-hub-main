import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ProfileProvider, useProfile } from "@/contexts/ProfileContext";
import Auth from "./pages/Auth";
import ProfilePicker from "./pages/ProfilePicker";
import PinEntry from "./pages/PinEntry";
import Dashboard from "./pages/Dashboard";
import AddTransaction from "./pages/AddTransaction";
import BudgetCategories from "./pages/BudgetCategories";
import Members from "./pages/Members";
import Reports from "./pages/Reports";
import Savings from "./pages/Savings";
import AppLayout from "./components/AppLayout";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

const ProfileRequired = ({ children }: { children: React.ReactNode }) => {
  const { activeProfile } = useProfile();
  if (!activeProfile) return <Navigate to="/profiles" replace />;
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <AuthProvider>
        <ProfileProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/auth" element={<Auth />} />
              <Route path="/profiles" element={<ProtectedRoute><ProfilePicker /></ProtectedRoute>} />
              <Route path="/pin/:memberId" element={<ProtectedRoute><PinEntry /></ProtectedRoute>} />
              <Route path="/" element={<ProtectedRoute><ProfileRequired><AppLayout /></ProfileRequired></ProtectedRoute>}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="add" element={<AddTransaction />} />
                <Route path="edit/:id" element={<AddTransaction />} />
                <Route path="budget" element={<BudgetCategories />} />
                <Route path="savings" element={<Savings />} />
                <Route path="reports" element={<Reports />} />
              </Route>
              <Route path="/members" element={<ProtectedRoute><Members /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </ProfileProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
