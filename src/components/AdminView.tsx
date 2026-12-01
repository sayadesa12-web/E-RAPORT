import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Download,
  FileSpreadsheet,
  Plus,
  PlusCircle,
  Save,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  ClassMaster,
  SchoolSettings,
  Student,
  SubjectMaster,
  TeacherAccount,
} from '../types/erapor';
import { compressImageFile } from '../utils/calculations';
import { PaginationBar } from './PaginationBar';

export type AdminSection =
  | 'admin-sec-identitas'
  | 'admin-sec-akun'
  | 'admin-sec-kelas'
  | 'admin-sec-siswa'
  | 'admin-sec-mapel';

interface AdminViewProps {
  activeSection: AdminSection;
  schoolSettings: SchoolSettings;
  teacherAccounts: TeacherAccount[];
  classesMaster: ClassMaster[];
  studentsBase: Student[];
  subjectsMaster: SubjectMaster[];
  onSaveSettings: (next: SchoolSettings) => void;
  onAddTeacher: (acc: Omit<TeacherAccount, 'id'>) => void;
  onUpdateTeacher: (acc: TeacherAccount) => void;
  onDeleteTeacher: (id: string) => void;
  onAddClass: (name: string, walas: string) => void;
  onAddStudent: (nisn: string, name: string, className: string) => void;
  onImportStudentsBulk: (
    rows: Array<{ nisn: string; name: string; className: string }>
  ) => void;
  onDeleteStudent: (id: string) => void;
  onAddSubject: (name: string, teacher: string, kkm: number) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export function AdminView({
  activeSection,
  schoolSettings,
  teacherAccounts,
  classesMaster,
  studentsBase,
  subjectsMaster,
  onSaveSettings,
  onAddTeacher,
  onUpdateTeacher,
  onDeleteTeacher,
  onAddClass,
  onAddStudent,
  onImportStudentsBulk,
  onDeleteStudent,
  onAddSubject,
  onToast,
}: AdminViewProps) {
  // 1. Settings local draft
  const [draftSettings, setDraftSettings] = useState<SchoolSettings>(schoolSettings);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const ttdInputRef = useRef<HTMLInputElement>(null);

  // 2. Teacher form & search
  const [teacherSearch, setTeacherSearch] = useState('');
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherUser, setNewTeacherUser] = useState('');
  const [newTeacherPass, setNewTeacherPass] = useState('');
  const [newTeacherMapels, setNewTeacherMapels] = useState<string[]>([]);
  const [newTeacherClasses, setNewTeacherClasses] = useState<string[]>([]);

  // 3. Class form
  const [newClassName, setNewClassName] = useState('');
  const [newClassWalas, setNewClassWalas] = useState('');

  // 4. Student form, filter, search, pagination
  const [studentClassFilter, setStudentClassFilter] = useState('ALL');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentPage, setStudentPage] = useState(1);
  const [studentPageSize, setStudentPageSize] = useState(25);
  const [newNisn, setNewNisn] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentClass, setNewStudentClass] = useState(classesMaster[0]?.name || 'X-1');
  const excelInputRef = useRef<HTMLInputElement>(null);

  // 5. Subject form
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjTeacher, setNewSubjTeacher] = useState('');
  const [newSubjKkm, setNewSubjKkm] = useState(75);

  // O(N) student count map per class
  const studentCountByClass = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of studentsBase) {
      counts.set(s.className, (counts.get(s.className) ?? 0) + 1);
    }
    return counts;
  }, [studentsBase]);

  // Filtered teachers
  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return teacherAccounts;
    return teacherAccounts.filter(
      (t) =>
        t.name.toLowerCase().includes(q) || t.username.toLowerCase().includes(q)
    );
  }, [teacherAccounts, teacherSearch]);

  // Filtered & paginated students
  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return studentsBase.filter((s) => {
      if (studentClassFilter !== 'ALL' && s.className !== studentClassFilter) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.nisn.toLowerCase().includes(q);
    });
  }, [studentsBase, studentClassFilter, studentSearch]);

  const totalStudentPages = Math.max(1, Math.ceil(filteredStudents.length / studentPageSize));
  const safeStudentPage = Math.min(studentPage, totalStudentPages);
  const pagedStudents = useMemo(
    () =>
      filteredStudents.slice(
        (safeStudentPage - 1) * studentPageSize,
        safeStudentPage * studentPageSize
      ),
    [filteredStudents, safeStudentPage, studentPageSize]
  );

  // Handlers
  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'ttdPrincipalUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, field === 'logoUrl' ? 300 : 400);
      setDraftSettings((prev) => ({ ...prev, [field]: compressed }));
      onToast('Gambar dikompresi dan siap. Klik Simpan Pengaturan Rapor.', 'info');
    } catch {
      onToast('Format gambar tidak valid.', 'warning');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddTeacherSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newTeacherName.trim() || !newTeacherUser.trim() || !newTeacherPass.trim()) return;
    onAddTeacher({
      name: newTeacherName.trim(),
      username: newTeacherUser.trim(),
      password: newTeacherPass.trim(),
      allowedMapels:
        newTeacherMapels.length > 0
          ? newTeacherMapels
          : [subjectsMaster[0]?.key || 'pjok'],
      allowedClasses:
        newTeacherClasses.length > 0
          ? newTeacherClasses
          : [classesMaster[0]?.name || 'X-1'],
    });
    setNewTeacherName('');
    setNewTeacherUser('');
    setNewTeacherPass('');
    setNewTeacherMapels([]);
    setNewTeacherClasses([]);
  };

  const handleAddClassSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim() || !newClassWalas.trim()) return;
    onAddClass(newClassName.trim(), newClassWalas.trim());
    setNewClassName('');
    setNewClassWalas('');
  };

  const handleAddStudentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newNisn.trim() || !newStudentName.trim()) return;
    onAddStudent(newNisn.trim(), newStudentName.trim(), newStudentClass || classesMaster[0]?.name || 'X-1');
    setNewNisn('');
    setNewStudentName('');
  };

  const handleDownloadStudentTemplate = async () => {
    try {
      const XLSX = await import('xlsx');
      const sampleRows = [
        { NISN: '0084129021', Nama_Lengkap: 'Ahmad Fauzan', Kelas: classesMaster[0]?.name || 'X-1' },
        { NISN: '0084129022', Nama_Lengkap: 'Nabila Putri Zahra', Kelas: classesMaster[0]?.name || 'X-1' },
        { NISN: '0084129023', Nama_Lengkap: 'Rafi Akbar Pratama', Kelas: classesMaster[1]?.name || 'X-2' },
      ];
      const ws = XLSX.utils.json_to_sheet(sampleRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Data_Siswa');
      XLSX.writeFile(wb, 'Template_Import_Siswa_ERapor.xlsx');
      onToast('Template Excel siswa berhasil diunduh.', 'success');
    } catch {
      onToast('Gagal membuat template Excel.', 'warning');
    }
  };

  const handleUploadStudentExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const XLSX = await import('xlsx');
      const buf = await file.arrayBuffer();
      const workbook = XLSX.read(new Uint8Array(buf), { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });

      const parsed: Array<{ nisn: string; name: string; className: string }> = [];
      for (const row of rows) {
        const nisn = String(row.NISN ?? row.nisn ?? row.Nisn ?? '').trim();
        const name = String(
          row.Nama_Lengkap ?? row['Nama Lengkap'] ?? row.Nama ?? row.nama_lengkap ?? ''
        ).trim();
        const className = String(row.Kelas ?? row.kelas ?? row.Rombel ?? '').trim();
        if (!name) continue;
        parsed.push({
          nisn: nisn || '-',
          name,
          className: className || classesMaster[0]?.name || 'X-1',
        });
      }

      if (parsed.length === 0) {
        onToast('Tidak ditemukan baris siswa yang valid di file Excel.', 'warning');
      } else {
        onImportStudentsBulk(parsed);
        setStudentPage(1);
      }
    } catch (err) {
      onToast('Gagal membaca file Excel: ' + (err instanceof Error ? err.message : ''), 'warning');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddSubjectSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newSubjName.trim() || !newSubjTeacher.trim()) return;
    onAddSubject(newSubjName.trim(), newSubjTeacher.trim(), newSubjKkm);
    setNewSubjName('');
    setNewSubjTeacher('');
    setNewSubjKkm(75);
  };

  return (
    <section className="space-y-5">
      {/* Header Ringkas Admin */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-indigo-600">Administrator &amp; Operator</p>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
            Pusat Data Induk, Akun Guru &amp; Pengaturan Rapor
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
          <span>
            <strong className="text-slate-900">{classesMaster.length}</strong> Kelas
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-slate-900">{studentsBase.length.toLocaleString('id-ID')}</strong> Siswa
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-slate-900">{teacherAccounts.length}</strong> Akun Guru
          </span>
        </div>
      </div>

      {/* 1A. IDENTITAS, LOGO, TTD & TANGGAL RAPOR */}
      {activeSection === 'admin-sec-identitas' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Identitas Sekolah, Logo, Tanda Tangan &amp; Tanggal Rapor
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Gambar otomatis dikompresi agar tetap cepat saat memuat dan mencetak rapor
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSaveSettings(draftSettings)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Pengaturan Rapor</span>
            </button>
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Identitas & Logo */}
            <div className="space-y-3.5">
              <p className="text-xs font-bold text-slate-900">01. Identitas &amp; Logo Sekolah</p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nama Sekolah</label>
                <input
                  type="text"
                  value={draftSettings.schoolName}
                  onChange={(e) =>
                    setDraftSettings((p) => ({ ...p, schoolName: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Alamat Sekolah</label>
                <input
                  type="text"
                  value={draftSettings.schoolAddress}
                  onChange={(e) =>
                    setDraftSettings((p) => ({ ...p, schoolAddress: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Logo Sekolah (Upload atau URL)
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0 border border-slate-200">
                    {draftSettings.logoUrl ? (
                      <img
                        src={draftSettings.logoUrl}
                        alt="Logo sekolah"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain bg-white p-1"
                      />
                    ) : (
                      'SMK'
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'logoUrl')}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800"
                      >
                        Pilih File
                      </button>
                      {draftSettings.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setDraftSettings((p) => ({ ...p, logoUrl: '' }))}
                          className="text-[11px] text-rose-600 hover:underline"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={draftSettings.logoUrl}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, logoUrl: e.target.value }))
                      }
                      placeholder="Atau tempel URL logo..."
                      className="w-full px-2.5 py-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Kepala Sekolah & TTD */}
            <div className="space-y-3.5 lg:border-l lg:border-slate-100 lg:pl-6">
              <p className="text-xs font-bold text-slate-900">02. Kepala Sekolah &amp; Tanda Tangan</p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Kepala Sekolah
                </label>
                <input
                  type="text"
                  value={draftSettings.principalName}
                  onChange={(e) =>
                    setDraftSettings((p) => ({ ...p, principalName: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  NIP / NIY Kepala Sekolah
                </label>
                <input
                  type="text"
                  value={draftSettings.principalNip}
                  onChange={(e) =>
                    setDraftSettings((p) => ({ ...p, principalNip: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Scan Tanda Tangan &amp; Stempel
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-20 h-12 rounded-xl bg-slate-50 text-slate-400 flex items-center justify-center text-[11px] overflow-hidden shrink-0 border border-dashed border-slate-300">
                    {draftSettings.ttdPrincipalUrl ? (
                      <img
                        src={draftSettings.ttdPrincipalUrl}
                        alt="Tanda tangan"
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      'Kosong'
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <input
                      ref={ttdInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'ttdPrincipalUrl')}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => ttdInputRef.current?.click()}
                      className="block px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800"
                    >
                      Upload Scan TTD
                    </button>
                    {draftSettings.ttdPrincipalUrl && (
                      <button
                        type="button"
                        onClick={() => setDraftSettings((p) => ({ ...p, ttdPrincipalUrl: '' }))}
                        className="text-[11px] text-rose-600 hover:underline font-medium"
                      >
                        Hapus gambar TTD
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Tanggal Rapor */}
            <div className="space-y-3.5 lg:border-l lg:border-slate-100 lg:pl-6">
              <p className="text-xs font-bold text-slate-900">03. Tempat &amp; Tanggal Cetak Rapor</p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Rapor PTS</label>
                <input
                  type="text"
                  value={draftSettings.datePTS}
                  onChange={(e) => setDraftSettings((p) => ({ ...p, datePTS: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Rapor PAS</label>
                <input
                  type="text"
                  value={draftSettings.datePAS}
                  onChange={(e) => setDraftSettings((p) => ({ ...p, datePAS: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal Rapor PAT (Semester Genap)
                </label>
                <input
                  type="text"
                  value={draftSettings.datePAT}
                  onChange={(e) => setDraftSettings((p) => ({ ...p, datePAT: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1B. AKUN & HAK AKSES GURU */}
      {activeSection === 'admin-sec-akun' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Manajemen Akun Guru &amp; Hak Akses Mapel / Kelas
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Setiap guru hanya dapat mengakses mapel dan kelas yang dicentang pada akunnya
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                placeholder="Cari nama atau username guru..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <form
            onSubmit={handleAddTeacherSubmit}
            className="p-5 bg-slate-50/70 border-b border-slate-200 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap &amp; Gelar Guru
                </label>
                <input
                  type="text"
                  required
                  value={newTeacherName}
                  onChange={(e) => setNewTeacherName(e.target.value)}
                  placeholder="Contoh: Angga Martiawan, S.Kom."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Username Login
                </label>
                <input
                  type="text"
                  required
                  value={newTeacherUser}
                  onChange={(e) => setNewTeacherUser(e.target.value)}
                  placeholder="Contoh: angga.guru"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password Login
                </label>
                <input
                  type="text"
                  required
                  value={newTeacherPass}
                  onChange={(e) => setNewTeacherPass(e.target.value)}
                  placeholder="Minimal 4 karakter"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Mata Pelajaran yang Diampu:
                </p>
                <div className="flex flex-wrap gap-2">
                  {subjectsMaster.map((m) => {
                    const checked = newTeacherMapels.includes(m.key);
                    return (
                      <label
                        key={m.key}
                        className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 cursor-pointer hover:border-indigo-300"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewTeacherMapels((prev) =>
                              checked ? prev.filter((k) => k !== m.key) : [...prev, m.key]
                            )
                          }
                          className="accent-indigo-600"
                        />
                        <span>{m.shortName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Kelas yang Diampu:</p>
                <div className="flex flex-wrap gap-2">
                  {classesMaster.map((c) => {
                    const checked = newTeacherClasses.includes(c.name);
                    return (
                      <label
                        key={c.id}
                        className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 cursor-pointer hover:border-indigo-300"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewTeacherClasses((prev) =>
                              checked ? prev.filter((k) => k !== c.name) : [...prev, c.name]
                            )
                          }
                          className="accent-indigo-600"
                        />
                        <span>{c.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Tambah Akun Guru</span>
            </button>
          </form>

          <div className="divide-y divide-slate-200">
            {filteredTeachers.map((teacher) => (
              <TeacherAccountEditor
                key={teacher.id}
                teacher={teacher}
                subjectsMaster={subjectsMaster}
                classesMaster={classesMaster}
                canDelete={teacherAccounts.length > 1}
                onSave={onUpdateTeacher}
                onDelete={onDeleteTeacher}
              />
            ))}
          </div>
        </div>
      )}

      {/* 1C. DATA KELAS & WALI KELAS */}
      {activeSection === 'admin-sec-kelas' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Data Induk Kelas &amp; Wali Kelas
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Nama kelas di sini menjadi acuan pencocokan saat unggah Excel siswa
              </p>
            </div>
            <form onSubmit={handleAddClassSubmit} className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                required
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="Nama Kelas (mis. XI TKJ 1)"
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                required
                value={newClassWalas}
                onChange={(e) => setNewClassWalas(e.target.value)}
                placeholder="Nama Wali Kelas"
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kelas</span>
              </button>
            </form>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {classesMaster.map((cls) => {
              const count = studentCountByClass.get(cls.name) ?? 0;
              return (
                <div
                  key={cls.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">Kelas {cls.name}</p>
                    <p className="text-xs text-slate-600 mt-0.5 truncate">
                      Wali Kelas: <strong className="text-slate-800">{cls.walas}</strong>
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-indigo-700 whitespace-nowrap">
                    {count.toLocaleString('id-ID')} siswa
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 1D. DATA SISWA & UPLOAD EXCEL MASSAL */}
      {activeSection === 'admin-sec-siswa' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Data Induk Siswa &amp; Upload Excel Massal
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Mendukung ribuan siswa dengan paginasi cepat dan impor langsung dari file .xlsx / .csv
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleUploadStudentExcel}
                className="hidden"
              />
              <button
                type="button"
                onClick={handleDownloadStudentTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 transition whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
                <span>Template Excel</span>
              </button>
              <button
                type="button"
                onClick={() => excelInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Upload Excel (.xlsx / .csv)</span>
              </button>
            </div>
          </div>

          {/* Tambah Satuan */}
          <form
            onSubmit={handleAddStudentSubmit}
            className="p-4 bg-slate-50/70 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
          >
            <div className="sm:col-span-3">
              <input
                type="text"
                required
                value={newNisn}
                onChange={(e) => setNewNisn(e.target.value)}
                placeholder="NISN (mis. 0084129017)"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
              />
            </div>
            <div className="sm:col-span-4">
              <input
                type="text"
                required
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                placeholder="Nama Lengkap Siswa"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>
            <div className="sm:col-span-2">
              <select
                value={newStudentClass}
                onChange={(e) => setNewStudentClass(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
              >
                {classesMaster.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Tambah 1 Siswa</span>
              </button>
            </div>
          </form>

          <PaginationBar
            totalItems={filteredStudents.length}
            page={safeStudentPage}
            pageSize={studentPageSize}
            onPageChange={setStudentPage}
            onPageSizeChange={(size) => {
              setStudentPageSize(size);
              setStudentPage(1);
            }}
            searchQuery={studentSearch}
            onSearchChange={(q) => {
              setStudentSearch(q);
              setStudentPage(1);
            }}
            extraRight={
              <select
                aria-label="Filter kelas siswa"
                value={studentClassFilter}
                onChange={(e) => {
                  setStudentClassFilter(e.target.value);
                  setStudentPage(1);
                }}
                className="text-xs font-semibold bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
              >
                <option value="ALL">Semua Kelas ({studentsBase.length})</option>
                {classesMaster.map((c) => (
                  <option key={c.id} value={c.name}>
                    Kelas {c.name} ({studentCountByClass.get(c.name) ?? 0})
                  </option>
                ))}
              </select>
            }
          />

          {pagedStudents.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700">Belum ada data siswa ditemukan</p>
              <p className="text-xs text-slate-500">
                Ubah kata kunci pencarian, pilih kelas lain, atau unggah data siswa via Excel.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <tr>
                    <th className="py-3 px-4 w-12 text-center">No</th>
                    <th className="py-3 px-4 w-36">NISN</th>
                    <th className="py-3 px-4">Nama Lengkap</th>
                    <th className="py-3 px-4 w-28 text-center">Kelas</th>
                    <th className="py-3 px-4 w-16 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedStudents.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-4 text-center text-slate-400 font-mono tabular-nums text-xs">
                        {(safeStudentPage - 1) * studentPageSize + idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-600">
                        {s.nisn}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{s.name}</td>
                      <td className="py-2.5 px-4 text-center text-xs font-semibold text-slate-700">
                        {s.className}
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => onDeleteStudent(s.id)}
                          aria-label={`Hapus ${s.name}`}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 1E. DAFTAR MATA PELAJARAN */}
      {activeSection === 'admin-sec-mapel' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Daftar Mata Pelajaran Sekolah
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Mata pelajaran baru otomatis tersedia sebagai pilihan hak akses akun guru
            </p>
          </div>
          <form
            onSubmit={handleAddSubjectSubmit}
            className="p-4 bg-slate-50/70 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
          >
            <div className="sm:col-span-4">
              <input
                type="text"
                required
                value={newSubjName}
                onChange={(e) => setNewSubjName(e.target.value)}
                placeholder="Nama Mata Pelajaran (mis. Etika Profesi)"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>
            <div className="sm:col-span-4">
              <input
                type="text"
                required
                value={newSubjTeacher}
                onChange={(e) => setNewSubjTeacher(e.target.value)}
                placeholder="Nama Guru Pengampu"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>
            <div className="sm:col-span-1">
              <input
                type="number"
                min={50}
                max={95}
                value={newSubjKkm}
                onChange={(e) => setNewSubjKkm(Number(e.target.value) || 75)}
                title="KKM"
                className="w-full px-2 py-2 text-xs text-center font-mono tabular-nums bg-white border border-slate-200 rounded-xl"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Tambah Mapel</span>
              </button>
            </div>
          </form>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {subjectsMaster.map((m) => (
              <div
                key={m.key}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-1"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono font-bold text-indigo-700">{m.shortName}</span>
                  <span className="tabular-nums">KKM {m.kkm}</span>
                </div>
                <p className="text-sm font-bold text-slate-900">{m.name}</p>
                <p className="text-xs text-slate-500">Pengampu: {m.teacher}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

interface TeacherAccountEditorProps {
  teacher: TeacherAccount;
  subjectsMaster: SubjectMaster[];
  classesMaster: ClassMaster[];
  canDelete: boolean;
  onSave: (updated: TeacherAccount) => void;
  onDelete: (id: string) => void;
}

function TeacherAccountEditor({
  teacher,
  subjectsMaster,
  classesMaster,
  canDelete,
  onSave,
  onDelete,
}: TeacherAccountEditorProps) {
  const [username, setUsername] = useState(teacher.username);
  const [password, setPassword] = useState(teacher.password);
  const [allowedMapels, setAllowedMapels] = useState<string[]>(teacher.allowedMapels);
  const [allowedClasses, setAllowedClasses] = useState<string[]>(teacher.allowedClasses);

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-slate-900">{teacher.name}</p>
          <p className="text-xs text-slate-500">
            Hanya mengakses mapel dan kelas yang dicentang
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onSave({
                ...teacher,
                username: username.trim(),
                password: password.trim(),
                allowedMapels,
                allowedClasses,
              })
            }
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition"
          >
            Simpan Akun
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={() => onDelete(teacher.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
            >
              Hapus
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Username Guru
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Password Guru
          </label>
          <input
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
          <p className="text-[11px] font-semibold text-slate-700 mb-2">
            Hak Akses Mata Pelajaran:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {subjectsMaster.map((m) => {
              const checked = allowedMapels.includes(m.key);
              return (
                <label
                  key={m.key}
                  className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded bg-white border border-slate-200 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setAllowedMapels((prev) =>
                        checked ? prev.filter((k) => k !== m.key) : [...prev, m.key]
                      )
                    }
                    className="accent-indigo-600"
                  />
                  <span>{m.shortName}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
          <p className="text-[11px] font-semibold text-slate-700 mb-2">Hak Akses Kelas:</p>
          <div className="flex flex-wrap gap-1.5">
            {classesMaster.map((c) => {
              const checked = allowedClasses.includes(c.name);
              return (
                <label
                  key={c.id}
                  className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded bg-white border border-slate-200 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setAllowedClasses((prev) =>
                        checked ? prev.filter((k) => k !== c.name) : [...prev, c.name]
                      )
                    }
                    className="accent-indigo-600"
                  />
                  <span>{c.name}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
