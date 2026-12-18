import React from 'react';

function renderStageNode(st, isVi, onNavigateTarget) {
  const bullets = isVi ? st.bulletsVi : st.bulletsEn;
  const statusClass =
    st.status === 'active'
      ? 'stage-active'
      : st.status === 'planned'
        ? 'stage-planned'
        : 'stage-done';

  return (
    <li
      key={st.id}
      className={`serp-node ${statusClass} serp-col-${st.col}`}
      data-stage-id={st.id}
    >
      <div className="serp-node-head">
        {st.isHere && (
          <div className="here-pin">
            <span className="here-pulse" aria-hidden="true" />
            <span>{isVi ? st.pinVi : st.pinEn}</span>
          </div>
        )}
        <span className="serp-circle" aria-label={`Step ${st.step}`}>
          {st.step}
        </span>
      </div>

      <div className="serp-body">
        <div className="serp-date-row">
          <span className="serp-date">{isVi ? st.dateVi : st.dateEn}</span>
          {st.status === 'active' && (
            <span className="serp-status-chip serp-status-active">
              {isVi ? 'Đang thực hiện' : 'In progress'}
            </span>
          )}
          {st.status === 'planned' && (
            <span className="serp-status-chip serp-status-planned">
              {isVi ? 'Dự kiến' : 'Planned'}
            </span>
          )}
        </div>

        <h3 className="serp-title">{isVi ? st.titleVi : st.titleEn}</h3>
        <p className="serp-summary">{isVi ? st.summaryVi : st.summaryEn}</p>

        {Array.isArray(bullets) && bullets.length > 0 && (
          <ul className="serp-bullets">
            {bullets.map((b, idx) => (
              <li key={idx}>{b}</li>
            ))}
          </ul>
        )}

        {Array.isArray(st.pills) && st.pills.length > 0 && (
          <div className="serp-pills">
            {st.pills.map((pill, idx) => (
              <button
                key={idx}
                type="button"
                className="serp-pill"
                onClick={() => onNavigateTarget && onNavigateTarget(pill)}
              >
                <span className="serp-pill-icon" aria-hidden="true" />
                <span>{isVi ? pill.labelVi : pill.labelEn}</span>
                <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

export function SerpentineTimeline({ lang = 'vi', timeline, totalActions = 0, onNavigateTarget }) {
  const isVi = lang === 'vi';
  const stages = timeline?.stages || [];
  const legend = timeline?.legend || [];
  const goal = timeline?.goal;
  const actionCountLabel = String(totalActions).padStart(2, '0');

  const row1 = stages.filter((s) => s.row === 1);
  const row2 = stages.filter((s) => s.row === 2);
  const row3 = stages.filter((s) => s.row === 3);

  return (
    <div className="serp-container">
      <div className="roadmap-legend" role="list" aria-label={isVi ? 'Chú giải trạng thái lộ trình' : 'Roadmap state legend'}>
        {legend.map((item) => (
          <span key={item.key} className={`legend-item legend-${item.key}`} role="listitem">
            <span className="legend-dot" aria-hidden="true" />
            <span>{isVi ? item.labelVi : item.labelEn}</span>
          </span>
        ))}
      </div>

      <div className="serp-timeline">
        {/* ROW 1: Left-to-Right (S1 -> S2 -> S3) + Right U-Turn */}
        <ol className="serp-row serp-row-1 serp-row-ltr" aria-label={isVi ? 'Giai đoạn 1 đến 3' : 'Stages 1 to 3'}>
          <li className="serp-rail serp-rail-solid-r1" aria-hidden="true" />
          <li className="serp-uturn serp-turn-right" aria-hidden="true" />
          {row1.map((st) => renderStageNode(st, isVi, onNavigateTarget))}
        </ol>

        {/* ROW 2: Right-to-Left on Desktop (S4 -> S5 -> S6), Chronological on Mobile + Left Dashed U-Turn */}
        <ol className="serp-row serp-row-2 serp-row-rtl" aria-label={isVi ? 'Giai đoạn 4 đến 6' : 'Stages 4 to 6'}>
          <li className="serp-rail serp-rail-solid-r2" aria-hidden="true" />
          <li className="serp-rail serp-rail-dashed-r2" aria-hidden="true" />
          <li className="serp-uturn serp-turn-left" aria-hidden="true" />
          {row2.map((st) => renderStageNode(st, isVi, onNavigateTarget))}
        </ol>

        {/* ROW 3: Left-to-Right (S7 -> S8 -> GOAL) */}
        <ol className="serp-row serp-row-3 serp-row-ltr serp-row-last" aria-label={isVi ? 'Giai đoạn 7 đến Mục tiêu' : 'Stages 7 to Goal'}>
          <li className="serp-rail serp-rail-dashed-r3" aria-hidden="true" />
          {row3.map((st) => renderStageNode(st, isVi, onNavigateTarget))}

          {goal && (
            <li className="serp-node serp-col-3 serp-goal-wrap" data-stage-id="GOAL">
              <div className="serp-goal">
                <div className="serp-goal-head">
                  <span className="serp-goal-kicker">{isVi ? goal.labelVi : goal.labelEn}</span>
                  <span className="serp-goal-target">{isVi ? 'Đích đến' : 'Target'}</span>
                </div>
                <h3 className="serp-goal-title">{isVi ? goal.titleVi : goal.titleEn}</h3>
                <p className="serp-goal-desc">{isVi ? goal.descVi : goal.descEn}</p>
                <div className="serp-pills" style={{ marginTop: '12px' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onNavigateTarget && onNavigateTarget({ targetTab: 'actions', actionId: 'A2' })}
                  >
                    {isVi ? `Tham gia ${actionCountLabel} Việc làm ngay →` : `Join ${totalActions} Resident Actions →`}
                  </button>
                </div>
              </div>
            </li>
          )}
        </ol>
      </div>
    </div>
  );
}

export default function RoadmapTab({ lang, timeline, accountability, config, totalActions = 0, rowTotal = 0, onNavigateTarget }) {
  const isVi = lang === 'vi';
  const petitions = accountability?.petitions || [];
  const stages = timeline?.stages || [];
  const activeIdx = stages.findIndex((s) => s.status === 'active' || s.isHere);
  const activeStage = activeIdx >= 0 ? stages[activeIdx] : null;
  const completedOrCurrent = activeIdx >= 0 ? activeIdx + 1 : stages.length;
  const totalStages = Math.max(1, stages.length);
  const roadmapPct = Math.round((completedOrCurrent / totalStages) * 100);
  const remainingSteps = Math.max(0, totalStages - completedOrCurrent);
  const horizon = timeline?.horizon || '';
  const households = config?.households || '';
  const petitionCountLabel = String(petitions.length).padStart(2, '0');
  const effectiveRowTotal = rowTotal || accountability?.totalRows || 0;

  return (
    <section id="sec-roadmap" className="section-block" aria-labelledby="roadmap-heading">
      <div className="page-hero-bar">
        <div className="box-kicker tone-muted">
          {isVi ? `Lộ trình pháp lý và quản trị · Toàn cảnh ${horizon}` : `GOVERNANCE & PETITION TIMELINE · ${horizon}`}
        </div>
        <h1 id="roadmap-heading" className="page-hero-title">
          {isVi ? `Diễn biến kiến nghị và Tiến trình ${petitionCountLabel} Đơn` : `Petition Timeline & ${petitionCountLabel}-Agency Tracker`}
        </h1>
        <p className="page-hero-lead">
          {isVi
            ? `Toàn cảnh các mốc sự kiện đã xảy ra, vị trí hiện tại của ${households} căn hộ và ${petitionCountLabel} nhóm kiến nghị được phân định theo đúng thẩm quyền từng cơ quan.`
            : `Key governance milestones to date, where ${households} apartment units stand today, and the ${petitionCountLabel} formal petitions grouped by the responsibilities of each authority.`}
        </p>
      </div>

      {/* Goal-Gradient Progress Strip */}
      <div className="goal-gradient-strip" data-testid="roadmap-progress">
        <div className="goal-gradient-head">
          <div>
            <div className="goal-gradient-kicker">
              {isVi
                ? `TIẾN ĐỘ LỘ TRÌNH · ĐÃ ĐI QUA ${completedOrCurrent} / ${totalStages} CHẶNG (${roadmapPct}%)`
                : `ROADMAP PROGRESS · ${completedOrCurrent} / ${totalStages} STAGES (${roadmapPct}%)`}
            </div>
            <div className="goal-gradient-sub">
              {isVi
                ? `Đang ở Bước ${completedOrCurrent}/${totalStages} (${activeStage?.titleVi || ''}) — còn ${remainingSteps} bước tới mục tiêu.`
                : `Currently at Step ${completedOrCurrent}/${totalStages} (${activeStage?.titleEn || ''}) — ${remainingSteps} steps left to target.`}
            </div>
          </div>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${roadmapPct}%` }} />
        </div>
      </div>

      <SerpentineTimeline
        lang={lang}
        timeline={timeline}
        totalActions={totalActions}
        onNavigateTarget={onNavigateTarget}
      />

      {/* Agency Petition Tracker (Linked directly to filtered Verification Explorer) */}
      <div className="section-block section-divider">
        <div>
          <div className="kicker">
            {isVi ? `Theo dõi ${petitionCountLabel} nhóm kiến nghị đúng thẩm quyền` : `TRACK ${petitionCountLabel} SINGLE-REMIT AGENCY PETITIONS`}
          </div>
          <h2 className="section-title">
            {isVi ? 'Mỗi cơ quan giải quyết đúng một phần việc — không gửi trùng' : 'Dedicated Accountability Channels — Zero Overlaps'}
          </h2>
          <p className="section-sub">
            {isVi
              ? `Bấm vào từng thẻ để lọc đúng danh sách mã hồ sơ đã ẩn danh trong Kho tra cứu ${effectiveRowTotal} mã.`
              : 'Select any petition card to jump straight to its anonymized code breakdown in the Verification Archive.'}
          </p>
        </div>

        <div className="tracker-grid">
          {petitions.map((pet) => {
            const totalRows = (pet.role1 || 0) + (pet.role2 || 0) + (pet.role3 || 0);
            const isPending = Boolean(pet.pendingApproval) || /chờ duyệt|chờ cư dân|pending/i.test(`${pet.statusVi || ''} ${pet.statusEn || ''}`);
            return (
              <article key={pet.id} className="tracker-card panel" data-petition-id={pet.id}>
                <div className="tracker-top">
                  <span className={`badge ${isPending ? 'badge-bronze' : 'badge-gold'}`}>
                    {isVi ? pet.statusVi : pet.statusEn}
                  </span>
                  <span className="tracker-deadline">{isVi ? pet.deadlineVi : pet.deadlineEn}</span>
                </div>

                <h3 className="tracker-title">{isVi ? pet.viName : pet.enName}</h3>

                <div className="tracker-counts">
                  <span><strong>{pet.role1}</strong> {isVi ? 'nội dung kiến nghị chính' : 'primary items'}</span>
                  <span>·</span>
                  <span><strong>{pet.role2}</strong> {isVi ? 'chứng cứ bổ sung' : 'supporting'}</span>
                  <span>·</span>
                  <span><strong>{pet.role3}</strong> {isVi ? 'phối hợp xác minh' : 'coordinated'}</span>
                </div>

                <div className="tracker-field">
                  <span className="tracker-label">{isVi ? 'Vấn đề cần làm rõ:' : 'Core issue:'}</span>
                  <span>{isVi ? pet.problemVi : pet.problemEn}</span>
                </div>

                <div className="tracker-field">
                  <span className="tracker-label">{isVi ? 'Kiến nghị cụ thể:' : 'Action requested:'}</span>
                  <span>{isVi ? pet.askVi : pet.askEn}</span>
                </div>

                <div className="tracker-foot">
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => onNavigateTarget && onNavigateTarget({ targetTab: 'verify', petId: pet.id })}
                  >
                    {isVi ? `Mở ${totalRows} dòng tại Kho tra cứu →` : `Inspect ${totalRows} rows in Verifier →`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
