import { Cog, Database, FileText, History, LayoutDashboard, Package, Target } from 'lucide-react';

// Menu navigasi yang disesuaikan dengan modul backend-joki-machine
export const MENU = [
  { key: 'beranda', ke: '/dashboard', label: 'Beranda', ikon: LayoutDashboard, roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'OPERATOR'] },
  { key: 'produksi', ke: '/produksi', label: 'Produksi', ikon: Package, roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'OPERATOR'] },
  { key: 'mesin', ke: '/mesin', label: 'Mesin', ikon: Cog, roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'OPERATOR'] },
  { key: 'target', ke: '/target', label: 'Target Produksi', ikon: Target, roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'OPERATOR'] },
  { key: 'laporan', ke: '/laporan', label: 'Laporan', ikon: FileText, roles: ['ADMIN', 'SUPERVISOR', 'MANAGER'] },
  { key: 'master', ke: '/master', label: 'Master Data', ikon: Database, roles: ['ADMIN', 'SUPERVISOR'] },
  { key: 'aktivitas', ke: '/aktivitas', label: 'Log Aktivitas', ikon: History, roles: ['ADMIN', 'SUPERVISOR'] },
];

export const NAMA_PERAN = {
  ADMIN: { nama: 'Administrator Sistem', singkat: 'ADM' },
  SUPERVISOR: { nama: 'Supervisor Produksi', singkat: 'SPV' },
  OPERATOR: { nama: 'Operator Shift', singkat: 'OPR' },
  MANAGER: { nama: 'Manajer Produksi', singkat: 'MGR' },

  // Alias kompatibilitas huruf kecil
  admin: { nama: 'Administrator Sistem', singkat: 'ADM' },
  supervisor: { nama: 'Supervisor Produksi', singkat: 'SPV' },
  operator: { nama: 'Operator Shift', singkat: 'OPR' },
  manajer: { nama: 'Manajer Produksi', singkat: 'MGR' },
  manager: { nama: 'Manajer Produksi', singkat: 'MGR' },
};
