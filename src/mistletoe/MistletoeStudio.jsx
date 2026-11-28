import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, Download, FlipHorizontal, Gift, Palette, Sparkles, Trash2, Type, X, Eraser, LoaderCircle
} from 'lucide-react';
import {
  STRIP_W,
  STRIP_H,
  FRAME_THEMES,
  BACKGROUND_SWATCHES,
  PRESET_MESSAGES,
  NAME_FONTS,
  MESSAGE_FONTS,
  FOOTER_STYLES,
  EXPORT_FORMATS,
  getTheme
} from './config';
import { FILTERS } from './filters';
import { DECORATIONS, decorationUrl, loadAllDecorations } from './decorations';
import { createRenderCache, renderStripPreview, renderFilterThumb, renderExport, canvasToBlob } from './renderer';
import StripEditor from './StripEditor';
import MusicToggle from './MusicToggle';

const TABS = [
  { id: 'frames', label: 'Frames', icon: Palette },
  { id: 'filters', label: 'Filters', icon: Sparkles },
  { id: 'decor', label: 'Decor', icon: Gift },
  { id: 'words', label: 'Words', icon: Type },
  { id: 'export', label: 'Export', icon: Download }
];

const MIN_READABLE_SCALE = 0.45;

const exportFilename = (formatId) => `filmfare-mistletoe-${formatId}-${Date.now()}.png`;

const MistletoeStudio = ({
  photos, design, onDesignChange, decorations, onDecorationsChange, musicOn, onToggleMusic, onBack
}) => {
  const stageRef = useRef(null);
  const editorRefs = [useRef(null), useRef(null)];
  const exportUrlRef = useRef(null);
  const [cache] = useState(createRenderCache);
  const [decorImages, setDecorImages] = useState(null);
  const [backgrounds, setBackgrounds] = useState([null, null]);
  const [scale, setScale] = useState(0.5);
  const [tab, setTab] = useState('frames');
  const [activeStrip, setActiveStrip] = useState(0);
  const [selection, setSelection] = useState([false, false]);
  const [filterThumbs, setFilterThumbs] = useState({});
  const [exporting, setExporting] = useState(null); // formatId while rendering
  const [exportResult, setExportResult] = useState(null);
  const [exportError, setExportError] = useState('');

  const theme = getTheme(design.themeId);
  const update = (patch) => onDesignChange((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    let cancelled = false;
    loadAllDecorations()
      .then((images) => !cancelled && setDecorImages(images))
      .catch((err) => console.error(err));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => () => {
    cache.clear();
    if (exportUrlRef.current) URL.revokeObjectURL(exportUrlRef.current);
  }, [cache]);

  // Fit both strips side by side; on short screens keep them readable and scroll.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const widthFit = (width - 40) / 2 / STRIP_W;
      const heightFit = (height - 40) / STRIP_H;
      let s = Math.min(widthFit, heightFit, 1);
      if (s < MIN_READABLE_SCALE) s = Math.min(widthFit, MIN_READABLE_SCALE);
      setScale(Math.max(0.2, Math.floor(s * 100) / 100));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!decorImages) return;
    let cancelled = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    Promise.all(
      [0, 1].map((stripIndex) =>
        renderStripPreview({
          cache,
          photos,
          design,
          stripIndex,
          decorImages,
          pixelWidth: Math.round(STRIP_W * scale * dpr)
        })
      )
    )
      .then((canvases) => !cancelled && setBackgrounds(canvases))
      .catch((err) => console.error('Strip preview failed:', err));
    return () => {
      cancelled = true;
    };
  }, [cache, photos, design, decorImages, scale]);

  useEffect(() => {
    const first = photos.find(Boolean);
    if (!first) return;
    let cancelled = false;
    Promise.all(FILTERS.map(async (f) => [f.id, await renderFilterThumb({ cache, photo: first, filterId: f.id, size: 96 })]))
      .then((entries) => !cancelled && setFilterThumbs(Object.fromEntries(entries)))
      .catch((err) => console.error('Filter thumbnails failed:', err));
    return () => {
      cancelled = true;
    };
  }, [cache, photos]);

  const activate = (index) => {
    if (index === activeStrip) return;
    editorRefs[activeStrip].current?.deselect();
    setActiveStrip(index);
  };

  const handleDecorChange = (index, list) =>
    onDecorationsChange((prev) => {
      const next = [...prev];
      next[index] = list;
      return next;
    });

  const handleSelection = (index, has) =>
    setSelection((prev) => {
      if (prev[index] === has) return prev;
      const next = [...prev];
      next[index] = has;
      return next;
    });

  const activeEditor = () => editorRefs[activeStrip].current;

  const closeExport = () => {
    if (exportUrlRef.current) URL.revokeObjectURL(exportUrlRef.current);
    exportUrlRef.current = null;
    setExportResult(null);
  };

  const runExport = async (formatId) => {
    if (exporting || !decorImages) return;
    editorRefs.forEach((r) => r.current?.deselect());
    setExportError('');
    setExporting(formatId);
    try {
      const canvas = await renderExport(formatId, { photos, design, decorations, decorImages });
      const { width, height } = canvas;
      const blob = await canvasToBlob(canvas);
      canvas.width = 0; // release the large backing store early
      canvas.height = 0;
      closeExport();
      const url = URL.createObjectURL(blob);
      exportUrlRef.current = url;
      const filename = exportFilename(formatId);
      setExportResult({ formatId, url, filename, width, height, kb: Math.round(blob.size / 1024) });
    } catch (err) {
      console.error('Export failed:', err);
      setExportError('Export failed. Try a smaller layout or close other tabs to free memory.');
    } finally {
      setExporting(null);
    }
  };

  const exportFormat = exportResult && EXPORT_FORMATS.find((f) => f.id === exportResult.formatId);

  return (
    <div className="mt-screen mt-studio">
      <header className="mt-header">
        <button type="button" className="mt-icon-btn" onClick={onBack}>
          <ArrowLeft size={18} />
          <span>Poses</span>
        </button>
        <div className="mt-title">
          <span className="mt-title-kicker">Make it merry</span>
          <h2>Mistletoe Studio</h2>
        </div>
        <MusicToggle on={musicOn} onToggle={onToggleMusic} />
      </header>

      <div className="mt-studio-body">
        <div className="mt-stage" ref={stageRef}>
          {!decorImages ? (
            <div className="mt-stage-loading"><LoaderCircle className="mt-spin" size={28} /> Preparing your strips…</div>
          ) : (
            <div className="mt-strips">
              {[0, 1].map((i) => (
                <div key={i} className="mt-strip-wrap">
                  <span className={`mt-strip-label ${activeStrip === i ? 'is-active' : ''}`}>
                    Strip {i + 1} · Poses {i * 4 + 1}–{i * 4 + 4}
                  </span>
                  <StripEditor
                    ref={editorRefs[i]}
                    index={i}
                    background={backgrounds[i]}
                    scale={scale}
                    initialDecorations={decorations[i]}
                    decorImages={decorImages}
                    active={activeStrip === i}
                    onActivate={activate}
                    onChange={handleDecorChange}
                    onSelectionChange={handleSelection}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="mt-panel">
          <nav className="mt-tabs" role="tablist">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={`mt-tab ${tab === id ? 'is-active' : ''}`}
                onClick={() => setTab(id)}
              >
                <Icon size={17} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="mt-panel-body custom-scrollbar">
            {tab === 'frames' && (
              <>
                <h4 className="mt-panel-title">Frame theme</h4>
                <div className="mt-theme-grid">
                  {FRAME_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`mt-theme-card ${design.themeId === t.id ? 'is-active' : ''}`}
                      onClick={() => update({ themeId: t.id, background: null })}
                    >
                      <span className="mt-theme-swatch" style={{ background: t.paper, borderColor: t.accent, color: t.ink }}>
                        <img src={decorationUrl(t.ornaments[0].type)} alt="" />
                      </span>
                      <span>{t.name}</span>
                    </button>
                  ))}
                </div>

                <h4 className="mt-panel-title">Strip background</h4>
                <div className="mt-swatches">
                  {BACKGROUND_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`mt-swatch ${design.background === c ? 'is-active' : ''}`}
                      style={{ background: c }}
                      onClick={() => update({ background: c })}
                      aria-label={`Background ${c}`}
                    />
                  ))}
                  <label className="mt-swatch mt-swatch-custom" title="Custom colour">
                    <input
                      type="color"
                      value={design.background || theme.paper}
                      onChange={(e) => update({ background: e.target.value })}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  className={`mt-chip ${design.background === null ? 'is-active' : ''}`}
                  onClick={() => update({ background: null })}
                >
                  Theme default
                </button>
              </>
            )}

            {tab === 'filters' && (
              <>
                <h4 className="mt-panel-title">Film filter</h4>
                <div className="mt-filter-grid">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`mt-filter-card ${design.filterId === f.id ? 'is-active' : ''}`}
                      onClick={() => update({ filterId: f.id })}
                    >
                      <span className="mt-filter-thumb" style={{ background: f.swatch }}>
                        {filterThumbs[f.id] && <img src={filterThumbs[f.id]} alt="" />}
                      </span>
                      <span>{f.name}</span>
                    </button>
                  ))}
                </div>
                <label className="mt-field">
                  <span>Strength · {Math.round(design.intensity * 100)}%</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round(design.intensity * 100)}
                    disabled={design.filterId === 'original'}
                    onChange={(e) => update({ intensity: Number(e.target.value) / 100 })}
                  />
                </label>
                <p className="mt-hint">Filters are applied to copies — your original eight photos are never changed.</p>
              </>
            )}

            {tab === 'decor' && (
              <>
                <h4 className="mt-panel-title">Add to Strip {activeStrip + 1}</h4>
                <div className="mt-decor-grid">
                  {DECORATIONS.map((d) => (
                    <button key={d.id} type="button" className="mt-decor-card" onClick={() => activeEditor()?.addDecoration(d.id)}>
                      <img src={decorationUrl(d.id)} alt="" />
                      <span>{d.name}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-row">
                  <button type="button" className="btn-outline mt-small" disabled={!selection[activeStrip]} onClick={() => activeEditor()?.flipSelected()}>
                    <FlipHorizontal size={14} /> Flip
                  </button>
                  <button type="button" className="btn-outline mt-small mt-danger" disabled={!selection[activeStrip]} onClick={() => activeEditor()?.removeSelected()}>
                    <Trash2 size={14} /> Delete
                  </button>
                  <button type="button" className="btn-outline mt-small" disabled={decorations[activeStrip].length === 0} onClick={() => activeEditor()?.clear()}>
                    <Eraser size={14} /> Clear strip
                  </button>
                </div>
                <p className="mt-hint">Tap a strip to choose where decorations go. Drag to move; use the corner handles to resize and rotate.</p>
              </>
            )}

            {tab === 'words' && (
              <>
                <label className="mt-field">
                  <span>Names</span>
                  <input type="text" maxLength={40} placeholder="Sam & Alex" value={design.names} onChange={(e) => update({ names: e.target.value })} />
                </label>
                <div className="mt-font-row">
                  {NAME_FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`mt-chip ${design.nameFontId === f.id ? 'is-active' : ''}`}
                      style={{ fontFamily: f.family, fontWeight: f.weight }}
                      onClick={() => update({ nameFontId: f.id })}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>

                <label className="mt-field">
                  <span>Handwritten message</span>
                  <input type="text" maxLength={48} placeholder="Write a little note…" value={design.message} onChange={(e) => update({ message: e.target.value })} />
                </label>
                <div className="mt-font-row">
                  {PRESET_MESSAGES.map((m) => (
                    <button key={m} type="button" className={`mt-chip ${design.message === m ? 'is-active' : ''}`} onClick={() => update({ message: m })}>
                      {m}
                    </button>
                  ))}
                </div>
                <div className="mt-font-row">
                  {MESSAGE_FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`mt-chip ${design.messageFontId === f.id ? 'is-active' : ''}`}
                      style={{ fontFamily: f.family, fontWeight: f.weight }}
                      onClick={() => update({ messageFontId: f.id })}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>

                <div className="mt-two-col">
                  {[0, 1].map((i) => (
                    <label key={i} className="mt-field">
                      <span>Strip {i + 1} caption</span>
                      <input
                        type="text"
                        maxLength={36}
                        placeholder={i === 0 ? 'cocoa & carols' : 'one more kiss'}
                        value={design.captions[i]}
                        onChange={(e) => {
                          const captions = [...design.captions];
                          captions[i] = e.target.value;
                          update({ captions });
                        }}
                      />
                    </label>
                  ))}
                </div>

                <div className="mt-two-col">
                  <label className="mt-field mt-check">
                    <input type="checkbox" checked={design.showDate} onChange={(e) => update({ showDate: e.target.checked })} />
                    <span>Date stamp</span>
                  </label>
                  <label className="mt-field">
                    <span>Date</span>
                    <input type="date" value={design.date} disabled={!design.showDate} onChange={(e) => update({ date: e.target.value })} />
                  </label>
                </div>

                <h4 className="mt-panel-title">Footer style</h4>
                <div className="mt-font-row">
                  {FOOTER_STYLES.map((s) => (
                    <button key={s.id} type="button" className={`mt-chip ${design.footerStyle === s.id ? 'is-active' : ''}`} onClick={() => update({ footerStyle: s.id })}>
                      {s.name}
                    </button>
                  ))}
                </div>
              </>
            )}

            {tab === 'export' && (
              <>
                <h4 className="mt-panel-title">Download your creation</h4>
                <div className="mt-export-list">
                  {EXPORT_FORMATS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className="mt-export-card"
                      onClick={() => runExport(f.id)}
                      disabled={!!exporting || !decorImages}
                    >
                      <span className={`mt-export-icon mt-export-${f.id}`} aria-hidden="true"><i /><i /></span>
                      <span className="mt-export-text">
                        <strong>{f.name}</strong>
                        <small>{f.desc}</small>
                      </span>
                      {exporting === f.id ? <LoaderCircle className="mt-spin" size={18} /> : <Download size={18} />}
                    </button>
                  ))}
                </div>
                {exportError && <p className="mt-error">{exportError}</p>}
                <p className="mt-hint">Exports are rendered on your device at print resolution. Nothing is uploaded.</p>
              </>
            )}
          </div>
        </aside>
      </div>

      {exportResult && (
        <div className="mt-modal" role="dialog" aria-modal="true" aria-label="Export preview">
          <div className="mt-modal-card">
            <button type="button" className="mt-modal-close" onClick={closeExport} aria-label="Close">
              <X size={18} />
            </button>
            <h3>{exportFormat?.name}</h3>
            <p className="mt-hint">{exportResult.width} × {exportResult.height}px · {exportResult.kb} KB PNG</p>
            <div className="mt-modal-preview">
              <img src={exportResult.url} alt={`${exportFormat?.name} preview`} />
            </div>
            <div className="mt-row">
              <button type="button" className="btn-outline" onClick={closeExport}>Keep editing</button>
              <a
                className="btn-gold"
                href={exportResult.url}
                download={exportResult.filename}
              >
                <Download size={16} /> Download PNG
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MistletoeStudio;
