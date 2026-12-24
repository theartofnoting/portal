import React, { useEffect, useRef } from 'react';
import TopicCardFace from './TopicCardFace.jsx';
import { handleFocusTrapTab, restoreFocusSafely } from '../utils/focusTrap.js';

export default function CardStackLightbox({
  deck,
  slideIndex = 0,
  lang = 'vi',
  asOf = '',
  siteName = '',
  onChangeSlide,
  onClose,
  onOpenFullReport,
  onJumpCode,
  onDownloadZalo
}) {
  const shellRef = useRef(null);
  const closeBtnRef = useRef(null);
  const touchStartX = useRef(null);
  const prevFocusedRef = useRef(null);

  const isOpen = Boolean(deck);
  const totalSlides = deck?.slides?.length || 0;

  // Effect 1: Lock body scroll and manage initial focus / focus restoration ONLY on open/close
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

  // Effect 2: Keyboard navigation + focus trap (does NOT steal focus when slideIndex changes)
  useEffect(() => {
    if (!isOpen) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab') {
        handleFocusTrapTab(e, shellRef.current);
      } else if (e.key === 'ArrowRight' && totalSlides > 1) {
        e.preventDefault();
        onChangeSlide((slideIndex + 1) % totalSlides);
      } else if (e.key === 'ArrowLeft' && totalSlides > 1) {
        e.preventDefault();
        onChangeSlide((slideIndex - 1 + totalSlides) % totalSlides);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, slideIndex, totalSlides, onChangeSlide, onClose]);

  if (!deck) return null;
  const isVi = lang === 'vi';
  const nextIndex = totalSlides > 1 ? (slideIndex + 1) % totalSlides : 0;

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? deck.right.shortVi : deck.right.shortEn}
      data-testid="card-lightbox"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lightbox-shell" ref={shellRef}>
        <div className="lightbox-topbar">
          <div className="lightbox-title-group">
            <span className="lightbox-kicker">
              {isVi ? deck.right.shortVi : deck.right.shortEn}
            </span>
            <span className="lightbox-sub">
              {isVi ? deck.right.metricVi : deck.right.metricEn}
            </span>
          </div>

          <div className="lightbox-top-actions">
            {onDownloadZalo && (
              <button
                type="button"
                className="btn btn-outline btn-sm hide-xs"
                onClick={() => onDownloadZalo(deck.right)}
              >
                {isVi ? 'Tải ảnh Zalo 4:5' : 'Download 4:5 PNG'}
              </button>
            )}
            {onOpenFullReport && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenFullReport(deck.id)}
              >
                {isVi ? 'Báo cáo đầy đủ →' : 'Full Report →'}
              </button>
            )}
            <button
              ref={closeBtnRef}
              type="button"
              className="lightbox-close-btn"
              aria-label={isVi ? 'Đóng xem thẻ' : 'Close lightbox'}
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </div>

        <div className="lightbox-story-bar" aria-label={isVi ? `Tiến độ đọc ${totalSlides} trang` : `${totalSlides}-slide briefing progress`}>
          {deck.slides.map((s, idx) => (
            <div
              key={s.type}
              className={`story-seg ${idx <= slideIndex ? 'filled' : ''}`}
            />
          ))}
        </div>

        <div
          className="lightbox-stage"
          onTouchStart={(e) => {
            touchStartX.current = e.touches?.[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const dx = (e.changedTouches?.[0]?.clientX ?? 0) - touchStartX.current;
            touchStartX.current = null;
            if (dx < -40) onChangeSlide((slideIndex + 1) % totalSlides);
            else if (dx > 40) onChangeSlide((slideIndex - 1 + totalSlides) % totalSlides);
          }}
        >
          <button
            type="button"
            className="lightbox-nav-btn"
            aria-label={isVi ? 'Thẻ trước' : 'Previous card'}
            onClick={() => onChangeSlide((slideIndex - 1 + totalSlides) % totalSlides)}
          >
            ←
          </button>

          <div className="lightbox-cards-track">
            <div className="lightbox-card-active">
              <TopicCardFace
                deck={deck}
                slideIndex={slideIndex}
                mode="slide"
                lang={lang}
                asOf={asOf}
                siteName={siteName}
                onJumpCode={onJumpCode}
                onOpenFullReport={onOpenFullReport}
                onDownloadZalo={onDownloadZalo}
              />
            </div>

            {totalSlides > 1 && (
              <button
                type="button"
                className="lightbox-card-peek"
                aria-label={isVi ? 'Chuyển sang thẻ tiếp theo' : 'Advance to next card'}
                onClick={() => onChangeSlide(nextIndex)}
              >
                <TopicCardFace
                  deck={deck}
                  slideIndex={nextIndex}
                  mode="slide"
                  lang={lang}
                  asOf={asOf}
                  siteName={siteName}
                />
              </button>
            )}
          </div>

          <button
            type="button"
            className="lightbox-nav-btn"
            aria-label={isVi ? 'Thẻ tiếp theo' : 'Next card'}
            onClick={() => onChangeSlide((slideIndex + 1) % totalSlides)}
          >
            →
          </button>
        </div>

        <div className="lightbox-footer">
          <div className="lightbox-counter" data-testid="lightbox-counter">
            {slideIndex + 1} / {totalSlides}
          </div>
          <div className="lightbox-dots" role="tablist" aria-label={isVi ? 'Chọn trang thẻ' : 'Choose slide'}>
            {deck.slides.map((s, idx) => (
              <button
                key={s.type}
                type="button"
                role="tab"
                aria-selected={idx === slideIndex}
                aria-label={`${isVi ? 'Thẻ' : 'Slide'} ${idx + 1}`}
                className={`lightbox-dot ${idx === slideIndex ? 'active' : ''}`}
                onClick={() => onChangeSlide(idx)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
