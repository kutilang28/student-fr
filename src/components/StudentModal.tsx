import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, extractStudentWithAi } from '../api/students';
import type { CreateStudentPayload, Student } from '../types/student';

interface StudentModalProps {
  editingStudent: Student | null;
  defaultAiOpen?: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateStudentPayload) => Promise<void>;
}

interface FormState {
  nim: string;
  name: string;
  email: string;
  major: string;
  semester: string;
  gpa: string;
}

function getInitialForm(editingStudent: Student | null): FormState {
  if (editingStudent) {
    return {
      nim: editingStudent.nim,
      name: editingStudent.name,
      email: editingStudent.email,
      major: editingStudent.major,
      semester: String(editingStudent.semester),
      gpa: String(editingStudent.gpa),
    };
  }
  return {
    nim: '',
    name: '',
    email: '',
    major: '',
    semester: '1',
    gpa: '0',
  };
}

const SAMPLE_BIODATA =
  'Nama mahasiswa: Rina Kusuma, NIM 202401088, email rina.kusuma@kampus.ac.id, jurusan Teknik Informatika semester 4, IPK 3.75.';

export function StudentModal({
  editingStudent,
  defaultAiOpen = false,
  onClose,
  onSubmit,
}: StudentModalProps) {
  const [form, setForm] = useState<FormState>(() =>
    getInitialForm(editingStudent),
  );
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const [showAi, setShowAi] = useState(defaultAiOpen);
  const [rawText, setRawText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiWarnings, setAiWarnings] = useState<string[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const validate = (): string[] => {
    const issues: string[] = [];
    if (!form.nim.trim()) issues.push('NIM tidak boleh kosong');
    if (!form.name.trim()) issues.push('Nama tidak boleh kosong');
    if (!form.email.trim()) {
      issues.push('Email tidak boleh kosong');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      issues.push('Format email tidak valid');
    }
    if (!form.major.trim()) issues.push('Jurusan tidak boleh kosong');

    const semesterNum = Number(form.semester);
    if (
      !Number.isInteger(semesterNum) ||
      semesterNum < 1 ||
      semesterNum > 14
    ) {
      issues.push('Semester harus bilangan bulat antara 1 sampai 14');
    }

    const gpaNum = Number(form.gpa);
    if (Number.isNaN(gpaNum) || gpaNum < 0 || gpaNum > 4) {
      issues.push('IPK harus berupa angka antara 0.00 sampai 4.00');
    }

    return issues;
  };

  const handleExtractAi = async () => {
    const trimmed = rawText.trim();
    if (trimmed.length < 10) {
      setErrors(['Teks biodata minimal 10 karakter untuk diekstrak AI.']);
      return;
    }
    if (trimmed.length > 1500) {
      setErrors(['Teks biodata maksimal 1500 karakter.']);
      return;
    }

    setExtracting(true);
    setErrors([]);
    setAiMessage(null);
    setAiWarnings([]);

    try {
      const res = await extractStudentWithAi(trimmed);
      setForm({
        nim: res.draft.nim || form.nim,
        name: res.draft.name || form.name,
        email: res.draft.email || form.email,
        major: res.draft.major || form.major,
        semester: String(res.draft.semester ?? 1),
        gpa: String(res.draft.gpa ?? 0),
      });
      setAiMessage(res.message);
      setAiWarnings(res.warnings ?? []);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.messages);
      } else if (err instanceof Error) {
        setErrors([err.message]);
      } else {
        setErrors(['Gagal mengekstrak data menggunakan AI']);
      }
    } finally {
      setExtracting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setErrors([]);
    try {
      await onSubmit({
        nim: form.nim.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        major: form.major.trim(),
        semester: Number(form.semester),
        gpa: Number(form.gpa),
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.messages);
      } else if (err instanceof Error) {
        setErrors([err.message]);
      } else {
        setErrors(['Terjadi kesalahan saat menyimpan data mahasiswa']);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="student-modal-title">
            {editingStudent ? 'Edit Data Mahasiswa' : 'Tambah Mahasiswa Baru'}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {!editingStudent && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowAi((prev) => !prev)}
              >
                {showAi ? 'Tutup Ekstraktor' : 'Isi dari Teks (AI)'}
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              aria-label="Tutup dialog"
            >
              Tutup
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {showAi && !editingStudent && (
              <div className="ai-box">
                <div className="ai-box-header">
                  <span className="ai-box-title">
                    Ekstrak Biodata dari Teks
                  </span>
                  <button
                    type="button"
                    className="ai-link-btn"
                    onClick={() => setRawText(SAMPLE_BIODATA)}
                  >
                    Isi Contoh Teks
                  </button>
                </div>

                <label htmlFor="ai-raw-text" className="sr-only">
                  Teks biodata mahasiswa
                </label>
                <textarea
                  id="ai-raw-text"
                  className="textarea"
                  placeholder="Tempel teks biodata (nama, NIM, email, jurusan, semester, IPK)..."
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  maxLength={1500}
                />

                <div className="ai-box-footer">
                  <span className="ai-char-count mono">
                    {rawText.trim().length}/1500 karakter
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => void handleExtractAi()}
                    disabled={extracting}
                  >
                    {extracting ? 'Mengekstrak...' : 'Ekstrak Biodata'}
                  </button>
                </div>

                {aiMessage && (
                  <div className="ai-success-banner">{aiMessage}</div>
                )}

                {aiWarnings.length > 0 && (
                  <div className="ai-warning-banner">
                    <strong>Catatan AI:</strong>
                    <ul>
                      {aiWarnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {errors.length > 0 && (
              <div className="form-alert" role="alert">
                <ul>
                  {errors.map((msg, idx) => (
                    <li key={idx}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="form-grid">
              <div className="field">
                <label htmlFor="nim">NIM</label>
                <input
                  id="nim"
                  className="input mono"
                  placeholder="Masukkan NIM"
                  value={form.nim}
                  onChange={(e) => setForm({ ...form, nim: e.target.value })}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="major">Jurusan</label>
                <input
                  id="major"
                  className="input"
                  placeholder="Masukkan jurusan"
                  value={form.major}
                  onChange={(e) => setForm({ ...form, major: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="name">Nama Lengkap</label>
              <input
                id="name"
                className="input"
                placeholder="Nama lengkap mahasiswa"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                className="input"
                placeholder="email@kampus.ac.id"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="semester">Semester (1 sampai 14)</label>
                <input
                  id="semester"
                  type="number"
                  min={1}
                  max={14}
                  step={1}
                  className="input"
                  value={form.semester}
                  onChange={(e) =>
                    setForm({ ...form, semester: e.target.value })
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="gpa">IPK (0.00 sampai 4.00)</label>
                <input
                  id="gpa"
                  type="number"
                  min={0}
                  max={4}
                  step="0.01"
                  className="input mono"
                  value={form.gpa}
                  onChange={(e) => setForm({ ...form, gpa: e.target.value })}
                  required
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? 'Menyimpan...'
                : editingStudent
                  ? 'Simpan Perubahan'
                  : 'Simpan Mahasiswa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
