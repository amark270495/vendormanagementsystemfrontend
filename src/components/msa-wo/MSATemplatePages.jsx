// src/components/msa-wo/MSATemplatePages.jsx

import React, {
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

import "./MSADocumentStyles.css";
import DocumentPageTuning from './DocumentPageTuning';
import { blockLayoutStyle } from './documentLayoutGeometry';

const LayoutBlock = ({ block, config, children }) => <div className="document-layout-block" data-layout-block-id={block.id} data-layout-font={block.layout?.fontSize ? 'true' : undefined} data-layout-spacing={block.layout?.lineHeight ? 'true' : undefined} data-layout-alignment={block.layout?.textAlign ? 'true' : undefined} style={blockLayoutStyle(block.layout, config)}>{children}</div>;

import {
  createDefaultTemplate,
  DEFAULT_LOGO_URL,
  normalizeTemplateLogoUrl,
  resolveDynamicFields,
} from "./MSATemplateDefinition";


/* ============================================================
   TEMPLATE NORMALIZATION

   Supported:

   <MSATemplatePages
     template={template}
     editMode={false}
   />

   Legacy compatibility:

   <MSATemplatePages
     data={data}
     margins={{
       top: 25.4,
       bottom: 25.4,
       left: 25.4,
       right: 25.4
     }}
   />
============================================================ */

const normalizeTemplate =
  ({
    template,
    data,
    margins,
  }) => {
    const defaults =
      createDefaultTemplate();


    /* --------------------------------------------------------
       FULL TEMPLATE
    -------------------------------------------------------- */

    if (
      template
    ) {
      return {
        ...defaults,

        ...template,


        styleConfig: {
          ...defaults.styleConfig,

          ...(
            template.styleConfig ||
            {}
          ),
        },


        documentData: {
          ...defaults.documentData,

          ...(
            template.documentData ||
            {}
          ),
        },


        pages:
          Array.isArray(
            template.pages
          ) &&
          template.pages.length >
            0

            ? template.pages

            : defaults.pages,


        /*
         * IMPORTANT
         *
         * Existing ACTIVE templates may still contain the old
         * Azure Blob SAS URL.
         *
         * normalizeTemplateLogoUrl() automatically migrates
         * that value to /logo.png during rendering.
         */
        logoUrl:
          normalizeTemplateLogoUrl(
            template.logoUrl ||
            defaults.logoUrl
          ),


        footerText:
          template.footerText ??
          defaults.footerText,


        packageMode:
          template.packageMode ||
          defaults.packageMode,


        showPageNumbers:
          Boolean(
            template.showPageNumbers
          ),
      };
    }


    /* --------------------------------------------------------
       LEGACY API
    -------------------------------------------------------- */

    return {
      ...defaults,


      logoUrl:
        normalizeTemplateLogoUrl(
          defaults.logoUrl
        ),


      documentData: {
        ...defaults.documentData,

        ...(
          data ||
          {}
        ),
      },


      styleConfig: {
        ...defaults.styleConfig,


        marginTop:
          margins?.top ??
          defaults
            .styleConfig
            .marginTop,


        marginBottom:
          margins?.bottom ??
          defaults
            .styleConfig
            .marginBottom,


        marginLeft:
          margins?.left ??
          defaults
            .styleConfig
            .marginLeft,


        marginRight:
          margins?.right ??
          defaults
            .styleConfig
            .marginRight,
      },
    };
  };


/* ============================================================
   EDITABLE HTML BLOCK
============================================================ */

const EditableHtml =
  ({
    html,
    editMode,
    data,

    blockId,
    selected,

    registerEditable,

    onSelect,
    onChange,
  }) => {
    const elementRef =
      useRef(
        null
      );


    /*
     * In Edit mode:
     * preserve protected VMS field chips.
     *
     * In Preview/PDF mode:
     * resolve fields to actual document values.
     */
    const renderedHtml =
      useMemo(
        () =>
          resolveDynamicFields(
            html ||
            "",

            data ||
            {},

            editMode
          ),

        [
          html,
          data,
          editMode,
        ]
      );


    const activateEditor =
      () => {
        if (
          !editMode ||
          !elementRef.current
        ) {
          return;
        }


        onSelect?.(
          blockId,
          elementRef.current
        );


        registerEditable?.(
          elementRef.current
        );
      };


    return (
      <div
        ref={
          elementRef
        }

        data-block-id={
          blockId
        }

        className={[
          "editable-block",

          editMode
            ? "is-editable"
            : "",

          selected
            ? "is-selected"
            : "",
        ]
          .filter(
            Boolean
          )
          .join(
            " "
          )}

        contentEditable={
          editMode
        }

        suppressContentEditableWarning

        spellCheck={
          editMode
        }

        dangerouslySetInnerHTML={{
          __html:
            renderedHtml,
        }}

        onFocus={
          activateEditor
        }

        onClick={
          activateEditor
        }

        onMouseUp={
          activateEditor
        }

        onKeyUp={
          activateEditor
        }

        onInput={(
          event
        ) => {
          if (
            !editMode
          ) {
            return;
          }


          registerEditable?.(
            event.currentTarget
          );
        }}

        onBlur={(
          event
        ) => {
          if (
            !editMode
          ) {
            return;
          }


          onChange?.(
            blockId,

            event
              .currentTarget
              .innerHTML
          );
        }}
      />
    );
  };


/* ============================================================
   EDITABLE TABLE BLOCK
============================================================ */

const EditableTable =
  ({
    block,
    editMode,
    data,

    selectedBlockId,

    registerEditable,

    onSelect,
    onCellChange,
  }) => {
    const rows =
      Array.isArray(
        block.rows
      )
        ? block.rows
        : [];


    return (
      <div
        data-block-id={
          block.id
        }

        className={[
          "editable-block",
          "table-block",

          selectedBlockId ===
          block.id
            ? "is-selected"
            : "",
        ]
          .filter(
            Boolean
          )
          .join(
            " "
          )}

        onClick={() => {
          if (
            !editMode
          ) {
            return;
          }


          onSelect?.(
            block.id,
            null
          );
        }}
      >

        <table
          className={[
            "doc-table",

            block.className ||
            "",
          ]
            .filter(
              Boolean
            )
            .join(
              " "
            )}
        >

          <tbody>

            {rows.map(
              (
                row,
                rowIndex
              ) => (
                <tr
                  key={
                    `${block.id}-row-${rowIndex}`
                  }
                >

                  {row.map(
                    (
                      tableCell,
                      cellIndex
                    ) => {
                      const isDivider =
                        Boolean(
                          tableCell.divider
                        );


                      const renderedHtml =
                        resolveDynamicFields(
                          tableCell.html ||
                          "",

                          data ||
                          {},

                          editMode
                        );


                      const activateCell =
                        (
                          event
                        ) => {
                          if (
                            !editMode ||
                            isDivider
                          ) {
                            return;
                          }


                          event.stopPropagation();


                          onSelect?.(
                            block.id,

                            event.currentTarget
                          );


                          registerEditable?.(
                            event.currentTarget
                          );
                        };


                      return (
                        <td
                          key={
                            `${block.id}-${rowIndex}-${cellIndex}`
                          }

                          className={
                            isDivider
                              ? "divider-cell"
                              : ""
                          }
                        >

                          <div
                            data-table-block-id={
                              block.id
                            }

                            data-row-index={
                              rowIndex
                            }

                            data-cell-index={
                              cellIndex
                            }

                            className={[
                              "editable-table-cell",

                              editMode &&
                              !isDivider
                                ? "is-editable"
                                : "",
                            ]
                              .filter(
                                Boolean
                              )
                              .join(
                                " "
                              )}

                            contentEditable={
                              editMode &&
                              !isDivider
                            }

                            suppressContentEditableWarning

                            spellCheck={
                              editMode
                            }

                            dangerouslySetInnerHTML={{
                              __html:
                                renderedHtml,
                            }}

                            onFocus={
                              activateCell
                            }

                            onClick={
                              activateCell
                            }

                            onMouseUp={
                              activateCell
                            }

                            onKeyUp={(
                              event
                            ) => {
                              if (
                                !editMode ||
                                isDivider
                              ) {
                                return;
                              }


                              registerEditable?.(
                                event.currentTarget
                              );
                            }}

                            onInput={(
                              event
                            ) => {
                              if (
                                !editMode ||
                                isDivider
                              ) {
                                return;
                              }


                              registerEditable?.(
                                event.currentTarget
                              );
                            }}

                            onBlur={(
                              event
                            ) => {
                              if (
                                !editMode ||
                                isDivider
                              ) {
                                return;
                              }


                              onCellChange?.(
                                block.id,
                                rowIndex,
                                cellIndex,

                                event
                                  .currentTarget
                                  .innerHTML
                              );
                            }}
                          />

                        </td>
                      );
                    }
                  )}

                </tr>
              )
            )}

          </tbody>

        </table>

      </div>
    );
  };


/* ============================================================
   PAGE HEADER
============================================================ */

const PageHeader =
  ({
    logoUrl,
    config,
  }) => {
    const resolvedLogoUrl =
      normalizeTemplateLogoUrl(
        logoUrl
      );


    /*
     * Local /logo.png does not require CORS.
     *
     * A future intentional external custom logo receives
     * anonymous CORS mode so html2canvas can still attempt to
     * capture it.
     */
    const isExternalLogo =
      /^https?:\/\//i.test(
        resolvedLogoUrl
      );


    const handleLogoError =
      (
        event
      ) => {
        const image =
          event.currentTarget;


        /*
         * Avoid an infinite fallback loop when /logo.png itself
         * is missing.
         */
        if (
          image.dataset
            .logoFallbackApplied ===
          "true"
        ) {
          return;
        }


        image.dataset
          .logoFallbackApplied =
          "true";


        image.removeAttribute(
          "crossorigin"
        );


        image.src =
          DEFAULT_LOGO_URL;
      };


    return (
      <div className="page-header" style={config?.logoHeight ? {left:`${config.logoLeft ?? ((config.pageWidth || 210)-config.logoWidth)/2}mm`,right:'auto',top:`${config.headerTop ?? 5.8}mm`,width:`${config.logoWidth}mm`,height:`${config.logoHeight}mm`} : undefined}>

        <img
          src={
            resolvedLogoUrl
          }

          crossOrigin={
            isExternalLogo
              ? "anonymous"
              : undefined
          }

          onError={
            handleLogoError
          }

          alt="Taproot Solutions Inc."
          style={config?.logoHeight ? {width:'100%',height:'100%',maxHeight:'none',maxWidth:'none',objectFit:config.logoLockAspectRatio===false?'fill':'contain'} : undefined}

          draggable={
            false
          }
        />

      </div>
    );
  };


/* ============================================================
   PAGE FOOTER
============================================================ */

const PageFooter =
  ({
    footerText,
  }) => (
    <div className="page-footer">
      {footerText}
    </div>
  );


/* ============================================================
   ONE PHYSICAL A4 PAGE
============================================================ */

const DocumentPage =
  ({
    page,
    displayPageNumber,

    editMode,

    data,

    logoUrl,
    footerText,

    selectedBlockId,

    registerEditable,

    onSelectBlock,

    onHtmlChange,

    onTableCellChange,

    onOverflow,
    layoutKey,
    config,
    layoutMode,
    tuningSelection,
    onTuningSelect,
    onTuningStyleChange,
    onBlockLayoutChange,
    onLayoutBegin,
    onLayoutEnd,
  }) => {
    const pageRef = useRef(null);
    const bodyRef =
      useRef(
        null
      );


    /*
     * Detect physical A4 page overflow.
     */
    useLayoutEffect(
      () => {
        const body =
          bodyRef.current;


        if (
          !body
        ) {
          return undefined;
        }


        let animationFrame;


        const checkOverflow =
          () => {
            cancelAnimationFrame(
              animationFrame
            );


            animationFrame =
              requestAnimationFrame(
                () => {
                  if (
                    !body
                  ) {
                    return;
                  }


                  const overflowing =
                    body.scrollHeight > body.clientHeight + 2 || body.scrollWidth > body.clientWidth + 2;


                  onOverflow?.(
                    page.id,
                    overflowing
                  );
                }
              );
          };


        checkOverflow();


        const resizeObserver =
          typeof ResizeObserver !==
          "undefined"
            ? new ResizeObserver(
                checkOverflow
              )
            : null;


        resizeObserver?.observe(
          body
        );


        window.addEventListener(
          "resize",
          checkOverflow
        );


        return () => {
          cancelAnimationFrame(
            animationFrame
          );


          resizeObserver?.disconnect();


          window.removeEventListener(
            "resize",
            checkOverflow
          );
        };
      },

      [
        page,
        editMode,
        data,
        onOverflow,
        layoutKey,
      ]
    );


    const blocks =
      Array.isArray(
        page.blocks
      )
        ? page.blocks
        : [];


    return (
      <section
        className="a4-page"
        ref={pageRef}
        onPointerDownCapture={layoutMode ? event => {
          const block = event.target.closest('[data-layout-block-id]');
          if (block) { event.preventDefault(); onSelectBlock(block.dataset.layoutBlockId, null); onTuningSelect('block',page.id,block.dataset.layoutBlockId); }
        } : undefined}

        data-page-id={
          page.id
        }

        data-document-part={
          page.part
        }
      >

        <PageHeader
          config={config}
          logoUrl={
            logoUrl
          }
        />


        {displayPageNumber && (
          <div className="page-debug-badge no-print">

            Page{" "}
            {
              displayPageNumber
            }

          </div>
        )}


        <div
          ref={
            bodyRef
          }

          className="page-body"
        >

          {blocks.map(
            (
              block
            ) => {
              if (
                block.type ===
                "table"
              ) {
                return (
                  <LayoutBlock key={block.id} block={block} config={config}><EditableTable

                    block={
                      block
                    }

                    editMode={
                      editMode
                    }

                    data={
                      data
                    }

                    selectedBlockId={
                      selectedBlockId
                    }

                    registerEditable={
                      registerEditable
                    }

                    onSelect={
                      onSelectBlock
                    }

                    onCellChange={
                      onTableCellChange
                    }
                  /></LayoutBlock>
                );
              }


              return (
                <LayoutBlock key={block.id} block={block} config={config}><EditableHtml

                  html={
                    block.html ||
                    ""
                  }

                  editMode={
                    editMode
                  }

                  data={
                    data
                  }

                  blockId={
                    block.id
                  }

                  selected={
                    selectedBlockId ===
                    block.id
                  }

                  registerEditable={
                    registerEditable
                  }

                  onSelect={
                    onSelectBlock
                  }

                  onChange={
                    onHtmlChange
                  }
                /></LayoutBlock>
              );
            }
          )}

        </div>


        <PageFooter
          footerText={
            footerText
          }
        />
        {layoutMode && <DocumentPageTuning pageRef={pageRef} page={page} config={config} selectedBlockId={selectedBlockId} selection={tuningSelection} onSelect={onTuningSelect} onStyleChange={onTuningStyleChange} onBlockLayoutChange={onBlockLayoutChange} onBegin={onLayoutBegin} onEnd={onLayoutEnd}/>}

      </section>
    );
  };


/* ============================================================
   MAIN DOCUMENT COMPONENT
============================================================ */

export const MSATemplatePages =
  ({
    /*
     * New API
     */
    template,


    /*
     * Legacy API fallback
     */
    data,
    margins,


    /*
     * WYSIWYG mode
     */
    editMode =
      false,


    selectedBlockId =
      null,


    registerEditable =
      () => {},


    onSelectBlock =
      () => {},


    onHtmlChange =
      () => {},


    onTableCellChange =
      () => {},


    onOverflowChange =
      () => {},
    layoutMode = false,
    tuningSelection = null,
    onTuningSelect = () => {},
    onTuningStyleChange = () => {},
    onBlockLayoutChange = () => {},
    onLayoutBegin = () => {},
    onLayoutEnd = () => {},
  }) => {
    /*
     * Always produce a complete valid template.
     */
    const safeTemplate =
      useMemo(
        () =>
          normalizeTemplate({
            template,
            data,
            margins,
          }),

        [
          template,
          data,
          margins,
        ]
      );


    const {
      styleConfig,
      documentData,

      logoUrl,
      footerText,

      packageMode,

      showPageNumbers,
      templateFamily,

      pages,
    } =
      safeTemplate;


    /*
     * Apply saved style configuration using CSS variables.
     */
    const customStyle =
      useMemo(
        () => ({
          "--doc-margin-top":
            `${styleConfig.marginTop}mm`,


          "--doc-margin-bottom":
            `${styleConfig.marginBottom}mm`,


          "--doc-margin-left":
            `${styleConfig.marginLeft}mm`,


          "--doc-margin-right":
            `${styleConfig.marginRight}mm`,


          "--doc-font-family":
            styleConfig.fontFamily,


          "--doc-font-size":
            `${styleConfig.fontSize}pt`,


          "--doc-line-height":
            styleConfig.lineHeight,


          "--doc-title-size":
            `${styleConfig.titleSize}pt`,


          "--doc-section-title-size":
            `${styleConfig.sectionTitleSize}pt`,


          "--doc-footer-font-size":
            `${styleConfig.footerFontSize}pt`,


          "--doc-footer-rule-color":
            styleConfig.footerRuleColor,


          "--doc-footer-rule-width":
            `${styleConfig.footerRuleWidth}mm`,


          "--doc-logo-width":
            `${styleConfig.logoWidth}mm`,
          "--doc-logo-max-height": `${styleConfig.logoMaxHeight ?? 18}mm`,
          "--doc-header-top": `${styleConfig.headerTop ?? 5.8}mm`,
          "--doc-logo-alignment": ({ left: 'flex-start', center: 'center', right: 'flex-end' })[styleConfig.logoAlignment] || 'center',
          "--doc-footer-bottom": `${styleConfig.footerBottom ?? 7.5}mm`,
          "--doc-footer-inset": `${styleConfig.footerInset ?? 15}mm`,
          "--doc-footer-padding": `${styleConfig.footerPadding ?? 1.1}mm`,
          "--doc-footer-alignment": styleConfig.footerAlignment || (templateFamily === 'referral' ? 'center' : 'left'),
          "--doc-footer-rule-style": styleConfig.footerRuleStyle || 'solid',
          "--doc-footer-text-color": styleConfig.footerTextColor || '#000000',
          "--doc-page-width": `${styleConfig.pageWidth || 210}mm`,
          "--doc-page-height": `${styleConfig.pageHeight || 297}mm`,
        }),

        [
          styleConfig,
          templateFamily,
        ]
      );


    /*
     * Filter physical pages according to the requested package.
     */
    const visiblePages =
      useMemo(
        () => {
          const sourcePages =
            Array.isArray(
              pages
            )
              ? pages
              : [];


          return sourcePages.filter(
            (
              page
            ) => {
              if (
                packageMode ===
                "MSA"
              ) {
                return (
                  page.part ===
                  "MSA"
                );
              }


              if (
                packageMode ===
                "WO"
              ) {
                return (
                  page.part ===
                  "WO"
                );
              }


              /*
               * MSA_WO
               */
              return true;
            }
          );
        },

        [
          pages,
          packageMode,
        ]
      );


    return (
      <div
        data-layout-mode={layoutMode ? 'true' : undefined}
        data-template-family={safeTemplate.templateFamily || "msa"}
        data-page-format={Number(styleConfig.pageWidth) > 214 && Number(styleConfig.pageHeight) < 282 ? "letter" : "a4"}
        className={[
          "document-pages-shell",

          editMode
            ? "document-edit-mode"
            : "document-preview-mode",
        ]
          .filter(
            Boolean
          )
          .join(
            " "
          )}

        style={
          customStyle
        }
      >

        {visiblePages.map(
          (
            page,
            index
          ) => (
            <DocumentPage
              config={styleConfig}
              layoutMode={layoutMode}
              tuningSelection={tuningSelection}
              onTuningSelect={onTuningSelect}
              onTuningStyleChange={onTuningStyleChange}
              onBlockLayoutChange={onBlockLayoutChange}
              onLayoutBegin={onLayoutBegin}
              onLayoutEnd={onLayoutEnd}
              key={
                page.id
              }

              page={
                page
              }

              displayPageNumber={
                showPageNumbers
                  ? index + 1
                  : null
              }

              editMode={
                editMode
              }

              data={
                documentData
              }

              logoUrl={
                logoUrl
              }

              footerText={
                footerText
              }

              selectedBlockId={
                selectedBlockId
              }

              registerEditable={
                registerEditable
              }

              onSelectBlock={
                onSelectBlock
              }

              onHtmlChange={
                onHtmlChange
              }

              onTableCellChange={
                onTableCellChange
              }

              onOverflow={
                onOverflowChange
              }
              layoutKey={JSON.stringify(styleConfig)}
            />
          )
        )}

      </div>
    );
  };


export default MSATemplatePages;
