import { createElement, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import useSiteSettings from './hooks/useSiteSettings';

// Layout
import Layout from './components/layout/Layout';

// Pages
import Home from './pages/Home';
import Properties from './pages/Properties';
import PropertyDetail from './pages/PropertyDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import PaymentCallback from './pages/PaymentCallback';
import Messages from './pages/Messages';
import Notifications from './pages/Notifications';
import Notices from './pages/Notices';
import UserProfile from './pages/UserProfile';
import CorporateProfile from './pages/CorporateProfile';
import RefundAccount from './pages/RefundAccount';
import Legal from './pages/Legal';
import LegalCaseDetail from './pages/LegalCaseDetail';
import LegalQueue from './pages/LegalQueue';
import Applications from './pages/Applications';
import Profile from './pages/Profile';
import ProfileView from './pages/ProfileView';
import Maintenance from './pages/Maintenance';
import Payments from './pages/Payments';
import AgreementDetail from './pages/AgreementDetail';
import Agreements from './pages/Agreements';
import AgreementTemplate from './pages/AgreementTemplate';
import AddProperty from './pages/AddProperty';
import AddPropertyWizard from './pages/AddPropertyWizard';
import MyProperties from './pages/MyProperties';
import EditProperty from './pages/EditProperty';
import BulkImportProperties from './pages/BulkImportProperties';
import HostNewListing from './pages/stays/HostNewListing';
import ListingDetail from './pages/stays/ListingDetail';
import HotelDetail from './pages/stays/HotelDetail';
import GuestBookings from './pages/stays/GuestBookings';
import BookingDetail from './pages/stays/BookingDetail';
import HostBookings from './pages/stays/HostBookings';
import HostListingAvailability from './pages/stays/HostListingAvailability';
import StaysExplore from './pages/stays/StaysExplore';
import HostMyListings from './pages/stays/HostMyListings';
import HostEditListing from './pages/stays/HostEditListing';
import AdminKYC from './pages/admin/AdminKYC';
import StaffDashboardLayout from './pages/dashboard/StaffDashboardLayout';
import StaffDashboardHome from './pages/dashboard/StaffDashboardHome';
import StaffRentals from './pages/dashboard/StaffRentals';
import StaffStays from './pages/dashboard/StaffStays';
import StaffRefunds from './pages/dashboard/StaffRefunds';
import StaffCautionFees from './pages/dashboard/StaffCautionFees';
import StaffPayouts from './pages/dashboard/StaffPayouts';
import StaffVerifications from './pages/dashboard/StaffVerifications';
import StaffPayments from './pages/dashboard/StaffPayments';
import StaffUsers from './pages/dashboard/StaffUsers';
import StaffHealth from './pages/dashboard/StaffHealth';
import StaffLegal from './pages/dashboard/StaffLegal';
import StaffPricing from './pages/dashboard/StaffPricing';

// Experiences — loaded on demand so the stays and rent pages don't carry them.
import TripTray from './components/experiences/TripTray';
const ExperiencesShelf = lazy(() => import('./pages/experiences/ExperiencesShelf'));
const ExperienceDetail = lazy(() => import('./pages/experiences/ExperienceDetail'));
const PackageDetail = lazy(() => import('./pages/experiences/PackageDetail'));
const ProviderDashboard = lazy(() => import('./pages/experiences/ProviderDashboard'));
const ProviderListingEditor = lazy(() => import('./pages/experiences/ProviderListingEditor'));
const StaffExperiences = lazy(() => import('./pages/dashboard/StaffExperiences'));
const StaffInterns = lazy(() => import('./pages/dashboard/StaffInterns'));
const InternDashboard = lazy(() => import('./pages/dashboard/InternDashboard'));
const lazyPage = (page) => (
  <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
    {createElement(page)}
  </Suspense>
);
import Verify from './pages/Verify';
import Visits from './pages/Visits';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import NotFound from './pages/NotFound';
import TenantInviteWizard from './pages/TenantInviteWizard';
import InviteAccept from './pages/InviteAccept';

// Super Agent Dashboard
import SuperAgentDashboard from './pages/dashboard/SuperAgentDashboard';

// Agent Dashboard
import AgentDashboardLayout from './pages/dashboard/AgentDashboardLayout';
import AgentDashboardHome from './pages/dashboard/AgentDashboardHome';
import AgentDashboardProperties from './pages/dashboard/AgentDashboardProperties';
import AgentDashboardCommissions from './pages/dashboard/AgentDashboardCommissions';
import AgentDashboardPayouts from './pages/dashboard/AgentDashboardPayouts';
import AddPropertyForAgent from './pages/AddPropertyForAgent';
import AgentEditProperty from './pages/AgentEditProperty';

// Landlord Dashboard (tabbed)
import LandlordDashboardLayout from './pages/dashboard/LandlordDashboardLayout';
import LandlordDashboardHome from './pages/dashboard/LandlordDashboardHome';
import LandlordDashboardProperties from './pages/dashboard/LandlordDashboardProperties';
import LandlordDashboardLeases from './pages/dashboard/LandlordDashboardLeases';
import LandlordDashboardPayments from './pages/dashboard/LandlordDashboardPayments';
import LandlordDashboardMaintenance from './pages/dashboard/LandlordDashboardMaintenance';
import LandlordDashboardMessages from './pages/dashboard/LandlordDashboardMessages';
import LandlordDashboardReports from './pages/dashboard/LandlordDashboardReports';
import LandlordDashboardVisits from './pages/dashboard/LandlordDashboardVisits';
import LandlordDashboardStays from './pages/dashboard/LandlordDashboardStays';
import LandlordDashboardLegal from './pages/dashboard/LandlordDashboardLegal';

// Static Pages
import About from './pages/About';
import Pricing from './pages/Pricing';
import HowItWorks from './pages/HowItWorks';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Contact from './pages/Contact';

// Legal Documents
import LegalDocuments from './pages/LegalDocuments';
import LegalDocument from './pages/LegalDocument';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  // Load site settings globally (updates favicon, title, etc.)
  useSiteSettings();

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/properties" element={<Properties />} />
            <Route path="/properties/:id" element={<PropertyDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:uid/:token" element={<ResetPassword />} />
            <Route path="/dashboard" element={<Dashboard />} />
            {/* Landlord Dashboard (tabbed sub-routes) */}
            <Route path="/dashboard" element={<LandlordDashboardLayout />}>
              <Route path="home" element={<LandlordDashboardHome />} />
              <Route path="properties" element={<LandlordDashboardProperties />} />
              <Route path="leases" element={<LandlordDashboardLeases />} />
              <Route path="invite-tenant" element={<TenantInviteWizard />} />
              <Route path="payments" element={<LandlordDashboardPayments />} />
              <Route path="maintenance" element={<LandlordDashboardMaintenance />} />
              <Route path="messages" element={<LandlordDashboardMessages />} />
              <Route path="visits" element={<LandlordDashboardVisits />} />
              <Route path="stays" element={<LandlordDashboardStays />} />
              <Route path="legal" element={<LandlordDashboardLegal />} />
              <Route path="reports" element={<LandlordDashboardReports />} />
            </Route>
            {/* Super Agent Dashboard */}
            <Route path="/super-agent/dashboard" element={<SuperAgentDashboard />} />
            {/* Super Agent reuses agent property form */}
            <Route path="/super-agent/add-property" element={<AddPropertyForAgent />} />
            {/* Agent Dashboard */}
            <Route path="/agent/add-property" element={<AddPropertyForAgent />} />
            <Route path="/agent/edit-property/:id" element={<AgentEditProperty />} />
            <Route path="/agent/dashboard" element={<AgentDashboardLayout />}>
              <Route path="home" element={<AgentDashboardHome />} />
              <Route path="properties" element={<AgentDashboardProperties />} />
              <Route path="commissions" element={<AgentDashboardCommissions />} />
              <Route path="payouts" element={<AgentDashboardPayouts />} />
            </Route>
            {/* Interns: referral link, hosts and earnings */}
            <Route path="/intern/dashboard" element={lazyPage(InternDashboard)} />
            <Route path="/payment/callback" element={<PaymentCallback />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/notices" element={<Notices />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/view" element={<ProfileView />} />
            <Route path="/corporate" element={<CorporateProfile />} />
            <Route path="/refund-account" element={<RefundAccount />} />
            <Route path="/users/:id/profile" element={<UserProfile />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/agreements/:id" element={<AgreementDetail />} />
            <Route path="/agreements" element={<Agreements />} />
            <Route path="/agreements/template" element={<AgreementTemplate />} />
            <Route path="/properties/new" element={<AddProperty />} />
            <Route path="/properties/new/wizard" element={<AddPropertyWizard />} />
            <Route path="/my-properties" element={<MyProperties />} />
            <Route path="/properties/:id/edit" element={<EditProperty />} />
            <Route path="/properties/bulk-import" element={<BulkImportProperties />} />
            <Route path="/verify" element={<Verify />} />
            {/* Stays */}
            <Route path="/stays" element={<StaysExplore />} />
            <Route path="/stays/listings/new" element={<HostNewListing />} />
            <Route path="/stays/host/listings" element={<HostMyListings />} />
            <Route path="/stays/listings/:id/edit" element={<HostEditListing />} />
            <Route path="/stays/listings/:id" element={<ListingDetail />} />
            <Route path="/stays/hotels/:slug" element={<HotelDetail />} />
            <Route path="/stays/listings/:id/availability" element={<HostListingAvailability />} />
            <Route path="/stays/bookings" element={<GuestBookings />} />
            <Route path="/stays/bookings/:id" element={<BookingDetail />} />
            <Route path="/stays/host/bookings" element={<HostBookings />} />
            {/* Experiences (Phase 1: add-ons to a stay). Specific paths first. */}
            <Route path="/experiences" element={lazyPage(ExperiencesShelf)} />
            <Route path="/experiences/provider" element={lazyPage(ProviderDashboard)} />
            <Route path="/experiences/provider/listings/new" element={lazyPage(ProviderListingEditor)} />
            <Route path="/experiences/provider/listings/:id" element={lazyPage(ProviderListingEditor)} />
            <Route path="/experiences/packages/:slug" element={lazyPage(PackageDetail)} />
            <Route path="/experiences/:slug" element={lazyPage(ExperienceDetail)} />
            <Route path="/staff/kyc" element={<AdminKYC />} />
            <Route path="/staff/dashboard" element={<StaffDashboardLayout />}>
              <Route index element={<Navigate to="home" replace />} />
              <Route path="home" element={<StaffDashboardHome />} />
              <Route path="rentals" element={<StaffRentals />} />
              <Route path="stays" element={<StaffStays />} />
              <Route path="legal" element={<StaffLegal />} />
              <Route path="pricing" element={<StaffPricing />} />
              <Route path="experiences" element={lazyPage(StaffExperiences)} />
              <Route path="interns" element={lazyPage(StaffInterns)} />
              <Route path="health" element={<StaffHealth />} />
              <Route path="users" element={<StaffUsers />} />
              <Route path="payments" element={<StaffPayments />} />
              <Route path="verifications" element={<StaffVerifications />} />
              <Route path="payouts" element={<StaffPayouts />} />
              <Route path="refunds" element={<StaffRefunds />} />
              <Route path="caution-fees" element={<StaffCautionFees />} />
            </Route>
            <Route path="/invite/:token" element={<InviteAccept />} />
            <Route path="/visits" element={<Visits />} />
            {/* Static Pages */}
            <Route path="/about" element={<About />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/contact" element={<Contact />} />
            {/* Legal Documents */}
            {/* Legal services (dispute cases) — distinct from the static
                legal *documents* pages below, which own /legal. */}
            <Route path="/legal-services" element={<Legal />} />
            <Route path="/legal-services/queue" element={<LegalQueue />} />
            <Route path="/legal-services/cases/:id" element={<LegalCaseDetail />} />
            <Route path="/legal" element={<LegalDocuments />} />
            <Route path="/legal/:slug" element={<LegalDocument />} />
            {/* 404 Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
        <TripTray />
      </Router>
      <Toaster position="top-right" />
    </QueryClientProvider>
  );
}

export default App;
