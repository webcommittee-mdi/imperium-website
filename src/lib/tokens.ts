// Turns the identity + theme token JSON into CSS custom properties.
// Theme may override only the keys listed in its "overrides" block.
type Json = any;

function resolve(value: string, identity: Json, theme: Json): string {
  return value.replace(/\{(\w+)\.([\w-]+)\}/g, (_, group, key) => {
    const src = identity[group]?.[key] ?? theme[group]?.[key];
    return src ? resolve(String(src.$value ?? src), identity, theme) : '';
  });
}

export function tokensToCss(identity: Json, theme: Json): string {
  const out: string[] = [];
  for (const [k, v] of Object.entries<any>(identity.colour)) out.push(`--c-${k}:${resolve(v.$value, identity, theme)}`);
  for (const [k, v] of Object.entries<any>(identity.gradient)) out.push(`--g-${k}:${v.$value}`);
  out.push(`--font-heading:${identity.font['family-heading'].$value}`);
  out.push(`--font-body:${identity.font['family-body'].$value}`);
  if (identity.font['family-mono']) out.push(`--font-mono:${identity.font['family-mono'].$value}`);
  if (identity.radius?.card) out.push(`--radius-card:${identity.radius.card.$value}`);
  if (identity.radius?.pill) out.push(`--radius-pill:${identity.radius.pill}`);
  if (identity.radius?.base) out.push(`--radius:${identity.radius.base.$value}`);
  const sz = identity.font.size ?? {};
  for (const k of ['hero', 'heading', 'body', 'label']) if (sz[k]) out.push(`--size-${k}:${sz[k].$value}`);
  const mo = identity.motion ?? {};
  out.push(`--dur-fast:${mo['duration-fast'] ?? '180ms'}`, `--dur-base:${mo['duration-base'] ?? '450ms'}`, `--dur-slow:${mo['duration-slow'] ?? '800ms'}`);
  const lay = identity.layout ?? {};
  if (lay['gutter-desktop']) out.push(`--gutter:${lay['gutter-desktop']}`);
  if (lay['section-pad']) out.push(`--sec-pad:${lay['section-pad']}`);
  if (lay.measure) out.push(`--measure:${lay.measure}`);
  if (lay['container-max']) out.push(`--container-max:${lay['container-max']}`);
  for (const [k, v] of Object.entries<any>(identity.space ?? {})) out.push(`--space-${k}:${v}`);
  out.push(`--weight-display:${identity.font.weight?.display ?? 400}`);
  out.push(`--grain-opacity:${identity.effects?.['grain-opacity']?.$value ?? 0}`);
  for (const k of ['grade-red', 'burn-a', 'burn-b', 'flicker-opacity', 'flicker-time', 'sweep-time', 'sticker-max']) { const v = identity.effects?.[k]?.$value; if (v) out.push(`--${k}:${v}`); }
  out.push(`--focus-ring:${resolve(identity.focus?.ring ?? '0 0 0 3px {colour.gold}', identity, theme)}`);
  // theme layer
  for (const [k, v] of Object.entries<any>(theme.colour)) out.push(`--t-${k}:${resolve(v.$value, identity, theme)}`);
  out.push(`--font-display:${theme.font['family-display'].$value}`);
  if (theme.font['family-note']) out.push(`--font-note:${theme.font['family-note'].$value}`);
  for (const f of ['type', 'read', 'hand']) if (theme.font[`family-${f}`]) out.push(`--font-${f}:${theme.font[`family-${f}`].$value}`);
  // overrides: only these identity keys may be replaced by the theme
  const o = theme.overrides ?? {};
  out.push(`--button-primary-bg:${resolve(o['button-primary-bg'] ?? '{colour.primary}', identity, theme)}`);
  out.push(`--button-primary-bg-hover:${resolve(o['button-primary-bg-hover'] ?? '{colour.primary-hover}', identity, theme)}`);
  out.push(`--button-primary-text:${resolve(o['button-primary-text'] ?? '#ffffff', identity, theme)}`);
  out.push(`--hero-bg:${resolve(o['hero-bg'] ?? '{colour.canvas}', identity, theme)}`);
  return `:root{${out.join(';')}}`;
}
