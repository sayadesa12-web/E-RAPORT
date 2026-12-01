import { useState, type FormEvent } from 'react';
import {
  ClipboardEdit,
  GraduationCap,
  LayoutDashboard,
  Lock,
  LogIn,
  Settings2,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { Role, SchoolSettings, TeacherAccount } from '../types/erapor';
import { ADMIN_CREDENTIALS, WALAS_CREDENTIALS } from '../utils/calculations';

interface LoginScreenProps {
  schoolSettings: SchoolSettings;
  teacherAccounts: TeacherAccount[];
  onLogin: (username: string, password: string) => void;
}

export function LoginScreen({ schoolSettings, teacherAccounts, onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState(ADMIN_CREDENTIALS.username);
  const [password, setPassword] = useState(ADMIN_CREDENTIALS.password);

  const fillDemo = (role: Role) => {
    if (role === 'admin') {
      setUsername(ADMIN_CREDENTIALS.username);
      setPassword(ADMIN_CREDENTIALS.password);
    } else if (role === 'walas') {
      setUsername(WALAS_CREDENTIALS.username);
      setPassword(WALAS_CREDENTIALS.password);
    } else {
      const firstTeacher = teacherAccounts[0];
      setUsername(firstTeacher ? firstTeacher.username : 'guru.pjok');
      setPassword(firstTeacher ? firstTeacher.password : '123456');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onLogin(username.trim(), password.trim());
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Panel Kiri: Informasi Sistem & Identitas Sekolah */}
      <div className="lg:w-5/12 bg-slate-900 text-white p-6 sm:p-10 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        {/* Detail latar belakang halus */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-slate-400/10 blur-3xl"
        />

        <div className="space-y-6 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0 overflow-hidden">
              {schoolSettings.logoUrl ? (
                <img
                  src={schoolSettings.logoUrl}
                  alt={schoolSettings.schoolName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain bg-white p-1"
                />
              ) : (
                <GraduationCap className="w-6 h-6 text-white" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">
                {schoolSettings.schoolName}
              </p>
              <p className="text-xs text-slate-400">
                Kurikulum Merdeka · Panduan SMK 2025.1
              </p>
            </div>
          </div>

          <div className="pt-4 lg:pt-8 space-y-3">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-balance">
              E-RAPORT SMK EKUINTEK SUKATANI
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              Selamat bertugas Bapak/Ibu Guru, Wali Kelas, dan Staf SMK Ekuintek Sukatani.
              Laporan hasil belajar ini merupakan cerminan dedikasi kita bersama dalam mendampingi
              capaian kompetensi, keterampilan kejuruan, dan budi pekerti peserta didik.
            </p>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800 grid grid-cols-3 gap-4 text-xs relative z-10">
          <div>
            <p className="font-semibold text-white">Isolasi Akun</p>
            <p className="text-slate-400 mt-0.5">Sesuai mapel &amp; kelas</p>
          </div>
          <div>
            <p className="font-semibold text-white">Ribuan Siswa</p>
            <p className="text-slate-400 mt-0.5">Paginasi &amp; cari instan</p>
          </div>
          <div>
            <p className="font-semibold text-white">Lokal &amp; Cloud</p>
            <p className="text-slate-400 mt-0.5">IndexedDB + Supabase</p>
          </div>
        </div>
      </div>

      {/* Panel Kanan: Form Masuk */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Masuk ke E-Rapor</h2>
            <p className="text-xs text-slate-500 mt-1">
              Tahun Pelajaran 2026/2027 · Pilih akun demo atau masukkan kredensial Anda
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>Isi Cepat Akun Demo</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="flex flex-col items-start p-2.5 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 transition text-left"
              >
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 whitespace-nowrap">
                  <Settings2 className="w-3.5 h-3.5 text-indigo-600" /> Admin
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">Master &amp; Akun</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('guru')}
                className="flex flex-col items-start p-2.5 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 transition text-left"
              >
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 whitespace-nowrap">
                  <ClipboardEdit className="w-3.5 h-3.5 text-indigo-600" /> Guru Mapel
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5 truncate max-w-full">
                  {teacherAccounts[0]?.username || 'guru.pjok'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('walas')}
                className="flex flex-col items-start p-2.5 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 transition text-left"
              >
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 whitespace-nowrap">
                  <LayoutDashboard className="w-3.5 h-3.5 text-indigo-600" /> Wali Kelas
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">Kelas X-1</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username Akun
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  placeholder="Masukkan username akun"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition active:scale-[0.99] flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk ke Sistem E-Rapor</span>
            </button>
          </form>

          <p className="text-[11px] text-center text-slate-500 leading-relaxed">
            Username dan kata sandi guru dikelola di menu{' '}
            <strong className="text-slate-700">Admin → Akun &amp; Hak Akses Guru</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
