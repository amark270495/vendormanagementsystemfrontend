import React, { useRef, useState } from 'react';
import { constrainLogo, constrainMargins, finite, normalizeBlockLayout, pageMetrics } from './documentLayoutGeometry';

const NumberField = ({ label, value, min = 0, max = 120, step = .1, onChange }) => {
  const [editing,setEditing]=useState(false),[draft,setDraft]=useState('');
  const cancel=useRef(false);
  return <label className="editor-field">{label}<input aria-label={label} title="Press Enter or leave the field to apply." type="number" value={editing?draft:value} min={min} max={max} step={step}
    onFocus={()=>{cancel.current=false;setDraft(String(value));setEditing(true);}}
    onChange={event=>setDraft(event.target.value)}
    onBlur={()=>{setEditing(false);if(cancel.current||draft.trim()===''||!Number.isFinite(Number(draft)))return;const next=Math.max(min,Math.min(max,Number(draft)));if(next!==Number(value))onChange(next);}}
    onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel.current=true;event.currentTarget.blur();}}}/></label>;
};

export function PageTuningControls({ template, viewportRef, onEdit, onMessage }) {
  const config = template.styleConfig, page = pageMetrics(config);
  const readLogo = () => {
    const image = viewportRef.current?.querySelector('.page-header img'), outer = image?.closest('.a4-page')?.getBoundingClientRect(), box = image?.getBoundingClientRect();
    const scale = outer?.width / page.width;
    return { x: scale ? (box.left - outer.left) / scale : (page.width - config.logoWidth) / 2, y: finite(config.headerTop, 5.8), width: scale ? box.width / scale : finite(config.logoWidth, 54), height: scale ? box.height / scale : finite(config.logoHeight, 18) };
  };
  const changeLogo = (key, value) => {
    const box = readLogo(), ratio = box.width / box.height;
    box[key] = value;
    if (config.logoLockAspectRatio !== false) { if (key === 'width') box.height = value / ratio; if (key === 'height') box.width = value * ratio; }
    onEdit({ style: constrainLogo(config, box) });
  };
  const measured = readLogo();
  return <>
    <p className="editor-muted">Drag the logo and its handles. Drag green margin markers. These header and margin settings apply to every page.</p>
    <label className="editor-field">Margin preset<select aria-label="Margin preset" value="custom" onChange={event=>{
      const presets={normal:[25.4,25.4,25.4,25.4],narrow:[12.7,12.7,12.7,12.7],moderate:[25.4,25.4,19.1,19.1],wide:[25.4,25.4,50.8,50.8]};
      const selected=presets[event.target.value];if(!selected)return;
      const minimum=measured.y+measured.height+2;
      onEdit({style:constrainMargins(config,Object.fromEntries(['marginTop','marginBottom','marginLeft','marginRight'].map((key,index)=>[key,selected[index]])),minimum)});
      if(selected[0]<minimum)onMessage('The top margin leaves space for your logo.');
    }}><option value="custom">Custom / choose preset</option><option value="normal">Normal — 25.4 mm</option><option value="narrow">Narrow — 12.7 mm</option><option value="moderate">Moderate</option><option value="wide">Wide</option></select></label>
    <div className="editor-grid-2">
      <NumberField label="Logo X (mm)" value={finite(config.logoLeft,measured.x).toFixed(1)} max={page.width-5} onChange={value=>changeLogo('x',value)}/>
      <NumberField label="Logo Y (mm)" value={finite(config.headerTop,5.8)} max={78} onChange={value=>changeLogo('y',value)}/>
      <NumberField label="Logo width (mm)" value={finite(config.logoWidth,measured.width)} min={5} max={180} onChange={value=>changeLogo('width',value)}/>
      <NumberField label="Logo height (mm)" value={finite(config.logoHeight,measured.height).toFixed(1)} min={2} max={78} onChange={value=>changeLogo('height',value)}/>
    </div>
    <label className="editor-checkbox"><input type="checkbox" checked={config.logoLockAspectRatio!==false} onChange={event=>onEdit({style:{logoLockAspectRatio:event.target.checked}})}/>Keep logo proportions</label>
    <button type="button" className="editor-button light full" onClick={()=>onEdit({resetLogo:true})}>Reset logo position and size</button>
    <p className="editor-muted">Arrow keys nudge a focused handle by 0.5 mm. Hold Shift for 5 mm. Escape cancels a drag. Logo height can increase the top margin to keep text below it.</p>
  </>;
}

export function BlockTuningControls({ block, config, onEdit }) {
  const layout=block.layout||{}, page=pageMetrics(config), bodyWidth=page.width-page.left-page.right;
  const update=(key,value)=>onEdit({blockId:block.id,layout:normalizeBlockLayout({...layout,[key]:value},config)});
  return <div className="block-tuning-controls">
    <p className="editor-muted">Whole-block layout. Height is a minimum so text stays visible. Moving text changes indentation and spacing in the document flow.</p>
    <div className="editor-grid-2">
      <NumberField label="Block width (mm)" value={finite(layout.width,bodyWidth-finite(layout.indentLeft)-finite(layout.indentRight))} min={10} max={bodyWidth} onChange={value=>update('width',value)}/>
      <NumberField label="Block minimum height (mm)" value={finite(layout.minHeight)} max={page.height-page.top-page.bottom} onChange={value=>update('minHeight',value)}/>
      <NumberField label="Block left indent (mm)" value={finite(layout.indentLeft)} max={bodyWidth-10} onChange={value=>update('indentLeft',value)}/>
      <NumberField label="Block right indent (mm)" value={finite(layout.indentRight)} max={bodyWidth-10} onChange={value=>update('indentRight',value)}/>
      <NumberField label="Block space before (mm)" value={finite(layout.spaceBefore)} onChange={value=>update('spaceBefore',value)}/>
      <NumberField label="Block space after (mm)" value={finite(layout.spaceAfter)} onChange={value=>update('spaceAfter',value)}/>
      <NumberField label="Block text size (pt)" value={finite(layout.fontSize,config.fontSize)} min={4} max={72} onChange={value=>update('fontSize',value)}/>
      <NumberField label="Block line spacing" value={finite(layout.lineHeight,config.lineHeight)} min={.5} max={4} step={.05} onChange={value=>update('lineHeight',value)}/>
    </div>
    <label className="editor-field">Block text alignment<select aria-label="Block text alignment" value={layout.textAlign||''} onChange={event=>update('textAlign',event.target.value)}><option value="">Original alignment</option>{['left','center','right','justify'].map(value=><option key={value} value={value}>{value}</option>)}</select></label>
    <button type="button" className="editor-button light full" onClick={()=>onEdit({blockId:block.id,layout:{}})}>Reset selected block layout</button>
  </div>;
}
