import React, { useLayoutEffect, useRef, useState } from 'react';
import { Move } from 'lucide-react';
import { bounded, constrainLogo, constrainMargins, finite, normalizeBlockLayout, pageMetrics, resizeBox } from './documentLayoutGeometry';
import './DocumentPageTuning.css';

const HANDLES = { nw: 'top left', n: 'top', ne: 'top right', e: 'right', se: 'bottom right', s: 'bottom', sw: 'bottom left', w: 'left' };
const boxStyle = box => ({ left: `${box.x}mm`, top: `${box.y}mm`, width: `${box.width}mm`, height: `${box.height}mm` });

export default function DocumentPageTuning({ pageRef, page, config, selectedBlockId, selection, onSelect, onStyleChange, onBlockLayoutChange, onBegin, onEnd }) {
  const [geometry, setGeometry] = useState(null);
  const drag = useRef(null);
  const queued = useRef(null);
  const frame = useRef(null);
  const metrics = pageMetrics(config);

  useLayoutEffect(() => {
    const element = pageRef.current;
    if (!element) return undefined;
    const measure = () => {
      const outer = element.getBoundingClientRect(), scale = outer.width / metrics.width;
      if (!scale) return;
      const bounds = node => {
        if (!node) return null;
        const rect = node.getBoundingClientRect();
        return { x: (rect.left - outer.left) / scale, y: (rect.top - outer.top) / scale, width: rect.width / scale, height: rect.height / scale };
      };
      const selected = [...element.querySelectorAll('[data-layout-block-id]')].find(node => node.dataset.layoutBlockId === selectedBlockId);
      const next = { logo: bounds(element.querySelector('.page-header img')), footer: bounds(element.querySelector('.page-footer')), block: bounds(selected) };
      setGeometry(current => JSON.stringify(current) === JSON.stringify(next) ? current : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element); const body = element.querySelector('.page-body'); if (body) observer.observe(body);
    const selected = [...element.querySelectorAll('[data-layout-block-id]')].find(node => node.dataset.layoutBlockId === selectedBlockId); if (selected) observer.observe(selected);
    const image = element.querySelector('.page-header img'); image?.addEventListener('load', measure);
    window.addEventListener('resize', measure);
    return () => { observer.disconnect(); image?.removeEventListener('load', measure); window.removeEventListener('resize', measure); };
  }, [pageRef, config, page.blocks, selectedBlockId, metrics.width]);

  const deliver = value => {
    if (!value) return;
    if (value.kind === 'block') onBlockLayoutChange(value.id, value.layout);
    else onStyleChange(value.patch);
  };
  const flush = () => { cancelAnimationFrame(frame.current); const value = queued.current; queued.current = null; deliver(value); };
  const update = (session, dx, dy, shift = false) => {
    const { kind, handle, box, initial, block } = session;
    if (kind === 'logo') return { patch: constrainLogo(initial, resizeBox(box, dx, dy, handle, initial.logoLockAspectRatio !== false || shift)) };
    if (kind === 'footer') {
      if (handle === 'move') return { patch: { footerBottom: bounded(finite(initial.footerBottom, 7.5) - dy, 0, metrics.bottom - box.height) } };
      return { patch: { footerInset: bounded((metrics.width - box.width - dx) / 2, 0, (metrics.width - 40) / 2) } };
    }
    if (kind === 'margin') {
      const delta = { marginLeft: dx, marginRight: -dx, marginTop: dy, marginBottom: -dy }[handle];
      const minimum = geometry?.logo ? Math.min(80, geometry.logo.y + geometry.logo.height + 2) : 5;
      return { patch: constrainMargins(initial, { [handle]: finite(initial[handle], 25.4) + delta }, minimum) };
    }
    const changed = resizeBox(box, dx, dy, handle, false);
    const bodyWidth = metrics.width - metrics.left - metrics.right;
    const layout = { ...(block.layout || {}) };
    layout.indentLeft = bounded(changed.x - metrics.left, 0, bodyWidth - 10);
    layout.width = bounded(changed.width, 10, bodyWidth - layout.indentLeft - finite(layout.indentRight));
    if (handle === 'move' || handle.includes('n')) layout.spaceBefore = bounded(finite(block.layout?.spaceBefore) + changed.y - box.y, 0, 120);
    if (handle !== 'move') layout.minHeight = bounded(changed.height, 0, metrics.height - metrics.top - metrics.bottom);
    return { kind: 'block', id: block.id, layout: normalizeBlockLayout(layout, initial) };
  };
  const sessionFor = (kind, handle) => ({
    kind, handle, initial: { ...config },
    block: page.blocks.find(block => block.id === selectedBlockId),
    box: kind === 'logo' ? geometry.logo : kind === 'footer' ? geometry.footer : kind === 'block' ? geometry.block : null,
  });
  const start = (kind, handle, event) => {
    if (event.button !== 0) return;
    event.preventDefault(); event.stopPropagation(); event.currentTarget.focus({ preventScroll: true });
    onSelect(kind, page.id, kind === 'block' ? selectedBlockId : null);
    onBegin();
    const outer = pageRef.current.getBoundingClientRect();
    drag.current = { ...sessionFor(kind, handle), target: event.currentTarget, pointer: event.pointerId, x: event.clientX, y: event.clientY, scale: outer.width / metrics.width, changed: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = event => {
    const session = drag.current;
    if (!session || session.pointer !== event.pointerId) return;
    const dx = (event.clientX - session.x) / session.scale, dy = (event.clientY - session.y) / session.scale;
    if (Math.abs(dx) + Math.abs(dy) < .05) return;
    session.changed = true;
    queued.current = update(session, dx, dy, event.shiftKey);
    cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(flush);
  };
  const finish = cancel => {
    const session = drag.current; if (!session) return;
    drag.current = null;
    if (cancel) { cancelAnimationFrame(frame.current); queued.current = null; }
    else flush();
    if (session.target.hasPointerCapture(session.pointer)) session.target.releasePointerCapture(session.pointer);
    onEnd({ cancel, changed: session.changed });
  };
  const keys = (kind, handle, event) => {
    if (event.key === 'Escape' && drag.current) { event.preventDefault(); event.stopPropagation(); finish(true); return; }
    const deltas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (!deltas[event.key]) return;
    event.preventDefault(); event.stopPropagation();
    const amount = event.shiftKey ? 5 : .5;
    onSelect(kind, page.id, kind === 'block' ? selectedBlockId : null); onBegin();
    deliver(update(sessionFor(kind, handle), deltas[event.key][0] * amount, deltas[event.key][1] * amount, event.shiftKey));
    onEnd({ changed: true });
  };
  const events = (kind, handle) => ({ onPointerDown: event => start(kind, handle, event), onPointerMove: move, onPointerUp: () => finish(false), onPointerCancel: () => finish(true), onKeyDown: event => keys(kind, handle, event) });
  const handles = kind => Object.entries(HANDLES).map(([key, label]) => <button type="button" key={key} className={`tuning-resize-handle tuning-handle-${key}`} aria-label={`Resize ${kind === 'logo' ? 'logo' : 'text block'} ${label}`} title={`Resize ${label}. Arrow keys: 0.5 mm; Shift: 5 mm.`} {...events(kind, key)} />);
  if (!geometry) return null;
  const active = selection?.pageId === page.id ? selection.kind : null;
  return <div className="page-tuning-overlay no-print" data-layout-ui="true" aria-label="On-page layout controls">
    <div className="tuning-ruler-horizontal" aria-hidden="true"/><div className="tuning-ruler-vertical" aria-hidden="true"/>
    <div className="tuning-margin-guide horizontal" style={{ top: `${metrics.top}mm` }}/><div className="tuning-margin-guide horizontal" style={{ top: `${metrics.height - metrics.bottom}mm` }}/><div className="tuning-margin-guide vertical" style={{ left: `${metrics.left}mm` }}/><div className="tuning-margin-guide vertical" style={{ left: `${metrics.width - metrics.right}mm` }}/>
    {[['marginLeft','left',metrics.left,7,'L'],['marginRight','right',metrics.width-metrics.right,7,'R'],['marginTop','top',5,metrics.top,'T'],['marginBottom','bottom',5,metrics.height-metrics.bottom,'B']].map(([key,label,x,y,letter])=><button key={key} type="button" className={`tuning-margin-handle ${key==='marginLeft'||key==='marginRight'?'horizontal':'vertical'}`} style={{left:`${x}mm`,top:`${y}mm`}} aria-label={`Drag ${label} page margin`} title={`${label} margin ${finite(config[key],25.4)} mm. Drag or use arrow keys.`} {...events('margin',key)}>{letter}<span>{finite(config[key],25.4).toFixed(1)}</span></button>)}
    {geometry.logo && <div className={`tuning-object-frame tuning-logo-frame ${active==='logo'?'is-active':''}`} style={boxStyle(geometry.logo)}><button type="button" className="tuning-object-move-area" aria-label="Move company logo" title="Drag company logo. Arrow keys move 0.5 mm; Shift moves 5 mm." {...events('logo','move')}/>{active==='logo'&&<><span className="tuning-size-label">Logo {geometry.logo.width.toFixed(1)} × {geometry.logo.height.toFixed(1)} mm</span>{handles('logo',geometry.logo)}</>}</div>}
    {geometry.block && active==='block' && <div className="tuning-object-frame tuning-block-frame is-active" style={boxStyle(geometry.block)}><button type="button" className="tuning-block-move" aria-label="Move selected text block" title="Move within text flow; vertical movement changes spacing before the block." {...events('block','move')}><Move size={13}/><span>Move text</span></button><span className="tuning-size-label">{geometry.block.width.toFixed(1)} × {geometry.block.height.toFixed(1)} mm</span>{handles('block',geometry.block)}</div>}
    {geometry.footer && <div className={`tuning-object-frame tuning-footer-frame ${active==='footer'?'is-active':''}`} style={boxStyle(geometry.footer)}><button type="button" className="tuning-object-move-area" aria-label="Move page footer" title="Drag vertically within the bottom margin." {...events('footer','move')}/>{active==='footer'&&<><span className="tuning-size-label">Footer</span><button type="button" className="tuning-resize-handle tuning-handle-e" aria-label="Resize footer width" {...events('footer','e')}/></>}</div>}
  </div>;
}
