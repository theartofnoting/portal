import React from 'react';

export default function PrintableConsentSheet({ lang, config, asOf }) {
  const isVi = lang === 'vi';
  const households = config?.households || 750;
  const towers = config?.towers || 5;
  const rows = Array.from({ length: 10 }, (_, idx) => idx + 1);

  return (
    <section className="print-consent-sheet" aria-label={isVi ? 'Phiếu Đồng thuận Tập thể (A4)' : 'Collective Consensus Sheet (A4)'}>
      <header className="print-sheet-header">
        <div className="print-sheet-kicker">
          {isVi
            ? `CỘNG ĐỒNG CƯ DÂN THE VISTA AN PHÚ · ${households} CĂN HỘ (${towers} THÁP) · CẬP NHẬT ${asOf}`
            : `THE VISTA AN PHU RESIDENTS · ${households} UNITS (${towers} TOWERS) · UPDATED ${asOf}`}
        </div>
        <h1>
          {isVi
            ? 'PHIẾU ĐỒNG THUẬN TẬP THỂ CƯ DÂN THE VISTA AN PHÚ'
            : 'COLLECTIVE RESIDENT CONSENSUS SHEET — THE VISTA AN PHU'}
        </h1>
        <p className="print-sheet-subtitle">
          {isVi
            ? 'Tách biệt hoàn toàn với Giấy ủy quyền · Không thu thập số CCCD, SĐT hay số tài khoản cá nhân (Zero-PII)'
            : 'Strictly separate from Power of Attorney · Zero ID numbers, phone numbers, or personal bank accounts collected'}
        </p>
      </header>

      <div className="print-sheet-box">
        <h2>
          {isVi
            ? 'NỘI DUNG CÁC CHỦ SỞ HỮU CÙNG ĐỒNG THUẬN KIẾN NGHỊ'
            : 'MATTERS COLLECTIVELY ENDORSED BY SIGNING OWNERS'}
        </h2>
        <ol>
          <li>
            {isVi
              ? 'Đề nghị UBND Phường An Khánh tổ chức Hội nghị nhà chung cư (HNNCC) bất thường để bầu Ban quản trị nhiệm kỳ mới trong thời hạn 30 ngày, đủ đại diện cả 05 tháp (bổ sung vị trí khuyết tại Tháp 4), căn cứ nhiệm kỳ 2023–2026 đã kết thúc ngày 22/11/2026 (điểm d khoản 5 Điều 16 Quy chế).'
              : 'Request An Khanh Ward People’s Committee to convene an extraordinary Condominium Meeting to elect a new Board across all 5 towers (filling the vacant Tower 4 seat) within 30 days, based on term expiry on 22/11/2026.'}
          </li>
          <li>
            {isVi
              ? 'Yêu cầu Ban quản trị hết nhiệm kỳ tuân thủ nghiêm Quy chế Tài chính D136 trong giai đoạn chuyển tiếp: bảo toàn nguyên trạng hồ sơ, chứng từ, tài khoản và tạm dừng giải ngân các gói chi lớn từ 300 triệu đồng trở lên khi chưa được HNNCC thông qua.'
              : 'Require the outgoing Board to strictly follow Financial Charter D136 during the transition: preserve all accounts and records in full and pause disbursements of ≥ 300M VND without prior AGM approval.'}
          </li>
          <li>
            {isVi
              ? 'Đưa nội dung lựa chọn đơn vị kiểm toán độc lập mới (do HNNCC trực tiếp chọn từ các báo giá công khai, không xung đột lợi ích) ra biểu quyết để kiểm tra toàn diện các giao dịch trọng yếu giai đoạn 2023–2026.'
              : 'Place direct AGM selection of a new independent auditor (via open, conflict-free quotes) on the meeting ballot to examine material 2023–2026 transactions.'}
          </li>
          <li>
            {isVi
              ? 'Đề nghị các cơ quan chức năng có thẩm quyền (UBND Phường, Sở Xây dựng, Cơ quan Thuế, PC07, UBND TP.HCM) kiểm tra khách quan theo đúng phạm vi quản lý nhà nước.'
              : 'Request competent authorities (Ward PC, Dept. of Construction, Tax Authority, Fire Police PC07, HCMC PC) to conduct objective reviews within their statutory mandates.'}
          </li>
        </ol>
      </div>

      <div className="print-sheet-guardrail">
        <strong>{isVi ? 'Ranh giới pháp lý bảo vệ người ký: ' : 'Legal Safeguards for Signatories: '}</strong>
        {isVi
          ? 'Việc ký Phiếu đồng thuận này là thực hiện quyền giám sát hợp pháp của chủ sở hữu căn hộ, KHÔNG đồng nghĩa khẳng định hay quy kết trách nhiệm hình sự/dân sự đối với bất kỳ cá nhân hay tổ chức nào trước khi có kết luận của cơ quan nhà nước có thẩm quyền. Nếu chủ sở hữu ủy quyền cho người khác dự họp hoặc nộp đơn, phải lập Giấy ủy quyền riêng ghi rõ phạm vi và thời hạn.'
          : 'Signing this Consensus Sheet exercises lawful owner oversight and does NOT constitute a civil or criminal accusation prior to official findings. Any Power of Attorney for attending meetings or filing petitions must be executed as a separate document stating scope and duration.'}
      </div>

      <table className="print-sign-table">
        <thead>
          <tr>
            <th style={{ width: '44px' }}>{isVi ? 'STT' : 'No.'}</th>
            <th style={{ width: '125px' }}>{isVi ? 'Tháp & Mã căn' : 'Tower & Unit'}</th>
            <th style={{ width: '215px' }}>{isVi ? 'Họ tên Chủ sở hữu / Đại diện' : 'Owner / Authorized Name'}</th>
            <th style={{ width: '150px' }}>{isVi ? 'Ký & ghi rõ họ tên' : 'Signature'}</th>
            <th>{isVi ? 'Ghi chú (Tự điền nếu cho thuê / Tháp 4)' : 'Notes (Optional)'}</th>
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
        <span>
          {isVi
            ? 'Điểm tiếp nhận trực tiếp: Sảnh Tháp 1–5 (theo khung giờ thông báo chính thức của Tổ Điều phối Cư dân).'
            : 'In-person intake desks: Towers 1–5 Lobbies (hours announced by the Resident Coordination Team).'}
        </span>
        <span>{isVi ? 'Bản in chuẩn A4 · Zero-PII' : 'A4 Print Layout · Zero-PII'}</span>
      </footer>
    </section>
  );
}
