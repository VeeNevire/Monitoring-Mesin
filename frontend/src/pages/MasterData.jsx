import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Database, Plus, Check, Shield, Users, Package, Clock, AlertCircle, Cog, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useOutletContext } from 'react-router-dom';
import KepalaHalaman from '../components/KepalaHalaman';
import Kartu from '../components/Kartu';
import Modal from '../components/Modal';
import StatusData from '../components/StatusData';
import TombolStatusMesin from '../components/TombolStatusMesin';
import BadgeStatus from '../components/BadgeStatus';
import { Bidang, kolom, tombolGaris, tombolUtama } from '../components/Form';
import {
  deleteMesin,
  getDowntimeReasons,
  getMesin,
  getProducts,
  getShifts,
  getUsers,
  postDowntimeReason,
  postMesin,
  postProduct,
  postShift,
  postUser,
  putMesin,
} from '../services/api';
import { angka } from '../utils/oee';

const TABS = [
  { id: 'mesin', label: 'Mesin', ikon: Cog },
  { id: 'produk', label: 'Produk', ikon: Package },
  { id: 'shift', label: 'Shift Kerja', ikon: Clock },
  { id: 'downtime', label: 'Alasan Downtime', ikon: AlertCircle },
  { id: 'users', label: 'Pengguna', ikon: Users, adminOnly: true },
];

export default function MasterData() {
  const { peran, segarkanShell } = useOutletContext() ?? {};
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [tab, setTab] = useState(tabParam || 'mesin');

  useEffect(() => {
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      setTab(tabParam);
    }
  }, [tabParam]);

  const gantiTab = (id) => {
    setTab(id);
    setSearchParams({ tab: id });
  };

  const visibleTabs = TABS.filter((t) => !t.adminOnly || peran === 'ADMIN');

  return (
    <>
      <KepalaHalaman
        judul="Master Data"
        deskripsi="Kelola referensi master data mesin, produk, shift, alasan downtime, dan pengguna."
      />

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-garis pb-3">
        {visibleTabs.map((t) => {
          const Ikon = t.ikon;
          const aktif = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => gantiTab(t.id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-kecil font-semibold transition-all ${
                aktif ? 'bg-tinta text-putih shadow-sm' : 'bg-putih text-tinta-2 ring-1 ring-garis hover:text-tinta'
              }`}
            >
              <Ikon className="size-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'mesin' && <TabMesin peran={peran} onSegarkanShell={segarkanShell} />}
      {tab === 'produk' && <TabProduk peran={peran} />}
      {tab === 'shift' && <TabShift peran={peran} />}
      {tab === 'downtime' && <TabDowntimeReason peran={peran} />}
      {tab === 'users' && peran === 'ADMIN' && <TabUsers />}
    </>
  );
}

// ==========================================
// 1. Tab Master Mesin
// ==========================================
function TabMesin({ peran, onSegarkanShell }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [simpan, setSimpan] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [modalBuka, setModalBuka] = useState(false);

  const formAwal = {
    code: '',
    name: '',
    capacity_per_hour: '100',
    status: 'IDLE',
  };
  const [form, setForm] = useState(formAwal);

  const muat = (silent = false) => {
    if (!silent) setLoading(true);
    getMesin({ limit: 100 })
      .then((mesinList) => {
        setList(mesinList || []);
      })
      .finally(() => setLoading(false));
  };

  const segarkanMesin = () => {
    muat(true);
    onSegarkanShell?.();
  };

  useEffect(() => {
    muat();
  }, []);

  const kirim = async (e) => {
    e.preventDefault();
    if (!form.code || !form.name) {
      toast.error('Lengkapi kode dan nama mesin.');
      return;
    }
    setSimpan(true);
    try {
      if (editItem) {
        await putMesin(editItem.id, {
          code: form.code.trim(),
          name: form.name.trim(),
          capacity_per_hour: form.capacity_per_hour ? Number(form.capacity_per_hour) : null,
          status: form.status,
        });
        toast.success('Mesin berhasil diperbarui');
        setEditItem(null);
      } else {
        await postMesin({
          code: form.code.trim(),
          name: form.name.trim(),
          capacity_per_hour: form.capacity_per_hour ? Number(form.capacity_per_hour) : null,
          status: form.status || 'IDLE',
        });
        toast.success('Mesin baru berhasil ditambahkan');
      }
      setForm(formAwal);
      setModalBuka(false);
      segarkanMesin();
    } catch (err) {
      toast.error('Gagal menyimpan mesin', { description: err.message });
    } finally {
      setSimpan(false);
    }
  };

  const mulaiEdit = (m) => {
    setEditItem(m);
    setForm({
      code: m.code || m.kode,
      name: m.name || m.nama,
      capacity_per_hour: String(m.capacity_per_hour || m.kapasitas_per_jam || '100'),
      status: m.status || 'IDLE',
    });
    setModalBuka(true);
  };

  const batalEdit = () => {
    setEditItem(null);
    setForm(formAwal);
    setModalBuka(false);
  };

  const bukaTambah = () => {
    setEditItem(null);
    setForm(formAwal);
    setModalBuka(true);
  };

  const hapus = async (m) => {
    if (!confirm(`Hapus mesin ${m.name || m.nama} (${m.code || m.kode})?`)) return;
    try {
      await deleteMesin(m.id);
      toast.success('Mesin berhasil dihapus');
      muat();
    } catch (err) {
      toast.error('Gagal menghapus mesin', { description: err.message });
    }
  };

  const canManage = peran === 'ADMIN' || peran === 'SUPERVISOR';
  const isAdmin = peran === 'ADMIN';

  return (
    <>
      {canManage && (
        <div className="mb-4 flex justify-end">
          <button type="button" onClick={bukaTambah} className={tombolUtama}>
            <Plus className="size-4" />
            Tambah Mesin
          </button>
        </div>
      )}

      <Kartu index={0} judul="Daftar Mesin Pabrik" keterangan={`${list.length} mesin terdaftar di database`}>
          <StatusData loading={loading} kosong={!list.length} pesanKosong="Belum ada mesin terdaftar.">
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[38rem] border-collapse text-left text-kecil">
                <thead>
                  <tr className="border-b border-garis text-tinta-2">
                    <th className="py-2.5 pl-5 pr-3 font-medium">Kode</th>
                    <th className="px-3 py-2.5 font-medium">Nama Mesin</th>
                    <th className="px-3 py-2.5 text-right font-medium">Kapasitas</th>
                    <th className="px-3 py-2.5 text-center font-medium">Status</th>
                    {canManage && <th className="py-2.5 pl-3 pr-5 text-right font-medium">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {list.map((m) => (
                    <tr key={m.id}>
                      <td className="whitespace-nowrap py-3 pl-5 pr-3 font-mono font-bold text-sinyal">
                        {m.code || m.kode}
                      </td>
                      <td className="px-3 py-3 font-semibold text-tinta">{m.name || m.nama}</td>
                      <td className="px-3 py-3 text-right font-bold angka">
                        {angka(m.capacity_per_hour || m.kapasitas_per_jam)} pcs/j
                      </td>
                      <td className="px-3 py-3 text-center">
                        <BadgeStatus status={m.status} />
                      </td>
                      {canManage && (
                        <td className="py-3 pl-3 pr-5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <TombolStatusMesin mesin={m} onBerhasil={segarkanMesin} ringkas />
                            <button
                              type="button"
                              onClick={() => mulaiEdit(m)}
                              className="rounded-lg p-1.5 text-tinta-2 hover:bg-abu hover:text-tinta"
                              title="Edit Mesin"
                            >
                              <Pencil className="size-3.5" />
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => hapus(m)}
                                className="rounded-lg p-1.5 text-tinta-2 hover:bg-andon-merah/10 hover:text-andon-merah"
                                title="Hapus Mesin"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </StatusData>
        </Kartu>

      {canManage && (
        <Modal
          buka={modalBuka}
          onTutup={batalEdit}
          judul={editItem ? 'Edit Mesin' : 'Tambah Mesin Baru'}
          deskripsi="Isi kode, nama mesin, kapasitas desain, dan status operasional."
        >
          <form onSubmit={kirim} className="space-y-3.5">
            <Bidang label="Kode Mesin" id="m-code">
              <input
                required
                placeholder="Contoh: MCH-006 atau PRS-03"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className={kolom}
              />
            </Bidang>

            <Bidang label="Nama Mesin" id="m-name">
              <input
                required
                placeholder="Contoh: Mesin Cat Stay 1"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={kolom}
              />
            </Bidang>

            <Bidang label="Kapasitas Desain (pcs / jam)" id="m-cap">
              <input
                type="number"
                min="1"
                required
                value={form.capacity_per_hour}
                onChange={(e) => setForm({ ...form, capacity_per_hour: e.target.value })}
                className={`${kolom} angka`}
              />
            </Bidang>

            <Bidang label="Status Operasional Awal" id="m-stat">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={kolom}
              >
                <option value="IDLE">IDLE (Siap / Belum Berjalan)</option>
                <option value="RUNNING">RUNNING (Sedang Berjalan)</option>
                <option value="MAINTENANCE">MAINTENANCE (Pemeliharaan)</option>
                <option value="DOWNTIME">DOWNTIME (Berhenti Gangguan)</option>
              </select>
            </Bidang>

            <div className="flex gap-2 pt-2">
              <button type="button" onClick={batalEdit} className={`${tombolGaris} flex-1`}>
                Batal
              </button>
              <button type="submit" disabled={simpan} className={`${tombolUtama} flex-1`}>
                <Plus className="size-4" />
                {simpan ? 'Menyimpan…' : editItem ? 'Simpan Perubahan' : 'Tambah Mesin'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

// ==========================================
// 2. Tab Produk
// ==========================================
function TabProduk({ peran }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ sku: '', name: '', cycle_time: '', description: '' });
  const [simpan, setSimpan] = useState(false);
  const [modalBuka, setModalBuka] = useState(false);

  const muat = () => {
    setLoading(true);
    getProducts()
      .then((data) => setList(data || []))
      .finally(() => setLoading(false));
  };

  useEffect(muat, []);

  const kirim = async (e) => {
    e.preventDefault();
    if (!form.sku || !form.name || !form.cycle_time) {
      toast.error('Lengkapi field wajib SKU, Nama, dan Cycle Time.');
      return;
    }
    setSimpan(true);
    try {
      await postProduct({ ...form, cycle_time: Number(form.cycle_time) });
      toast.success('Produk baru berhasil ditambahkan');
      setForm({ sku: '', name: '', cycle_time: '', description: '' });
      setModalBuka(false);
      muat();
    } catch (err) {
      toast.error('Gagal menambah produk', { description: err.message });
    } finally {
      setSimpan(false);
    }
  };

  const isAdmin = peran === 'ADMIN';

  return (
    <>
      {isAdmin && (
        <div className="mb-4 flex justify-end">
          <button type="button" onClick={() => setModalBuka(true)} className={tombolUtama}>
            <Plus className="size-4" /> Tambah Produk
          </button>
        </div>
      )}

      <Kartu index={0} judul="Daftar Produk" keterangan={`${list.length} produk terdaftar`}>
          <StatusData loading={loading} kosong={!list.length} pesanKosong="Belum ada produk.">
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-left text-kecil">
                <thead>
                  <tr className="border-b border-garis text-tinta-2">
                    <th className="py-2.5 pl-5 pr-3 font-medium">SKU</th>
                    <th className="px-3 py-2.5 font-medium">Nama Produk</th>
                    <th className="px-3 py-2.5 text-right font-medium">Cycle Time (s)</th>
                    <th className="py-2.5 pl-3 pr-5 font-medium">Deskripsi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {list.map((p) => (
                    <tr key={p.id}>
                      <td className="whitespace-nowrap py-3 pl-5 pr-3 font-mono font-bold text-sinyal">{p.sku}</td>
                      <td className="px-3 py-3 font-semibold text-tinta">{p.name}</td>
                      <td className="px-3 py-3 text-right font-bold">{p.cycle_time} s</td>
                      <td className="py-3 pl-3 pr-5 text-tinta-2">{p.description || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </StatusData>
        </Kartu>

      {isAdmin && (
        <Modal buka={modalBuka} onTutup={() => setModalBuka(false)} judul="Tambah Produk" deskripsi="Tambahkan master produk beserta ideal cycle time.">
          <form onSubmit={kirim} className="space-y-3.5">
            <Bidang label="SKU / Kode Produk" id="prd-sku">
              <input required placeholder="Contoh: PRD-CHASSIS-02" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className={kolom} />
            </Bidang>
            <Bidang label="Nama Produk" id="prd-name">
              <input required placeholder="Contoh: Rear Axle Support" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={kolom} />
            </Bidang>
            <Bidang label="Ideal Cycle Time (detik/unit)" id="prd-ct">
              <input required type="number" step="0.1" placeholder="Contoh: 4.5" value={form.cycle_time} onChange={(e) => setForm({ ...form, cycle_time: e.target.value })} className={kolom} />
            </Bidang>
            <Bidang label="Deskripsi" id="prd-desc">
              <input placeholder="Keterangan komponen" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={kolom} />
            </Bidang>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setModalBuka(false)} className={`${tombolGaris} flex-1`}>
                Batal
              </button>
              <button type="submit" disabled={simpan} className={`${tombolUtama} flex-1`}>
                <Plus className="size-4" /> {simpan ? 'Menyimpan…' : 'Tambah Produk'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

// ==========================================
// 3. Tab Shift Kerja
// ==========================================
function TabShift({ peran }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', start_time: '07:00', end_time: '15:00', planned_duration_minutes: '480' });
  const [simpan, setSimpan] = useState(false);
  const [modalBuka, setModalBuka] = useState(false);

  const muat = () => {
    setLoading(true);
    getShifts()
      .then((data) => setList(data || []))
      .finally(() => setLoading(false));
  };

  useEffect(muat, []);

  const kirim = async (e) => {
    e.preventDefault();
    setSimpan(true);
    try {
      await postShift({ ...form, planned_duration_minutes: Number(form.planned_duration_minutes) });
      toast.success('Shift baru berhasil ditambahkan');
      setForm({ name: '', start_time: '07:00', end_time: '15:00', planned_duration_minutes: '480' });
      setModalBuka(false);
      muat();
    } catch (err) {
      toast.error('Gagal menambah shift', { description: err.message });
    } finally {
      setSimpan(false);
    }
  };

  const isAdmin = peran === 'ADMIN';

  return (
    <>
      {isAdmin && (
        <div className="mb-4 flex justify-end">
          <button type="button" onClick={() => setModalBuka(true)} className={tombolUtama}>
            <Plus className="size-4" /> Tambah Shift
          </button>
        </div>
      )}

      <Kartu index={0} judul="Daftar Jadwal Shift" keterangan={`${list.length} shift terkonfigurasi`}>
          <StatusData loading={loading} kosong={!list.length} pesanKosong="Belum ada shift.">
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-left text-kecil">
                <thead>
                  <tr className="border-b border-garis text-tinta-2">
                    <th className="py-2.5 pl-5 pr-3 font-medium">Shift</th>
                    <th className="px-3 py-2.5 font-medium">Jam Kerja</th>
                    <th className="py-2.5 pl-3 pr-5 text-right font-medium">Durasi Terencana</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {list.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 pl-5 pr-3 font-semibold text-tinta">{s.name}</td>
                      <td className="px-3 py-3 font-mono">{s.start_time} — {s.end_time}</td>
                      <td className="py-3 pl-3 pr-5 text-right font-bold">{s.planned_duration_minutes} menit</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </StatusData>
        </Kartu>

      {isAdmin && (
        <Modal buka={modalBuka} onTutup={() => setModalBuka(false)} judul="Tambah Shift Kerja" deskripsi="Atur jam mulai, jam selesai, dan durasi rencana shift.">
          <form onSubmit={kirim} className="space-y-3.5">
            <Bidang label="Nama Shift" id="sh-name">
              <input required placeholder="Contoh: Shift 4 (Lembur)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={kolom} />
            </Bidang>
            <div className="grid grid-cols-2 gap-2">
              <Bidang label="Jam Mulai" id="sh-start">
                <input required type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className={kolom} />
              </Bidang>
              <Bidang label="Jam Selesai" id="sh-end">
                <input required type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} className={kolom} />
              </Bidang>
            </div>
            <Bidang label="Durasi Rencana (Menit)" id="sh-dur">
              <input required type="number" value={form.planned_duration_minutes} onChange={(e) => setForm({ ...form, planned_duration_minutes: e.target.value })} className={kolom} />
            </Bidang>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setModalBuka(false)} className={`${tombolGaris} flex-1`}>
                Batal
              </button>
              <button type="submit" disabled={simpan} className={`${tombolUtama} flex-1`}>
                <Plus className="size-4" /> {simpan ? 'Menyimpan…' : 'Tambah Shift'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

// ==========================================
// 5. Tab Alasan Downtime
// ==========================================
function TabDowntimeReason({ peran }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ code: '', category: 'Breakdown', description: '' });
  const [simpan, setSimpan] = useState(false);
  const [modalBuka, setModalBuka] = useState(false);

  const muat = () => {
    setLoading(true);
    getDowntimeReasons()
      .then((data) => setList(data || []))
      .finally(() => setLoading(false));
  };

  useEffect(muat, []);

  const kirim = async (e) => {
    e.preventDefault();
    setSimpan(true);
    try {
      await postDowntimeReason(form);
      toast.success('Kategori downtime berhasil ditambahkan');
      setForm({ code: '', category: 'Breakdown', description: '' });
      setModalBuka(false);
      muat();
    } catch (err) {
      toast.error('Gagal menambah kategori downtime', { description: err.message });
    } finally {
      setSimpan(false);
    }
  };

  const isAdmin = peran === 'ADMIN';

  return (
    <>
      {isAdmin && (
        <div className="mb-4 flex justify-end">
          <button type="button" onClick={() => setModalBuka(true)} className={tombolUtama}>
            <Plus className="size-4" /> Tambah Alasan Downtime
          </button>
        </div>
      )}

      <Kartu index={0} judul="Daftar Alasan Downtime" keterangan={`${list.length} alasan terdaftar`}>
          <StatusData loading={loading} kosong={!list.length} pesanKosong="Belum ada data.">
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-left text-kecil">
                <thead>
                  <tr className="border-b border-garis text-tinta-2">
                    <th className="py-2.5 pl-5 pr-3 font-medium">Kode</th>
                    <th className="px-3 py-2.5 font-medium">Kategori</th>
                    <th className="py-2.5 pl-3 pr-5 font-medium">Deskripsi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {list.map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap py-3 pl-5 pr-3 font-mono font-bold text-sinyal">{r.code}</td>
                      <td className="px-3 py-3 font-semibold text-tinta">{r.category}</td>
                      <td className="py-3 pl-3 pr-5 text-tinta-2">{r.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </StatusData>
        </Kartu>

      {isAdmin && (
        <Modal buka={modalBuka} onTutup={() => setModalBuka(false)} judul="Tambah Alasan Downtime" deskripsi="Tambahkan kategori dan kode alasan downtime mesin.">
          <form onSubmit={kirim} className="space-y-3.5">
            <Bidang label="Kode Alasan" id="dt-code">
              <input required placeholder="Contoh: BRK-002" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className={kolom} />
            </Bidang>
            <Bidang label="Kategori" id="dt-cat">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={kolom}>
                <option value="Breakdown">Breakdown (Kerusakan Mesin)</option>
                <option value="Setup / Mold Change">Setup / Mold Change</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Material Shortage">Material Shortage</option>
                <option value="Operator Delay">Operator Delay</option>
                <option value="Quality Adjustment">Quality Adjustment</option>
              </select>
            </Bidang>
            <Bidang label="Deskripsi Detail" id="dt-desc">
              <input required placeholder="Contoh: Motor servo overload" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={kolom} />
            </Bidang>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setModalBuka(false)} className={`${tombolGaris} flex-1`}>
                Batal
              </button>
              <button type="submit" disabled={simpan} className={`${tombolUtama} flex-1`}>
                <Plus className="size-4" /> {simpan ? 'Menyimpan…' : 'Tambah Alasan'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

// ==========================================
// 6. Tab Pengguna (Admin Only)
// ==========================================
function TabUsers() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ username: '', email: '', password: '', full_name: '', role: 'OPERATOR' });
  const [simpan, setSimpan] = useState(false);
  const [modalBuka, setModalBuka] = useState(false);

  const muat = () => {
    setLoading(true);
    getUsers()
      .then((data) => setList(data || []))
      .finally(() => setLoading(false));
  };

  useEffect(muat, []);

  const kirim = async (e) => {
    e.preventDefault();
    setSimpan(true);
    try {
      await postUser(form);
      toast.success('Pengguna baru berhasil ditambahkan');
      setForm({ username: '', email: '', password: '', full_name: '', role: 'OPERATOR' });
      setModalBuka(false);
      muat();
    } catch (err) {
      toast.error('Gagal menambah user', { description: err.message });
    } finally {
      setSimpan(false);
    }
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button type="button" onClick={() => setModalBuka(true)} className={tombolUtama}>
          <Plus className="size-4" /> Tambah Pengguna
        </button>
      </div>

      <Kartu index={0} judul="Daftar Pengguna Sistem" keterangan={`${list.length} akun aktif`}>
          <StatusData loading={loading} kosong={!list.length} pesanKosong="Belum ada pengguna.">
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-left text-kecil">
                <thead>
                  <tr className="border-b border-garis text-tinta-2">
                    <th className="py-2.5 pl-5 pr-3 font-medium">Username</th>
                    <th className="px-3 py-2.5 font-medium">Nama Lengkap</th>
                    <th className="px-3 py-2.5 font-medium">Email</th>
                    <th className="py-2.5 pl-3 pr-5 text-center font-medium">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {list.map((u) => (
                    <tr key={u.id}>
                      <td className="whitespace-nowrap py-3 pl-5 pr-3 font-bold text-tinta">@{u.username}</td>
                      <td className="px-3 py-3 font-medium text-tinta">{u.full_name}</td>
                      <td className="px-3 py-3 text-tinta-2">{u.email}</td>
                      <td className="py-3 pl-3 pr-5 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-sinyal/10 px-2.5 py-0.5 text-[11px] font-bold text-sinyal">
                          <Shield className="size-3" />
                          {u.role}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </StatusData>
        </Kartu>

      <Modal buka={modalBuka} onTutup={() => setModalBuka(false)} judul="Tambah Pengguna Baru" deskripsi="Daftarkan akun pengguna beserta role hak aksesnya.">
        <form onSubmit={kirim} className="space-y-3.5">
          <Bidang label="Nama Pengguna (Username)" id="usr-name">
            <input required placeholder="Contoh: op_rini" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={kolom} />
          </Bidang>
          <Bidang label="Email" id="usr-email">
            <input required type="email" placeholder="Contoh: rini@pms.local" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={kolom} />
          </Bidang>
          <Bidang label="Nama Lengkap" id="usr-full">
            <input required placeholder="Contoh: Rini Handayani" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={kolom} />
          </Bidang>
          <Bidang label="Role / Hak Akses" id="usr-role">
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={kolom}>
              <option value="OPERATOR">OPERATOR (Input Produksi & Downtime)</option>
              <option value="SUPERVISOR">SUPERVISOR (Verifikasi & Target)</option>
              <option value="MANAGER">MANAGER (Monitoring & Laporan)</option>
              <option value="ADMIN">ADMIN (Hak Akses Penuh)</option>
            </select>
          </Bidang>
          <Bidang label="Kata Sandi Awal" id="usr-pass">
            <input required type="password" placeholder="Minimal 6 karakter" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={kolom} />
          </Bidang>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => setModalBuka(false)} className={`${tombolGaris} flex-1`}>
              Batal
            </button>
            <button type="submit" disabled={simpan} className={`${tombolUtama} flex-1`}>
              <Plus className="size-4" /> {simpan ? 'Menyimpan…' : 'Daftarkan Pengguna'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
