import React from 'react';

export default function RoadmapTab({ lang, timeline, accountability, onNavigateTarget }) {
  const isVi = lang === 'vi';
  const stages = timeline?.stages || [];
  const legend = timeline?.legend || [];
  const goal = timeline?.goal;
  const petitions = accountability?.petitions || [];

  return (
    <section id="sec-roadmap" className="section-block" aria-labelledby="roadmap-heading">
      {/* Header banner with left bronze bar */}
      <div className="roadmap-banner">
        <div>
          <div className="box-kicker tone-amber">
            {isVi ? 'Lộ trình pháp lý & Quản trị · Toàn cảnh 2023–2027' : 'Governance & Petition Roadmap · 2023–2027 Overview'}
          </div>
          <h1 id="roadmap-heading" className="section-title" style={{ marginTop: '4px' }}>
            {isVi ? 'Diễn biến kiến nghị & Lộ trình hành động của 750 hộ' : 'Resident Petition Timeline & Strategic Action Path'}
          </h1>
          <p className="section-sub">
            {isVi
              ? 'Nhìn trong 15 giây để thấy bức tranh xuyên suốt: điều gì đã xảy ra, chúng ta đang ở mốc nào, và 06 kênh cơ quan chức năng đang xử lý nhóm việc gì.'
              : 'Grasp the full picture in 15 seconds: key events so far, where residents stand today, and how the 6 statutory petitions route every issue.'}
          </p>
        </div>

        <div className="roadmap-legend" role="list" aria-label={isVi ? 'Chú giải trạng thái lộ trình' : 'Roadmap state legend'}>
          {legend.map((item) => (
            <span key={item.key} className={`legend-item legend-${item.key}`} role="listitem">
              <span className="legend-dot" aria-hidden="true" />
              <span>{isVi ? item.labelVi : item.labelEn}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Serpentine S-Curve Timeline (3x3 Grid on Desktop >=960px, 1-Col on Mobile) */}
      <div className="serpentine-wrap panel">
        <svg
          className="serpentine-svg"
          viewBox="0 0 900 540"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Completed & Current Solid Line: S1(150,90) -> S2(450,90) -> S3(750,90) -> S4(750,270) -> S5(450,270) -> S6(150,270) */}
          <path
            d="M 150 90 L 750 90 Q 820 90 820 180 Q 820 270 750 270 L 150 270"
            className="track-solid"
            fill="none"
          />
          {/* Planned Dashed Line: S6(150,270) -> S7(150,450) -> S8(450,450) -> Goal(750,450) */}
          <path
            d="M 150 270 Q 80 270 80 360 Q 80 450 150 450 L 750 450"
            className="track-dashed"
            fill="none"
          />
        </svg>

        <ol className="serpentine-grid">
          {stages.map((st) => {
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
                className={`stage-card ${statusClass} pos-r${st.row}-c${st.col}`}
                data-stage-id={st.id}
              >
                {st.isHere && (
                  <div className="here-pin">
                    <span className="here-pulse" aria-hidden="true" />
                    <span>{isVi ? st.pinVi : st.pinEn}</span>
                  </div>
                )}

                <div className="stage-head">
                  <span className="stage-step">#{String(st.step).padStart(2, '0')}</span>
                  <span className="stage-date">{isVi ? st.dateVi : st.dateEn}</span>
                </div>

                <h2 className="stage-title">{isVi ? st.titleVi : st.titleEn}</h2>
                <p className="stage-summary">{isVi ? st.summaryVi : st.summaryEn}</p>

                {Array.isArray(bullets) && bullets.length > 0 && (
                  <ul className="stage-bullets">
                    {bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}

                {Array.isArray(st.pills) && st.pills.length > 0 && (
                  <div className="stage-pills">
                    {st.pills.map((pill, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="stage-pill"
                        onClick={() => onNavigateTarget && onNavigateTarget(pill)}
                      >
                        {isVi ? pill.labelVi : pill.labelEn} →
                      </button>
                    ))}
                  </div>
                )}
              </li>
            );
          })}

          {goal && (
            <li className="stage-card stage-goal pos-r3-c3" data-stage-id="GOAL">
              <div className="stage-head">
                <span className="stage-step stage-step-goal">{isVi ? goal.labelVi : goal.labelEn}</span>
                <span className="stage-date">{isVi ? 'Đích đến' : 'Target'}</span>
              </div>
              <h2 className="stage-title">{isVi ? goal.titleVi : goal.titleEn}</h2>
              <p className="stage-summary">{isVi ? goal.descVi : goal.descEn}</p>
              <div className="stage-pills">
                <button
                  type="button"
                  className="stage-pill stage-pill-primary"
                  onClick={() => onNavigateTarget && onNavigateTarget({ targetTab: 'actions', actionId: 'A2' })}
                >
                  {isVi ? 'Tham gia 05 Việc làm ngay →' : 'Join 5 Resident Actions →'}
                </button>
              </div>
            </li>
          )}
        </ol>
      </div>

      {/* 06-Agency Petition Tracker (Linked directly to filtered Verification Explorer) */}
      <div className="section-block" style={{ marginTop: '8px' }}>
        <div>
          <div className="box-kicker tone-navy">
            {isVi ? 'Theo dõi 06 kênh kiến nghị đúng thẩm quyền' : 'Track 06 Single-Remit Agency Petitions'}
          </div>
          <h2 className="section-title">
            {isVi ? 'Mỗi cơ quan giải quyết đúng một phần việc — không gửi trùng' : 'Dedicated Accountability Channels — Zero Overlaps'}
          </h2>
          <p className="section-sub">
            {isVi
              ? 'Bấm vào từng thẻ để lọc đúng danh sách mã hồ sơ đã ẩn danh trong tab Kiểm chứng.'
              : 'Select any channel card to jump straight to its anonymized code breakdown in the Verification tab.'}
          </p>
        </div>

        <div className="tracker-grid">
          {petitions.map((pet) => {
            const totalRows = (pet.role1 || 0) + (pet.role2 || 0) + (pet.role3 || 0);
            const isPending = pet.id === 'Don_04_PC03';
            return (
              <article key={pet.id} className="tracker-card panel" data-petition-id={pet.id}>
                <div className="tracker-top">
                  <span className={`badge ${isPending ? 'badge-bronze' : 'badge-navy'}`}>
                    {isVi ? pet.statusVi : pet.statusEn}
                  </span>
                  <span className="tracker-deadline">{isVi ? pet.deadlineVi : pet.deadlineEn}</span>
                </div>

                <h3 className="tracker-title">{isVi ? pet.viName : pet.enName}</h3>

                <div className="tracker-counts">
                  <span><strong>{pet.role1}</strong> {isVi ? 'chính' : 'core'}</span>
                  <span>·</span>
                  <span><strong>{pet.role2}</strong> {isVi ? 'phụ lục' : 'annex'}</span>
                  <span>·</span>
                  <span><strong>{pet.role3}</strong> {isVi ? 'phối hợp' : 'coord.'}</span>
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
                    {isVi ? `Mở ${totalRows} dòng tại Kiểm chứng →` : `Inspect ${totalRows} rows in Verify →`}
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
