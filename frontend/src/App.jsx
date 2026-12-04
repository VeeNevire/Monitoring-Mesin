import { Component } from 'react';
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

class BatasError extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-svh items-center justify-center bg-permukaan p-6 text-tinta">
          <div className="w-full max-w-md rounded-kartu border border-garis bg-putih p-6 shadow-sm">
            <h1 className="text-lg font-extrabold font-stretch-semi-expanded">Terjadi Kesalahan Tampilan</h1>
            <p className="mt-2 text-kecil text-tinta-2">{this.state.error.message || 'Gagal merender halaman.'}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-full bg-tinta px-4 py-2 text-kecil font-semibold text-putih hover:opacity-90"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Konfigurasi routing aplikasi terhubung ke modul backend-joki-machine
export default function App() {
  return (
    <BatasError>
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
    </BatasError>
  );
}
