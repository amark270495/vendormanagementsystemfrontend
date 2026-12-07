import React from 'react';

const LINE_STYLES = ['solid', 'dashed', 'dotted', 'double'];
const number = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value)));
const label = (text, children) => <label className="editor-field">{text}{children}</label>;
const choice = (name, value, options, change) => label(name, <select aria-label={name} value={value} onChange={event => change(event.target.value)}>{options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>);
const numeric = (name, value, min, max, step, change) => label(name, <input aria-label={name} type="number" value={value} min={min} max={max} step={step} onChange={event => change(clamp(event.target.value, min, max))} />);
const alignments = [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']];

export function DocumentLayoutControls({ template, updateStyle, updateTemplate }) {
  const s = template.styleConfig;
  const width = number(s.pageWidth, 210), height = number(s.pageHeight, 297);
  const presets = { a4: [210, 297], letter: [215.9, 279.4], legal: [215.9, 355.6] };
  const preset = Object.entries(presets).find(([, size]) => Math.abs(Math.min(width, height) - size[0]) < .2 && Math.abs(Math.max(width, height) - size[1]) < .2)?.[0] || 'custom';
  const setPage = (w, h) => updateTemplate(current => ({ ...current, styleConfig: { ...current.styleConfig, pageWidth: w, pageHeight: h } }));
  return <>
    <div className="editor-grid-2">
      {choice('Paper size', preset, [['a4', 'A4'], ['letter', 'US Letter'], ['legal', 'US Legal'], ['custom', 'Custom']], value => {
        const size = presets[value]; if (size) setPage(...(width > height ? [...size].reverse() : size));
      })}
      {choice('Orientation', width > height ? 'landscape' : 'portrait', [['portrait', 'Portrait'], ['landscape', 'Landscape']], value => setPage(...(value === 'landscape' ? [Math.max(width, height), Math.min(width, height)] : [Math.min(width, height), Math.max(width, height)])))}
      {numeric('Page width (mm)', width, 100, 400, .1, value => updateStyle('pageWidth', value))}
      {numeric('Page height (mm)', height, 100, 600, .1, value => updateStyle('pageHeight', value))}
    </div>
    <p className="editor-muted">Move blocks between pages with Previous Page / Next Page. Keep MSA + WO at seven pages and Referral + PO at eight for signing.</p>
    <h4 className="editor-layout-heading">Company logo position</h4>
    <div className="editor-grid-2">
      {numeric('Logo maximum height (mm)', number(s.logoMaxHeight, 18), 1, 60, .1, value => updateStyle('logoMaxHeight', value))}
      {numeric('Header from top (mm)', number(s.headerTop, 5.8), 0, 80, .1, value => updateStyle('headerTop', value))}
      {choice('Logo alignment', s.logoAlignment || 'center', alignments, value => updateStyle('logoAlignment', value))}
    </div>
    {number(s.headerTop, 5.8) + number(s.logoMaxHeight, 18) > number(s.marginTop, 25.4) && <p className="editor-layout-warning">The header can extend into the body. Increase the top margin or reduce the logo height.</p>}
    <h4 className="editor-layout-heading">Footer position and line</h4>
    <div className="editor-grid-2">
      {numeric('Footer from bottom (mm)', number(s.footerBottom, 7.5), 0, 60, .1, value => updateStyle('footerBottom', value))}
      {numeric('Footer side inset (mm)', number(s.footerInset, 15), 0, 80, .1, value => updateStyle('footerInset', value))}
      {numeric('Footer text gap (mm)', number(s.footerPadding, 1.1), 0, 20, .1, value => updateStyle('footerPadding', value))}
      {choice('Footer alignment', s.footerAlignment || (template.templateFamily === 'referral' ? 'center' : 'left'), alignments, value => updateStyle('footerAlignment', value))}
      {choice('Footer line style', s.footerRuleStyle || 'solid', [['none', 'No line'], ...LINE_STYLES.map(value => [value, value])], value => updateStyle('footerRuleStyle', value))}
      {label('Footer text colour', <input type="color" value={s.footerTextColor || '#000000'} onChange={event => updateStyle('footerTextColor', event.target.value)} />)}
    </div>
  </>;
}

export function DocumentLineControls({ value, onChange, onAdd, disabled }) {
  const set = (key, next) => onChange({ ...value, [key]: next });
  return <>
    <p className="editor-muted">{value.hasLine ? 'Editing the selected line. Changes apply immediately.' : 'Set the appearance, then add a line after the selected block.'}</p>
    <div className="editor-grid-2">
      {numeric('Line thickness (pt)', value.lineWidth, .25, 12, .25, next => set('lineWidth', next))}
      {choice('Line style', value.lineStyle, LINE_STYLES.map(next => [next, next]), next => set('lineStyle', next))}
      {label('Line colour', <input type="color" value={value.lineColor} onChange={event => set('lineColor', event.target.value)} />)}
      {numeric('Line length (%)', value.lineLength, 5, 100, 1, next => set('lineLength', next))}
      {numeric('Line spacing (pt)', value.lineSpacing, 0, 48, .5, next => set('lineSpacing', next))}
      {choice('Line alignment', value.lineAlignment, alignments, next => set('lineAlignment', next))}
    </div>
    <button type="button" className="editor-button light full" disabled={disabled} onClick={onAdd}>Add Line</button>
  </>;
}
