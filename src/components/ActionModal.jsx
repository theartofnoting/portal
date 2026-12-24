import React, { useEffect, useRef, useState } from 'react';
import { handleFocusTrapTab, restoreFocusSafely } from '../utils/focusTrap.js';
import { computeProxySimulation } from '../utils/portalLogic.js';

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
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const prevFocusedRef = useRef(null);

  const isOpen = Boolean(modalType);

  useEffect(() => {
    if (!isOpen) return undefined;
    prevFocusedRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      restoreFocusSafely(prevFocusedRef.current);
      prevFocusedRef.current = null;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab') {
        handleFocusTrapTab(e, dialogRef.current);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!modalType) return null;
  const isVi = lang === 'vi';

  const modalCfg = modals || {};
  const consentCfg = modalCfg.consentSheet || {};
  const receiptCfg = modalCfg.receiptGuide || {};
  const simCfg = modalCfg.hnnccSim || {};

  const sim = computeProxySimulation({
    simStatus,
    simRep,
    simVote,
    config,
    simCfg
  });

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

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal-box" ref={dialogRef}>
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
              <div className="btn-row btn-row-end">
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
                <ul className="rich-list mt-8">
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
              <div className="btn-row btn-row-end">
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
              <pre className="compare-col pre-wrap-plain">
                {voteText}
              </pre>
              <div className="btn-row btn-row-end">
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
                <ul className="rich-list mt-8">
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
                <div className="text-sm-body">
                  {isVi
                    ? `Sau khi Tổ xác thực đối chiếu 1 lần và xóa ảnh gốc, căn hộ chỉ gắn với mã ẩn danh ${sim.sampleUnitCode} (${sim.sampleAreaSqm.toLocaleString('vi-VN')} m²).`
                    : `After one-time verification and instant image deletion, your unit is linked only to anonymous hash ${sim.sampleUnitCode} (${sim.sampleAreaSqm.toLocaleString('en-US')} m²).`}
                </div>
              </div>

              <div>
                <div className="box-kicker tone-navy">
                  {isVi ? 'Bước 1 · Khóa trạng thái căn hộ (bảo vệ người vắng mặt)' : 'Step 1 · Lock Unit Status (Prevents Absentee Proxy Disputes)'}
                </div>
                <div className="compare-grid mt-6">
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
                  <p className="sim-note-teal tone-teal">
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
                      ? `Bước 2 · Đối chiếu giới hạn đại diện (tối đa ${String(sim.proxyCap).padStart(2, '0')} chủ sở hữu/đại diện${sim.bylawClause ? ` theo ${sim.bylawClause}` : ''})`
                      : `Step 2 · Representation Limit Check (up to ${sim.proxyCap} owners/rep${sim.bylawClause ? ` per ${sim.bylawClause}` : ''})`}
                  </div>
                  <select
                    className="input-ctrl mt-6"
                    value={simRep}
                    onChange={(e) => setSimRep(e.target.value)}
                    aria-label={isVi ? 'Chọn đại diện ủy quyền mô phỏng' : 'Select simulated proxy representative'}
                  >
                    {sim.simReps.map((r) => (
                      <option key={r.id} value={r.id}>{isVi ? r.vi : r.en}</option>
                    ))}
                  </select>
                  <p
                    data-testid="proxy-cap-warning"
                    className={`sim-cap-warning ${sim.capExceeded ? 'tone-rust' : 'tone-teal'}`}
                  >
                    {sim.capExceeded
                      ? (isVi
                          ? `Cần rà soát giới hạn đại diện (${sim.proxyCap}/${sim.proxyCap}): Đại diện này đã ghi nhận ${String(sim.proxyCap).padStart(2, '0')} chủ sở hữu theo ${sim.bylawClauseVi} — hãy đối chiếu quyền tự dự, số căn và văn bản ủy quyền trước khi Ban kiểm phiếu xác minh!`
                          : `Representation limit review (${sim.proxyCap}/${sim.proxyCap}): Representative shows ${sim.proxyCap} owners under ${sim.bylawClauseEn} — review self-attendance vs. proxies without auto-concluding invalidity!`)
                      : (isVi
                          ? `Ghi nhận mô phỏng (${sim.repObj.used + 1}/${sim.proxyCap} chủ sở hữu) — vẫn cần Ban kiểm phiếu đối chiếu giấy ủy quyền và cách tính theo ${sim.bylawClauseVi}.`
                          : `Simulated preview (${sim.repObj.used + 1}/${sim.proxyCap} owners) — subject to vote-counting review of proxy letters under ${sim.bylawClauseEn}.`)}
                  </p>
                </div>
              )}

              <div className="compare-col">
                <div className="badge-row">
                  <span className="box-kicker tone-navy m-0">
                    {isVi ? 'Bước 3 · Cư dân đối chiếu độc lập kết quả kiểm phiếu (số căn hộ và diện tích biểu quyết)' : 'Step 3 · Independent Vote-Count Comparison (Units & Voting Area)'}
                  </span>
                  <code>{sim.sampleUnitCode}</code>
                </div>
                <div className="btn-row mt-8 align-center">
                  <span className="disclaimer-note">{isVi ? 'Thử chọn kiểm toán độc lập mới:' : 'Sample motion — New independent auditor:'}</span>
                  <button type="button" className={`btn btn-sm ${simVote === 'yes' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSimVote('yes')}>
                    {isVi ? 'Đồng ý' : 'Approve'}
                  </button>
                  <button type="button" className={`btn btn-sm ${simVote === 'no' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSimVote('no')}>
                    {isVi ? 'Không đồng ý' : 'Reject'}
                  </button>
                </div>
                <div className="compare-grid mt-10">
                  <div className="panel sim-stat-panel">
                    <div className="disclaimer-note">
                      {isVi ? `Số căn hộ được đại diện (/${sim.totalHouseholds})` : `Represented Units (/${sim.totalHouseholds})`}
                    </div>
                    <div className="exposure-val tone-navy sim-stat-val">
                      {sim.totalUnits} / {sim.totalHouseholds} ({sim.unitPct}%)
                    </div>
                  </div>
                  <div className="panel sim-stat-panel">
                    <div className="disclaimer-note">
                      {isVi
                        ? `Diện tích sở hữu riêng biểu quyết (/${sim.votingBaseSqm.toLocaleString('vi-VN')} m²)`
                        : `Private Area Voting Rights (/${sim.votingBaseSqm.toLocaleString('en-US')} m²)`}
                    </div>
                    <div className="exposure-val tone-navy sim-stat-val">
                      {sim.totalArea.toLocaleString(isVi ? 'vi-VN' : 'en-US')} m² ({sim.areaPct}%)
                    </div>
                  </div>
                </div>
                <p className={`sim-reason-text ${sim.addUnit ? 'tone-teal' : 'tone-amber'}`}>
                  {isVi ? sim.liveReasonVi : sim.liveReasonEn}
                </p>
                <p className="disclaimer-note mt-6">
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
