import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import { ComparePage } from './pages/ComparePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { EssentialsPage } from './pages/EssentialsPage';
import { BudgetPage } from './pages/BudgetPage';
import { OffersPage } from './pages/OffersPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { WealthPage } from './pages/WealthPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { InsightsPage } from './pages/InsightsPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { AboutProductPage } from './pages/AboutProductPage';
import { CaseStudyPdfViewerPage } from './pages/CaseStudyPdfViewerPage';
import { ShowcasePage } from './pages/ShowcasePage';
import { ScanPayPage } from './pages/ScanPayPage';
import { ScanPreviewPage } from './pages/ScanPreviewPage';
import { ScanSuccessPage } from './pages/ScanSuccessPage';

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/product/:id" element={<ProductDetailPage />} />
            <Route path="/scan" element={<ScanPayPage />} />
            <Route path="/scan/preview" element={<ScanPreviewPage />} />
            <Route path="/scan/success" element={<ScanSuccessPage />} />
            <Route path="/essentials" element={<EssentialsPage />} />
            <Route path="/budget" element={<BudgetPage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-success" element={<OrderConfirmationPage />} />
            <Route path="/wealth" element={<WealthPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/case-study" element={<AboutProductPage />} />
            <Route path="/about-product" element={<AboutProductPage />} />
            <Route path="/deck" element={<CaseStudyPdfViewerPage />} />
            <Route path="/showcase" element={<ShowcasePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
