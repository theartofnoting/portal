import React from 'react';

export default function PrintableConsentSheet({ lang, config, asOf = '', consentSheet }) {
  const isVi = lang === 'vi';
  const households = config?.households || '';
  const towers = config?.towers || '';
  const siteName = config?.siteName || '';
  const sheet = consentSheet || {};
  const clauses = (isVi ? sheet.clausesVi : sheet.clausesEn) || [];
  const rowCount = Number(sheet.signRowsCount) || 10;
  const rows = Array.from({ length: rowCount }, (_, idx) => idx + 1);

  return (
    <section className="print-consent-sheet" aria-label={isVi ? 'Phiếu Đồng thuận Tập thể (A4)' : 'Collective Consensus Sheet (A4)'}>
      <header className="print-sheet-header">
        <div className="print-sheet-kicker">
          {isVi
            ? `CỘNG ĐỒNG CƯ DÂN ${siteName.toUpperCase()} · ${households} CĂN HỘ (${towers} THÁP) · CẬP NHẬT ${asOf}`
            : `${siteName.toUpperCase()} RESIDENTS · ${households} UNITS (${towers} TOWERS) · UPDATED ${asOf}`}
        </div>
        <h1>
          {isVi ? sheet.titleVi : sheet.titleEn}
        </h1>
        <p className="print-sheet-subtitle">
          {isVi ? sheet.subtitleVi : sheet.subtitleEn}
        </p>
      </header>

      <div className="print-sheet-box">
        <h2>
          {isVi
            ? 'Nội dung các chủ sở hữu cùng đồng thuận kiến nghị'
            : 'MATTERS COLLECTIVELY ENDORSED BY SIGNING OWNERS'}
        </h2>
        <ol>
          {clauses.map((clause, idx) => (
            <li key={idx}>{clause}</li>
          ))}
        </ol>
      </div>

      <div className="print-sheet-guardrail">
        <strong>{isVi ? 'Phạm vi bảo vệ quyền lợi người ký: ' : 'Legal Safeguards for Signatories: '}</strong>
        {isVi ? sheet.guardrailVi : sheet.guardrailEn}
      </div>

      <table className="print-sign-table">
        <thead>
          <tr>
            <th style={{ width: '44px' }}>{isVi ? 'STT' : 'No.'}</th>
            <th style={{ width: '125px' }}>{isVi ? 'Tháp và Mã căn' : 'Tower & Unit'}</th>
            <th style={{ width: '215px' }}>{isVi ? 'Họ tên Chủ sở hữu / Đại diện' : 'Owner / Authorized Name'}</th>
            <th style={{ width: '150px' }}>{isVi ? 'Ký và ghi rõ họ tên' : 'Signature'}</th>
            <th>{isVi ? (sheet.notesHeaderVi || 'Ghi chú (Tự điền nếu cho thuê / bổ sung)') : (sheet.notesHeaderEn || 'Notes (Optional)')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((n) => (
            <tr key={n}>
              <td style={{ textAlign: 'center' }}>{n}</td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="print-sheet-footer">
        <span>{isVi ? sheet.intakeDeskVi : sheet.intakeDeskEn}</span>
        <span data-testid="consent-privacy-note">{isVi ? 'Bản in chuẩn A4 · Không thu thập số CCCD, SĐT, số tài khoản' : 'A4 Print Layout · No Personal ID / Phone / Account Numbers'}</span>
      </footer>
    </section>
  );
}
