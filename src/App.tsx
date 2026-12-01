// Pengaturan React Router (<Route>)
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import HomePage from "./pages/HomePage";
// import ConsultationPage from "./pages/ConsultationPage"; // milik Saban
// import HistoryPage from "./pages/HistoryPage";           // opsional

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          {/* Aktifkan setelah halamannya dibuat:
          <Route path="/konsultasi" element={<ConsultationPage />} />
          <Route path="/riwayat" element={<HistoryPage />} /> */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
