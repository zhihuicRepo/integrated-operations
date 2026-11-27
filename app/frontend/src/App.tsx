import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import Index from './pages/Index';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import AuthError from './pages/AuthError';
import { AuthProvider, useAuth } from './store/auth';
// MODULE_IMPORTS_START
import Workbench from './pages/ops/Workbench';
import { Inspection, Screen, Onboarding } from './pages/ops/Maintenance';
import { Deploy, ConfigChangePage, Baseline, PatchPage } from './pages/ops/Change';
import { Alerts, Recovery, Emergency, DisasterRecovery, Analysis } from './pages/ops/Incident';
import { Requests, Delivery } from './pages/ops/Service';
import DutySchedule from './pages/ops/Duty';
import { DutyWorkbench, PMWorkbench, LDWorkbench } from './pages/ops/Workbenches';
import RDWorkbench from './pages/ops/RDWorkbench';
import { Artifacts, Observability } from './pages/ops/DevOps';
import { Departments, Roles, Accounts, Audit, BatchExport } from './pages/ops/System';
import { Capacity, Health, Analytics } from './pages/ops/Optimize';
import Architecture from './pages/ops/Architecture';
import Agent from './pages/ops/Agent';
// MODULE_IMPORTS_END

const queryClient = new QueryClient();

function useGuard() {
  const { user, ready } = useAuth();
  return (element: ReactNode) => {
    if (!ready) return <div className="grid min-h-screen place-items-center bg-muted/40 text-sm text-muted-foreground">正在加载工作台…</div>;
    if (!user) return <Navigate to="/login" replace />;
    return element;
  };
}

const AppRoutes = () => {
  const guard = useGuard();
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={guard(<Index />)}>
        <Route index element={<Workbench />} />
        <Route path="workbench/duty" element={<DutyWorkbench />} />
        <Route path="workbench/pm" element={<PMWorkbench />} />
        <Route path="workbench/ld" element={<LDWorkbench />} />
        <Route path="workbench/rd" element={<RDWorkbench />} />
        <Route path="agent" element={<Agent />} />
        <Route path="devops/artifacts" element={<Artifacts />} />
        <Route path="devops/observability" element={<Observability />} />
        <Route path="system/dept" element={<Departments />} />
        <Route path="system/roles" element={<Roles />} />
        <Route path="system/accounts" element={<Accounts />} />
        <Route path="system/audit" element={<Audit />} />
        <Route path="system/export" element={<BatchExport />} />
        <Route path="maintenance/inspection" element={<Inspection />} />
        <Route path="maintenance/screen" element={<Screen />} />
        <Route path="maintenance/onboarding" element={<Onboarding />} />
        <Route path="change/deploy" element={<Deploy />} />
        <Route path="change/config" element={<ConfigChangePage />} />
        <Route path="change/baseline" element={<Baseline />} />
        <Route path="change/patch" element={<PatchPage />} />
        <Route path="incident/alerts" element={<Alerts />} />
        <Route path="incident/recovery" element={<Recovery />} />
        <Route path="incident/emergency" element={<Emergency />} />
        <Route path="incident/dr" element={<DisasterRecovery />} />
        <Route path="incident/analysis" element={<Analysis />} />
        <Route path="service/requests" element={<Requests />} />
        <Route path="service/delivery" element={<Delivery />} />
        <Route path="service/duty" element={<DutySchedule />} />
        <Route path="optimize/capacity" element={<Capacity />} />
        <Route path="optimize/health" element={<Health />} />
        <Route path="optimize/analytics" element={<Analytics />} />
        <Route path="architecture" element={<Architecture />} />
      </Route>
      <Route path="/auth/callback" element={guard(<AuthCallback />)} />
      <Route path="/auth/error" element={guard(<AuthError />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        {/* MODULE_PROVIDERS_START */}
        {/* MODULE_PROVIDERS_END */}
        <TooltipProvider>
          <Toaster />
          <AppRoutes />
        </TooltipProvider>
        {/* MODULE_PROVIDERS_CLOSE */}
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
export { AppRoutes };
