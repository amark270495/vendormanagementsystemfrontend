import React, { useState, useEffect, useLayoutEffect, useRef, useId, createContext, useContext, useCallback } from 'react';
import { createPortal } from 'react-dom';

const MenuLayer = ({ children, portal }) => portal ? createPortal(children, document.body) : children;

// 1. Create Context for closing
const DropdownContext = createContext();

// 2. Export Hook for child elements (DropdownItems)
export const useDropdown = () => useContext(DropdownContext);

/**
 * Enterprise Dropdown Wrapper
 * * @param {React.ReactNode} trigger - The button/element that toggles the dropdown
 * @param {React.ReactNode} children - The inner menu content (defines its own background/width)
 * @param {string} [align='right'] - 'left' or 'right' alignment origin
 * @param {string} [className=''] - Optional extra classes for the absolute wrapper
 */
const Dropdown = ({ trigger, children, align = 'right', className = '', portal = false }) => {
    const [isOpen, setIsOpen] = useState(false);
    const node = useRef();
    const panel = useRef();
    const focusOnOpen = useRef(false);
    const menuId = useId();

    useLayoutEffect(() => {
        if (!isOpen || !panel.current) return undefined;
        const position = () => {
            if (portal) {
                const anchor = node.current.getBoundingClientRect();
                const width = panel.current.offsetWidth, height = panel.current.offsetHeight;
                const left = Math.max(12, Math.min(align === 'left' ? anchor.left : anchor.right - width, window.innerWidth - width - 12));
                const top = anchor.bottom + 8 + height > window.innerHeight - 12 && anchor.top > height + 12 ? anchor.top - height - 8 : anchor.bottom + 8;
                Object.assign(panel.current.style, { left: `${left}px`, top: `${top}px` });
                return;
            }
            panel.current.style.marginLeft = '0px';
            const rect = panel.current.getBoundingClientRect();
            const offset = rect.left < 12 ? 12 - rect.left : rect.right > window.innerWidth - 12 ? window.innerWidth - 12 - rect.right : 0;
            panel.current.style.marginLeft = `${offset}px`;
        };
        position();
        if (focusOnOpen.current) { panel.current.querySelector('button:not(:disabled), a[href]')?.focus(); focusOnOpen.current = false; }
        window.addEventListener('resize', position);
        if (portal) window.addEventListener('scroll', position, true);
        return () => { window.removeEventListener('resize', position); window.removeEventListener('scroll', position, true); };
    }, [isOpen, portal, align]);

    // 3. Handle Outside Click & Escape Key (Optimized to run only when open)
    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (e) => {
            if (node.current && !node.current.contains(e.target) && !panel.current?.contains(e.target)) {
                setIsOpen(false);
            }
        };

        const handleEscape = (e) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
                node.current?.querySelector('[data-dropdown-trigger]')?.focus();
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [isOpen]);

    // 4. Stable close function to pass down to children
    const close = useCallback(() => setIsOpen(false), []);

    // 5. Semantic alignment and transform origins
    const alignmentClass = align === 'left' ? 'left-0 origin-top-left' : 'right-0 origin-top-right';

    return (
        <div className="relative inline-block text-left" ref={node}>
            
            {/* --- Scoped Animation Keyframes (Zero-Config) --- */}
            <style>
                {`
                    @keyframes dropdownFadeIn {
                        from { opacity: 0; transform: scale(0.96) translateY(-6px); }
                        to { opacity: 1; transform: scale(1) translateY(0); }
                    }
                    .animate-dropdown {
                        animation: dropdownFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                    }
                `}
            </style>

            {/* --- Trigger Wrapper --- */}
            <div className="h-full w-full cursor-pointer outline-none">
                {React.cloneElement(trigger, {
                    'data-dropdown-trigger': true,
                    'aria-expanded': isOpen,
                    'aria-haspopup': 'menu',
                    'aria-controls': isOpen ? menuId : undefined,
                    onClick: event => { event.stopPropagation(); trigger.props.onClick?.(event); setIsOpen(value => !value); },
                    onKeyDown: event => {
                        trigger.props.onKeyDown?.(event);
                        if (event.key === 'ArrowDown') { event.preventDefault(); focusOnOpen.current = true; if (isOpen) panel.current?.querySelector('button:not(:disabled), a[href]')?.focus(); else setIsOpen(true); }
                    },
                })}
            </div>

            {/* --- Dropdown Content Engine --- */}
            {isOpen && (
                <DropdownContext.Provider value={{ close }}>
                    <MenuLayer portal={portal}>
                    <div 
                        ref={panel}
                        id={menuId}
                        className={`${portal ? 'fixed' : `absolute ${alignmentClass} mt-2`} z-[100] outline-none animate-dropdown ${className}`}
                        role="menu"
                        onKeyDown={event => {
                            if (event.key === 'Tab') { setIsOpen(false); return; }
                            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
                            const items = [...panel.current.querySelectorAll('button:not(:disabled), a[href]')];
                            if (!items.length) return;
                            event.preventDefault();
                            const index = items.indexOf(document.activeElement);
                            const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
                            items[next].focus();
                        }}
                    >
                        {/* Note: We let the child components (passed from TopNav) 
                            handle their own widths, glass backgrounds, and paddings.
                            This makes the Dropdown infinitely reusable.
                        */}
                        {children}
                    </div>
                    </MenuLayer>
                </DropdownContext.Provider>
            )}
        </div>
    );
};

export default Dropdown;
