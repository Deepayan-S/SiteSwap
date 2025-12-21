'use client';

import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';

interface InspectData {
  tagName: string;
  id: string;
  className: string;
  innerText: string;
  outerHTML: string;
}

interface CanvasProps {
  html: string;
  onSelect?: (element: any) => void;
  onUpdate?: (html: string) => void;
  onInspectSelect?: (data: InspectData[]) => void;
  isInspecting?: boolean;
  isTextEditing?: boolean;
}

export interface CanvasRef {
  sendCommand: (command: string, value?: any) => void;
}

export const Canvas = forwardRef<CanvasRef, CanvasProps>(({ html, onSelect, onUpdate, onInspectSelect, isInspecting, isTextEditing }, ref) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastHtmlRef = useRef<string>('');

  useImperativeHandle(ref, () => ({
    sendCommand: (command, value) => {
      iframeRef.current?.contentWindow?.postMessage({ type: 'command', payload: { command, value } }, '*');
    }
  }));

  // Sync isInspecting state
  useEffect(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({
        type: 'command',
        payload: { command: 'setInspectMode', value: isInspecting }
      }, '*');
    }
  }, [isInspecting]);

  // Sync isTextEditing state
  useEffect(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({
        type: 'command',
        payload: { command: 'setTextEditMode', value: isTextEditing }
      }, '*');
    }
  }, [isTextEditing]);

  useEffect(() => {
    if (iframeRef.current && html !== lastHtmlRef.current) {
      const doc = iframeRef.current.contentDocument;
      if (doc) {
        lastHtmlRef.current = html;
        doc.open();
        doc.write(html);
        doc.close();

        // Inject editing script
        const script = doc.createElement('script');
        script.textContent = `

          window.isTextEditing = false;
          window.selectedElements = new Set();

          function getOrAssignId(el) {
              if (el.id) return el.id;
              if (!el.dataset.canvasId) {
                  el.dataset.canvasId = 'canvas-' + Math.random().toString(36).substr(2, 9);
              }
              return el.dataset.canvasId;
          }

          // Use capturing listeners on document to ensure we catch events before site scripts stop them
          document.addEventListener('click', (e) => {
            // Text Editing Mode
            if (window.isTextEditing) {
                e.preventDefault();
                e.stopPropagation();
                // Allow editing on leaf nodes or reasonable text containers
                if (e.target.children.length === 0 || ['P','H1','H2','H3','H4','H5','H6','SPAN','BUTTON','A','LI'].includes(e.target.tagName)) {
                     e.target.contentEditable = 'true';
                     e.target.focus();
                     // Add temporary class to show it's editable
                     e.target.classList.add('canvas-text-editable');
                }
                return;
            }

            // Inspect Mode
            if (window.isInspecting) {
                console.log('Inspect click on:', e.target);
                e.preventDefault();
                e.stopPropagation();
                
                const target = e.target;
                const id = getOrAssignId(target);

                if (!window.selectedElements) {
                     console.error('selectedElements is undefined, resetting');
                     window.selectedElements = new Set();
                }

                if (window.selectedElements.has(target)) {
                    target.classList.remove('inspect-selected');
                    window.selectedElements.delete(target);
                } else {
                    target.classList.add('inspect-selected');
                    window.selectedElements.add(target);
                }
                
                const payload = Array.from(window.selectedElements).map(el => ({
                    tagName: el.tagName.toLowerCase(),
                    id: getOrAssignId(el),
                    className: el.className || '',
                    innerText: el.innerText || '',
                    outerHTML: el.outerHTML
                }));
                
                window.parent.postMessage({ type: 'inspect-select', payload }, '*');
                return;
            }

            if (e.target.tagName === 'A') e.preventDefault();
            // e.stopPropagation(); // Don't stop propagation on normal clicks unless we act on them? 
            // Actually for "preview" mode we might want to let them happen, but usually we block nav.
            // But since we are capturing, if we don't stop it, it goes down. 
            // If we stop it, it doesn't go down to the element.
            // If we want to PREVENT links from navigating but allow buttons to work? 
            // For now, let's keep the preventDefault on 'A'.
          }, true);
          
          // Cleanup contentEditable on blur
          document.addEventListener('focusout', (e) => {
              if (e.target.contentEditable === 'true') {
                  e.target.contentEditable = 'false';
                  e.target.classList.remove('canvas-text-editable');
                  // Ensure final update is sent
                  window.parent.postMessage({ type: 'update', payload: document.documentElement.outerHTML }, '*');
              }
          }, true);

          document.addEventListener('mouseover', (e) => {
             if (window.isInspecting) {
                 e.target.classList.add('inspect-hover');
                 e.stopPropagation();
             } else if (window.isTextEditing) {
                 e.target.classList.add('text-edit-hover');
                 e.stopPropagation();
             }
          }, true);
          
          document.addEventListener('mouseout', (e) => {
             e.target.classList.remove('inspect-hover');
             e.target.classList.remove('text-edit-hover');
          }, true);

          document.addEventListener('input', (e) => {
             // Debounce could be added here, but simple postMessage is usually fine
             window.parent.postMessage({ type: 'update', payload: document.documentElement.outerHTML }, '*');
          }, true);

          window.addEventListener('message', (e) => {
            if (e.data.type === 'command') {
              const { command, value } = e.data.payload;
              if (command === 'setInspectMode') {
                window.isInspecting = value;
                if (value) {
                    document.body.classList.add('inspect-mode');
                    window.isTextEditing = false; // Exclusive modes
                    document.body.classList.remove('text-edit-mode');
                } else {
                    document.body.classList.remove('inspect-mode');
                    document.querySelectorAll('.inspect-hover').forEach(el => el.classList.remove('inspect-hover'));
                }
              } else if (command === 'setTextEditMode') {
                 window.isTextEditing = value;
                 if (value) {
                     document.body.classList.add('text-edit-mode');
                     window.isInspecting = false;
                     document.body.classList.remove('inspect-mode');
                 } else {
                     document.body.classList.remove('text-edit-mode');
                     // Cleanup any active editable elements
                     document.querySelectorAll('[contenteditable="true"]').forEach(el => {
                         el.contentEditable = 'false';
                         el.classList.remove('canvas-text-editable');
                     });
                 }
              } else if (command === 'clearSelection') {
                 window.selectedElements.forEach(el => el.classList.remove('inspect-selected'));
                 window.selectedElements.clear();
                 document.querySelectorAll('.inspect-selected').forEach(el => el.classList.remove('inspect-selected'));
              } else if (command === 'replaceElements') {
                  const updates = Array.isArray(value) ? value : [value];
                  updates.forEach(update => {
                      let el = document.getElementById(update.id);
                      if (!el) {
                          el = document.querySelector('[data-canvas-id="' + update.id + '"]');
                      }
                      if (el) {
                          el.outerHTML = update.html;
                      }
                  });
                  window.parent.postMessage({ type: 'update', payload: document.documentElement.outerHTML }, '*');
              }
            }
          });

          // Handshake: Notify parent that we are ready to receive commands
          window.parent.postMessage({ type: 'ready' }, '*');
        `;

        const targetNode = doc.body || doc.documentElement;
        if (targetNode) {
          targetNode.appendChild(script);
        }

        // Inject styles
        const style = doc.createElement('style');
        style.textContent = `
          .inspect-hover { outline: 2px dashed #3b82f6 !important; cursor: crosshair !important; background-color: rgba(59, 130, 246, 0.1) !important; }
          .inspect-selected { outline: 3px solid #ef4444 !important; z-index: 1000 !important; }
          .text-edit-hover { outline: 2px dashed #10b981 !important; cursor: text !important; }
          .canvas-text-editable { outline: 2px solid #10b981 !important; background-color: rgba(16, 185, 129, 0.05) !important; min-width: 5px; }
          .inspect-mode { cursor: crosshair; }
          .text-edit-mode { cursor: text; }
        `;

        if (doc.head) {
          doc.head.appendChild(style);
        } else if (targetNode) {
          targetNode.appendChild(style);
        }

        // Initial state sync
        if (isInspecting) {
          iframeRef.current.contentWindow?.postMessage({
            type: 'command',
            payload: { command: 'setInspectMode', value: true }
          }, '*');
        }
      }
    }
  }, [html]); // Note: isInspecting is not here because we handle it in separate effect

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data.type === 'select') {
        onSelect?.(e.data.payload);
      } else if (e.data.type === 'update') {
        // Critical: Update local ref so we don't re-render and lose focus when parent passes this back
        lastHtmlRef.current = e.data.payload;
        onUpdate?.(e.data.payload);
      } else if (e.data.type === 'inspect-select') {
        onInspectSelect?.(e.data.payload);
      } else if (e.data.type === 'ready') {
        // Iframe script is ready, sync state
        iframeRef.current?.contentWindow?.postMessage({
          type: 'command',
          payload: { command: 'setInspectMode', value: isInspecting }
        }, '*');
        iframeRef.current?.contentWindow?.postMessage({
          type: 'command',
          payload: { command: 'setTextEditMode', value: isTextEditing }
        }, '*');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onSelect, onUpdate, onInspectSelect, isInspecting, isTextEditing]); // Added dependencies to ensure fresh state is sent

  return (
    <iframe
      ref={iframeRef}
      className="w-full h-full border-none bg-white"
      title="Canvas"
      sandbox="allow-same-origin allow-scripts"
    />
  );
});

Canvas.displayName = 'Canvas';
