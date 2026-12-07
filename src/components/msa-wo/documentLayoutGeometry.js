export const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
export const bounded = (value, low, high) => Math.round(Math.max(low, Math.min(Math.max(low, high), finite(value, low))) * 100) / 100;

export const pageMetrics = config => ({
  width: finite(config.pageWidth, 210), height: finite(config.pageHeight, 297),
  top: finite(config.marginTop, 25.4), bottom: finite(config.marginBottom, 25.4),
  left: finite(config.marginLeft, 25.4), right: finite(config.marginRight, 25.4),
});

export const constrainLogo = (config, box) => {
  const page = pageMetrics(config);
  const maxWidth=Math.min(180,page.width), maxHeight=Math.min(78,page.height-page.bottom-42);
  let width = bounded(box.width, 5, maxWidth), height = bounded(box.height, 2, maxHeight);
  if(config.logoLockAspectRatio!==false&&box.width>0&&box.height>0){
    const minimum=Math.max(5/box.width,2/box.height),maximum=Math.min(maxWidth/box.width,maxHeight/box.height);
    if(maximum>=minimum){const scale=Math.max(minimum,Math.min(1,maximum));width=Math.round(box.width*scale*100)/100;height=Math.round(box.height*scale*100)/100;}
  }
  const x = bounded(box.x, 0, page.width - width);
  const y = bounded(box.y, 0, Math.min(78 - height, page.height - page.bottom - height - 42));
  return { logoLeft: x, headerTop: y, logoWidth: width, logoHeight: height, logoMaxHeight: height, marginTop: Math.max(page.top, Math.round((y + height + 2) * 100) / 100) };
};

export const constrainMargins = (config, patch, minimumTop = 5) => {
  const page = pageMetrics(config), result = {};
  const values = { ...config, ...patch };
  const left = bounded(values.marginLeft ?? page.left, 5, Math.min(80, page.width - 35));
  const right = bounded(values.marginRight ?? page.right, 5, Math.min(80, page.width - left - 30));
  const top = bounded(values.marginTop ?? page.top, minimumTop, Math.min(80, page.height - 45));
  const bottom = bounded(values.marginBottom ?? page.bottom, 5, Math.min(80, page.height - top - 40));
  for (const [key, value] of Object.entries({ marginLeft: left, marginRight: right, marginTop: top, marginBottom: bottom })) if (key in patch || value !== finite(config[key], 25.4)) result[key] = value;
  return result;
};

export const normalizeBlockLayout = (layout = {}, config = {}) => {
  const p = pageMetrics(config), bodyWidth = p.width - p.left - p.right;
  const result = {};
  if (layout.indentLeft !== undefined) result.indentLeft = bounded(layout.indentLeft, 0, bodyWidth - 10);
  if (layout.indentRight !== undefined) result.indentRight = bounded(layout.indentRight, 0, bodyWidth - (result.indentLeft || 0) - 10);
  if (layout.width !== undefined) result.width = bounded(layout.width, 10, bodyWidth - (result.indentLeft || 0) - (result.indentRight || 0));
  for (const name of ['spaceBefore', 'spaceAfter']) if (layout[name] !== undefined) result[name] = bounded(layout[name], 0, 120);
  if (layout.minHeight !== undefined) result.minHeight = bounded(layout.minHeight, 0, p.height - p.top - p.bottom);
  if (layout.fontSize !== undefined && layout.fontSize !== '') result.fontSize = bounded(layout.fontSize, 4, 72);
  if (layout.lineHeight !== undefined && layout.lineHeight !== '') result.lineHeight = bounded(layout.lineHeight, .5, 4);
  if (['left', 'center', 'right', 'justify'].includes(layout.textAlign)) result.textAlign = layout.textAlign;
  return result;
};

export const blockLayoutStyle = (layout, config) => {
  if (!layout || !Object.keys(layout).length) return undefined;
  const value = normalizeBlockLayout(layout, config);
  return {
    boxSizing: 'border-box',
    width: value.width ? `${value.width}mm` : `calc(100% - ${value.indentLeft || 0}mm - ${value.indentRight || 0}mm)`,
    marginLeft: `${value.indentLeft || 0}mm`, marginRight: `${value.indentRight || 0}mm`,
    marginTop: value.spaceBefore === undefined ? undefined : `${value.spaceBefore}mm`,
    marginBottom: value.spaceAfter === undefined ? undefined : `${value.spaceAfter}mm`,
    minHeight: value.minHeight ? `${value.minHeight}mm` : undefined,
    '--block-font-size': value.fontSize ? `${value.fontSize}pt` : undefined,
    '--block-line-height': value.lineHeight || undefined,
    '--block-text-align': value.textAlign || undefined,
  };
};

export const resizeBox = (initial, dx, dy, handle, keepAspect = false) => {
  if (handle === 'move') return { ...initial, x: initial.x + dx, y: initial.y + dy };
  const west = handle.includes('w'), east = handle.includes('e'), north = handle.includes('n'), south = handle.includes('s');
  let width = Math.max(5, initial.width + (east ? dx : west ? -dx : 0));
  let height = Math.max(2, initial.height + (south ? dy : north ? -dy : 0));
  if (keepAspect) {
    const ratio = initial.width / initial.height;
    if ((east || west) && (!(north || south) || Math.abs(dx / initial.width) >= Math.abs(dy / initial.height))) height = width / ratio;
    else width = height * ratio;
  }
  return { x: west ? initial.x + initial.width - width : initial.x, y: north ? initial.y + initial.height - height : initial.y, width, height };
};
