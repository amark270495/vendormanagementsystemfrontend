import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ScanLine, ZoomIn } from 'lucide-react';
import './DocumentWorkspace.css';

const visiblePageIndex = (viewport, pages) => {
  const area = viewport.getBoundingClientRect();
  let selected = 0, largest = -1;
  pages.forEach((page, index) => {
    const box = page.getBoundingClientRect();
    const visible = Math.max(0, Math.min(box.bottom, area.bottom) - Math.max(box.top, area.top));
    if (visible > largest) { largest = visible; selected = index; }
  });
  return selected;
};
const captureAnchor = viewport => {
  const pages = [...viewport.querySelectorAll('.a4-page')];
  const top = viewport.getBoundingClientRect().top;
  const index = visiblePageIndex(viewport, pages);
  const box = pages[index]?.getBoundingClientRect();
  return { index, fraction: box?.height ? Math.max(0, Math.min(1, (top - box.top) / box.height)) : 0 };
};

export default function DocumentPreviewToolbar({ viewportRef, pageCount, pageWidth = 210, children }) {
  const [zoom, setZoom] = useState('fit');
  const [scale, setScale] = useState(1);
  const [current, setCurrent] = useState(1);
  const anchor = useRef(null);
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const resize = () => {
      if (!viewport.clientWidth) return;
      const saved = anchor.current || captureAnchor(viewport);
      const style = getComputedStyle(viewport);
      const available = viewport.clientWidth - parseFloat(style.paddingLeft || 0) - parseFloat(style.paddingRight || 0);
      const next = zoom === 'fit' ? Math.min(1, Math.max(.2, available / (Number(pageWidth) * 96 / 25.4))) : Number(zoom) / 100;
      viewport.style.setProperty('--document-preview-scale', String(next));
      setScale(next);
      const page = viewport.querySelectorAll('.a4-page')[saved.index];
      if (page) {
        const box = page.getBoundingClientRect();
        viewport.scrollTo({ top: viewport.scrollTop + box.top - viewport.getBoundingClientRect().top + saved.fraction * box.height - (saved.fraction ? 0 : 18), behavior: 'auto' });
      }
      anchor.current = null;
    };
    const onScroll = () => {
      const pages = [...viewport.querySelectorAll('.a4-page')];
      const index = visiblePageIndex(viewport, pages);
      setCurrent(Math.max(1, index + 1));
    };
    resize(); onScroll();
    const observer = new ResizeObserver(resize); observer.observe(viewport);
    viewport.addEventListener('scroll', onScroll, { passive: true });
    return () => { observer.disconnect(); viewport.removeEventListener('scroll', onScroll); viewport.style.removeProperty('--document-preview-scale'); };
  }, [viewportRef, zoom, pageWidth, pageCount]);
  const goToPage = value => {
    const viewport = viewportRef.current;
    const page = viewport?.querySelectorAll('.a4-page')[value - 1];
    if (!page) return;
    viewport.scrollTo({ top: viewport.scrollTop + page.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 18, behavior: 'auto' });
    setCurrent(value);
  };
  const selected = Math.min(current, Math.max(1, pageCount));
  const changeZoom = value => { if (viewportRef.current) anchor.current = captureAnchor(viewportRef.current); setZoom(value); };
  return <div className="document-preview-controls no-print" aria-label="Document preview controls">
    <div className="document-preview-navigation">
      <button type="button" className="document-icon-button" aria-label="Previous preview page" disabled={selected <= 1} onClick={() => goToPage(selected - 1)}><ChevronLeft size={16} /></button>
      <label className="document-page-picker">Page <select aria-label="Preview page" value={selected} onChange={event => goToPage(Number(event.target.value))}>{Array.from({ length: pageCount }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select><span>of {pageCount}</span></label>
      <button type="button" className="document-icon-button" aria-label="Next preview page" disabled={selected >= pageCount} onClick={() => goToPage(selected + 1)}><ChevronRight size={16} /></button>
    </div>
    <div className="document-preview-zoom"><ZoomIn size={15} aria-hidden="true" /><select aria-label="Preview zoom" value={zoom} onChange={event => changeZoom(event.target.value)}><option value="fit">Fit width · {Math.round(scale * 100)}%</option>{[50, 75, 100, 125, 150].map(value => <option key={value} value={value}>{value}%</option>)}</select><button type="button" className="document-icon-button" title="Fit page to width" aria-label="Fit preview to width" onClick={() => changeZoom('fit')}><ScanLine size={16} /></button></div>
    {children}
  </div>;
}
