// src/pages/MSATemplateEditorPage.jsx

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  createEmptyParagraphBlock,
  createEmptyTableBlock,
  deepCloneTemplate,
  FIELD_BY_TOKEN,
  makeBlockId,
} from "../components/msa-wo/MSATemplateDefinition";

import {
  MSATemplatePages,
} from "../components/msa-wo/MSATemplatePages";

import "../components/msa-wo/MSADocumentStyles.css";

import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { overflowingPageNumbers } from '../components/msa-wo/documentOverflow';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { usePermissions } from '../hooks/usePermissions';
import { createTemplateForKind, getTemplateKind, getTemplateFields, isValidTemplate, loadEditorTemplateForKind, readTemplateVersions, TEMPLATE_OPTIONS } from '../components/msa-wo/templateRegistry';

import { fetchTemplateHistory, storeTemplate, importWordTemplate, downloadWordTemplate } from '../components/msa-wo/documentTemplateClient';
import { apiService } from '../api/apiService';
import { installPrintPageSize } from '../components/msa-wo/printPageSize';
import { repairImportedSigningAreas } from '../components/msa-wo/signingTemplateBlocks';
import { DocumentLayoutControls, DocumentLineControls } from '../components/msa-wo/DocumentLayoutControls';
import { documentLineHtml, readDocumentLine } from '../components/msa-wo/documentLineStyles';
import DocumentPreviewToolbar from '../components/msa-wo/DocumentPreviewToolbar';
import { Info, Settings2, X } from 'lucide-react';
import { BlockTuningControls, PageTuningControls } from '../components/msa-wo/DocumentPageTuningControls';
import { normalizeBlockLayout } from '../components/msa-wo/documentLayoutGeometry';
import { isCurrentReferralLayout } from '../components/msa-wo/ReferralTemplateDefinition';

const FONT_OPTIONS = [
  'Calibri, "Segoe UI", Arial, sans-serif',
  '"Times New Roman", Times, serif',
  "Arial, Helvetica, sans-serif",
  'Georgia, "Times New Roman", serif',
  '"Courier New", Courier, monospace',
];

const ToolbarButton = ({
  children,
  title,
  onMouseDown,
}) => (
  <button
    type="button"
    title={title}
    className="wysiwyg-toolbar-button"
    onMouseDown={(
      event
    ) => {
      event.preventDefault();

      onMouseDown?.(
        event
      );
    }}
  >
    {children}
  </button>
);

const EditorSection = ({
  title,
  children,
  defaultOpen = true,
}) => (
  <details
    className="editor-section-details"
    open={defaultOpen}
  >
    <summary>
      {title}
    </summary>

    <div className="editor-section-content">
      {children}
    </div>
  </details>
);

const TemplateEditor =
  ({ initialKind, onKindChange, allowedKinds }) => {
    const [
      template,
      setTemplate,
    ] =
      useState(() =>
        loadEditorTemplateForKind(initialKind)
      );

    const [
      editMode,
      setEditMode,
    ] =
      useState(true);

    const [
      selectedBlockId,
      setSelectedBlockId,
    ] =
      useState(null);

    const [
      savedVersions,
      setSavedVersions,
    ] =
      useState([]);

    const [
      overflowPages,
      setOverflowPages,
    ] =
      useState({});

    const [
      statusMessage,
      setStatusMessage,
    ] =
      useState("");

    const templateKind = getTemplateKind(template);
    const dynamicFields = useMemo(() => getTemplateFields(templateKind), [templateKind]);
    const logoInputRef = useRef(null);
    const wordInputRef = useRef(null);
    const [remoteETag, setRemoteETag] = useState(null);
    const [remoteLoading, setRemoteLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const canvasRef = useRef(null);
    const [layoutMode, setLayoutMode] = useState(false);
    const [tuningSelection, setTuningSelection] = useState(null);
    const [layoutHistoryCounts, setLayoutHistoryCounts] = useState({undo:0,redo:0});
    const templateRef = useRef(template);
    const layoutHistory = useRef({undo:[],redo:[],pending:null});
    useLayoutEffect(() => { templateRef.current = template; }, [template]);
    useEffect(() => {
      const onKeyDown = event => { if (event.key === 'Escape') setSidebarOpen(false); };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, []);


    const activeEditableRef =
      useRef(null);

    const savedRangeRef =
      useRef(null);

    const importInputRef =
      useRef(null);

    const statusTimerRef =
      useRef(null);

    useEffect(() => {
      let cancelled = false;
      (async () => {
        try {
          const result = await fetchTemplateHistory(initialKind);
          if (cancelled) return;
          setRemoteETag(result.etag || null);
          setSavedVersions([...readTemplateVersions().filter(item => getTemplateKind(item) !== initialKind), ...result.versions]);
          const current = result.versions.filter(item => item.status !== 'ARCHIVED' && isValidTemplate(item)).sort((a,b)=>Number(b.version)-Number(a.version))[0];
          if (current && initialKind==='referral' && !isCurrentReferralLayout(current)) {
            const version=Math.max(0,...result.versions.map(value=>Number(value.version)||0))+1;
            setTemplate({...createTemplateForKind('referral'),version,status:'DRAFT'});
            setStatusMessage('Original referral template loaded as a new draft. Publish it after reviewing the layout.');
          }
          else if (current) setTemplate(deepCloneTemplate(current));
          else if (initialKind === 'offer') {
            const original = await apiService.getOriginalOfferTemplate();
            if (!cancelled && original.data?.success && isValidTemplate(original.data.template)) setTemplate(original.data.template);
          }
        } catch (error) {
          if (!cancelled) setStatusMessage(error.response?.data?.message || 'Server templates could not be loaded. You can edit locally; saving and publishing require the backend connection.');
        } finally { if (!cancelled) setRemoteLoading(false); }
      })();
      return () => { cancelled = true; };
    }, [initialKind]);

    const fieldGroups =
      useMemo(() => {
        return dynamicFields.reduce(
          (
            groups,
            field
          ) => {
            groups[
              field.group
            ] =
              groups[
                field.group
              ] || [];

            groups[
              field.group
            ].push(field);

            return groups;
          },

          {}
        );
      }, [dynamicFields]);

    const showMessage = (
      message
    ) => {
      setStatusMessage(
        message
      );

      if (
        statusTimerRef.current
      ) {
        clearTimeout(
          statusTimerRef.current
        );
      }

      statusTimerRef.current =
        setTimeout(
          () => {
            setStatusMessage(
              ""
            );
          },

          3500
        );
    };

    const registerEditable =
      (element) => {
        if (!element) {
          return;
        }

        activeEditableRef.current =
          element;

        const selection =
          window.getSelection();

        if (
          selection &&
          selection.rangeCount >
            0 &&
          element.contains(
            selection.anchorNode
          )
        ) {
          savedRangeRef.current =
            selection
              .getRangeAt(0)
              .cloneRange();
        }
      };

    const restoreSelection =
      () => {
        const range =
          savedRangeRef.current;

        activeEditableRef.current?.focus();

        if (!range) {
          return;
        }

        const selection =
          window.getSelection();

        selection.removeAllRanges();

        selection.addRange(
          range
        );
      };

    const executeCommand = (
      command,
      value = null
    ) => {
      if (!editMode) {
        return;
      }

      restoreSelection();

      document.execCommand(
        command,
        false,
        value
      );

      registerEditable(
        activeEditableRef.current
      );
    };

    const applyFontSize = (
      pointSize
    ) => {
      if (!editMode) {
        return;
      }

      restoreSelection();

      /*
       * execCommand fontSize uses HTML sizes 1-7.
       * We temporarily create size 7, then convert it
       * to an exact pt-size span.
       */
      document.execCommand(
        "fontSize",
        false,
        "7"
      );

      activeEditableRef.current
        ?.querySelectorAll(
          'font[size="7"]'
        )
        .forEach(
          (fontNode) => {
            const span =
              document.createElement(
                "span"
              );

            span.style.fontSize =
              `${pointSize}pt`;

            span.innerHTML =
              fontNode.innerHTML;

            fontNode.replaceWith(
              span
            );
          }
        );

      registerEditable(
        activeEditableRef.current
      );
    };

    const insertDynamicField =
      (token) => {
        if (!editMode) {
          return;
        }

        const field =
          FIELD_BY_TOKEN[
            token
          ];

        if (!field) {
          return;
        }

        restoreSelection();

        const selection =
          window.getSelection();

        if (
          !selection ||
          selection.rangeCount ===
            0
        ) {
          return;
        }

        const range =
          selection.getRangeAt(
            0
          );

        const chip =
          document.createElement(
            "span"
          );

        chip.className =
          "dynamic-field-chip";

        chip.dataset.fieldToken =
          token;

        chip.contentEditable =
          "false";

        chip.textContent =
          field.label;

        range.deleteContents();

        range.insertNode(
          chip
        );

        range.setStartAfter(
          chip
        );

        range.collapse(
          true
        );

        selection.removeAllRanges();

        selection.addRange(
          range
        );

        savedRangeRef.current =
          range.cloneRange();

        activeEditableRef.current?.focus();
      };

    const updateTemplate = (
      updater
    ) => {
      setTemplate(
        (current) => {
          const next =
            typeof updater ===
            "function"
              ? updater(
                  current
                )
              : updater;

          return {
            ...next,

            updatedAt:
              new Date().toISOString(),
          };
        }
      );
    };

    const beginLayout = () => { layoutHistory.current.pending = deepCloneTemplate(templateRef.current); };
    const endLayout = ({cancel=false,changed=true}={}) => {
      const history = layoutHistory.current, before = history.pending; history.pending = null;
      if (!before) return;
      if (cancel) setTemplate(before);
      else if (changed) { history.undo = [...history.undo.slice(-19),before]; history.redo = []; }
      setLayoutHistoryCounts({undo:history.undo.length,redo:history.redo.length});
    };
    const applyTuningStyle = patch => updateTemplate(current => ({...current,styleConfig:{...current.styleConfig,...patch}}));
    const applyBlockLayout = (id, layout) => updateTemplate(current => ({...current,pages:current.pages.map(page=>({...page,blocks:page.blocks.map(block=>block.id===id?{...block,layout:normalizeBlockLayout(layout,current.styleConfig)}:block)}))}));
    const editLayout = change => {
      beginLayout();
      if (change.style) applyTuningStyle(change.style);
      if (change.blockId) applyBlockLayout(change.blockId,change.layout);
      if (change.resetLogo) updateTemplate(current => {
        const style={...current.styleConfig}, defaults=createTemplateForKind(templateKind).styleConfig;
        delete style.logoLeft; delete style.logoHeight;
        Object.assign(style,{headerTop:5.8,logoWidth:defaults.logoWidth,logoMaxHeight:18,logoLockAspectRatio:true,logoAlignment:'center'});
        return {...current,styleConfig:style};
      });
      endLayout();
    };
    const undoLayout = useCallback(() => {
      const history=layoutHistory.current, value=history.undo.pop();if(!value)return;
      history.redo.push(deepCloneTemplate(templateRef.current));setTemplate(value);
      setLayoutHistoryCounts({undo:history.undo.length,redo:history.redo.length});
    },[]);
    const redoLayout = useCallback(() => {
      const history=layoutHistory.current, value=history.redo.pop();if(!value)return;
      history.undo.push(deepCloneTemplate(templateRef.current));setTemplate(value);
      setLayoutHistoryCounts({undo:history.undo.length,redo:history.redo.length});
    },[]);
    useEffect(()=>{
      const onKey=event=>{
        if(!layoutMode||!(event.ctrlKey||event.metaKey)||event.key.toLowerCase()!=='z'||event.target.closest('input,select,textarea,[contenteditable="true"]'))return;
        event.preventDefault();if(event.shiftKey)redoLayout();else undoLayout();
      };
      window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);
    },[layoutMode,undoLayout,redoLayout]);

    const updateStyle = (
      key,
      value
    ) => {
      updateTemplate(
        (current) => ({
          ...current,

          styleConfig: {
            ...current.styleConfig,

            [key]:
              value,
          },
        })
      );
    };

    const updateDocumentData = (
      key,
      value
    ) => {
      updateTemplate(
        (current) => ({
          ...current,

          documentData: {
            ...current.documentData,

            [key]:
              value,
          },
        })
      );
    };

    const updateHtmlBlock = (
      blockId,
      html
    ) => {
      updateTemplate(
        (current) => ({
          ...current,

          pages:
            current.pages.map(
              (page) => ({
                ...page,

                blocks:
                  page.blocks.map(
                    (
                      block
                    ) =>
                      block.id ===
                      blockId
                        ? {
                            ...block,
                            html,
                          }
                        : block
                  ),
              })
            ),
        })
      );
    };

    const updateTableCell = (
      blockId,
      rowIndex,
      cellIndex,
      html
    ) => {
      updateTemplate(
        (current) => ({
          ...current,

          pages:
            current.pages.map(
              (page) => ({
                ...page,

                blocks:
                  page.blocks.map(
                    (
                      block
                    ) => {
                      if (
                        block.id !==
                          blockId ||
                        block.type !==
                          "table"
                      ) {
                        return block;
                      }

                      return {
                        ...block,

                        rows:
                          block.rows.map(
                            (
                              row,
                              currentRow
                            ) =>
                              row.map(
                                (
                                  cell,
                                  currentCell
                                ) =>
                                  currentRow ===
                                    rowIndex &&
                                  currentCell ===
                                    cellIndex
                                    ? {
                                        ...cell,
                                        html,
                                      }
                                    : cell
                              )
                          ),
                      };
                    }
                  ),
              })
            ),
        })
      );
    };

    const selectedLocation =
      useMemo(() => {
        for (
          let pageIndex =
            0;
          pageIndex <
          template.pages
            .length;
          pageIndex += 1
        ) {
          const blockIndex =
            template.pages[
              pageIndex
            ].blocks.findIndex(
              (block) =>
                block.id ===
                selectedBlockId
            );

          if (
            blockIndex >= 0
          ) {
            return {
              pageIndex,
              blockIndex,

              block:
                template.pages[
                  pageIndex
                ].blocks[
                  blockIndex
                ],
            };
          }
        }

        return null;
      }, [
        template.pages,
        selectedBlockId,
      ]);

    const mutateSelectedBlock = (
      callback
    ) => {
      if (
        !selectedLocation
      ) {
        return;
      }

      updateTemplate(
        (current) => {
          const pages =
            deepCloneTemplate(
              current.pages
            );

          callback(
            pages,
            selectedLocation.pageIndex,
            selectedLocation.blockIndex
          );

          return {
            ...current,
            pages,
          };
        }
      );
    };

    const lineSettings = readDocumentLine(selectedLocation?.block.type === 'html' ? selectedLocation.block.html : '', template.styleConfig);

    const changeLineStyle = settings => {
      const config = { ...settings }; delete config.hasLine;
      updateTemplate(current => {
        const next = deepCloneTemplate(current);
        next.styleConfig = { ...next.styleConfig, ...config };
        if (selectedLocation?.block.type === 'html') {
          const block = next.pages[selectedLocation.pageIndex].blocks[selectedLocation.blockIndex];
          const root = document.createElement('div'); root.innerHTML = block.html;
          const line = root.querySelector('hr');
          if (line) { line.outerHTML = documentLineHtml(config); block.html = root.innerHTML; }
        }
        return next;
      });
    };

    const addLineAfter = () => {
      if (!editMode) return;
      const id = makeBlockId('line');
      updateTemplate(current => {
        const next = deepCloneTemplate(current);
        const pageIndex = selectedLocation?.pageIndex ?? 0;
        const blockIndex = selectedLocation ? selectedLocation.blockIndex + 1 : next.pages[pageIndex].blocks.length;
        next.pages[pageIndex].blocks.splice(blockIndex, 0, { id, type: 'html', html: documentLineHtml(lineSettings) });
        return next;
      });
      setSelectedBlockId(id);
    };

    const addParagraphAfter =
      () => {
        mutateSelectedBlock(
          (
            pages,
            pageIndex,
            blockIndex
          ) => {
            pages[
              pageIndex
            ].blocks.splice(
              blockIndex +
                1,

              0,

              createEmptyParagraphBlock()
            );
          }
        );
      };

    const addTableAfter =
      () => {
        mutateSelectedBlock(
          (
            pages,
            pageIndex,
            blockIndex
          ) => {
            pages[
              pageIndex
            ].blocks.splice(
              blockIndex +
                1,

              0,

              createEmptyTableBlock()
            );
          }
        );
      };

    const duplicateSelectedBlock =
      () => {
        mutateSelectedBlock(
          (
            pages,
            pageIndex,
            blockIndex
          ) => {
            const duplicate =
              deepCloneTemplate(
                pages[
                  pageIndex
                ].blocks[
                  blockIndex
                ]
              );

            duplicate.id =
              makeBlockId();

            pages[
              pageIndex
            ].blocks.splice(
              blockIndex +
                1,

              0,

              duplicate
            );
          }
        );
      };

    const deleteSelectedBlock =
      () => {
        mutateSelectedBlock(
          (
            pages,
            pageIndex,
            blockIndex
          ) => {
            pages[
              pageIndex
            ].blocks.splice(
              blockIndex,
              1
            );
          }
        );

        setSelectedBlockId(
          null
        );
      };

    const moveSelectedBlock = (
      direction
    ) => {
      mutateSelectedBlock(
        (
          pages,
          pageIndex,
          blockIndex
        ) => {
          const blocks =
            pages[
              pageIndex
            ].blocks;

          const targetIndex =
            blockIndex +
            direction;

          if (
            targetIndex <
              0 ||
            targetIndex >=
              blocks.length
          ) {
            return;
          }

          const [block] =
            blocks.splice(
              blockIndex,
              1
            );

          blocks.splice(
            targetIndex,
            0,
            block
          );
        }
      );
    };

    const moveToPage = (
      direction
    ) => {
      mutateSelectedBlock(
        (
          pages,
          pageIndex,
          blockIndex
        ) => {
          const targetIndex =
            pageIndex +
            direction;

          if (
            targetIndex <
              0 ||
            targetIndex >=
              pages.length
          ) {
            return;
          }

          if (
            pages[
              pageIndex
            ].part !==
            pages[
              targetIndex
            ].part
          ) {
            return;
          }

          const [block] =
            pages[
              pageIndex
            ].blocks.splice(
              blockIndex,
              1
            );

          if (
            direction <
            0
          ) {
            pages[
              targetIndex
            ].blocks.push(
              block
            );
          } else {
            pages[
              targetIndex
            ].blocks.unshift(
              block
            );
          }
        }
      );
    };

    const addTableRow =
      () => {
        if (
          !selectedLocation ||
          selectedLocation
            .block.type !==
            "table"
        ) {
          return;
        }

        mutateSelectedBlock(
          (
            pages,
            pageIndex,
            blockIndex
          ) => {
            const table =
              pages[
                pageIndex
              ].blocks[
                blockIndex
              ];

            const count =
              table.rows[
                0
              ]?.length ||
              2;

            table.rows.push(
              Array.from(
                {
                  length:
                    count,
                },

                () => ({
                  html:
                    "New cell",
                })
              )
            );
          }
        );
      };

    const removeTableRow =
      () => {
        if (
          !selectedLocation ||
          selectedLocation
            .block.type !==
            "table"
        ) {
          return;
        }

        mutateSelectedBlock(
          (
            pages,
            pageIndex,
            blockIndex
          ) => {
            const table =
              pages[
                pageIndex
              ].blocks[
                blockIndex
              ];

            if (
              table.rows
                .length >
              1
            ) {
              table.rows.pop();
            }
          }
        );
      };

    const persistTemplate = async (value, publish = false) => {
      setSaving(true);
      try {
        const result = await storeTemplate(templateKind, value, publish, remoteETag);
        setRemoteETag(result.etag || null);
        setSavedVersions(current => [...current.filter(item => getTemplateKind(item) !== templateKind), ...result.versions]);
        setTemplate(result.template);
        return result.template;
      } finally { setSaving(false); }
    };

    const saveDraft = async () => {
      try { const saved = await persistTemplate({...deepCloneTemplate(template), status:'DRAFT'}); showMessage(`Draft v${saved.version} saved to the server.`); }
      catch (error) { showMessage(error.response?.data?.message || error.message); }
    };

    const getNextVersion =
      () => {
        const versions =
          savedVersions
            .filter(
              (item) =>
                item.templateId ===
                template.templateId
            )
            .map(
              (item) =>
                Number(
                  item.version
                ) || 0
            );

        versions.push(
          Number(
            template.version
          ) || 0
        );

        return (
          Math.max(
            ...versions
          ) + 1
        );
      };

    const createNewVersion = async () => {
      try {
        const saved = await persistTemplate({...deepCloneTemplate(template),version:getNextVersion(),status:'DRAFT'});
        setEditMode(true); showMessage(`Created draft v${saved.version}.`);
      } catch (error) { showMessage(error.response?.data?.message || error.message); }
    };

    const publishTemplate = async () => {
      if (['referral','msa'].includes(templateKind) && template.pages.length !== (templateKind === 'referral' ? 8 : 7)) {
        showMessage('Restore the full package before publishing.');
        return;
      }
      try {
        if (templateKind === 'referral') {
          // Validate all resolved pages at normal size, even from Edit or PO-only preview.
          const host = document.createElement('div');
          host.setAttribute('aria-hidden', 'true');
          Object.assign(host.style, { position: 'fixed', top: '0', left: '-12000px', width: 'max-content' });
          document.body.append(host);
          const root = createRoot(host);
          try {
            flushSync(() => root.render(<MSATemplatePages template={template} packageMode="MSA_WO" />));
            if (document.fonts?.ready) await document.fonts.ready;
            const overflow = overflowingPageNumbers(host, 'referral');
            if (overflow.length) {
              showMessage('Content exceeds the margins on page ' + overflow.join(', ') + '. Adjust the layout before publishing.');
              return;
            }
          } finally {
            root.unmount();
            host.remove();
          }
        } else if (overflowList.length) {
          showMessage('Resolve page overflow before publishing.');
          return;
        }
        const saved = await persistTemplate(deepCloneTemplate(template),true);
        setEditMode(false); showMessage('Version ' + saved.version + ' published to the server.');
      } catch (error) { showMessage(error.response?.data?.message || error.message); }
    };

    const beginEditing =
      () => {
        if (
          template.status ===
          "ACTIVE"
        ) {
          const next = {
            ...deepCloneTemplate(
              template
            ),

            version:
              getNextVersion(),

            status:
              "DRAFT",

            createdAt:
              new Date().toISOString(),

            updatedAt:
              new Date().toISOString(),
          };

          setTemplate(
            next
          );

          setSelectedBlockId(
            null
          );

          setEditMode(
            true
          );

          showMessage(
            `Published version preserved. Editing new draft v${next.version}.`
          );

          return;
        }

        setEditMode(
          true
        );
      };

    const loadVersion = (
      version
    ) => {
      const found =
        savedVersions.find(
          (item) =>
            item.templateId ===
              template.templateId &&
            Number(
              item.version
            ) ===
              Number(
                version
              )
        );

      if (!found) {
        return;
      }

      setTemplate(
        deepCloneTemplate(
          found
        )
      );

      setEditMode(
        false
      );

      setSelectedBlockId(
        null
      );

      showMessage(
        `Loaded version ${found.version}.`
      );
    };

    const resetTemplate =
      () => {
        setTemplate(
          {...createTemplateForKind(templateKind),version:templateKind==='referral'?getNextVersion():1}
        );

        setSelectedBlockId(
          null
        );

        setOverflowPages(
          {}
        );
      setLayoutMode(false);setTuningSelection(null);layoutHistory.current={undo:[],redo:[],pending:null};setLayoutHistoryCounts({undo:0,redo:0});

        setEditMode(
          true
        );

        showMessage(
          templateKind==='referral'?'Original referral template loaded as a new draft. Publish it after reviewing the layout.':'Restored master template.'
        );
      };

    const exportJson =
      () => {
        const blob =
          new Blob(
            [
              JSON.stringify(
                template,
                null,
                2
              ),
            ],

            {
              type:
                "application/json",
            }
          );

        const url =
          URL.createObjectURL(
            blob
          );

        const link =
          document.createElement(
            "a"
          );

        link.href =
          url;

        link.download =
          `${template.templateId}-v${template.version}.json`;

        link.click();

        URL.revokeObjectURL(
          url
        );
      };

    const importJson =
      (event) => {
        const file =
          event.target
            .files?.[0];

        if (!file) {
          return;
        }

        const reader =
          new FileReader();

        reader.onload =
          () => {
            try {
              const parsed =
                JSON.parse(
                  reader.result
                );

              if (
                !isValidTemplate(parsed) ||
                getTemplateKind(parsed) !== templateKind
              ) {
                throw new Error(
                  "Choose a valid JSON template matching the selected document type."
                );
              }

              setTemplate(
                parsed
              );

              setEditMode(
                true
              );

              setSelectedBlockId(
                null
              );

              showMessage(
                "Template imported."
              );
            } catch (
              error
            ) {
              alert(
                error.message
              );
            }
          };

        reader.readAsText(
          file
        );

        event.target.value =
          "";
      };

    const printDocument =
      () => {
        const previousMode =
          editMode;
        const removePageSize = installPrintPageSize(template.styleConfig);

        setEditMode(
          false
        );

        document.body.classList.add('msa-print-mode');
        if (templateKind === 'referral') document.body.classList.add('referral-print-mode');
        if (Number(template.styleConfig.pageWidth) > 214 && Number(template.styleConfig.pageHeight) < 282) document.body.classList.add('document-letter-print');

        const cleanup =
          () => {
            removePageSize();
            document.body.classList.remove('msa-print-mode', 'referral-print-mode', 'document-letter-print');

            window.removeEventListener(
              "afterprint",
              cleanup
            );

            if (
              previousMode
            ) {
              setEditMode(
                true
              );
            }
          };

        window.addEventListener(
          "afterprint",
          cleanup
        );

        requestAnimationFrame(
          () => {
            requestAnimationFrame(
              () => {
                const overflow = templateKind === 'referral' && canvasRef.current
                  ? overflowingPageNumbers(canvasRef.current, 'referral')
                  : [];
                if (overflow.length) {
                  cleanup();
                  showMessage('Content exceeds the margins on page ' + overflow.join(', ') + '. Adjust the layout before printing.');
                  return;
                }
                try { window.print(); }
                catch { cleanup(); showMessage('The browser could not open printing.'); }
              }
            );
          }
        );
      };

    const handleOverflow = useCallback((
      pageId,
      overflowing
    ) => {
      setOverflowPages(
        (current) => {
          if (
            current[
              pageId
            ] ===
            overflowing
          ) {
            return current;
          }

          return {
            ...current,

            [pageId]:
              overflowing,
          };
        }
      );
    }, []);

    const visiblePages = template.pages.filter(page =>
      !['MSA','WO'].includes(template.packageMode) || page.part === template.packageMode
    );
    const overflowList = visiblePages.flatMap((page, index) => overflowPages[page.id] ? [index + 1] : []);

    if (remoteLoading) return <div className="p-8">Loading document templates...</div>;

    return (
      <div className="msa-editor-app document-editor-workspace" data-template-family={templateKind} data-sidebar-open={sidebarOpen}>

        <div className="wysiwyg-topbar no-print">

          <div className="wysiwyg-topbar-left">

            <div>

              <p className="document-eyebrow">Docs & Reports / {templateKind === 'referral' ? 'Referral Agreements + PO' : templateKind === 'offer' ? 'Offer Letters' : 'MSA & Work Orders'}</p>

              <div className="wysiwyg-editor-name">
                Document Template Editor
              </div>

              <div className="wysiwyg-editor-meta">
                {template.templateName}
                {" • "}
                Version{" "}
                {template.version}
                {" • "}
                {template.status}
              </div>

            </div>

            <div className="editor-mode-switch">

              <button
                type="button"
                className={
                  !editMode
                    ? "active"
                    : ""
                }
                onClick={() => { setLayoutMode(false); setEditMode(false); }}
              >
                Preview
              </button>

              <button
                type="button"
                className={
                  editMode && !layoutMode
                    ? "active"
                    : ""
                }
                onClick={() => { setLayoutMode(false); beginEditing(); }}
              >
                Edit Document
              </button>
              <button type="button" aria-pressed={layoutMode} className={layoutMode?'layout-active':''} onClick={()=>{beginEditing();setLayoutMode(true);}}>Layout tuning</button>

            </div>

          </div>

          <div className="wysiwyg-topbar-actions">
              {templateKind === 'referral' && <button type="button" disabled={saving} onClick={() => {
                if (window.confirm('Load the original referral template as a new draft? This replaces the open editor content.')) resetTemplate();
              }}>Restore original template</button>}
            {templateKind !== 'offer' && <button type="button" disabled={saving} onClick={() => {
              setTemplate(current => repairImportedSigningAreas(current, true));
              setSelectedBlockId(null); setEditMode(true);
              showMessage('Signing blocks restored. Review their layout and remove any duplicate old signature lines before publishing.');
            }}>Restore signing blocks</button>}
            <button type="button" disabled={saving} onClick={() => wordInputRef.current?.click()}>Import DOCX</button>
            <button type="button" disabled={saving} onClick={async () => {
              try { await downloadWordTemplate(templateKind, template); showMessage('Word document exported.'); }
              catch (error) { showMessage(error.response?.data?.message || error.message); }
            }}>Export DOCX</button>
            <input ref={wordInputRef} type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden onChange={async event => {
              const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
              try {
                const imported = await importWordTemplate(templateKind,file);
                setTemplate({...imported,version:getNextVersion(),status:'DRAFT'});setSelectedBlockId(null);setOverflowPages({});setEditMode(true);
                showMessage('DOCX imported as a draft. Review page breaks and signature fields before publishing.');
              } catch (error) { showMessage(error.response?.data?.message || error.message); }
            }} />


            <button
              type="button"
              disabled={saving}
              onClick={
                saveDraft
              }
            >
              Save Draft
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={
                createNewVersion
              }
            >
              Save As Version
            </button>

            <button
              type="button"
              className="publish"
              disabled={saving}
              onClick={
                publishTemplate
              }
            >
              Publish
            </button>

            <button
              type="button"
              className="print"
              onClick={
                printDocument
              }
            >
              Print / PDF
            </button>

          </div>

        </div>

        <div className="wysiwyg-toolbar no-print">

          <div className="toolbar-group">

            <ToolbarButton
              title="Undo"
              onMouseDown={() =>
                executeCommand(
                  "undo"
                )
              }
            >
              ↶
            </ToolbarButton>

            <ToolbarButton
              title="Redo"
              onMouseDown={() =>
                executeCommand(
                  "redo"
                )
              }
            >
              ↷
            </ToolbarButton>

          </div>

          <div className="toolbar-group">

            <ToolbarButton
              title="Bold"
              onMouseDown={() =>
                executeCommand(
                  "bold"
                )
              }
            >
              <strong>
                B
              </strong>
            </ToolbarButton>

            <ToolbarButton
              title="Italic"
              onMouseDown={() =>
                executeCommand(
                  "italic"
                )
              }
            >
              <em>
                I
              </em>
            </ToolbarButton>

            <ToolbarButton
              title="Underline"
              onMouseDown={() =>
                executeCommand(
                  "underline"
                )
              }
            >
              <u>
                U
              </u>
            </ToolbarButton>

            <ToolbarButton
              title="Strike"
              onMouseDown={() =>
                executeCommand(
                  "strikeThrough"
                )
              }
            >
              S
            </ToolbarButton>

          </div>

          <div className="toolbar-group">

            <select
              defaultValue=""
              onMouseDown={
                restoreSelection
              }
              onChange={(
                event
              ) => {
                if (
                  event.target
                    .value
                ) {
                  executeCommand(
                    "fontName",
                    event.target
                      .value
                  );
                }

                event.target.value =
                  "";
              }}
            >
              <option value="">
                Font
              </option>

              <option value="Times New Roman">
                Times New Roman
              </option>

              <option value="Arial">
                Arial
              </option>

              <option value="Georgia">
                Georgia
              </option>

              <option value="Courier New">
                Courier New
              </option>
            </select>

            <select
              defaultValue=""
              onMouseDown={
                restoreSelection
              }
              onChange={(
                event
              ) => {
                if (
                  event.target
                    .value
                ) {
                  applyFontSize(
                    event.target
                      .value
                  );
                }

                event.target.value =
                  "";
              }}
            >
              <option value="">
                Size
              </option>

              {[
                8,
                9,
                10,
                10.5,
                11,
                12,
                14,
                16,
                18,
                24,
                30,
              ].map(
                (
                  value
                ) => (
                  <option
                    key={
                      value
                    }
                    value={
                      value
                    }
                  >
                    {
                      value
                    }{" "}
                    pt
                  </option>
                )
              )}
            </select>

          </div>

          <div className="toolbar-group">

            <ToolbarButton
              title="Align left"
              onMouseDown={() =>
                executeCommand(
                  "justifyLeft"
                )
              }
            >
              ⇤
            </ToolbarButton>

            <ToolbarButton
              title="Center"
              onMouseDown={() =>
                executeCommand(
                  "justifyCenter"
                )
              }
            >
              ≡
            </ToolbarButton>

            <ToolbarButton
              title="Align right"
              onMouseDown={() =>
                executeCommand(
                  "justifyRight"
                )
              }
            >
              ⇥
            </ToolbarButton>

            <ToolbarButton
              title="Justify"
              onMouseDown={() =>
                executeCommand(
                  "justifyFull"
                )
              }
            >
              ☰
            </ToolbarButton>

          </div>

          <div className="toolbar-group">

            <ToolbarButton
              title="Numbered list"
              onMouseDown={() =>
                executeCommand(
                  "insertOrderedList"
                )
              }
            >
              1.
            </ToolbarButton>

            <ToolbarButton
              title="Bullet list"
              onMouseDown={() =>
                executeCommand(
                  "insertUnorderedList"
                )
              }
            >
              •
            </ToolbarButton>

            <ToolbarButton
              title="Outdent"
              onMouseDown={() =>
                executeCommand(
                  "outdent"
                )
              }
            >
              ←
            </ToolbarButton>

            <ToolbarButton
              title="Indent"
              onMouseDown={() =>
                executeCommand(
                  "indent"
                )
              }
            >
              →
            </ToolbarButton>

          </div>

          <div className="toolbar-group">

            <label className="toolbar-color-label">

              A

              <input
                type="color"
                defaultValue="#000000"
                onMouseDown={
                  restoreSelection
                }
                onChange={(
                  event
                ) =>
                  executeCommand(
                    "foreColor",
                    event.target
                      .value
                  )
                }
              />

            </label>

            <label className="toolbar-color-label">

              ▰

              <input
                type="color"
                defaultValue="#ffff00"
                onMouseDown={
                  restoreSelection
                }
                onChange={(
                  event
                ) =>
                  executeCommand(
                    "hiliteColor",
                    event.target
                      .value
                  )
                }
              />

            </label>

            <ToolbarButton
              title="Clear formatting"
              onMouseDown={() =>
                executeCommand(
                  "removeFormat"
                )
              }
            >
              Tx
            </ToolbarButton>

            <ToolbarButton
              title="Horizontal rule"
              onMouseDown={addLineAfter}
            >
              ―
            </ToolbarButton>

          </div>

          <div className="toolbar-group">

            <select
              className="insert-field-select"
              defaultValue=""
              onMouseDown={
                restoreSelection
              }
              onChange={(
                event
              ) => {
                const token =
                  event.target
                    .value;

                if (token) {
                  insertDynamicField(
                    token
                  );
                }

                event.target.value =
                  "";
              }}
            >

              <option value="">
                + Insert VMS Field
              </option>

              {Object.entries(
                fieldGroups
              ).map(
                ([
                  group,
                  fields,
                ]) => (
                  <optgroup
                    key={
                      group
                    }
                    label={
                      group
                    }
                  >
                    {fields.map(
                      (
                        field
                      ) => (
                        <option
                          key={
                            field.token
                          }
                          value={
                            field.token
                          }
                        >
                          {
                            field.label
                          }
                        </option>
                      )
                    )}
                  </optgroup>
                )
              )}

            </select>

          </div>

        </div>

        <DocumentPreviewToolbar viewportRef={canvasRef} pageCount={template.pages.filter(page => !['MSA','WO'].includes(template.packageMode) || page.part === template.packageMode).length} pageWidth={template.styleConfig.pageWidth || 210}>
          <button type="button" className="document-sidebar-toggle" aria-expanded={sidebarOpen} aria-controls="document-template-settings" onClick={() => setSidebarOpen(value => !value)}><Settings2 size={15}/>Layout & fields</button>
        </DocumentPreviewToolbar>

        {layoutMode&&<div className="tuning-toolbar no-print"><span>Drag the logo or green margins. Select text to resize its block. Values are in millimetres.</span><button type="button" disabled={!layoutHistoryCounts.undo} onClick={undoLayout}>Undo layout</button><button type="button" disabled={!layoutHistoryCounts.redo} onClick={redoLayout}>Redo layout</button><button type="button" onClick={()=>setLayoutMode(false)}>Finish tuning</button></div>}

        {statusMessage && <div className="document-message document-editor-status no-print" role="status" aria-live="polite"><Info size={15}/><span>{statusMessage}</span></div>}

        <div className="document-editor-layout">
          {sidebarOpen && <button className="document-sidebar-backdrop no-print" type="button" aria-label="Close template settings" onClick={() => setSidebarOpen(false)} />}

          <aside id="document-template-settings" className="document-sidebar no-print" aria-label="Template settings">
            <button type="button" className="document-sidebar-close" onClick={() => setSidebarOpen(false)}>Layout & fields<X size={17}/></button>

            {layoutMode&&<EditorSection title="On-page layout"><PageTuningControls template={template} viewportRef={canvasRef} onEdit={editLayout} onMessage={showMessage}/></EditorSection>}

            {overflowList.length >
              0 && (
              <div className="editor-overflow-warning">

                <strong>
                  Page overflow detected
                </strong>

                <div>
                  {overflowList.join(
                    ", "
                  )}
                </div>

                <small>
                  Reduce text or
                  spacing, or move a
                  block to another
                  page before
                  publishing.
                </small>

              </div>
            )}

            <EditorSection title="Document">
              <label className="editor-field">
                Document template
                <select aria-label="Document template" value={templateKind} onChange={event => {
                  if (event.target.value !== templateKind && window.confirm('Switch templates? Save the current draft first to keep unsaved edits.')) onKindChange(event.target.value);
                }}>
                  {TEMPLATE_OPTIONS.filter(option => allowedKinds.includes(option.kind)).map(option => <option key={option.kind} value={option.kind}>{option.label}</option>)}
                </select>
              </label>

              <label className="editor-field">

                Package

                <select
                  disabled={templateKind === 'offer'}
                  value={
                    template.packageMode
                  }
                  onChange={(
                    event
                  ) =>
                    updateTemplate(
                      (
                        current
                      ) => ({
                        ...current,

                        packageMode:
                          event.target
                            .value,
                      })
                    )
                  }
                >

                  <option value="MSA_WO">
                    {templateKind === 'referral' ? 'Referral Agreement And PO' : templateKind === 'offer' ? 'Offer Letter' : 'MSA + WO'}
                  </option>

                  <option value="MSA">
                    {templateKind === 'referral' ? 'Only Referral Agreement' : 'MSA Only'}
                  </option>

                  <option value="WO">
                    {templateKind === 'referral' ? 'Only PO' : 'WO Only'}
                  </option>

                </select>

              </label>

              <label className="editor-field">

                Template Name

                <input
                  value={
                    template.templateName
                  }
                  onChange={(
                    event
                  ) =>
                    updateTemplate(
                      (
                        current
                      ) => ({
                        ...current,

                        templateName:
                          event.target
                            .value,
                      })
                    )
                  }
                />

              </label>

              <label className="editor-field">

                Logo URL

                <input
                  value={
                    template.logoUrl
                  }
                  onChange={(
                    event
                  ) =>
                    updateTemplate(
                      (
                        current
                      ) => ({
                        ...current,

                        logoUrl:
                          event.target
                            .value,
                      })
                    )
                  }
                />

              </label>

              <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 512 * 1024) {
                  showMessage('Choose a PNG, JPG or WebP header image up to 512 KB.');
                  return;
                }
                const reader = new FileReader();
                reader.onerror = () => showMessage('The header image could not be read.');
                reader.onload = () => {
                  const image = new Image();
                  image.onerror = () => showMessage('Choose a valid PNG, JPG or WebP image.');
                  image.onload = () => {
                    updateTemplate(current => ({...current, logoUrl: String(reader.result)}));
                    showMessage('Header image added. Save Draft or Publish to keep it.');
                  };
                  image.src = String(reader.result);
                };
                reader.readAsDataURL(file);
              }} />
              <button type="button" className="editor-button light full" onClick={() => logoInputRef.current?.click()}>Upload Header Image</button>
              <p className="editor-muted">Upload your company logo as PNG, JPG or WebP up to 512 KB, or use its URL. Adjust its width, maximum height and position in Page Style.</p>

              <label className="editor-field">

                Footer Text

                <textarea
                  aria-label="Footer Text"
                  rows={3}
                  value={
                    template.footerText
                  }
                  onChange={(
                    event
                  ) =>
                    updateTemplate(
                      (
                        current
                      ) => ({
                        ...current,

                        footerText:
                          event.target
                            .value,
                      })
                    )
                  }
                />

              </label>

              <label className="editor-checkbox">

                <input
                  type="checkbox"
                  checked={
                    template.showPageNumbers
                  }
                  onChange={(
                    event
                  ) =>
                    updateTemplate(
                      (
                        current
                      ) => ({
                        ...current,

                        showPageNumbers:
                          event.target
                            .checked,
                      })
                    )
                  }
                />

                Show page numbers in preview

              </label>

            </EditorSection>

            <EditorSection title="Page Style">

              <DocumentLayoutControls template={template} updateStyle={updateStyle} updateTemplate={updateTemplate} />

              <div className="editor-grid-2">

                {[
                  [
                    "marginTop",
                    "Top Margin",
                  ],

                  [
                    "marginBottom",
                    "Bottom Margin",
                  ],

                  [
                    "marginLeft",
                    "Left Margin",
                  ],

                  [
                    "marginRight",
                    "Right Margin",
                  ],
                ].map(
                  ([
                    key,
                    label,
                  ]) => (
                    <label
                      key={
                        key
                      }
                      className="editor-field"
                    >

                      {label} (mm)

                      <input
                        type="number"
                        step="0.1"
                        value={
                          template
                            .styleConfig[
                            key
                          ]
                        }
                        onChange={(
                          event
                        ) =>
                          updateStyle(
                            key,
                            Number(
                              event
                                .target
                                .value
                            )
                          )
                        }
                      />

                    </label>
                  )
                )}

              </div>

              <label className="editor-field">

                Default Font

                <select
                  value={
                    template
                      .styleConfig
                      .fontFamily
                  }
                  onChange={(
                    event
                  ) =>
                    updateStyle(
                      "fontFamily",
                      event.target
                        .value
                    )
                  }
                >

                  {FONT_OPTIONS.map(
                    (
                      font
                    ) => (
                      <option
                        key={
                          font
                        }
                        value={
                          font
                        }
                      >
                        {font.replace(
                          /["']/g,
                          ""
                        )}
                      </option>
                    )
                  )}

                </select>

              </label>

              <div className="editor-grid-2">

                {[
                  [
                    "fontSize",
                    "Body Font",
                    0.1,
                  ],

                  [
                    "lineHeight",
                    "Line Height",
                    0.01,
                  ],

                  [
                    "titleSize",
                    "Title",
                    0.1,
                  ],

                  [
                    "sectionTitleSize",
                    "Section Title",
                    0.1,
                  ],

                  [
                    "logoWidth",
                    "Logo Width",
                    1,
                  ],

                  [
                    "footerFontSize",
                    "Footer Font",
                    0.1,
                  ],

                  [
                    "footerRuleWidth",
                    "Footer Rule",
                    0.1,
                  ],
                ].map(
                  ([
                    key,
                    label,
                    step,
                  ]) => (
                    <label
                      key={
                        key
                      }
                      className="editor-field"
                    >

                      {label}

                      <input
                        type="number"
                        step={
                          step
                        }
                        value={
                          template
                            .styleConfig[
                            key
                          ]
                        }
                        onChange={(
                          event
                        ) =>
                          updateStyle(
                            key,
                            Number(
                              event
                                .target
                                .value
                            )
                          )
                        }
                      />

                    </label>
                  )
                )}

                <label className="editor-field">

                  Footer Color

                  <input
                    type="color"
                    value={
                      template
                        .styleConfig
                        .footerRuleColor
                    }
                    onChange={(
                      event
                    ) =>
                      updateStyle(
                        "footerRuleColor",
                        event.target
                          .value
                      )
                    }
                  />

                </label>

              </div>

            </EditorSection>

            <EditorSection title="Lines">
              <DocumentLineControls value={lineSettings} onChange={changeLineStyle} onAdd={addLineAfter} disabled={!editMode} />
            </EditorSection>

            <EditorSection title="Selected Block">

              {!selectedLocation ? (
                <div className="editor-muted">
                  Click any paragraph,
                  clause, heading or
                  table cell inside the
                  document.
                </div>
              ) : (
                <>

                  <div className="selected-block-summary">

                    <strong>
                      {
                        selectedLocation
                          .block.id
                      }
                    </strong>

                    <span>
                      {
                        selectedLocation
                          .block.type
                      }
                    </span>

                  </div>
                  <BlockTuningControls block={selectedLocation.block} config={template.styleConfig} onEdit={editLayout}/>

                  <div className="editor-actions two-columns">

                    <button
                      type="button"
                      className="editor-button light"
                      onClick={() =>
                        moveSelectedBlock(
                          -1
                        )
                      }
                    >
                      Move Up
                    </button>

                    <button
                      type="button"
                      className="editor-button light"
                      onClick={() =>
                        moveSelectedBlock(
                          1
                        )
                      }
                    >
                      Move Down
                    </button>

                    <button
                      type="button"
                      className="editor-button light"
                      onClick={() =>
                        moveToPage(
                          -1
                        )
                      }
                    >
                      Previous Page
                    </button>

                    <button
                      type="button"
                      className="editor-button light"
                      onClick={() =>
                        moveToPage(
                          1
                        )
                      }
                    >
                      Next Page
                    </button>

                    <button
                      type="button"
                      className="editor-button light"
                      onClick={
                        addParagraphAfter
                      }
                    >
                      Add Paragraph
                    </button>

                    <button
                      type="button"
                      className="editor-button light"
                      onClick={
                        addTableAfter
                      }
                    >
                      Add Table
                    </button>

                    <button
                      type="button"
                      className="editor-button light"
                      onClick={
                        duplicateSelectedBlock
                      }
                    >
                      Duplicate
                    </button>

                  </div>

                  {selectedLocation
                    .block.type ===
                    "table" && (
                    <div className="editor-actions two-columns">

                      <button
                        type="button"
                        className="editor-button light"
                        onClick={
                          addTableRow
                        }
                      >
                        Add Row
                      </button>

                      <button
                        type="button"
                        className="editor-button light"
                        onClick={
                          removeTableRow
                        }
                      >
                        Remove Row
                      </button>

                    </div>
                  )}

                  <button
                    type="button"
                    className="editor-button danger full"
                    onClick={
                      deleteSelectedBlock
                    }
                  >
                    Delete Block
                  </button>

                </>
              )}

            </EditorSection>

            <EditorSection
              title="Preview Data"
              defaultOpen={false}
            >

              {dynamicFields.map(
                (
                  field
                ) => (
                  <label
                    key={
                      field.token
                    }
                    className="editor-field"
                  >

                    {
                      field.label
                    }

                    <input
                      value={
                        template
                          .documentData[
                          field.dataKey
                        ] ?? ""
                      }
                      onChange={(
                        event
                      ) =>
                        updateDocumentData(
                          field.dataKey,

                          event.target
                            .value
                        )
                      }
                    />

                  </label>
                )
              )}

            </EditorSection>

            <EditorSection
              title="Versions & Backup"
              defaultOpen={false}
            >

              <label className="editor-field">

                Load Saved Version

                <select
                  value=""
                  onChange={(
                    event
                  ) =>
                    loadVersion(
                      event.target
                        .value
                    )
                  }
                >

                  <option value="">
                    Select version...
                  </option>

                  {savedVersions
                    .filter(
                      (
                        item
                      ) =>
                        item.templateId ===
                        template.templateId
                    )
                    .sort(
                      (
                        a,
                        b
                      ) =>
                        Number(
                          b.version
                        ) -
                        Number(
                          a.version
                        )
                    )
                    .map(
                      (
                        item
                      ) => (
                        <option
                          key={`${item.templateId}-${item.version}`}
                          value={
                            item.version
                          }
                        >
                          v
                          {
                            item.version
                          }
                          {" - "}
                          {
                            item.status
                          }
                        </option>
                      )
                    )}

                </select>

              </label>

              <div className="editor-actions two-columns">

                <button
                  type="button"
                  className="editor-button light"
                  onClick={
                    exportJson
                  }
                >
                  Export JSON
                </button>

                <button
                  type="button"
                  className="editor-button light"
                  onClick={() =>
                    importInputRef.current?.click()
                  }
                >
                  Import JSON
                </button>

              </div>

              <input
                ref={
                  importInputRef
                }
                hidden
                type="file"
                accept=".json,application/json"
                onChange={
                  importJson
                }
              />

              <button
                type="button"
                className="editor-button danger full"
                onClick={
                  resetTemplate
                }
              >
                Reset Master Template
              </button>

            </EditorSection>

            <div className="editor-note">
              Dynamic Vendor,
              Candidate, Client and
              Work Order values are
              protected while editing.
              They resolve automatically
              during Preview and Print.
            </div>

          </aside>

          <main className="document-canvas" ref={canvasRef} aria-label="Document canvas">

            <MSATemplatePages
              template={
                template
              }
              editMode={
                editMode && !layoutMode
              }
              layoutMode={layoutMode && editMode}
              tuningSelection={tuningSelection}
              onTuningSelect={(kind,pageId,blockId)=>{setTuningSelection({kind,pageId});if(kind==='block')setSelectedBlockId(blockId);else if(kind!=='margin')setSelectedBlockId(null);}}
              onTuningStyleChange={applyTuningStyle}
              onBlockLayoutChange={applyBlockLayout}
              onLayoutBegin={beginLayout}
              onLayoutEnd={endLayout}
              selectedBlockId={
                selectedBlockId
              }
              registerEditable={
                registerEditable
              }
              onSelectBlock={(
                blockId,
                element
              ) => {
                setSelectedBlockId(
                  blockId
                );

                if (
                  element
                ) {
                  registerEditable(
                    element
                  );
                }
              }}
              onHtmlChange={
                updateHtmlBlock
              }
              onTableCellChange={
                updateTableCell
              }
              onOverflowChange={
                handleOverflow
              }
            />

          </main>

        </div>

      </div>
    );
  };

const MSATemplateEditorPage = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const permissions = usePermissions();
  const requested = searchParams.get('template') || (location.pathname === '/referral-template-editor' ? 'referral' : location.pathname === '/offer-template-editor' ? 'offer' : 'msa');
  const kind = ['referral','offer'].includes(requested) ? requested : 'msa';
  const allowedKinds = [...(permissions.canManageMSAWO ? ['msa','referral'] : []), ...(permissions.canManageOfferLetters ? ['offer'] : [])];
  if (!allowedKinds.includes(kind)) return <div className="p-8 text-center">You do not have permission to manage this document template.</div>;
  return <TemplateEditor key={kind} initialKind={kind} allowedKinds={allowedKinds} onKindChange={next => {
    navigate(next === 'referral' ? '/referral-template-editor' : next === 'offer' ? '/offer-template-editor' : '/msa-template-editor');
  }} />;
};

export default MSATemplateEditorPage;
