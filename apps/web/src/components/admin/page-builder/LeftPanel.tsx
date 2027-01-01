"use client";

import { Fragment, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "../icons";
import {
  COMPONENT_CATALOG,
  COMPONENT_CATEGORIES,
  type ComponentCategory,
} from "./componentCatalog";
import type { CustomTemplateEntry } from "./customTemplates";
import {
  BLOCK_CATALOG,
  BLOCK_CATEGORIES,
  type BlockCategory,
  extractSectionStructure,
  isLayerHidden,
  type LayerNode,
  sectionDisplayName,
} from "./layers";

export type LeftPanelTab = "layers" | "blocks";

export type LeftPanelSection = {
  id: string;
  type: string;
  hidden?: boolean;
} & Record<string, unknown>;

function SectionGlyph({ type }: { type: string }) {
  if (type === "heroSlider" || type === "pageBanner" || type === "productBanner") {
    return (
      <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
        <rect
          x="1.5"
          y="2.5"
          width="13"
          height="11"
          rx="1.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
        />
        <path d="M4 6h8M4 9h5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      </svg>
    );
  }
  if (
    type === "contactBlock" ||
    type === "contactPageForm" ||
    type === "cta" ||
    type === "focusBanner"
  ) {
    return (
      <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
        <path
          d="M2.5 3.5h11v7.5H6l-3.5 2.5z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
      <rect
        x="2"
        y="2.2"
        width="5.2"
        height="5.2"
        rx="1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <rect
        x="8.8"
        y="2.2"
        width="5.2"
        height="5.2"
        rx="1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <rect
        x="2"
        y="8.8"
        width="12"
        height="4.8"
        rx="1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  );
}

export function LeftPanel({
  tab,
  onTabChange,
  topControls,
  sections,
  selectedSection,
  selectedObjectId,
  extraSelectedObjectIds = [],
  expandedIds,
  onToggleExpand,
  onExpandAll,
  onSelectSection,
  onSelectLayer,
  onMoveSection,
  onReorderSection,
  onDuplicateSection,
  onSaveSectionAsComponent,
  onRemoveSection,
  onToggleSectionHidden,
  onToggleLayerHidden,
  onAddArrayItem,
  onMoveArrayItem,
  onReorderArrayItem,
  onRemoveArrayItem,
  onReorderSectionLayers,
  onRemoveExtraItem,
  onInsertBlock,
  onInsertComponent,
  customTemplates = [],
  onInsertCustomTemplate,
  onDeleteCustomTemplate,
  onComponentDragState,
  sectionErrorCount,
}: {
  tab: LeftPanelTab;
  onTabChange: (tab: LeftPanelTab) => void;
  topControls?: ReactNode;
  sections: LeftPanelSection[];
  selectedSection: number | null;
  selectedObjectId: string | null;
  extraSelectedObjectIds?: readonly string[];
  expandedIds: ReadonlySet<string>;
  onToggleExpand: (sectionId: string) => void;
  onExpandAll: (expand: boolean) => void;
  onSelectSection: (index: number) => void;
  onSelectLayer: (sectionIndex: number, objectId: string, shiftKey?: boolean) => void;
  onMoveSection: (index: number, delta: -1 | 1) => void;
  onReorderSection: (fromIndex: number, toIndex: number) => void;
  onDuplicateSection: (index: number) => void;
  /** Save a section to the shared library as a reusable custom component. */
  onSaveSectionAsComponent?: (index: number) => void;
  onRemoveSection: (index: number) => void;
  onToggleSectionHidden: (index: number) => void;
  onToggleLayerHidden: (sectionIndex: number, objectId: string) => void;
  onAddArrayItem: (
    sectionIndex: number,
    prop: string,
    newItem: unknown,
    newObjectId: string,
  ) => void;
  onMoveArrayItem: (sectionIndex: number, prop: string, fromIndex: number, delta: -1 | 1) => void;
  onReorderArrayItem: (
    sectionIndex: number,
    prop: string,
    fromIndex: number,
    toIndex: number,
  ) => void;
  onRemoveArrayItem: (sectionIndex: number, prop: string, itemIndex: number) => void;
  onReorderSectionLayers: (sectionIndex: number, nextOrder: string[]) => void;
  onRemoveExtraItem: (sectionIndex: number, itemId: string) => void;
  onInsertBlock: (type: string, atIndex?: number) => void;
  onInsertComponent: (presetId: string) => void;
  customTemplates?: readonly CustomTemplateEntry[];
  onInsertCustomTemplate?: (entry: CustomTemplateEntry, atIndex?: number) => void;
  onDeleteCustomTemplate?: (id: string) => void;
  onComponentDragState?: (drag: { id: string; label: string } | null) => void;
  sectionErrorCount: (index: number) => number;
}) {
  const [blockQuery, setBlockQuery] = useState("");
  const [blocksMode, setBlocksMode] = useState<"templates" | "components">("templates");
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const openAddAt = (at: number) => {
    setInsertAt(at);
    setBlocksMode("templates");
    onTabChange("blocks");
  };
  const [closedCategories, setClosedCategories] = useState<Set<BlockCategory>>(() => new Set());
  const [closedCompCats, setClosedCompCats] = useState<Set<ComponentCategory>>(() => new Set());
  const [expandedItems, setExpandedItems] = useState<Set<string>>(() => new Set());
  const [collapsedFrames, setCollapsedFrames] = useState<Set<string>>(() => new Set());
  const layersScrollRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll the Left Panel to the active section or inner component whenever selection changes.
  useEffect(() => {
    if (tab !== "layers" || selectedSection === null) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const container = layersScrollRef.current;
        if (!container) return;
        const secEl = container.querySelector<HTMLElement>(`[data-lp-sec="${selectedSection}"]`);
        if (!secEl) return;
        const target =
          (selectedObjectId
            ? secEl.querySelector<HTMLElement>(
                ".adm-lp__compcard.is-active, .adm-lp__frame.is-active, .adm-lp__group.is-active",
              )
            : null) ?? secEl;
        const cRect = container.getBoundingClientRect();
        const tRect = target.getBoundingClientRect();
        const outOfView = tRect.top < cRect.top + 12 || tRect.bottom > cRect.bottom - 12;
        if (outOfView) {
          target.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        }
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [tab, selectedSection, selectedObjectId]);
  const toggleFrame = (key: string) =>
    setCollapsedFrames((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    index: number;
    position: "before" | "after";
  } | null>(null);
  const [layerDrag, setLayerDrag] = useState<{ sectionIndex: number; objectId: string } | null>(
    null,
  );
  const [layerDrop, setLayerDrop] = useState<{
    sectionIndex: number;
    objectId: string;
    position: "before" | "after";
  } | null>(null);
  const [arrDrag, setArrDrag] = useState<{
    sectionIndex: number;
    prop: string;
    index: number;
  } | null>(null);
  const [arrDrop, setArrDrop] = useState<{
    sectionIndex: number;
    prop: string;
    index: number;
    position: "before" | "after";
  } | null>(null);

  const structures = useMemo(() => sections.map((s) => extractSectionStructure(s)), [sections]);

  const expandableIds = useMemo(
    () =>
      sections
        .filter((_, i) => {
          const st = structures[i];
          return Boolean(st && (st.primary.length > 0 || st.groups.length > 0));
        })
        .map((s) => s.id),
    [sections, structures],
  );
  const allExpanded = expandableIds.length > 0 && expandableIds.every((id) => expandedIds.has(id));

  const filteredCatalog = useMemo(() => {
    const q = blockQuery.trim().toLowerCase();
    if (!q) return BLOCK_CATALOG;
    return BLOCK_CATALOG.filter(
      (b) =>
        b.label.toLowerCase().includes(q) ||
        b.type.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q),
    );
  }, [blockQuery]);

  const filteredComponents = useMemo(() => {
    const q = blockQuery.trim().toLowerCase();
    if (!q) return COMPONENT_CATALOG;
    return COMPONENT_CATALOG.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q),
    );
  }, [blockQuery]);

  const toggleCategory = (cat: BlockCategory) => {
    setClosedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const toggleCompCategory = (cat: ComponentCategory) => {
    setClosedCompCats((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const toggleItemExpand = (itemKey: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemKey)) next.delete(itemKey);
      else next.add(itemKey);
      return next;
    });
  };

  if (tab === "blocks") {
    const activeSec = selectedSection !== null ? sections[selectedSection] : undefined;
    const targetName = activeSec
      ? `below "${sectionDisplayName(activeSec.type)}"`
      : "at bottom of page";

    return (
      <aside className="adm-lp" aria-label="Templates and components drawer">
        {topControls && <div className="adm-lp__controls">{topControls}</div>}
        <div className="adm-lp__head">
          <div className="adm-lp__head-title">
            <span>{blocksMode === "templates" ? "Templates" : "Components"}</span>
            <span className="adm-lp__pill">
              {blocksMode === "templates" ? BLOCK_CATALOG.length : COMPONENT_CATALOG.length}
            </span>
          </div>
          <span
            className="adm-lp__subhint"
            title={
              blocksMode === "components" && activeSec
                ? `Adds component inside "${sectionDisplayName(activeSec.type)}"`
                : `New section inserts ${targetName}`
            }
          >
            {blocksMode === "components" && activeSec && selectedSection !== null
              ? `Adds to #${selectedSection + 1}`
              : insertAt !== null
                ? `Inserts #${insertAt + 1}`
                : `Inserts ${selectedSection !== null ? `#${selectedSection + 2}` : "at end"}`}
          </span>
        </div>

        {/* Templates | Components sub-tabs */}
        <div className="adm-lp__subtabs" role="tablist" aria-label="Insert mode">
          <button
            type="button"
            role="tab"
            aria-selected={blocksMode === "templates"}
            className={cx("adm-lp__subtab", blocksMode === "templates" && "is-active")}
            onClick={() => setBlocksMode("templates")}
          >
            Templates
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={blocksMode === "components"}
            className={cx("adm-lp__subtab", blocksMode === "components" && "is-active")}
            onClick={() => setBlocksMode("components")}
          >
            Components
          </button>
        </div>

        <div className="adm-lp__search">
          <input
            type="search"
            className="adm-lp__search-input"
            value={blockQuery}
            onChange={(e) => setBlockQuery(e.target.value)}
            placeholder={blocksMode === "templates" ? "Search templates…" : "Search components…"}
            aria-label={
              blocksMode === "templates" ? "Filter section templates" : "Filter components"
            }
          />
        </div>

        <div className="adm-lp__scroll">
          {blocksMode === "templates" ? (
            <>
              {customTemplates.length > 0 &&
                (() => {
                  const q = blockQuery.trim().toLowerCase();
                  const matchingCustom = q
                    ? customTemplates.filter(
                        (t) =>
                          t.name.toLowerCase().includes(q) || t.baseLabel.toLowerCase().includes(q),
                      )
                    : customTemplates;
                  if (matchingCustom.length === 0) return null;
                  return (
                    <div className="adm-lp__cat">
                      <div className="adm-lp__cat-head">
                        <span className="adm-lp__chev-icon is-open" aria-hidden="true">
                          ▸
                        </span>
                        <span className="adm-lp__cat-name">Custom Templates</span>
                        <span className="adm-lp__cat-count">{matchingCustom.length}</span>
                      </div>
                      <div className="adm-lp__cat-list">
                        {matchingCustom.map((tpl) => (
                          <div key={tpl.id} className="adm-lp__tplrow">
                            <button
                              type="button"
                              className="adm-lp__block"
                              onClick={() => {
                                onInsertCustomTemplate?.(tpl, insertAt ?? undefined);
                                setInsertAt(null);
                                onTabChange("layers");
                              }}
                              title={`Insert ${tpl.name}`}
                            >
                              <div className="adm-lp__block-top">
                                <span className="adm-lp__tag adm-lp__tag--pill">
                                  v{tpl.version}
                                </span>
                                <span className="adm-lp__block-name">{tpl.name}</span>
                                <span className="adm-lp__block-plus" aria-hidden="true">
                                  +
                                </span>
                              </div>
                              <p className="adm-lp__block-desc">Customized from {tpl.baseLabel}</p>
                            </button>
                            {onDeleteCustomTemplate && (
                              <button
                                type="button"
                                className="adm-lp__tpldel"
                                onClick={() => onDeleteCustomTemplate(tpl.id)}
                                title={`Delete ${tpl.name}`}
                                aria-label={`Delete ${tpl.name}`}
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              {BLOCK_CATEGORIES.map((category) => {
                const items = filteredCatalog.filter((b) => b.category === category);
                if (items.length === 0) return null;
                const isOpen = blockQuery.trim().length > 0 || !closedCategories.has(category);
                return (
                  <div key={category} className="adm-lp__cat">
                    <button
                      type="button"
                      className="adm-lp__cat-head"
                      onClick={() => toggleCategory(category)}
                      aria-expanded={isOpen}
                    >
                      <span
                        className={cx("adm-lp__chev-icon", isOpen && "is-open")}
                        aria-hidden="true"
                      >
                        ▸
                      </span>
                      <span className="adm-lp__cat-name">{category}</span>
                      <span className="adm-lp__cat-count">{items.length}</span>
                    </button>
                    {isOpen && (
                      <div className="adm-lp__cat-list">
                        {items.map((block) => (
                          <button
                            key={block.type}
                            type="button"
                            className="adm-lp__block"
                            onClick={() => {
                              onInsertBlock(block.type, insertAt ?? undefined);
                              setInsertAt(null);
                              onTabChange("layers");
                            }}
                            title={`Insert ${block.label}`}
                          >
                            <div className="adm-lp__block-top">
                              <span className="adm-lp__block-icon">
                                <SectionGlyph type={block.type} />
                              </span>
                              <span className="adm-lp__block-name">{block.label}</span>
                              <span className="adm-lp__block-plus" aria-hidden="true">
                                +
                              </span>
                            </div>
                            <p className="adm-lp__block-desc">{block.description}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {filteredCatalog.length === 0 && (
                <p className="adm-lp__empty-text">
                  No section templates match &ldquo;{blockQuery}&rdquo;.
                </p>
              )}
            </>
          ) : (
            <>
              {COMPONENT_CATEGORIES.map((category) => {
                const items = filteredComponents.filter((c) => c.category === category);
                if (items.length === 0) return null;
                const isOpen = blockQuery.trim().length > 0 || !closedCompCats.has(category);
                return (
                  <div key={category} className="adm-lp__cat">
                    <button
                      type="button"
                      className="adm-lp__cat-head"
                      onClick={() => toggleCompCategory(category)}
                      aria-expanded={isOpen}
                    >
                      <span
                        className={cx("adm-lp__chev-icon", isOpen && "is-open")}
                        aria-hidden="true"
                      >
                        ▸
                      </span>
                      <span className="adm-lp__cat-name">{category}</span>
                      <span className="adm-lp__cat-count">{items.length}</span>
                    </button>
                    {isOpen && (
                      <div className="adm-lp__cat-list">
                        {items.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            className="adm-lp__block adm-lp__block--drag"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = "copy";
                              e.dataTransfer.setData("application/x-jp-component", preset.id);
                              e.dataTransfer.setData("text/plain", preset.id);
                              onComponentDragState?.({ id: preset.id, label: preset.label });
                            }}
                            onDragEnd={() => onComponentDragState?.(null)}
                            onClick={() => onInsertComponent(preset.id)}
                            title={`Click or drag onto canvas to insert ${preset.label}`}
                          >
                            <div className="adm-lp__block-top">
                              <span
                                className={cx(
                                  "adm-lp__tag",
                                  `adm-lp__tag--${preset.tag.toLowerCase()}`,
                                )}
                              >
                                {preset.tag}
                              </span>
                              <span className="adm-lp__block-name">{preset.label}</span>
                              <span className="adm-lp__block-plus" aria-hidden="true">
                                +
                              </span>
                            </div>
                            <p className="adm-lp__block-desc">{preset.description}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {filteredComponents.length === 0 && (
                <p className="adm-lp__empty-text">
                  No components match &ldquo;{blockQuery}&rdquo;.
                </p>
              )}
            </>
          )}
        </div>
      </aside>
    );
  }

  return (
    <aside className="adm-lp" aria-label="Sections and components outline">
      {topControls && <div className="adm-lp__controls">{topControls}</div>}
      {/* Sticky Outline Header */}
      <div className="adm-lp__top">
        <div className="adm-lp__head">
          <div className="adm-lp__head-title">
            <span className="adm-lp__head-icon" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="13" height="13">
                <path
                  d="M2.5 3.5h11M2.5 8h7.5M2.5 12.5h9.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span>Sections &amp; Components</span>
            <span className="adm-lp__pill">{sections.length}</span>
          </div>
          <div className="adm-lp__head-actions">
            {expandableIds.length > 0 && (
              <button
                type="button"
                className="adm-lp__iconmini"
                onClick={() => onExpandAll(!allExpanded)}
                title={allExpanded ? "Collapse all sections" : "Expand all sections"}
                aria-label={allExpanded ? "Collapse all sections" : "Expand all sections"}
              >
                <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                  {allExpanded ? (
                    <path
                      d="m4.5 4.5 3.5 3 3.5-3M4.5 11.5l3.5-3 3.5 3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.45"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : (
                    <path
                      d="m4.5 6.5 3.5-3 3.5 3M4.5 9.5l3.5 3 3.5-3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.45"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stacked Section Cards -> Component Cards -> Nested Array Groups */}
      <div ref={layersScrollRef} className="adm-lp__scroll adm-lp__scroll--cards">
        {sections.length === 0 ? (
          <div className="adm-lp__empty">
            <p>No sections on this page yet.</p>
            <button
              type="button"
              className="adm-btn adm-btn--primary adm-btn--sm"
              onClick={() => onTabChange("blocks")}
            >
              + Browse Blocks
            </button>
          </div>
        ) : (
          <ol className="adm-lp__cards">
            {sections.map((section, index) => {
              const st = structures[index] ?? { primary: [], groups: [], allNodes: [] };
              const totalCount =
                st.primary.length + st.groups.reduce((sum, g) => sum + g.items.length, 0);
              const hasContent = totalCount > 0;
              const isExpanded = expandedIds.has(section.id);
              const isSectionActive = selectedSection === index && selectedObjectId === null;
              const isWithinSection = selectedSection === index;
              const errs = sectionErrorCount(index);
              const isDragging = dragIndex === index;
              const isDropBefore =
                dragIndex !== null &&
                dragIndex !== index &&
                dropTarget?.index === index &&
                dropTarget.position === "before";
              const isDropAfter =
                dragIndex !== null &&
                dragIndex !== index &&
                dropTarget?.index === index &&
                dropTarget.position === "after";

              return (
                <Fragment key={`${section.id}-${index}`}>
                  <li
                    data-lp-sec={index}
                    className={cx(
                      "adm-lp__seccard",
                      isWithinSection && "is-within",
                      isSectionActive && "is-active",
                      section.hidden && "is-hidden",
                      isDragging && "is-dragging",
                      isDropBefore && "is-drop-before",
                      isDropAfter && "is-drop-after",
                    )}
                    onDragOver={(e) => {
                      if (dragIndex === null) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      const rect = e.currentTarget.getBoundingClientRect();
                      const position = e.clientY < rect.top + rect.height / 2 ? "before" : "after";
                      if (dropTarget?.index !== index || dropTarget.position !== position) {
                        setDropTarget({ index, position });
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragIndex === null || !dropTarget) return;
                      let toIndex =
                        dropTarget.position === "before" ? dropTarget.index : dropTarget.index + 1;
                      if (dragIndex < toIndex) toIndex -= 1;
                      if (toIndex !== dragIndex && toIndex >= 0 && toIndex < sections.length) {
                        onReorderSection(dragIndex, toIndex);
                      }
                      setDragIndex(null);
                      setDropTarget(null);
                    }}
                  >
                    {/* Section Header Row (draggable to reorder) */}
                    <div
                      className="adm-lp__sec"
                      draggable={sections.length > 1}
                      onDragStart={(e) => {
                        setDragIndex(index);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", String(index));
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDropTarget(null);
                      }}
                    >
                      {sections.length > 1 && (
                        <span
                          className="adm-lp__grip"
                          aria-hidden="true"
                          title="Drag to reorder section"
                        >
                          <svg viewBox="0 0 8 12" width="8" height="12" aria-hidden="true">
                            <circle cx="2" cy="2.5" r="1" fill="currentColor" />
                            <circle cx="6" cy="2.5" r="1" fill="currentColor" />
                            <circle cx="2" cy="6" r="1" fill="currentColor" />
                            <circle cx="6" cy="6" r="1" fill="currentColor" />
                            <circle cx="2" cy="9.5" r="1" fill="currentColor" />
                            <circle cx="6" cy="9.5" r="1" fill="currentColor" />
                          </svg>
                        </span>
                      )}
                      <button
                        type="button"
                        className="adm-lp__chev"
                        disabled={!hasContent}
                        onClick={() => onToggleExpand(section.id)}
                        aria-label={isExpanded ? "Collapse section" : "Expand section"}
                        aria-expanded={hasContent ? isExpanded : undefined}
                      >
                        {hasContent ? (
                          <span className={cx("adm-lp__chev-icon", isExpanded && "is-open")}>
                            ▸
                          </span>
                        ) : (
                          <span className="adm-lp__chev-dot" />
                        )}
                      </button>

                      <button
                        type="button"
                        className="adm-lp__sec-main"
                        onClick={() => onSelectSection(index)}
                        title={`${String(index + 1).padStart(2, "0")} ${sectionDisplayName(section.type)}`}
                      >
                        <span className={cx("adm-lp__idx", isWithinSection && "is-active")}>
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="adm-lp__sec-name">{sectionDisplayName(section.type)}</span>
                        {errs > 0 && (
                          <span className="adm-lp__err" title={`${errs} field(s) need attention`}>
                            {errs}
                          </span>
                        )}
                        {totalCount > 0 && <span className="adm-lp__count">{totalCount}</span>}
                      </button>

                      <div className="adm-lp__tools">
                        <button
                          type="button"
                          className="adm-lp__tool"
                          disabled={index === 0}
                          onClick={() => onMoveSection(index, -1)}
                          title="Move section up"
                          aria-label="Move section up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="adm-lp__tool"
                          disabled={index === sections.length - 1}
                          onClick={() => onMoveSection(index, 1)}
                          title="Move section down"
                          aria-label="Move section down"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="adm-lp__tool"
                          onClick={() => onDuplicateSection(index)}
                          title="Duplicate section"
                          aria-label="Duplicate section"
                        >
                          ⧉
                        </button>
                        {onSaveSectionAsComponent && (
                          <button
                            type="button"
                            className="adm-lp__tool"
                            onClick={() => onSaveSectionAsComponent(index)}
                            title="Save as component (reusable on any page)"
                            aria-label="Save section as component"
                          >
                            ☆
                          </button>
                        )}
                        <button
                          type="button"
                          className="adm-lp__tool adm-lp__tool--danger"
                          onClick={() => onRemoveSection(index)}
                          title="Delete section"
                          aria-label="Delete section"
                        >
                          <Icon name="trash" />
                        </button>
                        <button
                          type="button"
                          className={cx("adm-lp__eye", section.hidden && "is-forced")}
                          onClick={() => onToggleSectionHidden(index)}
                          aria-pressed={!!section.hidden}
                          title={section.hidden ? "Show section on site" : "Hide section on site"}
                          aria-label={
                            section.hidden ? "Show section on site" : "Hide section on site"
                          }
                        >
                          <Icon name={section.hidden ? "eyeOff" : "eye"} />
                        </button>
                      </div>
                    </div>

                    {/* Expanded Section Body: Primary Component Cards + Nested Array Groups */}
                    {hasContent && isExpanded && (
                      <div className="adm-lp__secbody">
                        <div className="adm-lp__rail">
                          {/* Hierarchical Figma Frame Groups (Header & Media -> Content & Actions -> Text Group) */}
                          {st.primary.length > 0 &&
                            (() => {
                              const renderLayerCard = (layer: LayerNode) => {
                                const hidden = isLayerHidden(section, layer.objectId);
                                const isActive =
                                  selectedSection === index && selectedObjectId === layer.objectId;
                                const isDraggingLayer =
                                  layerDrag?.sectionIndex === index &&
                                  layerDrag.objectId === layer.objectId;
                                const isDropBeforeLayer =
                                  layerDrag?.sectionIndex === index &&
                                  layerDrag.objectId !== layer.objectId &&
                                  layerDrop?.sectionIndex === index &&
                                  layerDrop.objectId === layer.objectId &&
                                  layerDrop.position === "before";
                                const isDropAfterLayer =
                                  layerDrag?.sectionIndex === index &&
                                  layerDrag.objectId !== layer.objectId &&
                                  layerDrop?.sectionIndex === index &&
                                  layerDrop.objectId === layer.objectId &&
                                  layerDrop.position === "after";
                                const canDragLayer = st.primary.length > 1;
                                return (
                                  <div
                                    key={layer.objectId}
                                    draggable={canDragLayer}
                                    onDragStart={(e) => {
                                      e.stopPropagation();
                                      setLayerDrag({
                                        sectionIndex: index,
                                        objectId: layer.objectId,
                                      });
                                      e.dataTransfer.effectAllowed = "move";
                                      e.dataTransfer.setData("text/plain", layer.objectId);
                                    }}
                                    onDragOver={(e) => {
                                      if (!layerDrag || layerDrag.sectionIndex !== index) return;
                                      e.preventDefault();
                                      e.stopPropagation();
                                      e.dataTransfer.dropEffect = "move";
                                      const rect = e.currentTarget.getBoundingClientRect();
                                      const position =
                                        e.clientY < rect.top + rect.height / 2 ? "before" : "after";
                                      if (
                                        layerDrop?.objectId !== layer.objectId ||
                                        layerDrop.position !== position
                                      ) {
                                        setLayerDrop({
                                          sectionIndex: index,
                                          objectId: layer.objectId,
                                          position,
                                        });
                                      }
                                    }}
                                    onDrop={(e) => {
                                      if (
                                        !layerDrag ||
                                        layerDrag.sectionIndex !== index ||
                                        !layerDrop
                                      )
                                        return;
                                      e.preventDefault();
                                      e.stopPropagation();
                                      const currentIds = [
                                        ...st.primary.map((n) => n.objectId),
                                        ...st.groups.map((g) => g.prop),
                                      ];
                                      const fromIdx = currentIds.indexOf(layerDrag.objectId);
                                      const targetIdx = currentIds.indexOf(layerDrop.objectId);
                                      if (fromIdx >= 0 && targetIdx >= 0) {
                                        let toIdx =
                                          layerDrop.position === "before"
                                            ? targetIdx
                                            : targetIdx + 1;
                                        if (fromIdx < toIdx) toIdx -= 1;
                                        if (toIdx !== fromIdx) {
                                          const next = [...currentIds];
                                          const [moved] = next.splice(fromIdx, 1);
                                          if (moved) {
                                            next.splice(toIdx, 0, moved);
                                            onReorderSectionLayers(index, next);
                                          }
                                        }
                                      }
                                      setLayerDrag(null);
                                      setLayerDrop(null);
                                    }}
                                    onDragEnd={() => {
                                      setLayerDrag(null);
                                      setLayerDrop(null);
                                    }}
                                    className={cx(
                                      "adm-lp__compcard",
                                      isActive && "is-active",
                                      !isActive &&
                                        selectedSection === index &&
                                        extraSelectedObjectIds.includes(layer.objectId) &&
                                        "is-multi",
                                      (hidden || section.hidden) && "is-hidden",
                                      isDraggingLayer && "is-dragging",
                                      isDropBeforeLayer && "is-drop-before",
                                      isDropAfterLayer && "is-drop-after",
                                    )}
                                  >
                                    {canDragLayer && (
                                      <span
                                        className="adm-lp__grip adm-lp__grip--sm"
                                        aria-hidden="true"
                                        title="Drag to reorder layer"
                                      >
                                        ⋮⋮
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      className="adm-lp__comp-main"
                                      onClick={(e) =>
                                        onSelectLayer(index, layer.objectId, e.shiftKey)
                                      }
                                      title={`${layer.label}: ${layer.preview} (Shift+Click to multi-select)`}
                                    >
                                      <span
                                        className={cx(
                                          "adm-lp__tag",
                                          `adm-lp__tag--${layer.tag.toLowerCase()}`,
                                          isActive && "is-selected",
                                        )}
                                      >
                                        {layer.tag}
                                      </span>
                                      <span className="adm-lp__child-text">
                                        {layer.preview || layer.label}
                                      </span>
                                    </button>
                                    {layer.isExtraItem && (
                                      <button
                                        type="button"
                                        className="adm-lp__tool adm-lp__tool--danger"
                                        onClick={() => onRemoveExtraItem(index, layer.objectId)}
                                        title={`Remove ${layer.label}`}
                                        aria-label={`Remove ${layer.label}`}
                                      >
                                        ✕
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      className={cx("adm-lp__eye", hidden && "is-forced")}
                                      onClick={() => onToggleLayerHidden(index, layer.objectId)}
                                      aria-pressed={hidden}
                                      title={
                                        hidden
                                          ? `Show ${layer.label}`
                                          : `Hide ${layer.label} (keeps content)`
                                      }
                                      aria-label={
                                        hidden ? `Show ${layer.label}` : `Hide ${layer.label}`
                                      }
                                    >
                                      <Icon name={hidden ? "eyeOff" : "eye"} />
                                    </button>
                                  </div>
                                );
                              };

                              const isTextTag = (t: LayerNode["tag"]) =>
                                t === "PILL" ||
                                t === "H1" ||
                                t === "H2" ||
                                t === "B1" ||
                                t === "NOTE";

                              // Dedicated 2-column hierarchy for ContactBlock ("Partner with Us"):
                              // Main CTA Row (2 Col) -> Left Info Column (Heading, Body, Insignia) + Right Form Column (Form, 2-Col Fields, Submit).
                              if (section.type === "contactBlock") {
                                const infoNodes = st.primary.filter(
                                  (n) =>
                                    n.objectId === "heading" ||
                                    n.objectId === "text" ||
                                    n.objectId === "image" ||
                                    n.objectId === "image-overlay",
                                );
                                const formNodes = st.primary.filter((n) =>
                                  n.objectId.startsWith("form"),
                                );
                                const extraNodes = st.primary.filter(
                                  (n) => !infoNodes.includes(n) && !formNodes.includes(n),
                                );
                                const fRowKey = `${section.id}:row`;
                                const fColKey = `${section.id}:col`;
                                const fRowOpen = !collapsedFrames.has(fRowKey);
                                const fColOpen = !collapsedFrames.has(fColKey);
                                const isRowSelected =
                                  selectedSection === index && selectedObjectId === "__group__:row";
                                const isColSelected =
                                  selectedSection === index && selectedObjectId === "__group__:col";
                                return (
                                  <div className="adm-lp__framebody">
                                    <div
                                      className={cx(
                                        "adm-lp__frame adm-lp__frame--outer",
                                        isRowSelected && "is-active",
                                      )}
                                    >
                                      <div className="adm-lp__framebar">
                                        <button
                                          type="button"
                                          className="adm-lp__framechev"
                                          onClick={() => toggleFrame(fRowKey)}
                                          aria-expanded={fRowOpen}
                                          aria-label={
                                            fRowOpen
                                              ? "Collapse Main CTA Row"
                                              : "Expand Main CTA Row"
                                          }
                                        >
                                          <span
                                            className={cx(
                                              "adm-lp__chev-icon",
                                              fRowOpen && "is-open",
                                            )}
                                          >
                                            ▸
                                          </span>
                                        </button>
                                        <button
                                          type="button"
                                          className="adm-lp__framepick"
                                          onClick={() => onSelectLayer(index, "__group__:row")}
                                          title="Select 2-Column Main CTA Row (Left Info + Right Form)"
                                        >
                                          <span className="adm-lp__framename">
                                            Main CTA Row (2 Col)
                                          </span>
                                          <span className="adm-lp__framecnt">
                                            {infoNodes.length + formNodes.length}
                                          </span>
                                        </button>
                                      </div>
                                      {fRowOpen && (
                                        <div className="adm-lp__framebody">
                                          <div
                                            className={cx(
                                              "adm-lp__frame",
                                              isColSelected && "is-active",
                                            )}
                                          >
                                            <div className="adm-lp__framebar">
                                              <button
                                                type="button"
                                                className="adm-lp__framechev"
                                                onClick={() => toggleFrame(fColKey)}
                                                aria-expanded={fColOpen}
                                                aria-label={
                                                  fColOpen
                                                    ? "Collapse Info Column"
                                                    : "Expand Info Column"
                                                }
                                              >
                                                <span
                                                  className={cx(
                                                    "adm-lp__chev-icon",
                                                    fColOpen && "is-open",
                                                  )}
                                                >
                                                  ▸
                                                </span>
                                              </button>
                                              <button
                                                type="button"
                                                className="adm-lp__framepick"
                                                onClick={() =>
                                                  onSelectLayer(index, "__group__:col")
                                                }
                                                title="Select Left Info Column (Heading, Body & Insignia)"
                                              >
                                                <span className="adm-lp__framename">
                                                  Info Column
                                                </span>
                                                <span className="adm-lp__framecnt">
                                                  {infoNodes.length}
                                                </span>
                                              </button>
                                            </div>
                                            {fColOpen && (
                                              <div className="adm-lp__complist">
                                                {infoNodes.map(renderLayerCard)}
                                              </div>
                                            )}
                                          </div>
                                          <div className="adm-lp__complist">
                                            {formNodes.map(renderLayerCard)}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                    {extraNodes.length > 0 && (
                                      <div className="adm-lp__complist">
                                        {extraNodes.map(renderLayerCard)}
                                      </div>
                                    )}
                                  </div>
                                );
                              }
                              const textNodes = st.primary.filter((n) => isTextTag(n.tag));
                              const actionNodes = st.primary.filter(
                                (n) => n.tag === "BTN" || n.tag === "FORM",
                              );
                              const mediaNodes = st.primary.filter((n) => n.tag === "IMG");
                              const otherNodes = st.primary.filter(
                                (n) =>
                                  !isTextTag(n.tag) &&
                                  n.tag !== "BTN" &&
                                  n.tag !== "FORM" &&
                                  n.tag !== "IMG",
                              );

                              const useHierarchy =
                                (textNodes.length >= 1 && actionNodes.length > 0) ||
                                (textNodes.length >= 2 && mediaNodes.length > 0);

                              if (!useHierarchy) {
                                return (
                                  <div className="adm-lp__complist">
                                    {st.primary.map(renderLayerCard)}
                                  </div>
                                );
                              }

                              const fRowKey = `${section.id}:row`;
                              const fColKey = `${section.id}:col`;
                              const fTxtKey = `${section.id}:txt`;
                              const hasActiveTxt =
                                selectedSection === index &&
                                textNodes.some((n) => n.objectId === selectedObjectId);
                              const hasActiveCol =
                                hasActiveTxt ||
                                (selectedSection === index &&
                                  (selectedObjectId === "__group__:txt" ||
                                    actionNodes.some((n) => n.objectId === selectedObjectId)));
                              const hasActiveRow =
                                hasActiveCol ||
                                (selectedSection === index &&
                                  (selectedObjectId === "__group__:col" ||
                                    mediaNodes.some((n) => n.objectId === selectedObjectId) ||
                                    otherNodes.some((n) => n.objectId === selectedObjectId)));
                              const fRowOpen = !collapsedFrames.has(fRowKey) || hasActiveRow;
                              const fColOpen = !collapsedFrames.has(fColKey) || hasActiveCol;
                              const fTxtOpen = !collapsedFrames.has(fTxtKey) || hasActiveTxt;
                              const isRowSelected =
                                selectedSection === index && selectedObjectId === "__group__:row";
                              const isColSelected =
                                selectedSection === index && selectedObjectId === "__group__:col";
                              const isTxtSelected =
                                selectedSection === index && selectedObjectId === "__group__:txt";

                              const textGroupEl =
                                textNodes.length >= 2 ? (
                                  <div
                                    className={cx("adm-lp__frame", isTxtSelected && "is-active")}
                                  >
                                    <div className="adm-lp__framebar">
                                      <button
                                        type="button"
                                        className="adm-lp__framechev"
                                        onClick={() => toggleFrame(fTxtKey)}
                                        aria-expanded={fTxtOpen}
                                        aria-label={
                                          fTxtOpen ? "Collapse Text Group" : "Expand Text Group"
                                        }
                                      >
                                        <span
                                          className={cx("adm-lp__chev-icon", fTxtOpen && "is-open")}
                                        >
                                          ▸
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        className="adm-lp__framepick"
                                        onClick={() => onSelectLayer(index, "__group__:txt")}
                                        title="Select Text Group to adjust padding, gap & styling"
                                      >
                                        <span className="adm-lp__framename">Text Group</span>
                                        <span className="adm-lp__framecnt">{textNodes.length}</span>
                                      </button>
                                    </div>
                                    {fTxtOpen && (
                                      <div className="adm-lp__complist">
                                        {textNodes.map(renderLayerCard)}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="adm-lp__complist">
                                    {textNodes.map(renderLayerCard)}
                                  </div>
                                );

                              const contentColEl =
                                actionNodes.length > 0 ? (
                                  <div
                                    className={cx("adm-lp__frame", isColSelected && "is-active")}
                                  >
                                    <div className="adm-lp__framebar">
                                      <button
                                        type="button"
                                        className="adm-lp__framechev"
                                        onClick={() => toggleFrame(fColKey)}
                                        aria-expanded={fColOpen}
                                        aria-label={
                                          fColOpen
                                            ? "Collapse Content & Actions"
                                            : "Expand Content & Actions"
                                        }
                                      >
                                        <span
                                          className={cx("adm-lp__chev-icon", fColOpen && "is-open")}
                                        >
                                          ▸
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        className="adm-lp__framepick"
                                        onClick={() => onSelectLayer(index, "__group__:col")}
                                        title="Select Content & Actions group to adjust padding, gap & styling"
                                      >
                                        <span className="adm-lp__framename">
                                          Content &amp; Actions
                                        </span>
                                        <span className="adm-lp__framecnt">
                                          {textNodes.length + actionNodes.length}
                                        </span>
                                      </button>
                                    </div>
                                    {fColOpen && (
                                      <div className="adm-lp__framebody">
                                        {textGroupEl}
                                        <div className="adm-lp__complist">
                                          {actionNodes.map(renderLayerCard)}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  textGroupEl
                                );

                              return (
                                <div className="adm-lp__framebody">
                                  {mediaNodes.length > 0 ? (
                                    <div
                                      className={cx(
                                        "adm-lp__frame adm-lp__frame--outer",
                                        isRowSelected && "is-active",
                                      )}
                                    >
                                      <div className="adm-lp__framebar">
                                        <button
                                          type="button"
                                          className="adm-lp__framechev"
                                          onClick={() => toggleFrame(fRowKey)}
                                          aria-expanded={fRowOpen}
                                          aria-label={
                                            fRowOpen
                                              ? "Collapse Header & Media Row"
                                              : "Expand Header & Media Row"
                                          }
                                        >
                                          <span
                                            className={cx(
                                              "adm-lp__chev-icon",
                                              fRowOpen && "is-open",
                                            )}
                                          >
                                            ▸
                                          </span>
                                        </button>
                                        <button
                                          type="button"
                                          className="adm-lp__framepick"
                                          onClick={() => onSelectLayer(index, "__group__:row")}
                                          title="Select Header & Media Row to adjust padding, gap & styling"
                                        >
                                          <span className="adm-lp__framename">
                                            Header &amp; Media Row
                                          </span>
                                          <span className="adm-lp__framecnt">
                                            {textNodes.length +
                                              actionNodes.length +
                                              mediaNodes.length}
                                          </span>
                                        </button>
                                      </div>
                                      {fRowOpen && (
                                        <div className="adm-lp__framebody">
                                          {contentColEl}
                                          <div className="adm-lp__complist">
                                            {mediaNodes.map(renderLayerCard)}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    contentColEl
                                  )}
                                  {otherNodes.length > 0 && (
                                    <div className="adm-lp__complist">
                                      {otherNodes.map(renderLayerCard)}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                          {/* Nested Array Groups (HERO SLIDES, PILLAR CARDS, PRACTICE CARDS...) */}
                          {st.groups.map((group) => {
                            const groupObjId = `__group__:${group.prop}`;
                            const isGroupActive =
                              selectedSection === index && selectedObjectId === groupObjId;
                            return (
                              <div
                                key={group.prop}
                                className={cx("adm-lp__group", isGroupActive && "is-active")}
                              >
                                <div
                                  className={cx("adm-lp__grouphead", isGroupActive && "is-active")}
                                >
                                  <button
                                    type="button"
                                    className="adm-lp__grouppick"
                                    onClick={() => onSelectLayer(index, groupObjId)}
                                    title={`Select ${group.label} group to adjust padding, gap & styling`}
                                  >
                                    <span className="adm-lp__grouplabel">
                                      {group.label} ({group.items.length})
                                    </span>
                                  </button>
                                  <div className="adm-lp__groupactions">
                                    {st.primary.length > 0 && (
                                      <>
                                        <button
                                          type="button"
                                          className="adm-lp__tool"
                                          title={`Move ${group.label} up in section`}
                                          aria-label={`Move ${group.label} up`}
                                          onClick={() => {
                                            const ids = [
                                              ...st.primary.map((n) => n.objectId),
                                              ...st.groups.map((g) => g.prop),
                                            ];
                                            const current = Array.isArray(section.layerOrder)
                                              ? (section.layerOrder as string[])
                                              : ids;
                                            const merged = [
                                              ...current.filter((id) => ids.includes(id)),
                                              ...ids.filter((id) => !current.includes(id)),
                                            ];
                                            const idx = merged.indexOf(group.prop);
                                            if (idx > 0) {
                                              const next = [...merged];
                                              [next[idx - 1], next[idx]] = [
                                                next[idx]!,
                                                next[idx - 1]!,
                                              ];
                                              onReorderSectionLayers(index, next);
                                            }
                                          }}
                                        >
                                          ↑
                                        </button>
                                        <button
                                          type="button"
                                          className="adm-lp__tool"
                                          title={`Move ${group.label} down in section`}
                                          aria-label={`Move ${group.label} down`}
                                          onClick={() => {
                                            const ids = [
                                              ...st.primary.map((n) => n.objectId),
                                              ...st.groups.map((g) => g.prop),
                                            ];
                                            const current = Array.isArray(section.layerOrder)
                                              ? (section.layerOrder as string[])
                                              : ids;
                                            const merged = [
                                              ...current.filter((id) => ids.includes(id)),
                                              ...ids.filter((id) => !current.includes(id)),
                                            ];
                                            const idx = merged.indexOf(group.prop);
                                            if (idx >= 0 && idx < merged.length - 1) {
                                              const next = [...merged];
                                              [next[idx], next[idx + 1]] = [
                                                next[idx + 1]!,
                                                next[idx]!,
                                              ];
                                              onReorderSectionLayers(index, next);
                                            }
                                          }}
                                        >
                                          ↓
                                        </button>
                                      </>
                                    )}
                                    <button
                                      type="button"
                                      className="adm-lp__groupadd"
                                      onClick={() => {
                                        const nextIdx = group.items.length;
                                        const item = group.createItem(nextIdx);
                                        const prefix =
                                          group.prop === "slides"
                                            ? "slide"
                                            : group.prop === "pillars"
                                              ? "pillar"
                                              : group.prop === "clients"
                                                ? "client"
                                                : group.prop === "cards"
                                                  ? "card"
                                                  : group.prop === "values"
                                                    ? "value"
                                                    : group.prop === "features"
                                                      ? "feature"
                                                      : group.prop === "stats"
                                                        ? "stat"
                                                        : group.prop === "boxes"
                                                          ? "box"
                                                          : group.prop === "halfBoxes"
                                                            ? "halfBox"
                                                            : group.prop === "challenges"
                                                              ? "challenge"
                                                              : group.prop === "solutions"
                                                                ? "solution"
                                                                : group.prop === "benefits"
                                                                  ? "benefit"
                                                                  : group.prop === "steps"
                                                                    ? "step"
                                                                    : group.prop === "models"
                                                                      ? "model"
                                                                      : group.prop === "points"
                                                                        ? "point"
                                                                        : group.prop === "items" &&
                                                                            section.type ===
                                                                              "serviceSubServices"
                                                                          ? "subservice"
                                                                          : group.prop ===
                                                                                "items" &&
                                                                              section.type ===
                                                                                "serviceCapabilities"
                                                                            ? "capability"
                                                                            : group.prop ===
                                                                                  "items" &&
                                                                                section.type ===
                                                                                  "serviceBestPractices"
                                                                              ? "practice"
                                                                              : group.prop ===
                                                                                    "items" &&
                                                                                  section.type ===
                                                                                    "serviceFaqs"
                                                                                ? "faq"
                                                                                : group.prop ===
                                                                                    "tabs"
                                                                                  ? `tab-${nextIdx}-heading`
                                                                                  : "item";
                                        const itemId =
                                          typeof item === "object" && item !== null && "id" in item
                                            ? String((item as { id?: unknown }).id ?? "")
                                            : "";
                                        const nextObjectId =
                                          group.prop === "tabs"
                                            ? `tab-${nextIdx}-heading`
                                            : group.prop === "items" &&
                                                section.type === "customBlock"
                                              ? itemId || `item-${nextIdx}`
                                              : `${prefix}-${nextIdx}`;
                                        onAddArrayItem(index, group.prop, item, nextObjectId);
                                      }}
                                      title={`Add item to ${group.label}`}
                                    >
                                      + Add
                                    </button>
                                  </div>
                                </div>

                                {group.items.length === 0 ? (
                                  <p className="adm-lp__groupempty">Empty list</p>
                                ) : (
                                  <div className="adm-lp__complist">
                                    {group.items.map((item) => {
                                      const itemKey = `${section.id}:${group.prop}:${item.index}`;
                                      const hasSub = Boolean(item.children?.length);
                                      const isSelectedObj = (id: string) =>
                                        selectedSection === index &&
                                        (selectedObjectId === id ||
                                          extraSelectedObjectIds.includes(id));
                                      const hasActiveSub = Boolean(
                                        selectedSection === index &&
                                        item.children?.some(
                                          (c) =>
                                            isSelectedObj(c.objectId) ||
                                            c.children?.some((gc) => isSelectedObj(gc.objectId)),
                                        ),
                                      );
                                      const isItemActive =
                                        selectedSection === index &&
                                        selectedObjectId === item.objectId;
                                      const isItemMulti =
                                        !isItemActive &&
                                        selectedSection === index &&
                                        extraSelectedObjectIds.includes(item.objectId);
                                      const isItemExpanded =
                                        hasSub && (expandedItems.has(itemKey) || hasActiveSub);
                                      const itemHidden =
                                        item.hasDomObject && isLayerHidden(section, item.objectId);
                                      const canDragArr = group.items.length > 1;
                                      const isArrDragging =
                                        arrDrag?.sectionIndex === index &&
                                        arrDrag.prop === group.prop &&
                                        arrDrag.index === item.index;
                                      const isArrDropBefore =
                                        arrDrag?.sectionIndex === index &&
                                        arrDrag.prop === group.prop &&
                                        arrDrag.index !== item.index &&
                                        arrDrop?.sectionIndex === index &&
                                        arrDrop.prop === group.prop &&
                                        arrDrop.index === item.index &&
                                        arrDrop.position === "before";
                                      const isArrDropAfter =
                                        arrDrag?.sectionIndex === index &&
                                        arrDrag.prop === group.prop &&
                                        arrDrag.index !== item.index &&
                                        arrDrop?.sectionIndex === index &&
                                        arrDrop.prop === group.prop &&
                                        arrDrop.index === item.index &&
                                        arrDrop.position === "after";

                                      return (
                                        <div key={itemKey} className="adm-lp__itemwrap">
                                          <div
                                            draggable={canDragArr}
                                            onDragStart={(e) => {
                                              e.stopPropagation();
                                              setArrDrag({
                                                sectionIndex: index,
                                                prop: group.prop,
                                                index: item.index,
                                              });
                                              e.dataTransfer.effectAllowed = "move";
                                              e.dataTransfer.setData(
                                                "text/plain",
                                                String(item.index),
                                              );
                                            }}
                                            onDragOver={(e) => {
                                              if (
                                                !arrDrag ||
                                                arrDrag.sectionIndex !== index ||
                                                arrDrag.prop !== group.prop
                                              ) {
                                                return;
                                              }
                                              e.preventDefault();
                                              e.stopPropagation();
                                              e.dataTransfer.dropEffect = "move";
                                              const rect = e.currentTarget.getBoundingClientRect();
                                              const position =
                                                e.clientY < rect.top + rect.height / 2
                                                  ? "before"
                                                  : "after";
                                              if (
                                                arrDrop?.index !== item.index ||
                                                arrDrop.position !== position
                                              ) {
                                                setArrDrop({
                                                  sectionIndex: index,
                                                  prop: group.prop,
                                                  index: item.index,
                                                  position,
                                                });
                                              }
                                            }}
                                            onDrop={(e) => {
                                              if (
                                                !arrDrag ||
                                                arrDrag.sectionIndex !== index ||
                                                arrDrag.prop !== group.prop ||
                                                !arrDrop
                                              ) {
                                                return;
                                              }
                                              e.preventDefault();
                                              e.stopPropagation();
                                              let toIdx =
                                                arrDrop.position === "before"
                                                  ? arrDrop.index
                                                  : arrDrop.index + 1;
                                              if (arrDrag.index < toIdx) toIdx -= 1;
                                              if (toIdx !== arrDrag.index) {
                                                onReorderArrayItem(
                                                  index,
                                                  group.prop,
                                                  arrDrag.index,
                                                  toIdx,
                                                );
                                              }
                                              setArrDrag(null);
                                              setArrDrop(null);
                                            }}
                                            onDragEnd={() => {
                                              setArrDrag(null);
                                              setArrDrop(null);
                                            }}
                                            className={cx(
                                              "adm-lp__compcard adm-lp__compcard--item",
                                              isItemActive && "is-active",
                                              isItemMulti && "is-multi",
                                              hasActiveSub && !isItemActive && "is-within",
                                              (itemHidden || section.hidden) && "is-hidden",
                                              isArrDragging && "is-dragging",
                                              isArrDropBefore && "is-drop-before",
                                              isArrDropAfter && "is-drop-after",
                                            )}
                                          >
                                            {canDragArr && (
                                              <span
                                                className="adm-lp__grip adm-lp__grip--sm"
                                                aria-hidden="true"
                                                title="Drag to reorder"
                                              >
                                                ⋮⋮
                                              </span>
                                            )}
                                            {hasSub && (
                                              <button
                                                type="button"
                                                className="adm-lp__subchev"
                                                onClick={() => toggleItemExpand(itemKey)}
                                                aria-expanded={isItemExpanded}
                                                aria-label={
                                                  isItemExpanded
                                                    ? `Collapse ${item.label}`
                                                    : `Expand ${item.label} components`
                                                }
                                              >
                                                <span
                                                  className={cx(
                                                    "adm-lp__chev-icon",
                                                    isItemExpanded && "is-open",
                                                  )}
                                                >
                                                  ▸
                                                </span>
                                              </button>
                                            )}

                                            <button
                                              type="button"
                                              className="adm-lp__comp-main"
                                              onClick={(e) =>
                                                onSelectLayer(index, item.objectId, e.shiftKey)
                                              }
                                              title={`${item.label}: ${item.preview} (Shift+Click to multi-select)`}
                                            >
                                              <span className="adm-lp__itemnum">
                                                {String(item.index + 1).padStart(2, "0")}
                                              </span>
                                              <span className="adm-lp__child-text">
                                                {item.preview || item.label}
                                              </span>
                                            </button>

                                            <div className="adm-lp__itemtools">
                                              <button
                                                type="button"
                                                className="adm-lp__tool"
                                                disabled={item.index === 0}
                                                onClick={() =>
                                                  onMoveArrayItem(index, group.prop, item.index, -1)
                                                }
                                                title="Move up"
                                                aria-label="Move item up"
                                              >
                                                ↑
                                              </button>
                                              <button
                                                type="button"
                                                className="adm-lp__tool"
                                                disabled={item.index === group.items.length - 1}
                                                onClick={() =>
                                                  onMoveArrayItem(index, group.prop, item.index, 1)
                                                }
                                                title="Move down"
                                                aria-label="Move item down"
                                              >
                                                ↓
                                              </button>
                                              <button
                                                type="button"
                                                className="adm-lp__tool adm-lp__tool--danger"
                                                onClick={() =>
                                                  onRemoveArrayItem(index, group.prop, item.index)
                                                }
                                                title="Remove item"
                                                aria-label="Remove item"
                                              >
                                                ✕
                                              </button>
                                              {item.hasDomObject && (
                                                <button
                                                  type="button"
                                                  className={cx(
                                                    "adm-lp__eye",
                                                    itemHidden && "is-forced",
                                                  )}
                                                  onClick={() =>
                                                    onToggleLayerHidden(index, item.objectId)
                                                  }
                                                  aria-pressed={itemHidden}
                                                  title={
                                                    itemHidden
                                                      ? `Show ${item.label}`
                                                      : `Hide ${item.label}`
                                                  }
                                                  aria-label={
                                                    itemHidden
                                                      ? `Show ${item.label}`
                                                      : `Hide ${item.label}`
                                                  }
                                                >
                                                  <Icon name={itemHidden ? "eyeOff" : "eye"} />
                                                </button>
                                              )}
                                            </div>
                                          </div>

                                          {/* Sub-Components inside an expanded Slide or Card */}
                                          {isItemExpanded && item.children && (
                                            <div className="adm-lp__sublist">
                                              {item.children.map((sub) => {
                                                const subHidden = isLayerHidden(
                                                  section,
                                                  sub.objectId,
                                                );
                                                const subActive =
                                                  selectedSection === index &&
                                                  selectedObjectId === sub.objectId;
                                                const subMulti =
                                                  !subActive &&
                                                  selectedSection === index &&
                                                  extraSelectedObjectIds.includes(sub.objectId);
                                                return (
                                                  <Fragment key={sub.objectId}>
                                                    <div
                                                      className={cx(
                                                        "adm-lp__compcard adm-lp__compcard--sub",
                                                        subActive && "is-active",
                                                        subMulti && "is-multi",
                                                        (subHidden ||
                                                          itemHidden ||
                                                          section.hidden) &&
                                                          "is-hidden",
                                                      )}
                                                    >
                                                      <button
                                                        type="button"
                                                        className="adm-lp__comp-main"
                                                        onClick={(e) =>
                                                          onSelectLayer(
                                                            index,
                                                            sub.objectId,
                                                            e.shiftKey,
                                                          )
                                                        }
                                                        title={`${sub.label}: ${sub.preview} (Shift+Click to multi-select)`}
                                                      >
                                                        <span
                                                          className={cx(
                                                            "adm-lp__tag",
                                                            `adm-lp__tag--${sub.tag.toLowerCase()}`,
                                                            (subActive || subMulti) &&
                                                              "is-selected",
                                                          )}
                                                        >
                                                          {sub.tag}
                                                        </span>
                                                        <span className="adm-lp__child-text">
                                                          {sub.children?.length
                                                            ? sub.label
                                                            : sub.preview || sub.label}
                                                        </span>
                                                      </button>
                                                      <button
                                                        type="button"
                                                        className={cx(
                                                          "adm-lp__eye",
                                                          subHidden && "is-forced",
                                                        )}
                                                        onClick={() =>
                                                          onToggleLayerHidden(index, sub.objectId)
                                                        }
                                                        aria-pressed={subHidden}
                                                        title={
                                                          subHidden
                                                            ? `Show ${sub.label}`
                                                            : `Hide ${sub.label}`
                                                        }
                                                        aria-label={
                                                          subHidden
                                                            ? `Show ${sub.label}`
                                                            : `Hide ${sub.label}`
                                                        }
                                                      >
                                                        <Icon name={subHidden ? "eyeOff" : "eye"} />
                                                      </button>
                                                    </div>
                                                    {sub.children && sub.children.length > 0 && (
                                                      <div className="adm-lp__subsublist">
                                                        {sub.children.map((gc) => {
                                                          const gcHidden = isLayerHidden(
                                                            section,
                                                            gc.objectId,
                                                          );
                                                          const gcActive =
                                                            selectedSection === index &&
                                                            selectedObjectId === gc.objectId;
                                                          const gcMulti =
                                                            !gcActive &&
                                                            selectedSection === index &&
                                                            extraSelectedObjectIds.includes(
                                                              gc.objectId,
                                                            );
                                                          return (
                                                            <div
                                                              key={gc.objectId}
                                                              className={cx(
                                                                "adm-lp__compcard adm-lp__compcard--sub",
                                                                gcActive && "is-active",
                                                                gcMulti && "is-multi",
                                                                (gcHidden ||
                                                                  subHidden ||
                                                                  itemHidden ||
                                                                  section.hidden) &&
                                                                  "is-hidden",
                                                              )}
                                                            >
                                                              <button
                                                                type="button"
                                                                className="adm-lp__comp-main"
                                                                onClick={(e) =>
                                                                  onSelectLayer(
                                                                    index,
                                                                    gc.objectId,
                                                                    e.shiftKey,
                                                                  )
                                                                }
                                                                title={`${gc.label}: ${gc.preview} (Shift+Click to multi-select)`}
                                                              >
                                                                <span
                                                                  className={cx(
                                                                    "adm-lp__tag",
                                                                    `adm-lp__tag--${gc.tag.toLowerCase()}`,
                                                                    (gcActive || gcMulti) &&
                                                                      "is-selected",
                                                                  )}
                                                                >
                                                                  {gc.tag}
                                                                </span>
                                                                <span className="adm-lp__child-text">
                                                                  {gc.preview || gc.label}
                                                                </span>
                                                              </button>
                                                              <button
                                                                type="button"
                                                                className={cx(
                                                                  "adm-lp__eye",
                                                                  gcHidden && "is-forced",
                                                                )}
                                                                onClick={() =>
                                                                  onToggleLayerHidden(
                                                                    index,
                                                                    gc.objectId,
                                                                  )
                                                                }
                                                                aria-pressed={gcHidden}
                                                                title={
                                                                  gcHidden
                                                                    ? `Show ${gc.label}`
                                                                    : `Hide ${gc.label}`
                                                                }
                                                                aria-label={
                                                                  gcHidden
                                                                    ? `Show ${gc.label}`
                                                                    : `Hide ${gc.label}`
                                                                }
                                                              >
                                                                <Icon
                                                                  name={gcHidden ? "eyeOff" : "eye"}
                                                                />
                                                              </button>
                                                            </div>
                                                          );
                                                        })}
                                                      </div>
                                                    )}
                                                  </Fragment>
                                                );
                                              })}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </li>
                  {/* Hover "+" inserter in the grey gap between adjacent sections */}
                  {index < sections.length - 1 && (
                    <li
                      className="adm-lp__between"
                      aria-label={`Insert section after #${index + 1}`}
                    >
                      <button
                        type="button"
                        className="adm-lp__between-btn"
                        onClick={() => openAddAt(index + 1)}
                        title={`Insert section between #${index + 1} and #${index + 2}`}
                        aria-label={`Insert section after section ${index + 1}`}
                      >
                        <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
                          <path
                            d="M6 2.25v7.5M2.25 6h7.5"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                          />
                        </svg>
                      </button>
                    </li>
                  )}
                </Fragment>
              );
            })}
          </ol>
        )}
        {sections.length > 0 && (
          <div className="adm-lp__addbottom-wrap">
            <button
              type="button"
              className="adm-lp__addbottom"
              onClick={() => openAddAt(sections.length)}
              title="Add a new section at the bottom of the page"
            >
              + Add Section
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
