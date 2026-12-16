import React, { useEffect, useRef, useState } from 'react';

export default function ActionModal({
  modalType,
  lang,
  config,
  asOf = '15/12/2026',
  isDone = false,
  onToggleDone,
  onPrintConsent,
  onClose,
  onCopy
}) {
  const [simStatus, setSimStatus] = useState('proxy');
  const [simRep, setSimRep] = useState('REP_B');
  const [simVote, setSimVote] = useState('yes');
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!modalType) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalType, onClose]);

  if (!modalType) return null;
  const isVi = lang === 'vi';

  const totalHouseholds = config?.households || 750;
  const votingBaseSqm = config?.votingBaseSqm || 95422;
  const proxyCap = config?.proxyCapPerRep || 3;
  const bylawClause = config?.bylawProxyClause || 'D013 Điều 6.4(c)';

  const simReps = [
    {
      id: 'REP_A',
      vi: `Đại diện Tháp 4 · Nhóm A (1/${proxyCap} suất — Hợp lệ)`,
      en: `Tower 4 Rep A (1/${proxyCap} slots — Valid)`,
      used: 1
    },
    {
      id: 'REP_B',
      vi: `Đại diện Tháp 4 · Nhóm B (2/${proxyCap} suất — Hợp lệ)`,
      en: `Tower 4 Rep B (2/${proxyCap} slots — Valid)`,
      used: 2
    },
    {
      id: 'REP_C',
      vi: `Đại diện Tháp 4 · Nhóm C (${proxyCap}/${proxyCap} suất — ĐÃ ĐẦY TRẦN)`,
      en: `Tower 4 Rep C (${proxyCap}/${proxyCap} slots — CAP REACHED)`,
      used: proxyCap
    }
  ];

  const shareBaseUrl = window.location.href.split('#')[0];

  const zaloText = isVi
    ? `Chào anh/chị hàng xóm The Vista An Phú,\n\nBan quản trị nhiệm kỳ 2023–2026 đã kết thúc nhiệm kỳ ngày 22/11/2026 (theo QĐ 210 và Thông báo 18/11/2026), Tháp 4 hiện khuyết đại diện, trong khi quỹ chung liệt kê 57,58 tỷ đ và phí quản lý 24,84 tỷ/năm cần được kiểm toán độc lập do cư dân trực tiếp lựa chọn.\n\nMời anh/chị xem bản tóm tắt 05 quyền lợi & 05 việc cần làm (dữ liệu đối chiếu đến ${asOf}, chưa kết luận thay cơ quan nhà nước) để cùng đồng thuận đề nghị UBND Phường tổ chức HNNCC bầu BQT mới trong 30 ngày:\n👉 ${shareBaseUrl}`
    : `Hello The Vista An Phu neighbors,\n\nThe 2023–2026 Management Board term ended on 22/11/2026 (Decision 210 & Board Notice 18/11/2026), Tower 4 has no representative, and the listed 57.58B VND common funds plus 24.84B/yr fees require an independent audit chosen directly by residents.\n\nPlease review our objective 5-rights summary & 5 action steps (compiled as of ${asOf}, no premature official conclusions) so we can collectively request An Khanh Ward to convene a new election within 30 days:\n👉 ${shareBaseUrl}`;

  const voteText = isVi
    ? '03 NỘI DUNG CẦN BIỂU QUYẾT TẠI HNNCC THE VISTA AN PHÚ:\n1. Bầu Ban quản trị nhiệm kỳ mới đủ đại diện cả 05 tháp (bổ sung đại diện Tháp 4).\n2. HNNCC trực tiếp lựa chọn đơn vị kiểm toán độc lập mới (công khai hồ sơ năng lực, báo giá, không xung đột lợi ích) kiểm tra 100% giao dịch rủi ro cả nhiệm kỳ 2023–2026.\n3. Sửa đổi quy chế theo hướng bắt buộc công khai sao kê định kỳ và báo giá trước khi chi.'
    : '3 KEY RESOLUTIONS FOR THE NEXT VISTA AN PHU AGM:\n1. Elect a new Board with representatives from all 5 towers (filling Tower 4).\n2. Directly appoint a new independent auditor (open quotes, conflict-free) to audit 100% of high-risk 2023–2026 transactions.\n3. Amend charter to mandate periodic bank statement disclosure and pre-spending vendor quotes.';

  const titles = {
    zalo: isVi ? 'Tin nhắn mẫu gửi nhóm Zalo tầng / tháp' : 'Ready-to-Share Resident Message',
    consent: isVi ? 'Phiếu Đồng thuận Tập thể & Bản in A4' : 'Collective Consensus Sheet (Printable A4)',
    vote: isVi ? '03 nội dung cư dân cần biểu quyết tại HNNCC' : '3-Point AGM Voting Checklist',
    receipt: isVi ? 'Hướng dẫn che thông tin nhạy cảm & Gửi biên nhận' : 'Privacy Redaction Guide & Receipt Intake',
    hnncc: isVi ? 'Mô phỏng Công cụ Việc 5 · Ủy quyền & Kiểm đếm song song HNNCC' : 'Action 5 Tool Demo · Proxy Cap & Dual-Denominator Tally'
  };

  const repObj = simReps.find((r) => r.id === simRep) || simReps[0];
  const capExceeded = simStatus === 'proxy' && repObj.used >= proxyCap;
  const eligibleToCount = simStatus === 'attend' || (simStatus === 'proxy' && !capExceeded);
  const addUnit = eligibleToCount && simVote === 'yes' ? 1 : 0;
  const totalUnits = 246 + addUnit;
  const totalArea = 28940 + (addUnit ? 101.5 : 0);

  let liveReasonVi = '';
  let liveReasonEn = '';
  if (addUnit === 1) {
    liveReasonVi = 'Đang cộng căn mô phỏng T4-8F2A (+1 căn · +101,5 m²) vào kết quả ủng hộ.';
    liveReasonEn = 'Simulated unit T4-8F2A is currently counted (+1 unit · +101.5 m²) toward approval.';
  } else if (simStatus === 'noproxy') {
    liveReasonVi = 'Không cộng (+0): Đang bật Khóa chống ủy quyền khống (không họp & không ủy quyền).';
    liveReasonEn = 'Not counted (+0): Anti-Ghost-Proxy lock active (not attending & no proxy).';
  } else if (simStatus === 'pending') {
    liveReasonVi = 'Không cộng (+0): Trạng thái căn hộ đang là "Chưa xác nhận".';
    liveReasonEn = 'Not counted (+0): Unit status is currently "Unconfirmed".';
  } else if (capExceeded) {
    liveReasonVi = `Không cộng (+0): Đại diện đã đủ trần ${proxyCap}/${proxyCap} chủ sở hữu nên phiếu bị chặn để tránh vô hiệu.`;
    liveReasonEn = `Not counted (+0): Representative hit the ${proxyCap}/${proxyCap} owner cap and is blocked to avoid invalidation.`;
  } else {
    liveReasonVi = 'Không cộng vào phiếu Đồng ý (+0): Căn mô phỏng đang chọn "Không đồng ý".';
    liveReasonEn = 'Not added to Approve tally (+0): Simulated unit selected "Reject".';
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal-box">
        <div className="modal-head">
          <h3 id="action-modal-title">{titles[modalType]}</h3>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="modal-content">
          {modalType === 'zalo' && (
            <>
              <p className="disclaimer-note">
                {isVi
                  ? 'Ngôn từ đã rà soát trung tính, 0 từ cấm, không quy kết sớm. Bấm sao chép để dán ngay vào nhóm cư dân:'
                  : 'Reviewed for neutral wording with zero premature accusations. Copy and share directly with neighbors:'}
              </p>
              <textarea className="input-ctrl" rows={7} readOnly value={zaloText} />
              <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onCopy(zaloText)}>
                  {isVi ? 'Sao chép tin nhắn' : 'Copy Message'}
                </button>
              </div>
            </>
          )}

          {modalType === 'consent' && (
            <>
              <div className="compare-col">
                <div className="box-kicker tone-navy">
                  {isVi ? 'Nội dung Phiếu đồng thuận (Tách riêng với Giấy ủy quyền)' : 'Consensus Scope (Separate from Power of Attorney)'}
                </div>
                <ul className="rich-list" style={{ marginTop: '8px' }}>
                  <li>{isVi ? 'Đề nghị UBND Phường An Khánh tổ chức HNNCC bất thường bầu BQT mới trong 30 ngày (căn cứ hết nhiệm kỳ 22/11/2026 theo điểm d K5 Đ16 Quy chế).' : 'Request An Khanh Ward to convene an extraordinary meeting within 30 days (term expiry ground 22/11/2026).'}</li>
                  <li>{isVi ? 'Đề nghị bảo toàn nguyên trạng hồ sơ, tài khoản và dừng giải ngân gói lớn ≥ 300 triệu chưa qua HNNCC.' : 'Preserve all accounts/records and pause ≥ 300M VND disbursements pending AGM approval.'}</li>
                  <li>{isVi ? 'Đề nghị đưa việc lựa chọn kiểm toán độc lập từ cư dân ra HNNCC biểu quyết công khai.' : 'Place direct resident selection of an independent auditor on the AGM ballot.'}</li>
                  <li>{isVi ? 'Chữ ký đồng thuận KHÔNG đồng nghĩa xác nhận vi phạm hình sự/dân sự; ủy quyền đại diện (nếu có) lập thành văn bản riêng.' : 'Signing does NOT assert proven violations; any Power of Attorney is executed separately.'}</li>
                </ul>
              </div>
              <div className="action-callout">
                <div className="box-kicker tone-navy">
                  {isVi ? 'Điểm ký trực tiếp & Bản in A4 sạch' : 'In-Person Signing Desk & Dedicated A4 Print'}
                </div>
                <div>
                  {isVi
                    ? '• Sảnh Tháp 1–5: Công bố khung giờ chi tiết khi phát hành bộ Phiếu chính thức. Bấm nút bên dưới để in riêng tờ Phiếu đồng thuận khổ A4 (kèm bảng ký 10 hộ, không chứa trang web).'
                    : '• Towers 1–5 Lobbies: Exact desk hours announced upon launch. Click below to print a dedicated A4 Consensus Sheet (clean 10-row signing form).'}
                </div>
              </div>
              <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (onPrintConsent) onPrintConsent();
                    else { onClose(); window.print(); }
                  }}
                >
                  {isVi ? 'In / Lưu PDF Phiếu đồng thuận (A4)' : 'Print / Save A4 Consensus Sheet'}
                </button>
              </div>
            </>
          )}

          {modalType === 'vote' && (
            <>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }} className="compare-col">
                {voteText}
              </pre>
              <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onCopy(voteText)}>
                  {isVi ? 'Sao chép 03 nội dung biểu quyết' : 'Copy 3-Point Checklist'}
                </button>
              </div>
            </>
          )}

          {modalType === 'receipt' && (
            <>
              <div className="why-box">
                <div className="box-kicker tone-amber">
                  {isVi ? 'Bắt buộc che thông tin cá nhân trước khi gửi ảnh' : 'Redact Personal Data Before Sharing'}
                </div>
                <ul className="rich-list" style={{ marginTop: '8px' }}>
                  <li><strong>{isVi ? 'Nên che:' : 'Redact:'}</strong> {isVi ? 'Số CCCD, số điện thoại, số tài khoản ngân hàng cá nhân, chữ ký tay.' : 'ID/Passport number, phone number, personal bank account number, handwritten signature.'}</li>
                  <li><strong>{isVi ? 'Giữ rõ:' : 'Keep visible:'}</strong> {isVi ? 'Ngày nộp tiền, số tiền, kỳ phí / nội dung thu, hình thức nộp (tiền mặt tại quầy / chuyển khoản) và đơn vị phát hành biên nhận.' : 'Payment date, amount, billing period, payment method (cash at counter / transfer), and issuing entity.'}</li>
                </ul>
              </div>
              <div className="action-callout">
                <div className="box-kicker tone-navy">
                  {isVi ? 'Kênh tiếp nhận bảo mật (Không tải ảnh lên cổng tĩnh)' : 'Privacy-First Intake Channel (Zero-Backend Static Portal)'}
                </div>
                <div>
                  {isVi
                    ? 'Cổng thông tin này không có máy chủ thu thập dữ liệu nên không nhận tải ảnh trực tiếp trên web. Khi nộp ảnh đã che PII, cư dân bàn giao qua Tổ Điều phối 5 Tháp tại bàn tiếp nhận sảnh hoặc kênh tiếp nhận chính thức được xác thực của từng tháp.'
                    : 'This static portal runs with zero backend storage and does not accept file uploads. Submit redacted receipt photos directly through the verified 5-Tower Coordination Desk or your tower’s official intake channel.'}
                </div>
              </div>
              <p className="disclaimer-note">
                {isVi
                  ? 'Ảnh biên nhận chỉ dùng phục vụ đối ứng mốc ngày & số tiền với 98 giao dịch HSBC; không công khai thông tin cá nhân lên mạng.'
                  : 'Redacted receipts are strictly used to reconcile dates/amounts against the 98 HSBC entries; zero personal data is ever published.'}
              </p>
            </>
          )}

          {modalType === 'hnncc' && (
            <>
              <div className="why-box">
                <div className="box-kicker tone-amber">
                  {isVi ? 'Mô phỏng cơ chế Zero-PII (không lưu CCCD / Sổ hồng)' : 'Zero-PII Architecture Demo (No IDs / Title Scans Stored)'}
                </div>
                <div style={{ fontSize: '0.82rem' }}>
                  {isVi
                    ? 'Sau khi Tổ xác thực 5 Tháp đối chiếu 1 lần và xóa ảnh gốc, căn hộ chỉ gắn với mã ẩn danh T4-8F2A (101,5 m²).'
                    : 'After one-time verification by the 5-Tower committee and instant image deletion, your unit is linked only to anonymous hash T4-8F2A (101.5 m²).'}
                </div>
              </div>

              <div>
                <div className="box-kicker tone-navy">
                  {isVi ? 'Bước 1 · Khóa trạng thái căn hộ (chống ủy quyền khống)' : 'Step 1 · Lock Unit Status (Prevents Ghost Proxies)'}
                </div>
                <div className="compare-grid" style={{ marginTop: '6px' }}>
                  {[
                    { id: 'attend', vi: 'Tôi trực tiếp đi họp', en: 'Attending in person' },
                    { id: 'proxy', vi: 'Tôi ủy quyền cho đại diện', en: 'Granting proxy to rep' },
                    { id: 'noproxy', vi: 'KHÔNG họp & KHÔNG ủy quyền ai', en: 'NOT attending & NO proxy' },
                    { id: 'pending', vi: 'Chưa xác nhận', en: 'Unconfirmed' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`btn btn-sm ${simStatus === opt.id ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setSimStatus(opt.id)}
                    >
                      {isVi ? opt.vi : opt.en}
                    </button>
                  ))}
                </div>
                {simStatus === 'noproxy' && (
                  <p style={{ margin: '8px 0 0', fontSize: '0.8rem' }} className="tone-teal">
                    <strong>{isVi ? 'Khóa chống ủy quyền khống đang bật:' : 'Anti-Ghost-Proxy Lock active:'}</strong>{' '}
                    {isVi
                      ? 'Nếu danh sách hội trường xuất hiện giấy ủy quyền mang mã căn của bạn, Tổ giám sát sẽ phát hiện và lập biên bản bảo lưu ngay.'
                      : 'If any proxy form bearing your unit code appears at the meeting, observers can immediately flag and record an objection.'}
                  </p>
                )}
              </div>

              {simStatus === 'proxy' && (
                <div className="compare-col">
                  <div className="box-kicker tone-navy">
                    {isVi
                      ? `Bước 2 · Kiểm tra trần ủy quyền (≤ 0${proxyCap} chủ sở hữu/người theo ${bylawClause})`
                      : `Step 2 · Proxy Cap Check (≤ ${proxyCap} owners/rep per ${bylawClause})`}
                  </div>
                  <select className="input-ctrl" value={simRep} onChange={(e) => setSimRep(e.target.value)} style={{ marginTop: '6px' }}>
                    {simReps.map((r) => (
                      <option key={r.id} value={r.id}>{isVi ? r.vi : r.en}</option>
                    ))}
                  </select>
                  <p style={{ margin: '8px 0 0', fontSize: '0.8rem', fontWeight: 700 }} className={capExceeded ? 'tone-rust' : 'tone-teal'}>
                    {capExceeded
                      ? (isVi
                          ? `CẢNH BÁO VƯỢT TRẦN (${proxyCap}/${proxyCap}): Đại diện này đã đủ hạn mức 0${proxyCap} chủ sở hữu — hãy chọn đại diện khác để tránh bị loại phiếu!`
                          : `CAP EXCEEDED (${proxyCap}/${proxyCap}): Select another tower rep so your proxy vote is not invalidated!`)
                      : (isVi
                          ? `Hợp lệ (${repObj.used + 1}/${proxyCap} suất kể cả căn của bạn) — nằm trong giới hạn Nội quy.`
                          : `Valid (${repObj.used + 1}/${proxyCap} slots including your unit) — within bylaw cap.`)}
                  </p>
                </div>
              )}

              <div className="compare-col">
                <div className="badge-row">
                  <span className="box-kicker tone-navy" style={{ margin: 0 }}>
                    {isVi ? 'Bước 3 · Kiểm đếm song song ẩn danh (02 mẫu số)' : 'Step 3 · Anonymous Dual-Denominator Parallel Tally'}
                  </span>
                  <code>T4-8F2A</code>
                </div>
                <div className="btn-row" style={{ marginTop: '8px', alignItems: 'center' }}>
                  <span className="disclaimer-note">{isVi ? 'Thử chọn kiểm toán độc lập mới:' : 'Sample motion — New independent auditor:'}</span>
                  <button type="button" className={`btn btn-sm ${simVote === 'yes' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSimVote('yes')}>
                    {isVi ? 'Đồng ý' : 'Approve'}
                  </button>
                  <button type="button" className={`btn btn-sm ${simVote === 'no' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSimVote('no')}>
                    {isVi ? 'Không đồng ý' : 'Reject'}
                  </button>
                </div>
                <div className="compare-grid" style={{ marginTop: '10px' }}>
                  <div className="panel" style={{ padding: '10px', textAlign: 'center' }}>
                    <div className="disclaimer-note">
                      {isVi ? `Mẫu số 1 · Số căn (/${totalHouseholds})` : `Denominator 1 · Units (/${totalHouseholds})`}
                    </div>
                    <div className="exposure-val tone-navy" style={{ fontSize: '1.05rem', marginTop: '2px' }}>
                      {totalUnits} / {totalHouseholds} ({((totalUnits / totalHouseholds) * 100).toFixed(2)}%)
                    </div>
                  </div>
                  <div className="panel" style={{ padding: '10px', textAlign: 'center' }}>
                    <div className="disclaimer-note">
                      {isVi
                        ? `Mẫu số 2 · Diện tích (/${votingBaseSqm.toLocaleString('vi-VN')} m²)`
                        : `Denominator 2 · Area (/${votingBaseSqm.toLocaleString('en-US')} m²)`}
                    </div>
                    <div className="exposure-val tone-navy" style={{ fontSize: '1.05rem', marginTop: '2px' }}>
                      {totalArea.toLocaleString(isVi ? 'vi-VN' : 'en-US')} m² ({((totalArea / votingBaseSqm) * 100).toFixed(2)}%)
                    </div>
                  </div>
                </div>
                <p style={{ margin: '8px 0 0', fontSize: '0.78rem', fontWeight: 600 }} className={addUnit ? 'tone-teal' : 'tone-amber'}>
                  {isVi ? liveReasonVi : liveReasonEn}
                </p>
                <p className="disclaimer-note" style={{ marginTop: '6px' }}>
                  {isVi
                    ? '* Số 246 căn / 28.940 m² là dữ liệu mô phỏng minh họa cơ chế tính song song 02 mẫu số, không phải kết quả biểu quyết thật.'
                    : '* Baseline 246 units / 28,940 m² is illustrative simulation data only, not an actual meeting tally.'}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="modal-foot">
          {onToggleDone ? (
            <button
              type="button"
              className={`btn btn-sm ${isDone ? 'btn-primary' : 'btn-soft'}`}
              onClick={onToggleDone}
            >
              {isDone
                ? (isVi ? '✓ Đã đánh dấu hoàn thành' : '✓ Marked Complete')
                : (isVi ? 'Đánh dấu đã làm việc này' : 'Mark Action Complete')}
            </button>
          ) : <span />}
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            {isVi ? 'Đóng (Esc)' : 'Close (Esc)'}
          </button>
        </div>
      </div>
    </div>
  );
}
