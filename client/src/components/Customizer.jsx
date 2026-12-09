import { useId, useMemo, useState } from 'react';
import { customizer as C } from '../api';

export function CustomSvg({ template, config, selected, unmade, onZone, className = '' }) {
  const uid = useId().replace(/[^a-z0-9]/gi, '');
  const html = useMemo(() => C.renderCustomSvg(template, config, { uid, selected, unmade }), [template, config, selected, unmade, uid]);
  return (
    <div
      className={`custom-svg-wrap ${onZone ? 'interactive' : ''} ${className}`}
      onClick={onZone ? (e) => { const g = e.target.closest('[data-zone]'); if (g) onZone(g.getAttribute('data-zone')); } : undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

const BeadIcon = ({ style, color }) => <span className="bead-icon" dangerouslySetInnerHTML={{ __html: C.renderBeadIcon(style, color) }} />;

export function Customizer({ settings, value, onChange }) {
  const t = C.templateById(settings.template);
  const [zoneId, setZoneId] = useState(t.zones[0].id);
  const zone = t.zones.find((z) => z.id === zoneId) || t.zones[0];
  const cur = value[zone.id] || zone.default;
  const set = (patch) => onChange({ ...value, [zone.id]: { ...cur, ...patch } });
  const swatches = zone.type === 'metal' ? C.METALS : C.YARN.filter((y) => settings.swatches.includes(y.id));
  const styles = C.BEAD_STYLES.filter((b) => settings.beadStyles.includes(b.id));

  const surprise = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const next = {};
    for (const z of t.zones) {
      if (z.type === 'metal') next[z.id] = { color: pick(C.METALS).id };
      else next[z.id] = { color: pick(settings.swatches), ...(z.type === 'bead' ? { style: pick(settings.beadStyles) } : {}) };
    }
    onChange(next);
  };

  return (
    <div className="customizer">
      <div className="customizer-stage">
        <CustomSvg template={t.id} config={value} selected={zone.id} onZone={setZoneId} />
        <small className="muted center">Tap a part of the {t.kind === 'bead' ? 'piece' : 'design'} to recolour it</small>
      </div>
      <div className="customizer-panel">
        <div className="zone-tabs" role="tablist" aria-label="Parts">
          {t.zones.map((z) => {
            const v = value[z.id] || z.default;
            const hex = (z.type === 'metal' ? C.METALS : C.YARN).find((s) => s.id === v.color)?.hex;
            return (
              <button key={z.id} role="tab" aria-selected={z.id === zone.id} className={z.id === zone.id ? 'active' : ''} onClick={() => setZoneId(z.id)}>
                <i style={{ background: hex }} />{z.label}
              </button>
            );
          })}
        </div>

        <div className="picker-label">{zone.type === 'metal' ? 'Metal' : zone.type === 'bead' ? 'Bead colour' : 'Yarn colour'} · <strong>{C.swatchName(zone.type, cur.color)}</strong></div>
        <div className={`swatches ${zone.type === 'metal' ? 'metal' : ''}`}>
          {swatches.map((s) => (
            <button key={s.id} className={`swatch ${cur.color === s.id ? 'on' : ''}`} style={{ '--c': s.hex }} title={s.name} aria-label={s.name} aria-pressed={cur.color === s.id} onClick={() => set({ color: s.id })} />
          ))}
        </div>

        {zone.type === 'bead' && (
          <>
            <div className="picker-label">Bead style · <strong>{C.styleName(cur.style)}</strong></div>
            <div className="bead-styles">
              {styles.map((b) => (
                <button key={b.id} className={cur.style === b.id ? 'on' : ''} aria-pressed={cur.style === b.id} onClick={() => set({ style: b.id })}>
                  <BeadIcon style={b.id} color={cur.color} /><span>{b.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="row gap-sm wrap mt-sm">
          <button type="button" className="btn btn-ghost btn-sm" onClick={surprise}>🎲 Surprise me</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(C.startingConfig(settings))}>Reset</button>
        </div>
      </div>
    </div>
  );
}

export function CustomSummary({ custom, size = 64 }) {
  if (!custom) return null;
  return (
    <div className="custom-summary">
      {size > 0 && <div style={{ width: size, height: size }} className="custom-thumb"><CustomSvg template={custom.template} config={custom.config} /></div>}
      <div className="custom-chips">
        {C.describeConfig(custom.template, custom.config).map((d) => (
          <span key={d.zone} className="custom-chip"><i style={{ background: d.hex }} />{d.label}: {d.color}{d.style ? ` · ${d.style}` : ''}</span>
        ))}
      </div>
    </div>
  );
}

// seller side (listing form)
export function CustomizerSettings({ value, onChange }) {
  const v = value || { enabled: false, template: 'bunny', swatches: C.YARN.map((y) => y.id), beadStyles: C.BEAD_STYLES.map((b) => b.id), extraCost: 0 };
  const t = C.templateById(v.template);
  const set = (patch) => onChange({ ...v, ...patch });
  const toggle = (key, id) => set({ [key]: v[key].includes(id) ? v[key].filter((x) => x !== id) : [...v[key], id] });
  return (
    <div className="card custom-settings">
      <label className="toggle big"><input type="checkbox" checked={v.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> Let buyers customize colours with the yarn palette customizer</label>
      {v.enabled && (
        <>
          <div className="field-label">Silhouette</div>
          <div className="template-pick">
            {C.TEMPLATES.map((tt) => (
              <button type="button" key={tt.id} className={tt.id === v.template ? 'on' : ''} onClick={() => set({ template: tt.id })}>
                <CustomSvg template={tt.id} config={C.defaultConfig(tt.id)} /><span>{tt.name}</span>
              </button>
            ))}
          </div>
          <div className="field-label">Yarn colours you can make it in <small className="muted">({v.swatches.length} chosen)</small></div>
          <div className="swatches">
            {C.YARN.map((s) => <button type="button" key={s.id} className={`swatch ${v.swatches.includes(s.id) ? 'on' : 'off'}`} style={{ '--c': s.hex }} title={s.name} aria-label={s.name} aria-pressed={v.swatches.includes(s.id)} onClick={() => toggle('swatches', s.id)} />)}
          </div>
          {t.kind === 'bead' && (
            <>
              <div className="field-label">Bead styles you offer</div>
              <div className="bead-styles">
                {C.BEAD_STYLES.map((b) => (
                  <button type="button" key={b.id} className={v.beadStyles.includes(b.id) ? 'on' : ''} aria-pressed={v.beadStyles.includes(b.id)} onClick={() => toggle('beadStyles', b.id)}>
                    <BeadIcon style={b.id} color="lilac" /><span>{b.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <label className="field" style={{ maxWidth: 260 }}>
            <span className="field-label">Extra charge for a custom design (Rs)</span>
            <input type="number" min="0" value={v.extraCost} onChange={(e) => set({ extraCost: e.target.value })} />
          </label>
        </>
      )}
    </div>
  );
}
