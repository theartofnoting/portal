import React from 'react';

/** Two reading modes mapped onto the two existing routes, so links and Back keep working. */
export default function ModeSwitch({ lang, mode, onNavigateTab }) {
  const isVi = lang === 'vi';
  return (
    <div className="rx-modes" role="group" aria-label={isVi ? 'Chế độ xem' : 'Reading mode'}>
      <button type="button" aria-pressed={mode === 'quick'} onClick={() => mode !== 'quick' && onNavigateTab('reports')}>
        {isVi ? 'Đọc nhanh' : 'Quick read'}
      </button>
      <button type="button" aria-pressed={mode === 'deep'} onClick={() => mode !== 'deep' && onNavigateTab('verify')}>
        {isVi ? 'Kiểm chứng chuyên sâu' : 'Full verification'}
      </button>
    </div>
  );
}
