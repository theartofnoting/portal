import React from 'react';
import RichText from '../utils/renderRichText.jsx';

export default function ActionsTab({
  lang,
  siteName,
  householdsCount,
  towersCount,
  totalRights,
  rowTotal,
  residentActions,
  overview,
  doneActions,
  doneCount,
  totalActions,
  endowedActionPct,
  knownCodes,
  onToggleActionDone,
  onOpenModal,
  onNavigateTab
}) {
  const isVi = lang === 'vi';
  const pad2 = (n) => String(n).padStart(2, '0');
  const totalFaqs = (overview.faqs || []).length;

  return (
    <section id="sec-actions" className="section-block">
      <div className="actions-header-row">
        <div className="page-hero-bar">
          <div className="box-kicker tone-muted">
            {isVi
              ? `${pad2(totalActions)} việc cụ thể cho ${householdsCount} chủ sở hữu và khách thuê hợp lệ`
              : `${pad2(totalActions)} concrete actions for owners & valid tenants`}
          </div>
          <h1 className="page-hero-title">
            {isVi ? 'Cư dân làm gì ngay hôm nay?' : 'What can residents do today?'}
          </h1>
          <p className="page-hero-lead">
            {isVi
              ? 'Ưu tiên thực hiện Bước A2 (Ký Phiếu Đồng thuận — chỉ mất 3 phút). Đánh dấu từng bước để theo dõi tiến độ trên thiết bị của bạn.'
              : 'Start with priority action A2 (3 minutes). Track your completed steps locally on your device.'}
          </p>
        </div>

        {/* Goal-Gradient Progress Strip with Endowed Progress */}
        <div className="progress-card">
          <div className="progress-top">
            <div>
              <span className="badge badge-teal">
                {doneCount} / {totalActions} {isVi ? 'việc đã đánh dấu' : 'completed'}
              </span>
              <div className="goal-gradient-sub mt-6">
                {doneCount === 0
                  ? (isVi ? 'Bạn đã hoàn thành bước 0 (Xem số liệu căn hộ) · Hãy bắt đầu ngay Bước A2.' : 'Step 0 complete · Start with priority Action A2.')
                  : doneCount < totalActions
                    ? (isVi ? `Còn ${totalActions - doneCount} bước nữa để hoàn tất bộ nội dung dành cho chủ sở hữu căn hộ.` : `${totalActions - doneCount} steps remaining to complete your apartment owner checklist.`)
                    : (isVi ? `Bạn đã đánh dấu đầy đủ cả ${pad2(totalActions)} nội dung thực hiện cho chủ sở hữu căn hộ.` : `You have completed all ${pad2(totalActions)} owner actions.`)}
              </div>
            </div>
          </div>
          <div className="progress-track" aria-hidden="true">
            <div className="progress-fill" style={{ width: `${endowedActionPct}%` }} />
          </div>
        </div>
      </div>

      {/* Peak-End Completion Appreciation Banner (Shown at N/N) */}
      {doneCount === totalActions && totalActions > 0 && (
        <div className="peak-end-banner" data-testid="actions-peak-end">
          <span className="badge badge-teal w-fit">
            ✓ {isVi ? `Hoàn tất ${totalActions} / ${totalActions} bước đóng góp` : `Completed ${totalActions} / ${totalActions} Actions`}
          </span>
          <h2 className="peak-end-title">
            {isVi
              ? `Cảm ơn bạn đã chung tay bảo vệ minh bạch cho ${householdsCount} căn hộ ${siteName}`
              : `Thank you for helping protect transparency across ${householdsCount} apartment units`}
          </h2>
          <p className="action-desc">
            {isVi
              ? `Mỗi chữ ký đồng thuận và bảng đối chiếu minh bạch giúp đẩy nhanh tiến độ tổ chức Hội nghị nhà chung cư bất thường bầu đủ ${pad2(towersCount)} tháp. Bước tiếp theo tốt nhất là chia sẻ bản tóm tắt tới nhóm cư dân cùng tháp.`
              : `Every consensus signature and verified tally supports the extraordinary ${towersCount}-tower Condominium Meeting. Consider sharing the ${totalRights}-right summary with neighbors in your tower.`}
          </p>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onOpenModal('zalo')}
            >
              {isVi ? 'Sao chép tin nhắn mời hàng xóm cùng tháp' : 'Copy Neutral Neighbor Share Message'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigateTab('verify')}
            >
              {isVi ? `Tự kiểm chứng ${rowTotal} mã và SHA-256` : `Verify ${rowTotal} Codes & SHA-256`}
            </button>
          </div>
        </div>
      )}

      {/* Von Restorff Checklist: ONLY A2 uses .btn-primary */}
      <div className="action-list">
        {(residentActions.actions || []).map((act) => {
          const isDone = Boolean(doneActions[act.id]);
          const isPriority = act.id === 'A2';
          return (
            <article
              key={act.id}
              id={`action-${act.id}`}
              className={`action-card ${isPriority ? 'is-priority' : ''} ${isDone ? 'done' : ''}`}
            >
              <button
                type="button"
                className="check-box-hit"
                aria-pressed={isDone}
                aria-label={isVi ? `Đánh dấu xong ${act.id}` : `Toggle ${act.id}`}
                onClick={() => onToggleActionDone(act.id)}
              >
                <span className="check-box" aria-hidden="true">{isDone ? '✓' : ''}</span>
              </button>
              <div className="action-body">
                <div className="action-meta">
                  <span className={`badge ${isPriority ? 'badge-teal' : 'badge-neutral'}`}>{act.id}</span>
                  <span>{isVi ? act.timeVi : act.timeEn}</span>
                  <span>·</span>
                  <span className={`fw-500 ${isPriority ? 'tone-accent' : 'tone-amber'}`}>
                    {isVi ? act.tagVi : act.tagEn}
                  </span>
                </div>
                <h2 className="action-title">{isVi ? act.titleVi : act.titleEn}</h2>
                <p className="action-desc">{isVi ? act.descVi : act.descEn}</p>
                <p className="action-impact">
                  <strong>{isVi ? 'Tác động:' : 'Impact:'}</strong> {isVi ? act.impactVi : act.impactEn}
                </p>
                <div className="btn-row mt-8">
                  <button
                    type="button"
                    className={`btn btn-sm action-cta ${isPriority ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => onOpenModal(act.modalType)}
                  >
                    {isVi ? act.btnVi : act.btnEn}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Dynamic Quick FAQs */}
      <div className="section-block section-divider">
        <div>
          <div className="kicker">{isVi ? `Giải đáp nhanh ${pad2(totalFaqs)} băn khoăn phổ biến` : `${totalFaqs} Quick Resident FAQs`}</div>
          <h2 className="section-title">{isVi ? 'Hiểu đúng quyền hạn trước khi ký đồng thuận' : 'Clear Answers Before You Sign'}</h2>
        </div>
        <div className="faq-stack">
          {(overview.faqs || []).map((faq) => (
            <details key={faq.id} className="details-card">
              <summary>
                <span>{isVi ? faq.qVi : faq.qEn}</span>
                <span className="faq-toggle-icon" aria-hidden="true">+</span>
              </summary>
              <div className="details-body">
                <RichText text={isVi ? faq.aVi : faq.aEn} knownCodes={knownCodes} />
              </div>
            </details>
          ))}
        </div>
      </div>

      {/* Guardrails */}
      <div className="section-block section-divider">
        <div className="guardrail-grid">
          <div className="guardrail-box">
            <div className="box-kicker tone-accent">{isVi ? 'Bảo vệ thông tin cá nhân' : 'Privacy-First Static Architecture'}</div>
            <p className="guardrail-text">
              {isVi
                ? 'Cổng thông tin hoàn toàn tĩnh, không máy chủ lưu số CCCD, Sổ hồng hay số điện thoại; kiểm tra mã băm SHA-256 chạy trực tiếp trên trình duyệt.'
                : 'Static architecture storing no personal IDs, ownership certificates, or phone numbers; SHA-256 verification runs locally in your browser.'}
            </p>
          </div>
          <div className="guardrail-box">
            <div className="box-kicker tone-amber">{isVi ? 'Phạm vi chứng từ và nội dung cần làm rõ' : 'Evidentiary Scope & Clarifications'}</div>
            <p className="guardrail-text">
              {isVi
                ? 'Chỉ nêu dữ kiện có chứng từ đối chiếu 2 cột; không tự quy kết tội danh hình sự và không thay thế kết luận của cơ quan nhà nước.'
                : 'Presents documented side-by-side records only; strictly avoids criminal allegations or pre-judging official authority findings.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
