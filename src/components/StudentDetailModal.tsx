import { useEffect } from 'react';
import type { Student } from '../types/student';

interface StudentDetailModalProps {
  student: Student | null;
  onClose: () => void;
}

export function StudentDetailModal({
  student,
  onClose,
}: StudentDetailModalProps) {
  useEffect(() => {
    if (!student) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [student, onClose]);

  if (!student) return null;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="detail-modal-title">Detail Mahasiswa</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label="Tutup dialog"
          >
            Tutup
          </button>
        </div>

        <div className="modal-body">
          <div className="detail-list">
            <div className="detail-row">
              <span className="detail-label">ID</span>
              <span className="detail-val mono">#{student.id}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">NIM</span>
              <span className="detail-val mono">{student.nim}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Nama</span>
              <span className="detail-val">{student.name}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Email</span>
              <span className="detail-val">{student.email}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Jurusan</span>
              <span className="detail-val">{student.major}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Semester</span>
              <span className="detail-val">Semester {student.semester}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">IPK</span>
              <span className="detail-val mono">{student.gpa.toFixed(2)}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Dibuat</span>
              <span className="detail-val">{formatDate(student.createdAt)}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Diperbarui</span>
              <span className="detail-val">{formatDate(student.updatedAt)}</span>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
