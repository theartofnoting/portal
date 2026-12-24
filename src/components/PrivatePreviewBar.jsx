import React from 'react';

export default function PrivatePreviewBar({
  lang,
  storyRegistry,
  receiptInput,
  receiptFileName,
  privateBundleError,
  showDiscrepancies,
  privateJsonInputRef,
  privateReceiptInputRef,
  onReceiptInputChange,
  onReceiptFileSelect,
  onPrivateBundleFileSelect,
  onToggleDiscrepancies,
  onUnloadPrivateBundle
}) {
  const isVi = lang === 'vi';

  return (
    <aside
      className="private-session-bar no-print"
      aria-label={isVi ? 'Phiên xem riêng cục bộ' : 'Local private preview session'}
      data-testid="private-preview-bar"
    >
      <div className="container">
        <div className="private-session-inner">
          <div>
            <span className="badge badge-gold">
              {storyRegistry
                ? (isVi
                    ? `Xem riêng cục bộ · ${storyRegistry.stories.length} hồ sơ (${storyRegistry.reviewDate})`
                    : `Local Private Preview · ${storyRegistry.stories.length} records (${storyRegistry.reviewDate})`)
                : (isVi ? 'Phiên xem riêng cục bộ · Chưa nạp gói' : 'Local Private Preview · Unloaded')}
            </span>
            {receiptFileName && (
              <span className="disclaimer-note ml-8">
                {isVi ? `Biên nhận: ${receiptFileName}` : `Receipt: ${receiptFileName}`}
              </span>
            )}
          </div>

          <div className="private-session-controls">
            <input
              type="text"
              className="input-ctrl private-sha-input"
              data-testid="private-sha-input"
              value={receiptInput}
              onChange={(e) => onReceiptInputChange(e.target.value)}
              placeholder={
                isVi
                  ? 'Mã SHA-256 (64 ký tự hex từ biên nhận độc lập)...'
                  : 'Expected 64-hex SHA-256 from independent receipt...'
              }
              aria-label={isVi ? 'Mã băm SHA-256 biên nhận độc lập' : 'Independent receipt SHA-256'}
            />

            <label className="btn btn-outline btn-sm cursor-pointer">
              {isVi ? 'Chọn tệp biên nhận' : 'Receipt File'}
              <input
                ref={privateReceiptInputRef}
                type="file"
                accept=".sha256,.txt,.json"
                data-testid="private-receipt-file-input"
                onChange={onReceiptFileSelect}
                className="sr-file-input"
              />
            </label>

            <label className="btn btn-primary btn-sm cursor-pointer">
              {storyRegistry
                ? (isVi ? 'Đổi gói JSON cục bộ' : 'Replace Local JSON')
                : (isVi ? 'Nạp JSON xem riêng' : 'Load Private JSON')}
              <input
                ref={privateJsonInputRef}
                type="file"
                accept=".json,application/json"
                data-testid="private-bundle-file-input"
                onChange={onPrivateBundleFileSelect}
                className="sr-file-input"
              />
            </label>

            {storyRegistry && (
              <>
                {storyRegistry.discrepancies.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    data-testid="private-diff-toggle"
                    onClick={onToggleDiscrepancies}
                  >
                    {isVi
                      ? `Đối chiếu bản công khai (${storyRegistry.discrepancies.length})`
                      : `Public vs Private Diff (${storyRegistry.discrepancies.length})`}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  data-testid="private-unload-btn"
                  onClick={onUnloadPrivateBundle}
                >
                  {isVi ? 'Gỡ gói riêng' : 'Unload Bundle'}
                </button>
              </>
            )}
          </div>
        </div>

        {privateBundleError && (
          <div
            className="tone-rust private-bundle-error"
            role="alert"
            data-testid="private-bundle-error"
          >
            {privateBundleError}
          </div>
        )}

        {storyRegistry && showDiscrepancies && storyRegistry.discrepancies.length > 0 && (
          <div className="private-diff-panel" data-testid="private-diff-panel">
            <strong>
              {isVi
                ? 'Báo cáo đối chiếu trường và vị trí giữa bản công khai hiện hành và gói xem riêng (dữ liệu gốc công khai được giữ nguyên):'
                : 'Field & path comparison between public dataset and private preview bundle (public source kept untouched):'}
            </strong>
            {storyRegistry.discrepancies.map((diff, idx) => (
              <div key={`${diff.issueCode}-${diff.field}-${idx}`} className="private-diff-item">
                <code>{diff.issueCode}</code> · <strong>{diff.field}</strong> —{' '}
                <span>{diff.publicLocation}: &ldquo;{diff.publicValue}&rdquo;</span> {' ↔ '}
                <span>{diff.privateLocation}: &ldquo;{diff.privateValue}&rdquo;</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
