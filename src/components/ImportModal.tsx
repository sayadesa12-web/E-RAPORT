import { useRef, useState } from 'react';
import { FileSpreadsheet, Upload, X } from 'lucide-react';
import type { PeriodKey, Student, TPItem } from '../types/erapor';

interface ImportModalProps {
  isOpen: boolean;
  periodKey: PeriodKey;
  subjectShortName: string;
  isTPSubject: boolean;
  tps: TPItem[];
  classStudents: Student[];
  onClose: () => void;
  onApplyGrades: (updates: Array<{ studentId: string; values: number[] }>) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export function ImportModal({
  isOpen,
  periodKey,
  subjectShortName,
  isTPSubject,
  tps,
  classStudents,
  onClose,
  onApplyGrades,
  onToast,
}: ImportModalProps) {
  const [text, setText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const nisnMap = new Map<string, Student>();
  for (const s of classStudents) {
    if (s.nisn) nisnMap.set(s.nisn.trim(), s);
  }

  const fillSample = () => {
    const sample = classStudents.slice(0, 10).map((s) => {
      const cols = isTPSubject ? tps.map(() => 88).join(', ') : '88';
      return `${s.nisn}, ${cols}`;
    });
    setText(sample.join('\n'));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) {
        const XLSX = await import('xlsx');
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

        const updates: Array<{ studentId: string; values: number[] }> = [];
        for (const row of rows) {
          const nisn = String(row.NISN ?? row.nisn ?? row.Nisn ?? '').trim();
          const st = nisnMap.get(nisn);
          if (!st) continue;
          if (isTPSubject) {
            const vals = tps.map((_, idx) => {
              const raw = row[`TP_${idx + 1}`] ?? row[`TP ${idx + 1}`] ?? row[`tp${idx + 1}`];
              const n = Number(raw);
              return Number.isFinite(n) && raw !== '' ? Math.max(0, Math.min(100, Math.round(n))) : 85;
            });
            updates.push({ studentId: st.id, values: vals });
          } else {
            const raw = row[`Nilai_${periodKey}`] ?? row.Nilai ?? row.nilai ?? row[periodKey];
            const n = Number(raw);
            if (Number.isFinite(n) && raw !== '') {
              updates.push({
                studentId: st.id,
                values: [Math.max(0, Math.min(100, Math.round(n)))],
              });
            }
          }
        }

        if (updates.length === 0) {
          onToast('Tidak ada NISN siswa yang cocok di kelas ini.', 'warning');
        } else {
          onApplyGrades(updates);
          onClose();
        }
      } else {
        const content = await file.text();
        setText(content);
        applyRawText(content);
      }
    } catch {
      onToast('Gagal membaca file nilai. Pastikan format .xlsx atau .csv valid.', 'warning');
    } finally {
      e.target.value = '';
    }
  };

  const applyRawText = (rawSource: string) => {
    const raw = rawSource.trim();
    if (!raw) return;

    const updates: Array<{ studentId: string; values: number[] }> = [];
    const lines = raw.split(/\r?\n/);

    for (const line of lines) {
      const cols = line.split(/[\t,;]+/).map((c) => c.replace(/^"|"$/g, '').trim());
      const st = nisnMap.get(cols[0]);
      if (!st) continue;

      const startIdx = cols[1] !== undefined && Number.isNaN(Number(cols[1])) ? 2 : 1;
      const count = isTPSubject ? tps.length : 1;
      const vals: number[] = [];

      for (let i = 0; i < count; i++) {
        const rawVal = cols[startIdx + i];
        const v = Number(rawVal);
        if (rawVal !== undefined && rawVal !== '' && Number.isFinite(v)) {
          vals.push(Math.max(0, Math.min(100, Math.round(v))));
        }
      }

      if (vals.length > 0) {
        updates.push({ studentId: st.id, values: vals });
      }
    }

    if (updates.length === 0) {
      onToast('Tidak ada baris valid dengan NISN siswa kelas ini.', 'warning');
      return;
    }

    onApplyGrades(updates);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="min-h-full flex items-center justify-center">
        <div className="bg-white w-full max-w-xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
          <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
            <div>
              <h3 id="import-modal-title" className="text-sm sm:text-base font-bold">
                Impor Nilai Massal · {subjectShortName} ({periodKey})
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Mendukung unggah file Excel (.xlsx), CSV, atau tempel langsung dari spreadsheet
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal impor"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Pilih File (.xlsx / .csv)</span>
              </button>
              <button
                type="button"
                onClick={fillSample}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                <span>Isi Contoh Data</span>
              </button>
            </div>

            <div>
              <label htmlFor="paste-grades-area" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Atau tempel baris NISN dan nilai (dipisah koma atau tab):
              </label>
              <textarea
                id="paste-grades-area"
                rows={6}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:bg-white focus:border-indigo-500"
                placeholder={
                  isTPSubject
                    ? '0084129011, 90, 88, 86, 91, 92'
                    : '0084129011, 88'
                }
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => applyRawText(text)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Terapkan Nilai</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
