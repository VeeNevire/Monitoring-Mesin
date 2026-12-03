// Perhitungan dan formatting OEE
export function hitungOEE({ waktuTerjadwalMenit, downtimeMenit, kapasitasPerJam, outputAktual, reject }) {
  const waktuJalan = Math.max(0, waktuTerjadwalMenit - downtimeMenit);
  const availability = waktuTerjadwalMenit > 0 ? waktuJalan / waktuTerjadwalMenit : 0;

  const outputIdeal = (waktuJalan / 60) * kapasitasPerJam;
  const performance = outputIdeal > 0 ? Math.min(1, outputAktual / outputIdeal) : 0;

  const bagus = outputAktual - reject;
  const quality = outputAktual > 0 ? bagus / outputAktual : 0;

  return { availability, performance, quality, oee: availability * performance * quality };
}

// Klasifikasi tampilan OEE standar industri
export function klasifikasiOEE(nilai) {
  const val = nilai > 1 ? nilai / 100 : (nilai ?? 0);
  if (val >= 0.85) return { tingkat: 'hijau', label: 'World Class (≥85%)' };
  if (val >= 0.70) return { tingkat: 'hijau', label: 'Baik / Good (≥70%)' };
  if (val >= 0.50) return { tingkat: 'kuning', label: 'Cukup / Acceptable (≥50%)' };
  return { tingkat: 'merah', label: 'Rendah / Poor (<50%)' };
}

const fmtPersen = new Intl.NumberFormat('id-ID', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const persen = (n) => {
  if (n == null || isNaN(n)) return '0,0%';
  const val = n > 1 ? n / 100 : n;
  return fmtPersen.format(val);
};

const fmtAngka = new Intl.NumberFormat('id-ID');
export const angka = (n) => fmtAngka.format(Math.round(n ?? 0));
