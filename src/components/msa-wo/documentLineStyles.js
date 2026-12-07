const number = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value)));

export function readDocumentLine(html, config = {}) {
  const root = document.createElement('div'); root.innerHTML = html || '';
  const line = root.querySelector('hr');
  const style = line?.style;
  return {
    lineWidth: number(parseFloat(style?.borderTopWidth), number(config.lineWidth, 1)),
    lineStyle: style?.borderTopStyle || config.lineStyle || 'solid',
    lineColor: line?.getAttribute('data-line-color') || config.lineColor || '#000000',
    lineLength: number(parseFloat(style?.width), number(config.lineLength, 100)),
    lineSpacing: number(parseFloat(style?.marginTop), number(config.lineSpacing, 6)),
    lineAlignment: line?.getAttribute('data-line-alignment') || config.lineAlignment || 'left',
    hasLine: Boolean(line),
  };
}

export function documentLineHtml(config) {
  const color = /^#[0-9a-f]{6}$/i.test(config.lineColor) ? config.lineColor : '#000000';
  const pattern = ['solid', 'dashed', 'dotted', 'double'].includes(config.lineStyle) ? config.lineStyle : 'solid';
  const alignment = ['left', 'center', 'right'].includes(config.lineAlignment) ? config.lineAlignment : 'left';
  const left = alignment === 'left' ? '0' : 'auto', right = alignment === 'right' ? '0' : 'auto';
  return `<hr data-editor-line="true" data-line-color="${color}" data-line-alignment="${alignment}" style="border:0;border-top:${clamp(config.lineWidth, .25, 12)}pt ${pattern} ${color};width:${clamp(config.lineLength, 5, 100)}%;height:0;margin-top:${clamp(config.lineSpacing, 0, 48)}pt;margin-bottom:${clamp(config.lineSpacing, 0, 48)}pt;margin-left:${left};margin-right:${right}">`;
}
