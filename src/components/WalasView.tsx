import { memo, useMemo, useState } from 'react';
import { FileSpreadsheet, Printer, Save } from 'lucide-react';
import type {
  ClassMaster,
  PeriodData,
  PeriodKey,
  Student,
  StudentPeriodRecord,
  SubjectMaster,
} from '../types/erapor';
import {
  calculateSubjectForPeriod,
  getPredicateInfo,
  normalizeStudentRecord,
} from '../utils/calculations';
import { NonIntraTable } from './NonIntraTable';
import { PaginationBar } from './PaginationBar';

export type WalasSection = 'walas-sec-leger' | 'walas-sec-nonintra' | 'walas-sec-status';

interface WalasLegerRowProps {
  student: Student;
  rowIndex: number;
  periodKey: PeriodKey;
  subjectsMaster: SubjectMaster[];
  periods: Record<PeriodKey, PeriodData>;
  record: StudentPeriodRecord;
  onUpdateAttendance: (studentId: string, type: 's' | 'i' | 'a', val: number) => void;
  onUpdateNote: (studentId: string, text: string) => void;
  onUpdatePromotion: (studentId: string, val: string) => void;
  onOpenRapor: (studentId: string) => void;
}

const WalasLegerRow = memo(function WalasLegerRow({
  student,
  rowIndex,
  periodKey,
  subjectsMaster,
  periods,
  record,
  onUpdateAttendance,
  onUpdateNote,
  onUpdatePromotion,
  onOpenRapor,
}: WalasLegerRowProps) {
  const isPAT = periodKey === 'PAT';
  const nums: number[] = [];

  const subjectCells = subjectsMaster.map((subj) => {
    const score = calculateSubjectForPeriod(student.id, subj.key, periodKey, periods).finalScore;
    if (score === null || score === undefined) {
      return (
        <td key={subj.key} className="py-2.5 px-2 text-center border-l border-slate-100 text-xs text-slate-400">
          -
        </td>
      );
    }
    nums.push(Number(score));
    const pred = getPredicateInfo(score, subj.kkm);
    return (
      <td key={subj.key} className="py-2.5 px-2 text-center border-l border-slate-100">
        <span
          className={`inline-block px-2 py-0.5 rounded border font-mono tabular-nums text-xs font-bold ${pred.badgeClass}`}
        >
          {score} ({pred.letter})
        </span>
      </td>
    );
  });

  const avgVal = nums.length
    ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1)
    : '-';

  return (
    <tr className="hover:bg-slate-50/80 transition-colors">
      <td className="py-2.5 px-3 text-center text-slate-400 font-mono tabular-nums text-xs">
        {rowIndex}
      </td>
      <td className="py-2.5 px-3 sm:px-4 sticky left-0 bg-white z-10 border-r border-slate-100">
        <p className="font-semibold text-slate-900 text-xs sm:text-sm whitespace-nowrap">
          {student.name}
        </p>
        <p className="text-[11px] text-slate-400 font-mono tabular-nums">{student.nisn}</p>
      </td>
      {subjectCells}
      <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums text-xs bg-slate-50/60">
        {avgVal}
      </td>
      <td className="py-2.5 px-3">
        <div className="flex items-center justify-center gap-1">
          <input
            type="number"
            min={0}
            aria-label={`Sakit ${student.name}`}
            defaultValue={record.att.s}
            onBlur={(e) =>
              onUpdateAttendance(student.id, 's', Math.max(0, parseInt(e.target.value, 10) || 0))
            }
            className="w-9 text-center font-mono tabular-nums text-xs bg-slate-50 border border-slate-200 rounded py-1.5"
          />
          <input
            type="number"
            min={0}
            aria-label={`Izin ${student.name}`}
            defaultValue={record.att.i}
            onBlur={(e) =>
              onUpdateAttendance(student.id, 'i', Math.max(0, parseInt(e.target.value, 10) || 0))
            }
            className="w-9 text-center font-mono tabular-nums text-xs bg-slate-50 border border-slate-200 rounded py-1.5"
          />
          <input
            type="number"
            min={0}
            aria-label={`Alpa ${student.name}`}
            defaultValue={record.att.a}
            onBlur={(e) =>
              onUpdateAttendance(student.id, 'a', Math.max(0, parseInt(e.target.value, 10) || 0))
            }
            className="w-9 text-center font-mono tabular-nums text-xs bg-slate-50 border border-slate-200 rounded py-1.5"
          />
        </div>
      </td>
      <td className="py-2.5 px-3">
        <input
          type="text"
          defaultValue={record.note}
          onBlur={(e) => onUpdateNote(student.id, e.target.value)}
          className="w-full min-w-[160px] text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:bg-white focus:outline-none focus:border-indigo-500"
        />
      </td>
      {isPAT && (
        <td className="py-2.5 px-3 bg-slate-50/50">
          <select
            value={record.promotion}
            onChange={(e) => onUpdatePromotion(student.id, e.target.value)}
            className="w-full min-w-[140px] text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2 py-1.5"
          >
            {['Naik ke Kelas XI', 'Naik ke Kelas XII', 'Tinggal di Kelas', 'Lulus'].map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </td>
      )}
      <td className="py-2.5 px-3 sm:px-4 text-center">
        <button
          type="button"
          onClick={() => onOpenRapor(student.id)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Cetak {periodKey}</span>
        </button>
      </td>
    </tr>
  );
});

interface WalasViewProps {
  activeSection: WalasSection;
  periodKey: PeriodKey;
  selectedClass: string;
  classesMaster: ClassMaster[];
  studentsBase: Student[];
  subjectsMaster: SubjectMaster[];
  periods: Record<PeriodKey, PeriodData>;
  onSelectClass: (cls: string) => void;
  onUpdateAttendance: (studentId: string, type: 's' | 'i' | 'a', val: number) => void;
  onUpdateNote: (studentId: string, text: string) => void;
  onUpdatePromotion: (studentId: string, val: string) => void;
  onUpdateNonIntraField: (
    studentId: string,
    group: 'kokurikuler' | 'ekskul' | 'pkl',
    field: string,
    value: string | number | null
  ) => void;
  onSaveNonIntra: () => void;
  onSaveCatatanWalas: () => void;
  onOpenRapor: (studentId: string) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export function WalasView({
  activeSection,
  periodKey,
  selectedClass,
  classesMaster,
  studentsBase,
  subjectsMaster,
  periods,
  onSelectClass,
  onUpdateAttendance,
  onUpdateNote,
  onUpdatePromotion,
  onUpdateNonIntraField,
  onSaveNonIntra,
  onSaveCatatanWalas,
  onOpenRapor,
  onToast,
}: WalasViewProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const pData = periods[periodKey];
  const isPAT = periodKey === 'PAT';

  const classStudents = useMemo(
    () => studentsBase.filter((s) => s.className === selectedClass),
    [studentsBase, selectedClass]
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return classStudents;
    return classStudents.filter(
      (s) => s.name.toLowerCase().includes(q) || s.nisn.toLowerCase().includes(q)
    );
  }, [classStudents, search]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedStudents = useMemo(
    () => filteredStudents.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredStudents, safePage, pageSize]
  );

  const finalCount = useMemo(
    () => subjectsMaster.filter((m) => pData.subjectStatus[m.key] === 'final').length,
    [subjectsMaster, pData.subjectStatus]
  );

  const handleExportLegerExcel = async () => {
    try {
      const XLSX = await import('xlsx');
      const rows = classStudents.map((student, idx) => {
        const rec = normalizeStudentRecord(pData.records[student.id], pData.tps, subjectsMaster);
        const row: Record<string, string | number> = {
          No: idx + 1,
          NISN: student.nisn,
          Nama_Siswa: student.name,
          Kelas: student.className,
        };
        const nums: number[] = [];
        for (const subj of subjectsMaster) {
          const val = calculateSubjectForPeriod(student.id, subj.key, periodKey, periods).finalScore;
          row[subj.shortName] = val ?? '-';
          if (val !== null && val !== undefined) nums.push(val);
        }
        row['Rata_Rata'] = nums.length
          ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1))
          : '-';
        row['Sakit'] = rec.att.s;
        row['Izin'] = rec.att.i;
        row['Alpa'] = rec.att.a;
        row['Catatan_Walas'] = rec.note;
        if (isPAT) row['Keputusan_Kenaikan'] = rec.promotion;
        return row;
      });

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, `Leger_${selectedClass}_${periodKey}`);
      XLSX.writeFile(wb, `Leger_Nilai_${selectedClass}_${periodKey}.xlsx`);
      onToast(`Leger Excel Kelas ${selectedClass} (${periodKey}) diunduh.`, 'success');
    } catch {
      onToast('Gagal mengekspor leger ke Excel.', 'warning');
    }
  };

  return (
    <section className="space-y-5">
      {/* Banner Wali Kelas */}
      <div className="bg-slate-900 rounded-2xl p-5 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs text-slate-300">Wali Kelas · {finalCount} dari {subjectsMaster.length} Mapel Final</p>
          <h2 className="text-lg sm:text-xl font-bold mt-0.5">
            Rekap Leger, Kokurikuler, Ekskul, PKL &amp; Cetak Rapor
          </h2>
        </div>
        <div className="flex items-center gap-2 bg-slate-800 px-3 py-2 rounded-xl border border-slate-700 self-start sm:self-auto">
          <label htmlFor="select-kelas-walas" className="text-xs font-semibold text-slate-300">
            Kelas:
          </label>
          <select
            id="select-kelas-walas"
            value={selectedClass}
            onChange={(e) => {
              onSelectClass(e.target.value);
              setPage(1);
            }}
            className="bg-white text-slate-900 text-xs font-bold rounded-lg px-2.5 py-1 cursor-pointer"
          >
            {classesMaster.map((c) => (
              <option key={c.id} value={c.name}>
                Kelas {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 3A. LEGER, ABSENSI & KENAIKAN */}
      {activeSection === 'walas-sec-leger' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Leger Nilai {periodKey} · Kelas {selectedClass}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih periode PAT untuk mengatur status Kenaikan Kelas / Kelulusan sebelum mencetak rapor akhir tahun
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onSaveCatatanWalas}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Kehadiran &amp; Catatan</span>
              </button>
              <button
                type="button"
                onClick={handleExportLegerExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export Leger (.xlsx)</span>
              </button>
            </div>
          </div>

          <PaginationBar
            totalItems={filteredStudents.length}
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
              Tidak ada siswa di Kelas {selectedClass} atau tidak cocok dengan pencarian.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-3 w-10 text-center">No</th>
                    <th className="py-3 px-3 sm:px-4 min-w-[165px] sticky left-0 bg-slate-50 z-10 border-r border-slate-200">
                      Nama Siswa
                    </th>
                    {subjectsMaster.map((subj) => (
                      <th key={subj.key} className="py-3 px-2.5 text-center border-l border-slate-200 whitespace-nowrap">
                        {subj.shortName}
                        <span className="block text-[10px] font-normal text-slate-400 tabular-nums">
                          KKM {subj.kkm}
                        </span>
                      </th>
                    ))}
                    <th className="py-3 px-3 text-center">Rata²</th>
                    <th className="py-3 px-3 text-center min-w-[125px]">S / I / A</th>
                    <th className="py-3 px-3 min-w-[180px]">Catatan Walas</th>
                    {isPAT && <th className="py-3 px-3 text-center min-w-[160px]">Kenaikan Kelas</th>}
                    <th className="py-3 px-4 text-center w-32">Rapor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {pagedStudents.map((student, idx) => (
                    <WalasLegerRow
                      key={student.id}
                      student={student}
                      rowIndex={(safePage - 1) * pageSize + idx + 1}
                      periodKey={periodKey}
                      subjectsMaster={subjectsMaster}
                      periods={periods}
                      record={normalizeStudentRecord(pData.records[student.id], pData.tps, subjectsMaster)}
                      onUpdateAttendance={onUpdateAttendance}
                      onUpdateNote={onUpdateNote}
                      onUpdatePromotion={onUpdatePromotion}
                      onOpenRapor={onOpenRapor}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 3B. KOKURIKULER, EKSKUL & PKL */}
      {activeSection === 'walas-sec-nonintra' && (
        <NonIntraTable
          title={`Kelola Kokurikuler, Ekstrakurikuler & PKL · Kelas ${selectedClass}`}
          subtitle="Wali kelas dapat melengkapi nilai ekstrakurikuler, kokurikuler, dan PKL sebelum mencetak rapor"
          students={classStudents}
          getRecord={(studentId) =>
            normalizeStudentRecord(pData.records[studentId], pData.tps, subjectsMaster)
          }
          onUpdateField={onUpdateNonIntraField}
          onSave={onSaveNonIntra}
        />
      )}

      {/* 3C. STATUS FINALISASI MAPEL */}
      {activeSection === 'walas-sec-status' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Status Finalisasi Mata Pelajaran ({periodKey})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {finalCount} dari {subjectsMaster.length} mata pelajaran berstatus final
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {subjectsMaster.map((subj) => {
              const st = pData.subjectStatus[subj.key] || 'empty';
              const badgeStyle =
                st === 'final'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : st === 'draft'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200';
              const label =
                st === 'final' ? 'Final' : st === 'draft' ? 'Draft' : 'Kosong';

              return (
                <div
                  key={subj.key}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{subj.name}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                      KKM {subj.kkm} · {subj.teacher}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 ${badgeStyle}`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
