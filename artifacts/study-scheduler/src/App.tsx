import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@workspace/replit-auth-web";
import { useLocalStorageMigration } from "@/hooks/use-localStorage-migration";
import AuthGate from "@/components/auth-gate";
import WelcomeModal from "@/components/welcome-modal";
import SessionExpiryHandler from "@/components/session-expiry-handler";
import MobileBottomNav from "@/components/mobile-bottom-nav";
import Home from "@/pages/home";
import SubMedicine from "@/pages/sub-medicine";
import SubSurgery from "@/pages/sub-surgery";
import Gynecology from "@/pages/gynecology";
import TopicPage from "@/pages/topic-page";
import Settings from "@/pages/settings";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/settings" component={Settings} />
      <Route path="/sub-medicine" component={SubMedicine} />
      <Route path="/sub-surgery" component={SubSurgery} />
      <Route path="/sub-medicine/dermatology">
        {() => <TopicPage path="/sub-medicine/dermatology" />}
      </Route>
      <Route path="/sub-medicine/family">
        {() => <TopicPage path="/sub-medicine/family" />}
      </Route>
      <Route path="/sub-medicine/emergency">
        {() => <TopicPage path="/sub-medicine/emergency" />}
      </Route>
      <Route path="/sub-medicine/forensic">
        {() => <TopicPage path="/sub-medicine/forensic" />}
      </Route>
      <Route path="/sub-medicine/radiology">
        {() => <TopicPage path="/sub-medicine/radiology" />}
      </Route>
      <Route path="/psychiatric">
        {() => <TopicPage path="/psychiatric" />}
      </Route>
      <Route path="/sub-surgery/ent">
        {() => <TopicPage path="/sub-surgery/ent" />}
      </Route>
      <Route path="/sub-surgery/ophthalmology">
        {() => <TopicPage path="/sub-surgery/ophthalmology" />}
      </Route>
      <Route path="/sub-surgery/orthopedic">
        {() => <TopicPage path="/sub-surgery/orthopedic" />}
      </Route>
      <Route path="/sub-surgery/neurosurgery">
        {() => <TopicPage path="/sub-surgery/neurosurgery" />}
      </Route>
      <Route path="/sub-surgery/urology">
        {() => <TopicPage path="/sub-surgery/urology" />}
      </Route>
      <Route path="/pediatric">
        {() => <TopicPage path="/pediatric" />}
      </Route>
      <Route path="/gynecology" component={Gynecology} />
      <Route path="/gynecology/gynecology">
        {() => <TopicPage path="/gynecology/gynecology" />}
      </Route>
      <Route path="/gynecology/obstetric">
        {() => <TopicPage path="/gynecology/obstetric" />}
      </Route>
    </Switch>
  );
}

function AppContent() {
  const { user } = useAuth();
  useLocalStorageMigration(!!user);
  return (
    <>
      <SessionExpiryHandler />
      {user && <WelcomeModal user={user} />}
      <div className="pb-14 sm:pb-0">
        <Router />
      </div>
      <MobileBottomNav />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthGate>
            <AppContent />
          </AuthGate>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
