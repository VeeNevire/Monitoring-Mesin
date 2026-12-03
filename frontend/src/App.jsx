import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Beranda from './pages/Beranda';
import Produksi from './pages/Produksi';
import Mesin from './pages/Mesin';
import TargetProduksi from './pages/TargetProduksi';
import Laporan from './pages/Laporan';
import MasterData from './pages/MasterData';
import Aktivitas from './pages/Aktivitas';
import LayoutDashboard from './components/LayoutDashboard';

// Konfigurasi routing aplikasi terhubung ke modul backend-joki-machine
export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="bottom-right" richColors closeButton />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route element={<LayoutDashboard />}>
          <Route path="/dashboard" element={<Beranda />} />
          <Route path="/produksi" element={<Produksi />} />
          <Route path="/mesin" element={<Mesin />} />
          <Route path="/target" element={<TargetProduksi />} />
          <Route path="/laporan" element={<Laporan />} />
          <Route path="/master" element={<MasterData />} />
          <Route path="/aktivitas" element={<Aktivitas />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
