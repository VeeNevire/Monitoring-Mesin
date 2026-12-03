// Sesi pengguna dan token JWT
const KUNCI_TOKEN = 'mp_token';
const KUNCI_USER = 'mp_user';
const KUNCI_PERAN = 'mp_peran';

export function simpanSesi(token, user) {
  try {
    if (token) localStorage.setItem(KUNCI_TOKEN, token);
    if (user) {
      localStorage.setItem(KUNCI_USER, JSON.stringify(user));
      const role = user.role || 'OPERATOR';
      localStorage.setItem(KUNCI_PERAN, role);
    }
  } catch {
    /* storage tidak tersedia */
  }
}

export function ambilToken() {
  try {
    return localStorage.getItem(KUNCI_TOKEN) || null;
  } catch {
    return null;
  }
}

export function ambilPengguna() {
  try {
    const raw = localStorage.getItem(KUNCI_USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function simpanPeran(peran) {
  try {
    localStorage.setItem(KUNCI_PERAN, peran);
  } catch {
    /* storage tidak tersedia */
  }
}

export function ambilPeran() {
  try {
    return localStorage.getItem(KUNCI_PERAN) ?? 'OPERATOR';
  } catch {
    return 'OPERATOR';
  }
}

export function hapusSesi() {
  try {
    localStorage.removeItem(KUNCI_TOKEN);
    localStorage.removeItem(KUNCI_USER);
    localStorage.removeItem(KUNCI_PERAN);
  } catch {
    /* storage tidak tersedia */
  }
}

export function hapusPeran() {
  hapusSesi();
}
