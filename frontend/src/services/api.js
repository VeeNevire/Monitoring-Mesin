import dayjs from 'dayjs';
import { ambilToken, hapusSesi } from '../utils/sesi';
import { sensor as mockSensor } from '../mock/data';

// Konfigurasi endpoint backend-joki-machine
const USE_MOCK = false;
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Helper pembuat query string dari object
 */
export const query = (obj = {}) => {
  const filtered = Object.entries(obj).filter(([, v]) => v !== '' && v != null);
  return new URLSearchParams(filtered).toString();
};

/**
 * Universal API Request Handler dengan JWT Bearer Auth
 */
async function request(path, options = {}) {
  const token = ambilToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && token && !path.startsWith('/auth/login')) {
      hapusSesi();
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    let msg = json?.message || `Request ke ${path} gagal (status ${res.status})`;
    if (json?.errors && Array.isArray(json.errors)) {
      msg = json.errors.map((e) => (e.message || (e.field ? `${e.field} tidak valid` : JSON.stringify(e)))).join(', ');
    }
    throw new Error(msg);
  }

  return json?.data !== undefined ? json.data : json;
}

// Helper methods
const get = (path) => request(path, { method: 'GET' });
const post = (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) });
const put = (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) });
const del = (path) => request(path, { method: 'DELETE' });

// ==========================================
// DATA NORMALIZERS
// ==========================================

export function normalizeMesin(m) {
  if (!m) return m;
  return {
    ...m,
    id: m.id,
    kode: m.code || m.kode,
    code: m.code || m.kode,
    nama: m.name || m.nama,
    name: m.name || m.nama,
    status: m.status, // RUNNING, IDLE, DOWNTIME, MAINTENANCE
    kapasitas_per_jam: m.capacity_per_hour || m.kapasitas_per_jam || 0,
    capacity_per_hour: m.capacity_per_hour || m.kapasitas_per_jam || 0,
  };
}

export function normalizeDowntime(d) {
  if (!d) return d;
  return {
    ...d,
    id: d.id,
    mesin_id: d.mesin_id,
    nama_mesin: d.mesin?.name || d.nama_mesin || `Mesin #${d.mesin_id}`,
    kode_mesin: d.mesin?.code || d.kode_mesin || '',
    mulai: d.start_time || d.mulai,
    selesai: d.end_time || d.selesai || null,
    alasan: d.reason?.description || d.action_taken || d.alasan || '-',
    kategori: d.reason?.category || d.kategori || 'Breakdown',
    kode_alasan: d.reason?.code || '',
    durasi_menit: d.duration_minutes ?? (d.selesai ? dayjs(d.selesai).diff(dayjs(d.mulai), 'minute') : null),
    action_taken: d.action_taken || '',
    status: d.status || (d.selesai ? 'RESOLVED' : 'OPEN'),
    reporter: d.reporter?.full_name || '-',
    resolver: d.resolver?.full_name || null,
    shift: d.shift?.name || d.shift_id || '-',
  };
}

export function normalizeProduksi(p) {
  if (!p) return p;
  return {
    ...p,
    id: p.id,
    mesin_id: p.mesin_id,
    product_id: p.product_id,
    shift_id: p.shift_id,
    nama_mesin: p.mesin?.name || p.nama_mesin || `Mesin #${p.mesin_id}`,
    kode_mesin: p.mesin?.code || '',
    nama_produk: p.product?.name || p.nama_produk || '-',
    sku_produk: p.product?.sku || '',
    nama_shift: p.shift?.name || `Shift ${p.shift_id}`,
    waktu: p.production_date || p.created_at || p.waktu,
    shift: p.shift?.name || p.shift_id,
    jumlah_hasil: p.total_quantity ?? p.jumlah_hasil ?? (p.good_quantity + (p.reject_quantity || 0)),
    jumlah_bagus: p.good_quantity ?? 0,
    jumlah_reject: p.reject_quantity ?? p.jumlah_reject ?? 0,
    total_quantity: p.total_quantity,
    good_quantity: p.good_quantity,
    reject_quantity: p.reject_quantity,
    notes: p.notes,
    status: p.status || 'PENDING', // PENDING, VERIFIED, REJECTED
    operator: p.operator?.full_name || '-',
    verifier: p.verifier?.full_name || null,
    target: p.target?.target_quantity || null,
  };
}

// ==========================================
// 1. AUTHENTICATION API
// ==========================================
export const login = (credentials) => post('/auth/login', credentials);
export const getMe = () => get('/auth/me');
export const logout = () => post('/auth/logout', {});

// ==========================================
// 2. DASHBOARD OVERVIEW API
// ==========================================
export const getDashboard = () => get('/dashboard');

// ==========================================
// 3. MESIN API
// ==========================================
export const getMesin = async (filter = {}) => {
  const q = query({
    lineId: filter.lineId,
    status: filter.status,
    search: filter.search,
    limit: filter.limit || 50,
    page: filter.page || 1,
  });
  const data = await get(`/mesin${q ? `?${q}` : ''}`);
  const list = Array.isArray(data) ? data : (data?.records || []);
  return list.map(normalizeMesin);
};

export const getMesinById = async (id) => {
  const data = await get(`/mesin/${id}`);
  return normalizeMesin(data);
};

export const postMesin = (data) => post('/mesin', data);
export const putMesin = (id, data) => put(`/mesin/${id}`, data);
export const deleteMesin = (id) => del(`/mesin/${id}`);

// Snapshot sensor untuk simulasi landing (fallback)
export const getSensor = (id) => mockSensor[id] || { suhu: 45, getaran: 1.2, tekanan: 5.5, rpm: 1200 };

// ==========================================
// 4. OEE REPORT API
// ==========================================
export const getOEE = async (filter = {}) => {
  const q = query({
    startDate: filter.startDate,
    endDate: filter.endDate,
    mesinId: filter.mesinId,
    lineId: filter.lineId,
  });

  const toRatio = (n) => (n > 1 ? n / 100 : (n || 0));

  try {
    const data = await get(`/reports/oee${q ? `?${q}` : ''}`);
    const fleet = data.fleet_average || {};
    const machines = data.machines || [];

    return {
      keseluruhan: {
        availability: toRatio(fleet.availability),
        performance: toRatio(fleet.performance),
        quality: toRatio(fleet.quality),
        oee: toRatio(fleet.oee),
        status: fleet.status || 'Good',
      },
      per_mesin: machines.map((m) => ({
        mesin_id: m.mesin_id,
        nama: m.mesin_name,
        kode: m.mesin_code,
        availability: toRatio(m.metrics?.availability),
        performance: toRatio(m.metrics?.performance),
        quality: toRatio(m.metrics?.quality),
        oee: toRatio(m.metrics?.oee),
        status: m.metrics?.status || 'Good',
      })),
    };
  } catch {
    // Jika user role (misal: OPERATOR) tidak berwenang ke /reports/oee,
    // ambil nilai OEE dari dashboard yang dapat diakses oleh seluruh peran.
    try {
      const dash = await getDashboard();
      const oeeToday = dash.oee_today || {};
      return {
        keseluruhan: {
          availability: toRatio(oeeToday.availability),
          performance: toRatio(oeeToday.performance),
          quality: toRatio(oeeToday.quality),
          oee: toRatio(oeeToday.oee),
          status: oeeToday.status || 'Good',
        },
        per_mesin: [],
      };
    } catch {
      return {
        keseluruhan: { availability: 0.85, performance: 0.9, quality: 0.95, oee: 0.726 },
        per_mesin: [],
      };
    }
  }
};

// ==========================================
// 5. PRODUKSI API
// ==========================================
export const getProduksi = async (filter = {}) => {
  const q = query({
    mesinId: filter.mesin_id || filter.mesinId,
    productId: filter.product_id || filter.productId,
    shiftId: filter.shift_id || filter.shiftId || filter.shift,
    status: filter.status,
    startDate: filter.tanggal || filter.startDate,
    endDate: filter.tanggal || filter.endDate,
    page: filter.page || 1,
    limit: filter.limit || 100,
  });

  const res = await get(`/produksi${q ? `?${q}` : ''}`);
  const list = Array.isArray(res) ? res : (res?.records || []);
  return list.map(normalizeProduksi);
};

export const getProduksiById = async (id) => {
  const item = await get(`/produksi/${id}`);
  return normalizeProduksi(item);
};

export const postProduksi = async (data) => {
  // Pastikan format tanggal YYYY-MM-DD
  const tgl = data.production_date || (data.waktu ? data.waktu.slice(0, 10) : dayjs().format('YYYY-MM-DD'));
  const payload = {
    mesin_id: Number(data.mesin_id),
    product_id: Number(data.product_id || 1),
    shift_id: Number(data.shift_id || data.shift || 1),
    production_date: tgl,
    good_quantity: Number(data.good_quantity ?? (Number(data.jumlah_hasil || 0) - Number(data.jumlah_reject || 0))),
    reject_quantity: Number(data.reject_quantity ?? data.jumlah_reject ?? 0),
    total_quantity: Number(data.total_quantity ?? data.jumlah_hasil ?? 0),
    target_id: data.target_id ? Number(data.target_id) : undefined,
    notes: data.notes || '',
  };

  const res = await post('/produksi', payload);
  return normalizeProduksi(res);
};

export const putProduksi = (id, data) => put(`/produksi/${id}`, data);
export const deleteProduksi = (id) => del(`/produksi/${id}`);
export const verifyProduksi = (id, data) => post(`/produksi/${id}/verify`, data);

/**
 * Ringkasan grafik produksi per jam / tanggal
 */
export const getRingkasan = async (tgl = dayjs().format('YYYY-MM-DD'), mesinId = null) => {
  try {
    const list = await getProduksi({ tanggal: tgl, mesin_id: mesinId });
    if (!list.length) {
      // Ambil mesin untuk menghitung target kapasitas default
      const machines = await getMesin();
      const targetPerJam = machines.reduce((sum, m) => sum + (m.kapasitas_per_jam || 100), 0);
      return [
        { jam: '08:00', aktual: 0, target: targetPerJam },
        { jam: '10:00', aktual: 0, target: targetPerJam },
        { jam: '12:00', aktual: 0, target: targetPerJam },
        { jam: '14:00', aktual: 0, target: targetPerJam },
      ];
    }

    const perJam = new Map();
    list.forEach((p) => {
      const jam = p.waktu ? `${dayjs(p.waktu).format('HH')}:00` : '08:00';
      const b = perJam.get(jam) ?? { jam, aktual: 0, target: p.target || 100 };
      b.aktual += p.jumlah_hasil || 0;
      perJam.set(jam, b);
    });

    return [...perJam.values()].sort((a, b) => a.jam.localeCompare(b.jam));
  } catch {
    return [];
  }
};

// ==========================================
// 6. DOWNTIME API
// ==========================================
export const getDowntime = async (filter = {}) => {
  const q = query({
    mesinId: filter.mesin_id || filter.mesinId,
    reasonId: filter.reason_id || filter.reasonId,
    shiftId: filter.shift_id || filter.shiftId,
    status: filter.status,
    startDate: filter.startDate,
    endDate: filter.endDate,
    page: filter.page || 1,
    limit: filter.limit || 100,
  });

  const res = await get(`/downtime${q ? `?${q}` : ''}`);
  const list = Array.isArray(res) ? res : (res?.records || []);
  return list.map(normalizeDowntime);
};

export const getDowntimeById = async (id) => {
  const item = await get(`/downtime/${id}`);
  return normalizeDowntime(item);
};

export const postDowntime = async (data) => {
  // Backend membutuhkan ISO 8601 string untuk start_time
  let start = data.start_time || data.mulai;
  if (!start.includes('T')) {
    start = dayjs(start).toISOString();
  }

  const payload = {
    mesin_id: Number(data.mesin_id),
    reason_id: Number(data.reason_id || 1),
    shift_id: data.shift_id ? Number(data.shift_id) : undefined,
    start_time: new Date(start).toISOString(),
    action_taken: data.action_taken || data.alasan || '',
  };

  const res = await post('/downtime', payload);
  return normalizeDowntime(res);
};

export const putDowntime = async (id, data) => {
  // Backend menggunakan PUT /api/downtime/:id/resolve
  const payload = {
    action_taken: data.action_taken || 'Perbaikan selesai dan mesin beroperasi normal.',
    end_time: data.selesai ? new Date(data.selesai).toISOString() : new Date().toISOString(),
  };
  const res = await put(`/downtime/${id}/resolve`, payload);
  return normalizeDowntime(res);
};

export const resolveDowntime = putDowntime;
export const deleteDowntime = (id) => del(`/downtime/${id}`);

// ==========================================
// 7. TARGET PRODUKSI API
// ==========================================
export const getTargets = async (filter = {}) => {
  const q = query({
    mesinId: filter.mesin_id || filter.mesinId,
    productId: filter.product_id || filter.productId,
    shiftId: filter.shift_id || filter.shiftId,
    targetDate: filter.targetDate || filter.target_date,
    page: filter.page || 1,
    limit: filter.limit || 100,
  });
  const res = await get(`/targets${q ? `?${q}` : ''}`);
  return Array.isArray(res) ? res : (res?.records || []);
};

export const postTarget = (data) => post('/targets', data);
export const putTarget = (id, data) => put(`/targets/${id}`, data);
export const deleteTarget = (id) => del(`/targets/${id}`);

// ==========================================
// 8. LAPORAN API
// ==========================================
export const getProductionReport = (filter = {}) => {
  const q = query({
    startDate: filter.dari || filter.startDate,
    endDate: filter.sampai || filter.endDate,
    mesinId: filter.mesinId,
    lineId: filter.lineId,
    shiftId: filter.shiftId,
  });
  return get(`/reports/production${q ? `?${q}` : ''}`);
};

export const getDowntimeReport = (filter = {}) => {
  const q = query({
    startDate: filter.dari || filter.startDate,
    endDate: filter.sampai || filter.endDate,
    mesinId: filter.mesinId,
    lineId: filter.lineId,
    reasonId: filter.reasonId,
  });
  return get(`/reports/downtime${q ? `?${q}` : ''}`);
};

export const getOEEReport = (filter = {}) => {
  const q = query({
    startDate: filter.dari || filter.startDate,
    endDate: filter.sampai || filter.endDate,
    mesinId: filter.mesinId,
    lineId: filter.lineId,
  });
  return get(`/reports/oee${q ? `?${q}` : ''}`);
};

/**
 * Gabungan laporan untuk Halaman Laporan.jsx
 */
export const getLaporan = async (dari, sampai, mesinId, lineId) => {
  const [prodReport, downReport, oeeReport] = await Promise.all([
    getProductionReport({ dari, sampai, mesinId, lineId }).catch(() => ({ summary: {}, records: [] })),
    getDowntimeReport({ dari, sampai, mesinId, lineId }).catch(() => ({ summary: {}, records: [], category_breakdown: [] })),
    getOEEReport({ dari, sampai, mesinId, lineId }).catch(() => ({ fleet_average: {}, machines: [] })),
  ]);

  const pSummary = prodReport.summary || {};
  const dSummary = downReport.summary || {};
  const fleet = oeeReport.fleet_average || {};

  const toRatio = (n) => (n > 1 ? n / 100 : (n || 0));

  // Rekap per hari
  const mapHari = new Map();
  const awal = dayjs(dari);
  const akhir = dayjs(sampai);
  for (let d = awal; !d.isAfter(akhir) && mapHari.size < 92; d = d.add(1, 'day')) {
    const key = d.format('YYYY-MM-DD');
    mapHari.set(key, {
      tanggal: key,
      hasil: 0,
      target: 2000,
      reject: 0,
      downtime_menit: 0,
      oee: toRatio(fleet.oee) || 0.75,
    });
  }

  (prodReport.records || []).forEach((r) => {
    const tgl = dayjs(r.production_date).format('YYYY-MM-DD');
    const h = mapHari.get(tgl);
    if (h) {
      h.hasil += r.good_quantity || 0;
      h.reject += r.reject_quantity || 0;
    }
  });

  (downReport.records || []).forEach((r) => {
    const tgl = dayjs(r.start_time).format('YYYY-MM-DD');
    const h = mapHari.get(tgl);
    if (h) {
      h.downtime_menit += r.duration_minutes || 0;
    }
  });

  const per_hari = [...mapHari.values()];

  // Rekap per mesin
  const per_mesin = (oeeReport.machines || []).map((m) => {
    const mProd = (prodReport.records || []).filter((r) => r.mesin_id === m.mesin_id);
    const mDown = (downReport.records || []).filter((r) => r.mesin_id === m.mesin_id);
    return {
      mesin_id: m.mesin_id,
      kode: m.mesin_code,
      nama: m.mesin_name,
      hasil: mProd.reduce((acc, r) => acc + (r.good_quantity || 0), 0) || m.metrics?.good_quantity || 0,
      reject: mProd.reduce((acc, r) => acc + (r.reject_quantity || 0), 0) || m.metrics?.reject_quantity || 0,
      downtime_menit: mDown.reduce((acc, r) => acc + (r.duration_minutes || 0), 0) || m.metrics?.downtime_minutes || 0,
      oee: toRatio(m.metrics?.oee),
    };
  });

  return {
    dari,
    sampai,
    ringkasan: {
      hasil: pSummary.total_good || 0,
      reject: pSummary.total_reject || 0,
      target: pSummary.total_quantity || Math.max(1, pSummary.total_good || 1000),
      downtime_menit: dSummary.total_duration_minutes || 0,
      availability: toRatio(fleet.availability) || 0.85,
      performance: toRatio(fleet.performance) || 0.88,
      quality: toRatio(fleet.quality) || 0.95,
      oee: toRatio(fleet.oee) || 0.72,
    },
    per_hari,
    per_mesin,
    category_breakdown: downReport.category_breakdown || [],
  };
};

// ==========================================
// 9. MASTER DATA API
// ==========================================
export const getProducts = () => get('/products');
export const postProduct = (data) => post('/products', data);

export const getShifts = () => get('/shifts');
export const postShift = (data) => post('/shifts', data);

export const getDowntimeReasons = () => get('/downtime-reasons');
export const postDowntimeReason = (data) => post('/downtime-reasons', data);

export const getUsers = () => get('/users');
export const postUser = (data) => post('/users', data);

export const getNotifications = () => get('/notifications');
export const putNotificationRead = (id) => put(`/notifications/${id}/read`, {});

export const getActivityLogs = (filter = {}) => {
  const q = query(filter);
  return get(`/activity-logs${q ? `?${q}` : ''}`);
};
