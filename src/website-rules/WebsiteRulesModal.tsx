import { useCallback, useEffect, useMemo, useState } from 'react';
import { Globe, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useBraveOSStore } from '@/src/app/store';
import { scriptingAdapter } from '@/src/browser/scripting';
import { Badge } from '@/src/components/Badge';
import { Button } from '@/src/components/Button';
import { Modal } from '@/src/components/Modal';
import { Toggle } from '@/src/components/Toggle';
import { permissionService } from '@/src/permissions/service';
import type { PermissionStatus, WebsiteFontPreference, WebsiteRule } from '@/src/types/state';
import { compileWebsiteRuleCss } from './cssBuilder';
import { WEBSITE_PRESET_LIST, type WebsitePresetDefinition } from './presets';
import { normalizeWebsiteDomain, validateCustomCss } from './validator';
import styles from './WebsiteRulesModal.module.css';

interface WebsiteRulesModalProps {
  open: boolean;
  onClose: () => void;
  onPermissionsChanged?: () => Promise<void> | void;
}

export function WebsiteRulesModal({
  open,
  onClose,
  onPermissionsChanged,
}: WebsiteRulesModalProps) {
  const { state, addWebsiteRule, updateWebsiteRule, deleteWebsiteRule } = useBraveOSStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [domainDraft, setDomainDraft] = useState('');
  const [domainError, setDomainError] = useState<string | null>(null);

  const [cssDraft, setCssDraft] = useState('');
  const [domainAccess, setDomainAccess] = useState<PermissionStatus>('denied');
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const selectedRule: WebsiteRule | null = useMemo(
    () =>
      state.websiteRules.find((r) => r.id === selectedId) ?? state.websiteRules[0] ?? null,
    [state.websiteRules, selectedId],
  );

  const refreshDomainAccess = useCallback(async (domain: string) => {
    const status = await permissionService.checkDomainRuleAccess(domain);
    setDomainAccess(status);
  }, []);

  useEffect(() => {
    if (open) {
      setStatusNote(null);
      setDomainError(null);
      if (selectedRule) {
        setSelectedId(selectedRule.id);
        setCssDraft(selectedRule.customCss);
        void refreshDomainAccess(selectedRule.domain);
      }
    }
  }, [open, selectedRule, refreshDomainAccess]);

  const cssValidation = useMemo(() => validateCustomCss(cssDraft), [cssDraft]);

  const compiledPreview = useMemo(() => {
    if (!selectedRule) return '';
    return compileWebsiteRuleCss({
      ...selectedRule,
      enabled: true,
      customCss: cssValidation.valid ? cssDraft : selectedRule.customCss,
    });
  }, [selectedRule, cssDraft, cssValidation.valid]);

  const handleAddCustomDomain = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = normalizeWebsiteDomain(domainDraft);
    if (!normalized) {
      setDomainError('Enter a valid public domain (internal or Web Store URLs are disallowed).');
      return;
    }
    setDomainError(null);
    const created = await addWebsiteRule({
      domain: normalized,
      label: normalized,
      enabled: false,
    });
    setDomainDraft('');
    setSelectedId(created.id);
    setCssDraft(created.customCss);
    await refreshDomainAccess(created.domain);
  };

  const handleAddPreset = async (preset: WebsitePresetDefinition) => {
    const created = await addWebsiteRule({
      domain: preset.domain,
      label: preset.label,
      presetId: preset.id,
      fontFamily: preset.defaultFont,
      readingWidthPx: preset.defaultReadingWidthPx,
      simplifiedLayout: true,
      enabled: false,
    });
    setSelectedId(created.id);
    setCssDraft(created.customCss);
    setStatusNote(`Added preset "${preset.label}". Grant site access below to enable it.`);
    await refreshDomainAccess(created.domain);
  };

  const handleGrantAccess = async () => {
    if (!selectedRule) return;
    const status = await permissionService.requestDomainRuleAccess(selectedRule.domain);
    setDomainAccess(status);
    await onPermissionsChanged?.();
    if (status === 'granted') {
      setStatusNote(`Granted access for ${selectedRule.domain}.`);
    } else {
      setStatusNote(`Access was not granted for ${selectedRule.domain}.`);
    }
  };

  const handleRevokeAccess = async () => {
    if (!selectedRule) return;
    const previousCss = compileWebsiteRuleCss(selectedRule);
    await updateWebsiteRule(selectedRule.id, { enabled: false });
    await scriptingAdapter.syncRuleAcrossMatchingTabs(
      { ...selectedRule, enabled: false },
      previousCss,
    );
    const nextStatus = await permissionService.revokeDomainOriginAccess(selectedRule.domain);
    setDomainAccess(nextStatus);
    await onPermissionsChanged?.();
    setStatusNote(`Disabled rule and revoked host access for ${selectedRule.domain}.`);
  };

  const handleToggleRule = async (nextEnabled: boolean) => {
    if (!selectedRule) return;
    if (nextEnabled && domainAccess !== 'granted') {
      const status = await permissionService.requestDomainRuleAccess(selectedRule.domain);
      setDomainAccess(status);
      await onPermissionsChanged?.();
      if (status !== 'granted') {
        setStatusNote(`Permission is required before enabling rules on ${selectedRule.domain}.`);
        return;
      }
    }

    const previousCss = compileWebsiteRuleCss(selectedRule);
    const updated: WebsiteRule = { ...selectedRule, enabled: nextEnabled };
    await updateWebsiteRule(selectedRule.id, { enabled: nextEnabled });
    const synced = await scriptingAdapter.syncRuleAcrossMatchingTabs(updated, previousCss);
    setStatusNote(
      nextEnabled
        ? synced > 0
          ? `Rule enabled and applied to ${synced} open tab(s).`
          : `Rule enabled for ${selectedRule.domain}.`
        : `Rule disabled for ${selectedRule.domain}.`,
    );
  };

  const handleSaveRuleChanges = async (
    patch?: Partial<Omit<WebsiteRule, 'id' | 'domain'>>,
  ) => {
    if (!selectedRule) return;
    if (!cssValidation.valid) {
      setStatusNote('Fix CSS validation errors before saving.');
      return;
    }

    const previousCss = compileWebsiteRuleCss(selectedRule);
    const nextPatch = { customCss: cssDraft, ...patch };
    const nextRule: WebsiteRule = { ...selectedRule, ...nextPatch };
    await updateWebsiteRule(selectedRule.id, nextPatch);

    if (nextRule.enabled && domainAccess === 'granted') {
      const synced = await scriptingAdapter.syncRuleAcrossMatchingTabs(nextRule, previousCss);
      setStatusNote(
        synced > 0
          ? `Saved and applied CSS to ${synced} matching tab(s).`
          : `Saved rule for ${selectedRule.domain}.`,
      );
    } else {
      setStatusNote(`Saved rule for ${selectedRule.domain}.`);
    }
  };

  const handleDeleteRule = async () => {
    if (!selectedRule) return;
    const previousCss = compileWebsiteRuleCss(selectedRule);
    if (selectedRule.enabled && domainAccess === 'granted') {
      await scriptingAdapter.syncRuleAcrossMatchingTabs(
        { ...selectedRule, enabled: false },
        previousCss,
      );
    }
    await deleteWebsiteRule(selectedRule.id);
    setSelectedId(null);
    setStatusNote(`Deleted rule for ${selectedRule.domain}.`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Website Rules Engine"
      subtitle="Per-site CSS customization using optional per-domain permissions. Zero JavaScript execution."
      width="xl"
    >
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <div className={styles.sectionLabel}>Add Domain</div>
          <form className={styles.addForm} onSubmit={(e) => void handleAddCustomDomain(e)}>
            <input
              type="text"
              className={styles.input}
              value={domainDraft}
              onChange={(e) => setDomainDraft(e.target.value)}
              placeholder="e.g. docs.rs"
              aria-label="Website domain"
            />
            <Button type="submit" size="sm" variant="primary" aria-label="Add domain rule">
              <Plus size={14} />
            </Button>
          </form>
          {domainError && (
            <div style={{ fontSize: '11.5px', color: 'var(--status-danger)' }}>{domainError}</div>
          )}

          <div className={styles.sectionLabel}>Safe Presets</div>
          <div className={styles.presetGrid}>
            {WEBSITE_PRESET_LIST.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={styles.presetBtn}
                onClick={() => void handleAddPreset(preset)}
                title={preset.description}
              >
                + {preset.label.split(' ')[0]}
              </button>
            ))}
          </div>

          <div className={styles.sectionLabel}>Configured Sites ({state.websiteRules.length})</div>
          <div className={styles.ruleList}>
            {state.websiteRules.map((rule) => (
              <button
                key={rule.id}
                type="button"
                className={`${styles.ruleItem} ${
                  selectedRule?.id === rule.id ? styles.ruleItemActive : ''
                }`.trim()}
                onClick={() => {
                  setSelectedId(rule.id);
                  setCssDraft(rule.customCss);
                  setStatusNote(null);
                  void refreshDomainAccess(rule.domain);
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {rule.label}
                </span>
                <Badge tone={rule.enabled ? 'accent' : 'default'}>
                  {rule.enabled ? 'On' : 'Off'}
                </Badge>
              </button>
            ))}
          </div>
        </aside>

        <div className={styles.editor}>
          {!selectedRule ? (
            <div className={styles.empty}>
              <Globe size={24} />
              <strong style={{ color: 'var(--text-primary)' }}>No website rules configured</strong>
              <span>
                Add a preset (YouTube, GitHub, Reddit, Wikipedia) or enter a domain on the left.
              </span>
            </div>
          ) : (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-pure)' }}>
                    {selectedRule.label}
                  </h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Scope: {selectedRule.domain}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Toggle
                    checked={selectedRule.enabled}
                    onChange={(val) => void handleToggleRule(val)}
                    label={`Enable rule for ${selectedRule.domain}`}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void handleDeleteRule()}
                    aria-label={`Delete rule for ${selectedRule.domain}`}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>

              {statusNote && <div className={styles.notice}>{statusNote}</div>}

              <div className={styles.notice}>
                <div>
                  <strong>
                    <ShieldCheck
                      size={14}
                      style={{ verticalAlign: 'text-bottom', marginRight: '6px' }}
                    />
                    Site Permission: {domainAccess === 'granted' ? 'Granted' : domainAccess === 'unavailable' ? 'Browser extension only' : 'Required'}
                  </strong>
                  <div style={{ marginTop: '3px', fontSize: '12px' }}>
                    {domainAccess === 'granted'
                      ? `BraveOS holds optional scripting and host access strictly for ${selectedRule.domain}.`
                      : `Grant optional scripting and ${selectedRule.domain} host access to inject your stylesheet safely.`}
                  </div>
                </div>
                {domainAccess === 'granted' ? (
                  <Button size="sm" variant="ghost" onClick={() => void handleRevokeAccess()}>
                    Revoke access
                  </Button>
                ) : domainAccess !== 'unavailable' ? (
                  <Button size="sm" variant="primary" onClick={() => void handleGrantAccess()}>
                    Grant Access
                  </Button>
                ) : null}
              </div>

              <div className={styles.card}>
                {selectedRule.presetId && (
                  <div className={styles.row}>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 500 }}>Simplified preset layout</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Apply safe, non-destructive layout CSS for this preset.
                      </div>
                    </div>
                    <Toggle
                      checked={selectedRule.simplifiedLayout}
                      onChange={(val) => void handleSaveRuleChanges({ simplifiedLayout: val })}
                      label="Simplified preset layout"
                    />
                  </div>
                )}

                <div className={styles.row}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500 }}>Font preference</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Override body typography using local system fonts.
                    </div>
                  </div>
                  <select
                    className={styles.select}
                    value={selectedRule.fontFamily}
                    onChange={(e) =>
                      void handleSaveRuleChanges({
                        fontFamily: e.target.value as WebsiteFontPreference,
                      })
                    }
                    aria-label="Site font preference"
                  >
                    <option value="default">Site default</option>
                    <option value="system-sans">Clean Sans-Serif</option>
                    <option value="serif">Reading Serif</option>
                    <option value="monospace">Monospace</option>
                  </select>
                </div>

                <div className={styles.row}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500 }}>Reading width</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Constrain main article container width for comfortable reading.
                    </div>
                  </div>
                  <select
                    className={styles.select}
                    value={selectedRule.readingWidthPx ?? ''}
                    onChange={(e) =>
                      void handleSaveRuleChanges({
                        readingWidthPx: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    aria-label="Site reading width"
                  >
                    <option value="">Site default</option>
                    <option value="680">680 px (Focused)</option>
                    <option value="740">740 px (Article)</option>
                    <option value="900">900 px (Balanced)</option>
                    <option value="1120">1120 px (Wide)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className={styles.sectionLabel}>
                  Custom CSS (validated; @import and url() disallowed)
                </div>
                <textarea
                  className={styles.cssEditor}
                  value={cssDraft}
                  onChange={(e) => setCssDraft(e.target.value)}
                  placeholder="/* Example: body { line-height: 1.65; } */"
                  aria-label="Custom CSS editor"
                />
                {!cssValidation.valid && (
                  <div className={styles.errorList} role="alert">
                    {cssValidation.errors.map((err, i) => (
                      <div key={i}>{err}</div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={!cssValidation.valid}
                    onClick={() => void handleSaveRuleChanges()}
                  >
                    Save & Apply CSS
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setCssDraft('');
                      void handleSaveRuleChanges({ customCss: '' });
                    }}
                  >
                    Reset Custom CSS
                  </Button>
                </div>
              </div>

              {compiledPreview && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div className={styles.sectionLabel}>Compiled CSS Preview</div>
                  <pre className={styles.previewPre}>{compiledPreview}</pre>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
