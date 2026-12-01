import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ClassMaster,
  PeriodKey,
  PersistedAppData,
  SchoolSettings,
  Student,
  SubjectMaster,
  SubjectStatusType,
  SyncResult,
  TeacherAccount,
  TPItem,
} from '../types/erapor';
import { calculateSubjectForPeriod, normalizeStudentRecord } from './calculations';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://cqgaenjypvkumkjyrxzt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_r4ER2tb-g17vsHxRIuwdUQ_-B9r5IPU';

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (client) return client;
  try {
    client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    return client;
  } catch {
    return null;
  }
}

export const isUUID = (val: unknown): val is string =>
  typeof val === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);

export function toSanitizedScore(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function toNonNegInt(val: unknown, fallback = 0): number {
  if (val === null || val === undefined || val === '') return fallback;
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.round(num));
}

export async function fetchFromSupabase(currentData: PersistedAppData): Promise<{
  connected: boolean;
  message: string;
  patch?: Partial<PersistedAppData>;
}> {
  const sb = getSupabaseClient();
  if (!sb) {
    return { connected: false, message: 'Klien Supabase tidak tersedia (Mode Lokal)' };
  }

  try {
    const [kelasRes, siswaRes, mapelRes, tpRes, nilaiRes, catatanRes] = await Promise.all([
      sb.from('kelas').select('*'),
      sb.from('siswa').select('*'),
      sb.from('mapel').select('*'),
      sb.from('tujuan_pembelajaran').select('*'),
      sb.from('nilai_periode').select('*'),
      sb.from('catatan_walas').select('*'),
    ]);

    const coreErrors = [
      kelasRes.error && `kelas: ${kelasRes.error.message}`,
      siswaRes.error && `siswa: ${siswaRes.error.message}`,
      mapelRes.error && `mapel: ${mapelRes.error.message}`,
    ].filter(Boolean);

    if (coreErrors.length > 0) {
      return {
        connected: false,
        message: `Gagal memuat Supabase (${coreErrors.join('; ')})`,
      };
    }

    const patch: Partial<PersistedAppData> = {};

    // 1. Kelas
    const classesList: ClassMaster[] =
      Array.isArray(kelasRes.data) && kelasRes.data.length > 0
        ? kelasRes.data.map((k: Record<string, unknown>) => ({
            id: String(k.id),
            name: String(k.nama_kelas),
            walas: String(k.wali_kelas || 'Wali Kelas'),
          }))
        : currentData.classesMaster;

    if (Array.isArray(kelasRes.data) && kelasRes.data.length > 0) {
      patch.classesMaster = classesList;
    }

    // 2. Mapel
    let subjectsList = currentData.subjectsMaster;
    if (Array.isArray(mapelRes.data) && mapelRes.data.length > 0) {
      const existingByKey = new Map(currentData.subjectsMaster.map((m) => [m.key, m]));
      const existingByName = new Map(
        currentData.subjectsMaster.map((m) => [m.name.toLowerCase(), m])
      );
      const mergedMapels: SubjectMaster[] = [];
      const seenKeys = new Set<string>();

      for (const row of mapelRes.data as Array<Record<string, unknown>>) {
        const dbId = String(row.id);
        const rawCode = String(row.kode_mapel || row.key || '').trim();
        const rawName = String(row.nama_mapel || row.name || '').trim();
        const localMatch =
          existingByKey.get(rawCode) || existingByName.get(rawName.toLowerCase());
        const key = localMatch?.key || rawCode || `subj_${dbId}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        mergedMapels.push({
          key,
          dbId,
          shortName: String(
            row.nama_singkat || localMatch?.shortName || rawName.slice(0, 10)
          ),
          name: rawName || localMatch?.name || key,
          teacher: String(row.guru_pengampu || localMatch?.teacher || 'Guru Mapel'),
          kkm: toSanitizedScore(row.kkm) ?? localMatch?.kkm ?? 75,
        });
      }

      for (const m of currentData.subjectsMaster) {
        if (!seenKeys.has(m.key)) mergedMapels.push(m);
      }
      subjectsList = mergedMapels;
      patch.subjectsMaster = subjectsList;
    }

    // 3. Siswa
    const classIdToName = new Map(classesList.map((c) => [String(c.id), c.name]));
    const studentsList: Student[] =
      Array.isArray(siswaRes.data) && siswaRes.data.length > 0
        ? siswaRes.data.map((s: Record<string, unknown>) => ({
            id: String(s.id),
            nisn: String(s.nisn || '-'),
            name: String(s.nama_lengkap),
            className: classIdToName.get(String(s.kelas_id)) || classesList[0]?.name || 'X-1',
          }))
        : currentData.studentsBase;

    if (Array.isArray(siswaRes.data) && siswaRes.data.length > 0) {
      patch.studentsBase = studentsList;
    }

    // Build periods copy
    const nextPeriods = {
      PTS: {
        ...currentData.periods.PTS,
        subjectStatus: { ...currentData.periods.PTS.subjectStatus },
        tps: [...currentData.periods.PTS.tps],
        records: { ...currentData.periods.PTS.records },
      },
      PAS: {
        ...currentData.periods.PAS,
        subjectStatus: { ...currentData.periods.PAS.subjectStatus },
        tps: [...currentData.periods.PAS.tps],
        records: { ...currentData.periods.PAS.records },
      },
      PAT: {
        ...currentData.periods.PAT,
        subjectStatus: { ...currentData.periods.PAT.subjectStatus },
        tps: [...currentData.periods.PAT.tps],
        records: { ...currentData.periods.PAT.records },
      },
    };

    for (const pKey of ['PTS', 'PAS', 'PAT'] as PeriodKey[]) {
      for (const st of studentsList) {
        nextPeriods[pKey].records[st.id] = normalizeStudentRecord(
          nextPeriods[pKey].records[st.id],
          nextPeriods[pKey].tps,
          subjectsList
        );
      }
    }

    // 4. Tujuan Pembelajaran (tujuan_pembelajaran)
    if (!tpRes.error && Array.isArray(tpRes.data) && tpRes.data.length > 0) {
      const groupedTP: Record<PeriodKey, TPItem[]> = { PTS: [], PAS: [], PAT: [] };
      const sortedRows = [...(tpRes.data as Array<Record<string, unknown>>)].sort(
        (a, b) => Number(a.urutan ?? 0) - Number(b.urutan ?? 0)
      );
      for (const row of sortedRows) {
        const p = String(row.periode || 'PTS').toUpperCase() as PeriodKey;
        if (p !== 'PTS' && p !== 'PAS' && p !== 'PAT') continue;
        const tpId = String(row.kode_tp || row.id);
        const title = String(row.deskripsi || '').trim();
        if (title && !groupedTP[p].some((item) => item.id === tpId)) {
          groupedTP[p].push({ id: tpId, title });
        }
      }
      (['PTS', 'PAS', 'PAT'] as PeriodKey[]).forEach((p) => {
        if (groupedTP[p].length > 0) {
          nextPeriods[p].tps = groupedTP[p];
        }
      });
    }

    // 5. Nilai Periode (nilai_periode)
    const mapelIdToKey = new Map<string, string>();
    for (const m of subjectsList) {
      if (m.dbId) mapelIdToKey.set(String(m.dbId), m.key);
      mapelIdToKey.set(m.key, m.key);
    }

    if (!nilaiRes.error && Array.isArray(nilaiRes.data) && nilaiRes.data.length > 0) {
      for (const row of nilaiRes.data as Array<Record<string, unknown>>) {
        const p = String(row.periode || 'PTS').toUpperCase() as PeriodKey;
        if (p !== 'PTS' && p !== 'PAS' && p !== 'PAT') continue;
        const sid = String(row.siswa_id);
        const subjKey = mapelIdToKey.get(String(row.mapel_id));
        if (!subjKey) continue;

        const rec = normalizeStudentRecord(
          nextPeriods[p].records[sid],
          nextPeriods[p].tps,
          subjectsList
        );

        if (subjKey === 'pjok' && row.nilai_tp && typeof row.nilai_tp === 'object') {
          const tpObj = row.nilai_tp as Record<string, unknown>;
          const nextPjok = { ...rec.pjok };
          for (const [k, v] of Object.entries(tpObj)) {
            const num = toSanitizedScore(v);
            if (num !== null) nextPjok[k] = num;
          }
          rec.pjok = nextPjok;
        } else {
          rec.other = {
            ...rec.other,
            [subjKey]: toSanitizedScore(row.nilai_akhir),
          };
        }

        if (row.status === 'final' || row.status === 'draft' || row.status === 'empty') {
          nextPeriods[p].subjectStatus[subjKey] = row.status;
        }
        nextPeriods[p].records[sid] = rec;
      }
    }

    // 6. Catatan Walas (catatan_walas)
    if (!catatanRes.error && Array.isArray(catatanRes.data) && catatanRes.data.length > 0) {
      for (const row of catatanRes.data as Array<Record<string, unknown>>) {
        const p = String(row.periode || 'PTS').toUpperCase() as PeriodKey;
        if (p !== 'PTS' && p !== 'PAS' && p !== 'PAT') continue;
        const sid = String(row.siswa_id);
        const rec = normalizeStudentRecord(
          nextPeriods[p].records[sid],
          nextPeriods[p].tps,
          subjectsList
        );
        rec.att = {
          s: toNonNegInt(row.sakit, 0),
          i: toNonNegInt(row.izin, 0),
          a: toNonNegInt(row.alpa, 0),
        };
        if (typeof row.catatan === 'string') rec.note = row.catatan;
        if (typeof row.status_kenaikan === 'string' && row.status_kenaikan) {
          rec.promotion = row.status_kenaikan;
        }
        nextPeriods[p].records[sid] = rec;
      }
    }

    patch.periods = nextPeriods;

    // Optional: akun_guru
    try {
      const { data: guruRows, error: guruErr } = await sb.from('akun_guru').select('*');
      if (!guruErr && Array.isArray(guruRows) && guruRows.length > 0) {
        patch.teacherAccounts = guruRows.map((g: Record<string, unknown>, idx: number) => ({
          id: String(g.id || `TCH-DB-${idx}`),
          name: String(g.nama_guru),
          username: String(g.username),
          password: String(g.password),
          allowedMapels: Array.isArray(g.mapel_keys) ? (g.mapel_keys as string[]) : [],
          allowedClasses: Array.isArray(g.kelas_names) ? (g.kelas_names as string[]) : [],
        }));
      }
    } catch {
      // Optional table
    }

    const warningNotes = [
      tpRes.error && `tujuan_pembelajaran (${tpRes.error.message})`,
      nilaiRes.error && `nilai_periode (${nilaiRes.error.message})`,
      catatanRes.error && `catatan_walas (${catatanRes.error.message})`,
    ].filter(Boolean);

    return {
      connected: true,
      message:
        warningNotes.length > 0
          ? `Terhubung (catatan tabel: ${warningNotes.join(', ')})`
          : 'Supabase Terhubung (6 tabel sinkron)',
      patch,
    };
  } catch (err) {
    return {
      connected: false,
      message: `Gagal terhubung Supabase (${err instanceof Error ? err.message : 'jaringan'})`,
    };
  }
}

/**
 * Resolve valid `kelas.id` in Supabase without duplicating existing class names.
 */
export async function upsertClassToSupabase(
  name: string,
  walas: string
): Promise<{ result: SyncResult; dbId?: string }> {
  const sb = getSupabaseClient();
  if (!sb) {
    return { result: { ok: false, mode: 'fallback', message: 'Klien Supabase tidak tersedia.' } };
  }
  const cleanName = name.trim();
  const cleanWalas = walas.trim() || 'Wali Kelas';
  try {
    const { data: existing, error: selErr } = await sb
      .from('kelas')
      .select('id, nama_kelas')
      .ilike('nama_kelas', cleanName)
      .limit(1);

    if (selErr) {
      return {
        result: { ok: false, mode: 'fallback', message: `Gagal cek kelas: ${selErr.message}` },
      };
    }

    if (existing && existing.length > 0) {
      const targetId = String(existing[0].id);
      const { error: updErr } = await sb
        .from('kelas')
        .update({ wali_kelas: cleanWalas })
        .eq('id', targetId);
      if (updErr) {
        return {
          result: { ok: false, mode: 'fallback', message: `Gagal update kelas: ${updErr.message}` },
        };
      }
      return {
        dbId: targetId,
        result: { ok: true, mode: 'connected', message: `Kelas ${cleanName} diperbarui di Supabase.` },
      };
    }

    const { data: inserted, error: insErr } = await sb
      .from('kelas')
      .insert([{ nama_kelas: cleanName, wali_kelas: cleanWalas }])
      .select('id')
      .single();

    if (insErr) {
      return {
        result: { ok: false, mode: 'fallback', message: `Gagal simpan kelas: ${insErr.message}` },
      };
    }

    return {
      dbId: inserted?.id ? String(inserted.id) : undefined,
      result: { ok: true, mode: 'connected', message: `Kelas ${cleanName} tersimpan ke Supabase.` },
    };
  } catch (err) {
    return {
      result: {
        ok: false,
        mode: 'fallback',
        message: `Error Supabase kelas: ${err instanceof Error ? err.message : 'unknown'}`,
      },
    };
  }
}

/**
 * Resolve valid `mapel.id` in Supabase without duplicating existing mapel.
 */
export async function upsertMapelToSupabase(
  subj: SubjectMaster
): Promise<{ result: SyncResult; dbId?: string }> {
  const sb = getSupabaseClient();
  if (!sb) {
    return { result: { ok: false, mode: 'fallback', message: 'Klien Supabase tidak tersedia.' } };
  }
  const cleanKkm = toSanitizedScore(subj.kkm) ?? 75;
  try {
    let existingId = subj.dbId && isUUID(subj.dbId) ? subj.dbId : undefined;
    if (!existingId) {
      const { data: found, error: findErr } = await sb
        .from('mapel')
        .select('id')
        .ilike('nama_mapel', subj.name.trim())
        .limit(1);
      if (findErr) {
        return {
          result: { ok: false, mode: 'fallback', message: `Gagal cek mapel: ${findErr.message}` },
        };
      }
      if (found && found.length > 0) existingId = String(found[0].id);
    }

    const payload = {
      kode_mapel: subj.key,
      nama_singkat: subj.shortName,
      nama_mapel: subj.name,
      guru_pengampu: subj.teacher,
      kkm: cleanKkm,
    };

    if (existingId) {
      const { error: updErr } = await sb.from('mapel').update(payload).eq('id', existingId);
      if (updErr) {
        return {
          result: { ok: false, mode: 'fallback', message: `Gagal update mapel: ${updErr.message}` },
        };
      }
      return {
        dbId: existingId,
        result: { ok: true, mode: 'connected', message: `Mapel ${subj.shortName} diperbarui di Supabase.` },
      };
    }

    const { data: inserted, error: insErr } = await sb
      .from('mapel')
      .insert([payload])
      .select('id')
      .single();

    if (insErr) {
      return {
        result: { ok: false, mode: 'fallback', message: `Gagal simpan mapel: ${insErr.message}` },
      };
    }

    return {
      dbId: inserted?.id ? String(inserted.id) : undefined,
      result: { ok: true, mode: 'connected', message: `Mapel ${subj.shortName} tersimpan ke Supabase.` },
    };
  } catch (err) {
    return {
      result: {
        ok: false,
        mode: 'fallback',
        message: `Error Supabase mapel: ${err instanceof Error ? err.message : 'unknown'}`,
      },
    };
  }
}

export async function upsertStudentToSupabase(
  student: Student,
  classesMaster: ClassMaster[]
): Promise<{ result: SyncResult; dbId?: string; classDbId?: string }> {
  const sb = getSupabaseClient();
  if (!sb) {
    return { result: { ok: false, mode: 'fallback', message: 'Klien Supabase tidak tersedia.' } };
  }

  try {
    const cls = classesMaster.find(
      (c) => c.name.toLowerCase() === student.className.toLowerCase()
    );
    let kelasId = cls?.id;
    if (!kelasId || !isUUID(kelasId)) {
      const clsSync = await upsertClassToSupabase(
        student.className,
        cls?.walas || `Wali Kelas ${student.className}`
      );
      if (!clsSync.result.ok || !clsSync.dbId) {
        return { result: clsSync.result };
      }
      kelasId = clsSync.dbId;
    }

    const cleanNisn = student.nisn.trim() || '-';
    let existingId = isUUID(student.id) ? student.id : undefined;

    if (!existingId && cleanNisn !== '-') {
      const { data: found, error: findErr } = await sb
        .from('siswa')
        .select('id')
        .eq('nisn', cleanNisn)
        .limit(1);
      if (findErr) {
        return {
          result: { ok: false, mode: 'fallback', message: `Gagal cek NISN: ${findErr.message}` },
        };
      }
      if (found && found.length > 0) existingId = String(found[0].id);
    }

    const payload = {
      nisn: cleanNisn,
      nama_lengkap: student.name.trim(),
      kelas_id: kelasId,
    };

    if (existingId) {
      const { error: updErr } = await sb.from('siswa').update(payload).eq('id', existingId);
      if (updErr) {
        return {
          result: { ok: false, mode: 'fallback', message: `Gagal update siswa: ${updErr.message}` },
        };
      }
      return {
        dbId: existingId,
        classDbId: kelasId,
        result: { ok: true, mode: 'connected', message: `Siswa ${student.name} diperbarui di Supabase.` },
      };
    }

    const { data: inserted, error: insErr } = await sb
      .from('siswa')
      .insert([payload])
      .select('id')
      .single();

    if (insErr) {
      return {
        result: { ok: false, mode: 'fallback', message: `Gagal simpan siswa: ${insErr.message}` },
      };
    }

    return {
      dbId: inserted?.id ? String(inserted.id) : undefined,
      classDbId: kelasId,
      result: { ok: true, mode: 'connected', message: `Siswa ${student.name} tersimpan ke Supabase.` },
    };
  } catch (err) {
    return {
      result: {
        ok: false,
        mode: 'fallback',
        message: `Error Supabase siswa: ${err instanceof Error ? err.message : 'unknown'}`,
      },
    };
  }
}

export async function deleteStudentFromSupabase(studentId: string): Promise<SyncResult> {
  const sb = getSupabaseClient();
  if (!sb) {
    return { ok: false, mode: 'fallback', message: 'Mode lokal: siswa dihapus dari perangkat.' };
  }
  if (!isUUID(studentId)) {
    return { ok: true, mode: 'connected', message: 'Siswa lokal dihapus.' };
  }
  try {
    const { error } = await sb.from('siswa').delete().eq('id', studentId);
    if (error) {
      return { ok: false, mode: 'fallback', message: `Gagal hapus di Supabase: ${error.message}` };
    }
    return { ok: true, mode: 'connected', message: 'Siswa dihapus dari Supabase.' };
  } catch (err) {
    return {
      ok: false,
      mode: 'fallback',
      message: `Error hapus siswa: ${err instanceof Error ? err.message : 'unknown'}`,
    };
  }
}

export async function syncTPsToSupabase(
  tps: TPItem[],
  subj: SubjectMaster,
  periodKey: PeriodKey
): Promise<SyncResult> {
  const sb = getSupabaseClient();
  if (!sb) {
    return { ok: false, mode: 'fallback', message: 'TP tersimpan lokal (Supabase nonaktif).' };
  }
  try {
    const mapelSync = await upsertMapelToSupabase(subj);
    if (!mapelSync.result.ok || !mapelSync.dbId) {
      return mapelSync.result;
    }
    const mapelId = mapelSync.dbId;

    const { error: delErr } = await sb
      .from('tujuan_pembelajaran')
      .delete()
      .eq('mapel_id', mapelId)
      .eq('periode', periodKey);

    if (delErr) {
      return {
        ok: false,
        mode: 'fallback',
        message: `Gagal sinkron TP (hapus lama): ${delErr.message}`,
      };
    }

    const rows = tps.map((tp, idx) => ({
      kode_tp: tp.id,
      mapel_id: mapelId,
      periode: periodKey,
      urutan: idx + 1,
      deskripsi: tp.title.trim() || `Tujuan Pembelajaran ${idx + 1}`,
    }));

    if (rows.length > 0) {
      const { error: insErr } = await sb.from('tujuan_pembelajaran').insert(rows);
      if (insErr) {
        return {
          ok: false,
          mode: 'fallback',
          message: `Gagal simpan TP ke Supabase: ${insErr.message}`,
        };
      }
    }

    return {
      ok: true,
      mode: 'connected',
      message: `${rows.length} TP (${subj.shortName} · ${periodKey}) tersimpan ke Supabase.`,
    };
  } catch (err) {
    return {
      ok: false,
      mode: 'fallback',
      message: `Error TP Supabase: ${err instanceof Error ? err.message : 'unknown'}`,
    };
  }
}

export async function syncGradesBatchToSupabase(
  students: Student[],
  subj: SubjectMaster,
  periodKey: PeriodKey,
  data: PersistedAppData,
  status: SubjectStatusType
): Promise<SyncResult> {
  const sb = getSupabaseClient();
  if (!sb) {
    return { ok: false, mode: 'fallback', message: 'Nilai tersimpan lokal (Supabase nonaktif).' };
  }

  try {
    const mapelSync = await upsertMapelToSupabase(subj);
    if (!mapelSync.result.ok || !mapelSync.dbId) {
      return mapelSync.result;
    }
    const mapelId = mapelSync.dbId;
    const pData = data.periods[periodKey];
    const validRows: Array<Record<string, unknown>> = [];

    for (const s of students) {
      let sid = s.id;
      if (!isUUID(sid)) {
        const stSync = await upsertStudentToSupabase(s, data.classesMaster);
        if (stSync.dbId) sid = stSync.dbId;
      }
      if (!isUUID(sid)) continue;

      const rec = normalizeStudentRecord(pData.records[s.id], pData.tps, data.subjectsMaster);
      const calc = calculateSubjectForPeriod(s.id, subj.key, periodKey, data.periods);

      let nilaiTpClean: Record<string, number> | null = null;
      if (subj.key === 'pjok') {
        nilaiTpClean = {};
        for (const tp of pData.tps) {
          nilaiTpClean[tp.id] = toSanitizedScore(rec.pjok[tp.id]) ?? 0;
        }
      }

      validRows.push({
        siswa_id: sid,
        mapel_id: mapelId,
        periode: periodKey,
        nilai_tp: nilaiTpClean,
        nilai_akhir: toSanitizedScore(calc.finalScore),
        status,
      });
    }

    if (validRows.length === 0) {
      return {
        ok: false,
        mode: 'fallback',
        message: 'Siswa belum memiliki ID Supabase valid; tersimpan di penyimpanan lokal.',
      };
    }

    const CHUNK_SIZE = 200;
    for (let i = 0; i < validRows.length; i += CHUNK_SIZE) {
      const chunk = validRows.slice(i, i + CHUNK_SIZE);
      const { error } = await sb
        .from('nilai_periode')
        .upsert(chunk, { onConflict: 'siswa_id,mapel_id,periode' });
      if (error) {
        return {
          ok: false,
          mode: 'fallback',
          message: `Gagal simpan nilai ke Supabase: ${error.message}`,
        };
      }
    }

    return {
      ok: true,
      mode: 'connected',
      message: `${validRows.length} nilai ${subj.shortName} (${periodKey}) tersimpan ke Supabase.`,
    };
  } catch (err) {
    return {
      ok: false,
      mode: 'fallback',
      message: `Error simpan nilai Supabase: ${err instanceof Error ? err.message : 'unknown'}`,
    };
  }
}

export async function syncCatatanWalasBatchToSupabase(
  students: Student[],
  periodKey: PeriodKey,
  data: PersistedAppData
): Promise<SyncResult> {
  const sb = getSupabaseClient();
  if (!sb) {
    return {
      ok: false,
      mode: 'fallback',
      message: 'Absensi & catatan wali kelas tersimpan lokal (Supabase nonaktif).',
    };
  }

  try {
    const pData = data.periods[periodKey];
    const validRows: Array<Record<string, unknown>> = [];

    for (const s of students) {
      let sid = s.id;
      if (!isUUID(sid)) {
        const stSync = await upsertStudentToSupabase(s, data.classesMaster);
        if (stSync.dbId) sid = stSync.dbId;
      }
      if (!isUUID(sid)) continue;

      const rec = normalizeStudentRecord(pData.records[s.id], pData.tps, data.subjectsMaster);
      validRows.push({
        siswa_id: sid,
        periode: periodKey,
        sakit: toNonNegInt(rec.att.s, 0),
        izin: toNonNegInt(rec.att.i, 0),
        alpa: toNonNegInt(rec.att.a, 0),
        catatan: (rec.note || '').trim(),
        status_kenaikan: rec.promotion || 'Naik ke Kelas XI',
      });
    }

    if (validRows.length === 0) {
      return {
        ok: false,
        mode: 'fallback',
        message: 'Data kehadiran & catatan tersimpan lokal.',
      };
    }

    const CHUNK_SIZE = 200;
    for (let i = 0; i < validRows.length; i += CHUNK_SIZE) {
      const chunk = validRows.slice(i, i + CHUNK_SIZE);
      const { error } = await sb
        .from('catatan_walas')
        .upsert(chunk, { onConflict: 'siswa_id,periode' });
      if (error) {
        return {
          ok: false,
          mode: 'fallback',
          message: `Gagal simpan catatan_walas: ${error.message}`,
        };
      }
    }

    return {
      ok: true,
      mode: 'connected',
      message: `Kehadiran & catatan wali kelas (${validRows.length} siswa) tersimpan ke Supabase.`,
    };
  } catch (err) {
    return {
      ok: false,
      mode: 'fallback',
      message: `Error catatan_walas Supabase: ${err instanceof Error ? err.message : 'unknown'}`,
    };
  }
}

export async function syncSchoolSettingsToSupabase(s: SchoolSettings): Promise<SyncResult> {
  const sb = getSupabaseClient();
  if (!sb) {
    return { ok: false, mode: 'fallback', message: 'Pengaturan tersimpan lokal.' };
  }
  try {
    const { error } = await sb.from('pengaturan_sekolah').upsert(
      [
        {
          id: 1,
          nama_sekolah: s.schoolName,
          alamat_sekolah: s.schoolAddress,
          logo_url: s.logoUrl,
          kepala_sekolah: s.principalName,
          nip_kepala_sekolah: s.principalNip,
          ttd_kepala_url: s.ttdPrincipalUrl,
          tgl_rapor_pts: s.datePTS,
          tgl_rapor_pas: s.datePAS,
          tgl_rapor_pat: s.datePAT,
        },
      ],
      { onConflict: 'id' }
    );
    if (error) {
      return { ok: false, mode: 'fallback', message: `Gagal simpan pengaturan: ${error.message}` };
    }
    return { ok: true, mode: 'connected', message: 'Pengaturan sekolah tersimpan ke Supabase.' };
  } catch (err) {
    return {
      ok: false,
      mode: 'fallback',
      message: `Error pengaturan Supabase: ${err instanceof Error ? err.message : 'unknown'}`,
    };
  }
}

export async function syncTeacherToSupabase(acc: TeacherAccount): Promise<SyncResult> {
  const sb = getSupabaseClient();
  if (!sb) {
    return { ok: false, mode: 'fallback', message: 'Akun guru tersimpan lokal.' };
  }
  try {
    const { error } = await sb.from('akun_guru').upsert(
      [
        {
          nama_guru: acc.name,
          username: acc.username,
          password: acc.password,
          mapel_keys: acc.allowedMapels,
          kelas_names: acc.allowedClasses,
        },
      ],
      { onConflict: 'username' }
    );
    if (error) {
      return { ok: false, mode: 'fallback', message: `Gagal simpan akun guru: ${error.message}` };
    }
    return { ok: true, mode: 'connected', message: `Akun guru ${acc.username} tersimpan ke Supabase.` };
  } catch (err) {
    return {
      ok: false,
      mode: 'fallback',
      message: `Error akun_guru Supabase: ${err instanceof Error ? err.message : 'unknown'}`,
    };
  }
}

export async function syncNonIntraBatchToSupabase(
  students: Student[],
  periodKey: PeriodKey,
  data: PersistedAppData
): Promise<SyncResult> {
  const sb = getSupabaseClient();
  if (!sb || students.length === 0) {
    return { ok: false, mode: 'fallback', message: 'Data non-intra tersimpan lokal.' };
  }

  const CHUNK_SIZE = 200;
  const pData = data.periods[periodKey];
  const rows = students.map((s) => {
    const r = normalizeStudentRecord(pData.records[s.id], pData.tps, data.subjectsMaster);
    return {
      siswa_id: String(s.id),
      periode: periodKey,
      kokurikuler_tema: r.kokurikuler.tema,
      kokurikuler_predikat: r.kokurikuler.predikat,
      kokurikuler_catatan: r.kokurikuler.catatan,
      ekskul_nama: r.ekskul.nama,
      ekskul_predikat: r.ekskul.predikat,
      ekskul_keterangan: r.ekskul.keterangan,
      pkl_dudi: r.pkl.dudi,
      pkl_nilai: toSanitizedScore(r.pkl.nilai),
      pkl_keterangan: r.pkl.keterangan,
    };
  });

  try {
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      const { error } = await sb
        .from('penilaian_non_intra')
        .upsert(chunk, { onConflict: 'siswa_id,periode' });
      if (error) {
        return {
          ok: false,
          mode: 'fallback',
          message: `Gagal simpan non-intra: ${error.message}`,
        };
      }
    }
    return { ok: true, mode: 'connected', message: 'Data non-intra tersimpan ke Supabase.' };
  } catch (err) {
    return {
      ok: false,
      mode: 'fallback',
      message: `Error non-intra Supabase: ${err instanceof Error ? err.message : 'unknown'}`,
    };
  }
}
