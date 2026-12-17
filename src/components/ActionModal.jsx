import React, { useEffect, useRef, useState } from 'react';

export default function ActionModal({
  modalType,
  lang,
  config,
  modals,
  asOf = '',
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

  const totalHouseholds = Number(config?.households) || 0;
  const votingBaseSqm = Number(config?.votingBaseSqm) || 0;
  const proxyCap = Number(config?.proxyCapPerRep) || 1;
  const bylawClause = config?.bylawProxyClause || '';

  const modalCfg = modals || {};
  const consentCfg = modalCfg.consentSheet || {};
  const receiptCfg = modalCfg.receiptGuide || {};
  const simCfg = modalCfg.hnnccSim || {};

  const sampleUnitCode = simCfg.sampleUnitCode || '';
  const sampleAreaSqm = Number(simCfg.sampleAreaSqm) || 0;
  const baseUnits = Number(simCfg.baseUnits) || 0;
  const baseAreaSqm = Number(simCfg.baseAreaSqm) || 0;
  const repPrefixVi = simCfg.repLabelPrefixVi || 'Đại diện cư dân';
  const repPrefixEn = simCfg.repLabelPrefixEn || 'Resident Rep';

  const simReps = Array.isArray(simCfg.reps) && simCfg.reps.length > 0
    ? simCfg.reps
    : [
        {
          id: 'REP_A',
          vi: `${repPrefixVi} · Nhóm A (1/${proxyCap} suất — Hợp lệ)`,
          en: `${repPrefixEn} A (1/${proxyCap} slots — Valid)`,
          used: 1
        },
        {
          id: 'REP_B',
          vi: `${repPrefixVi} · Nhóm B (2/${proxyCap} suất — Hợp lệ)`,
          en: `${repPrefixEn} B (2/${proxyCap} slots — Valid)`,
          used: 2
        },
        {
          id: 'REP_C',
          vi: `${repPrefixVi} · Nhóm C (${proxyCap}/${proxyCap} chủ sở hữu — cần rà soát Đ.6.4(c))`,
          en: `${repPrefixEn} C (${proxyCap}/${proxyCap} owners — review Sec. 6.4(c))`,
          used: proxyCap
        }
      ];

  const shareBaseUrl = window.location.href.split('#')[0];
  const formatTemplate = (tpl) =>
    String(tpl || '')
      .replace(/\{asOf\}/g, asOf)
      .replace(/\{url\}/g, shareBaseUrl);

  const zaloText = formatTemplate(isVi ? modalCfg.zaloTemplateVi : modalCfg.zaloTemplateEn);
  const voteText = isVi ? modalCfg.voteTextVi || '' : modalCfg.voteTextEn || '';
  const consentSummary = (isVi ? consentCfg.modalSummaryVi : consentCfg.modalSummaryEn) || [];

  const titles = {
    zalo: isVi ? 'Tin nhắn mẫu gửi nhóm Zalo tầng / tháp' : 'Ready-to-Share Resident Message',
    consent: isVi ? 'Phiếu Đồng thuận Tập thể và Bản in A4' : 'Collective Consensus Sheet (Printable A4)',
    vote: isVi ? 'Nội dung đề nghị biểu quyết tại Hội nghị nhà chung cư' : 'Condominium Meeting Voting Checklist',
    receipt: isVi ? 'Hướng dẫn che thông tin nhạy cảm và Gửi biên nhận' : 'Privacy Redaction Guide & Receipt Intake',
    hnncc: isVi ? 'Mô phỏng Công cụ · Kiểm tra Ủy quyền và Đối chiếu kiểm phiếu' : 'Proxy Limit Checker & Vote Verification Demo'
  };

  const repObj = simReps.find((r) => r.id === simRep) || simReps[0];
  const capExceeded = simStatus === 'proxy' && repObj.used >= proxyCap;
  const eligibleToCount = simStatus === 'attend' || (simStatus === 'proxy' && !capExceeded);
  const addUnit = eligibleToCount && simVote === 'yes' ? 1 : 0;
  const totalUnits = baseUnits + addUnit;
  const totalArea = baseAreaSqm + (addUnit ? sampleAreaSqm : 0);
  const unitPct = totalHouseholds > 0 ? ((totalUnits / totalHouseholds) * 100).toFixed(2) : '0.00';
  const areaPct = votingBaseSqm > 0 ? ((totalArea / votingBaseSqm) * 100).toFixed(2) : '0.00';

  let liveReasonVi = '';
  let liveReasonEn = '';
  if (addUnit === 1) {
    liveReasonVi = `Đang cộng căn mô phỏng ${sampleUnitCode} (+1 căn · +${sampleAreaSqm.toLocaleString('vi-VN')} m²) vào kết quả ủng hộ.`;
    liveReasonEn = `Simulated unit ${sampleUnitCode} is currently counted (+1 unit · +${sampleAreaSqm.toLocaleString('en-US')} m²) toward approval.`;
  } else if (simStatus === 'noproxy') {
    liveReasonVi = 'Không cộng (+0): Đang bật Giới hạn đại diện khi vắng mặt và không ủy quyền (không họp và không ủy quyền).';
    liveReasonEn = 'Not counted (+0): Absent/Non-Proxy Representation Limit active (not attending & no proxy).';
  } else if (simStatus === 'pending') {
    liveReasonVi = 'Không cộng (+0): Trạng thái căn hộ đang là "Chưa xác nhận".';
    liveReasonEn = 'Not counted (+0): Unit status is currently "Unconfirmed".';
  } else if (capExceeded) {
    liveReasonVi = `Cần rà soát (+0 tạm tính mô phỏng): Đại diện đã ghi nhận ${proxyCap}/${proxyCap} chủ sở hữu; theo Điều 6.4(c) Nội quy cần đối chiếu quyền tự dự, số căn và văn bản ủy quyền trước khi kết luận hợp lệ.`;
    liveReasonEn = `Flagged for review (+0 in preview): Representative already shows ${proxyCap}/${proxyCap} owners; review attendance vs. proxies under Bylaw Sec. 6.4(c) rather than auto-concluding invalidity.`;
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
                  {consentSummary.map((line, idx) => (
                    <li key={idx}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="action-callout">
                <div className="box-kicker tone-navy">
                  {isVi ? 'Điểm ký trực tiếp và Bản in A4 sạch' : 'In-Person Signing Desk & Dedicated A4 Print'}
                </div>
                <div>{isVi ? consentCfg.modalDeskNoteVi : consentCfg.modalDeskNoteEn}</div>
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
                  <li><strong>{isVi ? 'Nên che:' : 'Redact:'}</strong> {isVi ? receiptCfg.redactVi : receiptCfg.redactEn}</li>
                  <li><strong>{isVi ? 'Giữ rõ:' : 'Keep visible:'}</strong> {isVi ? receiptCfg.keepVi : receiptCfg.keepEn}</li>
                </ul>
              </div>
              <div className="action-callout">
                <div className="box-kicker tone-navy">
                  {isVi ? 'Kênh tiếp nhận bảo mật (Không tải ảnh lên cổng tĩnh)' : 'Privacy-First Intake Channel (Zero-Backend Static Portal)'}
                </div>
                <div>{isVi ? receiptCfg.intakeVi : receiptCfg.intakeEn}</div>
              </div>
              <p className="disclaimer-note">{isVi ? receiptCfg.noteVi : receiptCfg.noteEn}</p>
            </>
          )}

          {modalType === 'hnncc' && (
            <>
              <div className="why-box">
                <div className="box-kicker tone-amber">
                  {isVi ? 'Mô phỏng kiểm tra giới hạn đại diện (không lưu số CCCD, Sổ hồng)' : 'Proxy Representation Limit Checker (No IDs / Title Scans Stored)'}
                </div>
                <div style={{ fontSize: '0.82rem' }}>
                  {isVi
                    ? `Sau khi Tổ xác thực đối chiếu 1 lần và xóa ảnh gốc, căn hộ chỉ gắn với mã ẩn danh ${sampleUnitCode} (${sampleAreaSqm.toLocaleString('vi-VN')} m²).`
                    : `After one-time verification and instant image deletion, your unit is linked only to anonymous hash ${sampleUnitCode} (${sampleAreaSqm.toLocaleString('en-US')} m²).`}
                </div>
              </div>

              <div>
                <div className="box-kicker tone-navy">
                  {isVi ? 'Bước 1 · Khóa trạng thái căn hộ (bảo vệ người vắng mặt)' : 'Step 1 · Lock Unit Status (Prevents Absentee Proxy Disputes)'}
                </div>
                <div className="compare-grid" style={{ marginTop: '6px' }}>
                  {[
                    { id: 'attend', vi: 'Tôi trực tiếp đi họp', en: 'Attending in person' },
                    { id: 'proxy', vi: 'Tôi ủy quyền cho đại diện', en: 'Granting proxy to rep' },
                    { id: 'noproxy', vi: 'Không dự họp và không ủy quyền', en: 'Not attending & no proxy' },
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
                    <strong>{isVi ? 'Giới hạn đại diện khi vắng mặt và không ủy quyền đang bật:' : 'Absent/Non-Proxy Representation Limit active:'}</strong>{' '}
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
                      ? `Bước 2 · Đối chiếu giới hạn đại diện (tối đa ${String(proxyCap).padStart(2, '0')} chủ sở hữu/đại diện${bylawClause ? ` theo ${bylawClause}` : ''})`
                      : `Step 2 · Representation Limit Check (up to ${proxyCap} owners/rep${bylawClause ? ` per ${bylawClause}` : ''})`}
                  </div>
                  <select className="input-ctrl" value={simRep} onChange={(e) => setSimRep(e.target.value)} style={{ marginTop: '6px' }}>
                    {simReps.map((r) => (
                      <option key={r.id} value={r.id}>{isVi ? r.vi : r.en}</option>
                    ))}
                  </select>
                  <p data-testid="proxy-cap-warning" style={{ margin: '8px 0 0', fontSize: '0.8rem', fontWeight: 700 }} className={capExceeded ? 'tone-rust' : 'tone-teal'}>
                    {capExceeded
                      ? (isVi
                          ? `Cần rà soát giới hạn đại diện (${proxyCap}/${proxyCap}): Đại diện này đã ghi nhận ${String(proxyCap).padStart(2, '0')} chủ sở hữu theo Điều 6.4(c) Nội quy — hãy đối chiếu quyền tự dự, số căn và văn bản ủy quyền trước khi Ban kiểm phiếu xác minh!`
                          : `Representation limit review (${proxyCap}/${proxyCap}): Representative shows ${proxyCap} owners under Bylaw Sec. 6.4(c) — review self-attendance vs. proxies without auto-concluding invalidity!`)
                      : (isVi
                          ? `Ghi nhận mô phỏng (${repObj.used + 1}/${proxyCap} chủ sở hữu) — vẫn cần Ban kiểm phiếu đối chiếu giấy ủy quyền và cách tính theo Điều 6.4(c) Nội quy.`
                          : `Simulated preview (${repObj.used + 1}/${proxyCap} owners) — subject to vote-counting review of proxy letters under Bylaw Sec. 6.4(c).`)}
                  </p>
                </div>
              )}

              <div className="compare-col">
                <div className="badge-row">
                  <span className="box-kicker tone-navy" style={{ margin: 0 }}>
                    {isVi ? 'Bước 3 · Cư dân đối chiếu độc lập kết quả kiểm phiếu (số căn hộ và diện tích biểu quyết)' : 'Step 3 · Independent Vote-Count Comparison (Units & Voting Area)'}
                  </span>
                  <code>{sampleUnitCode}</code>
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
                      {isVi ? `Số căn hộ được đại diện (/${totalHouseholds})` : `Represented Units (/${totalHouseholds})`}
                    </div>
                    <div className="exposure-val tone-navy" style={{ fontSize: '1.05rem', marginTop: '2px' }}>
                      {totalUnits} / {totalHouseholds} ({unitPct}%)
                    </div>
                  </div>
                  <div className="panel" style={{ padding: '10px', textAlign: 'center' }}>
                    <div className="disclaimer-note">
                      {isVi
                        ? `Diện tích sở hữu riêng biểu quyết (/${votingBaseSqm.toLocaleString('vi-VN')} m²)`
                        : `Private Area Voting Rights (/${votingBaseSqm.toLocaleString('en-US')} m²)`}
                    </div>
                    <div className="exposure-val tone-navy" style={{ fontSize: '1.05rem', marginTop: '2px' }}>
                      {totalArea.toLocaleString(isVi ? 'vi-VN' : 'en-US')} m² ({areaPct}%)
                    </div>
                  </div>
                </div>
                <p style={{ margin: '8px 0 0', fontSize: '0.78rem', fontWeight: 600 }} className={addUnit ? 'tone-teal' : 'tone-amber'}>
                  {isVi ? liveReasonVi : liveReasonEn}
                </p>
                <p className="disclaimer-note" style={{ marginTop: '6px' }}>
                  {isVi ? simCfg.footnoteVi : simCfg.footnoteEn}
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
