import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, Eye, EyeOff, LogIn, ShieldCheck, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import Logo from '../components/landing/Logo';
import MesinPressSVG from '../components/landing/MesinPressSVG';
import { simpanSesi } from '../utils/sesi';
import { login } from '../services/api';

const AKUN_DEFAULT = [
  { role: 'OPERATOR', username: 'operator', pass: 'password123', label: 'Operator' },
  { role: 'SUPERVISOR', username: 'supervisor', pass: 'password123', label: 'Supervisor' },
  { role: 'MANAGER', username: 'manager', pass: 'password123', label: 'Manajer' },
  { role: 'ADMIN', username: 'admin', pass: 'password123', label: 'Admin' },
];

const kolom =
  'mt-1.5 w-full rounded-xl border border-garis bg-putih px-3.5 py-3 text-tinta placeholder:text-baja focus:border-sinyal focus:outline-none focus:ring-4 focus:ring-sinyal/15';

export default function Login() {
  const navigate = useNavigate();
  const kurangiGerak = useReducedMotion();
  const [username, setUsername] = useState('operator');
  const [password, setPassword] = useState('password123');
  const [lihatSandi, setLihatSandi] = useState(false);
  const [loading, setLoading] = useState(false);

  const pilihAkun = (akun) => {
    setUsername(akun.username);
    setPassword(akun.pass);
  };

  const masuk = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error('Gagal masuk', { description: 'Username dan kata sandi wajib diisi.' });
      return;
    }

    setLoading(true);
    try {
      const res = await login({ username: username.trim(), password });
      // res returns { token, user: { id, username, email, full_name, role } }
      simpanSesi(res.token, res.user);
      toast.success(`Selamat datang, ${res.user.full_name}`, {
        description: `Masuk sebagai ${res.user.role}. Sesi berhasil dibuat.`,
      });
      navigate('/dashboard');
    } catch (err) {
      toast.error('Autentikasi gagal', { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-svh bg-putih text-tinta lg:grid-cols-2">
      {/* Panel mesin */}
      <div className="relative hidden p-4 lg:block">
        <div className="panel-garis relative flex h-full flex-col justify-between overflow-hidden rounded-[2rem_6rem_2rem_2rem] p-10 text-putih">
          <Link to="/" className="flex items-center gap-2.5 self-start">
            <Logo className="h-7 w-4 text-putih" />
            <span className="font-extrabold font-stretch-expanded">Monitoring Produksi</span>
          </Link>
          <div className="mx-auto w-full max-w-[34rem]">
            <MesinPressSVG kode="PRS-01" jalan aktif={null} lampu="hijau" motorPanas={false} counter="393" kurangiGerak={kurangiGerak} pindaiSelesai={false} onPindaiSelesai={() => {}} />
          </div>
          <p className="max-w-[30ch] text-h3 font-bold leading-snug">Setiap shift dimulai dari kondisi mesin yang jelas.</p>
        </div>
      </div>

      {/* Form */}
      <main className="flex flex-col px-4 py-6 sm:px-10">
        <Link to="/" className="inline-flex items-center gap-2 self-start rounded-full px-3 py-1.5 text-kecil font-medium text-tinta-2 ring-1 ring-garis hover:text-tinta">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Halaman awal
        </Link>

        <motion.div
          initial={kurangiGerak ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto my-auto w-full max-w-[28rem] py-10"
        >
          <Link to="/" className="flex items-center gap-2.5 lg:hidden">
            <Logo />
            <span className="font-extrabold font-stretch-expanded">Monitoring Produksi</span>
          </Link>
          <h1 className="mt-8 text-h2 font-extrabold font-stretch-semi-expanded lg:mt-0">Masuk Sistem</h1>
          <p className="mt-2 text-tinta-2">Masuk dengan kredensial sistem backend-joki-machine.</p>

          {/* Quick select demo accounts */}
          <div className="mt-6 rounded-2xl border border-garis bg-permukaan/50 p-3">
            <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-tinta-2">
              <Sparkles className="size-3.5 text-sinyal" />
              Pilih Akun Demo Seeder:
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {AKUN_DEFAULT.map((a) => (
                <button
                  key={a.role}
                  type="button"
                  onClick={() => pilihAkun(a)}
                  className={`rounded-lg px-2.5 py-1.5 text-center text-[12px] font-semibold transition-all ${
                    username === a.username ? 'bg-sinyal text-putih shadow-sm' : 'bg-putih text-tinta-2 ring-1 ring-garis hover:text-tinta'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={masuk} className="mt-6 space-y-4">
            <label className="block text-kecil font-medium">
              Nama pengguna atau Email
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="operator / admin"
                required
                className={kolom}
              />
            </label>

            <label className="block text-kecil font-medium">
              Kata sandi
              <span className="relative block">
                <input
                  type={lihatSandi ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className={`${kolom} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setLihatSandi((v) => !v)}
                  aria-label={lihatSandi ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-2 top-1/2 mt-[3px] flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-tinta-2 hover:bg-abu hover:text-tinta"
                >
                  {lihatSandi ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                </button>
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-sinyal py-3 font-semibold text-putih shadow-[0_8px_20px_rgb(31_91_216/0.25)] hover:bg-sinyal-tua disabled:opacity-60"
            >
              <LogIn className="size-4" aria-hidden="true" />
              {loading ? 'Memverifikasi…' : 'Masuk ke Dashboard'}
            </button>
          </form>

          <div className="mt-6 flex items-center gap-2 rounded-2xl bg-abu px-4 py-3 text-kecil text-tinta-2">
            <ShieldCheck className="size-4 shrink-0 text-andon-hijau" />
            <span>Terhubung langsung ke REST API <code>http://localhost:5000/api</code> dengan autentikasi JWT.</span>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
