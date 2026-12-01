import { memo, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import type { Student, StudentPeriodRecord } from '../types/erapor';
import { PaginationBar } from './PaginationBar';

interface NonIntraRowProps {
  student: Student;
  index: number;
  record: StudentPeriodRecord;
  onUpdateField: (
    studentId: string,
    group: 'kokurikuler' | 'ekskul' | 'pkl',
    field: string,
    value: string | number | null
  ) => void;
}

const NonIntraRow = memo(function NonIntraRow({
  student,
  index,
  record,
  onUpdateField,
}: NonIntraRowProps) {
  return (
    <tr className="hover:bg-slate-50/80 align-top transition-colors">
      <td className="py-3 px-3 text-center text-slate-400 font-mono tabular-nums text-xs">
        {index}
      </td>
      <td className="py-3 px-3 sticky left-0 bg-white z-10 border-r border-slate-100">
        <p className="font-semibold text-slate-900 text-xs sm:text-sm whitespace-nowrap">{student.name}</p>
        <p className="text-[11px] text-slate-400 font-mono tabular-nums">{student.nisn}</p>
      </td>
      <td className="py-3 px-3 space-y-1.5 bg-slate-50/40 min-w-[240px]">
        <input
          type="text"
          defaultValue={record.kokurikuler.tema}
          onBlur={(e) => onUpdateField(student.id, 'kokurikuler', 'tema', e.target.value)}
          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
          placeholder="Tema Kokurikuler..."
        />
        <div className="flex gap-1.5">
          <select
            value={record.kokurikuler.predikat}
            onChange={(e) => onUpdateField(student.id, 'kokurikuler', 'predikat', e.target.value)}
            className="px-2 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
          >
            {['SB (Sangat Baik)', 'B (Baik)', 'C (Cukup)', 'MB (Mulai Berkembang)'].map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <input
            type="text"
            defaultValue={record.kokurikuler.catatan}
            onBlur={(e) => onUpdateField(student.id, 'kokurikuler', 'catatan', e.target.value)}
            className="flex-1 min-w-[120px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
            placeholder="Catatan projek..."
          />
        </div>
      </td>
      <td className="py-3 px-3 space-y-1.5 min-w-[220px]">
        <div className="flex gap-1.5">
          <input
            type="text"
            defaultValue={record.ekskul.nama}
            onBlur={(e) => onUpdateField(student.id, 'ekskul', 'nama', e.target.value)}
            className="flex-1 min-w-[100px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
            placeholder="Nama Ekskul"
          />
          <select
            value={record.ekskul.predikat}
            onChange={(e) => onUpdateField(student.id, 'ekskul', 'predikat', e.target.value)}
            className="px-2 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
          >
            {['Sangat Baik', 'Baik', 'Cukup', '-'].map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
        <input
          type="text"
          defaultValue={record.ekskul.keterangan}
          onBlur={(e) => onUpdateField(student.id, 'ekskul', 'keterangan', e.target.value)}
          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
          placeholder="Keterangan keaktifan..."
        />
      </td>
      <td className="py-3 px-3 space-y-1.5 bg-slate-50/40 min-w-[230px]">
        <div className="flex gap-1.5">
          <input
            type="text"
            defaultValue={record.pkl.dudi}
            onBlur={(e) => onUpdateField(student.id, 'pkl', 'dudi', e.target.value)}
            className="flex-1 min-w-[120px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
            placeholder="Nama DUDI / Instansi"
          />
          <input
            type="number"
            min={0}
            max={100}
            defaultValue={record.pkl.nilai ?? ''}
            onBlur={(e) => {
              const raw = e.target.value.trim();
              onUpdateField(
                student.id,
                'pkl',
                'nilai',
                raw === '' ? null : Math.max(0, Math.min(100, parseInt(raw, 10) || 0))
              );
            }}
            className="w-16 text-center px-2 py-1.5 text-xs font-mono font-bold tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
            placeholder="Nilai"
          />
        </div>
        <input
          type="text"
          defaultValue={record.pkl.keterangan}
          onBlur={(e) => onUpdateField(student.id, 'pkl', 'keterangan', e.target.value)}
          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
          placeholder="Catatan pembimbing PKL..."
        />
      </td>
    </tr>
  );
});

interface NonIntraTableProps {
  title: string;
  subtitle: string;
  students: Student[];
  getRecord: (studentId: string) => StudentPeriodRecord;
  onUpdateField: (
    studentId: string,
    group: 'kokurikuler' | 'ekskul' | 'pkl',
    field: string,
    value: string | number | null
  ) => void;
  onSave: () => void;
}

export function NonIntraTable({
  title,
  subtitle,
  students,
  getRecord,
  onUpdateField,
  onSave,
}: NonIntraTableProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) => s.name.toLowerCase().includes(q) || s.nisn.toLowerCase().includes(q)
    );
  }, [students, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedStudents = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition whitespace-nowrap shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Simpan Perubahan</span>
        </button>
      </div>

      <PaginationBar
        totalItems={filtered.length}
        page={safePage}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        searchQuery={search}
        onSearchChange={(q) => {
          setSearch(q);
          setPage(1);
        }}
      />

      {pagedStudents.length === 0 ? (
        <div className="p-10 text-center text-xs text-slate-500">
          Tidak ada siswa yang sesuai dengan filter atau kelas ini.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-3 w-10 text-center">No</th>
                <th className="py-3 px-3 min-w-[160px] sticky left-0 bg-slate-50 z-10 border-r border-slate-200">
                  Nama Siswa
                </th>
                <th className="py-3 px-3 min-w-[240px]">Kokurikuler (Tema &amp; Capaian)</th>
                <th className="py-3 px-3 min-w-[220px]">Ekstrakurikuler &amp; Predikat</th>
                <th className="py-3 px-3 min-w-[230px]">PKL (Tempat DUDI &amp; Nilai)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedStudents.map((student, idx) => (
                <NonIntraRow
                  key={student.id}
                  student={student}
                  index={(safePage - 1) * pageSize + idx + 1}
                  record={getRecord(student.id)}
                  onUpdateField={onUpdateField}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
