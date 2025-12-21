'use client';

import Editor, { OnMount } from '@monaco-editor/react';
import { useTheme } from '@/components/theme-provider';
import { useRef, useEffect } from 'react';

export interface CodeEditorProps {
    code: string;
    onChange: (value: string | undefined) => void;
    language?: string;
    selectedElements?: any[];
}

export function CodeEditor({ code, onChange, language = 'html', selectedElements = [] }: CodeEditorProps) {
    const { theme } = useTheme();
    const editorRef = useRef<any>(null);

    const handleEditorDidMount: OnMount = (editor, monaco) => {
        editorRef.current = editor;
    };

    // Effect to highlight selected code
    useEffect(() => {
        if (!editorRef.current || !selectedElements || selectedElements.length === 0) return;

        const editor = editorRef.current;
        const model = editor.getModel();

        if (!model) return;

        const ranges: any[] = [];

        selectedElements.forEach((elementData) => {
            const { outerHTML, id, innerText, className, tagName } = elementData;
            let matches: any[] = [];

            // 1. Try exact OuterHTML match (only if small enough to avoid regex/memory issues)
            if (outerHTML && outerHTML.length < 2000) {
                try {
                    matches = model.findMatches(outerHTML, false, false, false, null, true);
                } catch (e) {
                    console.warn('Failed to match outerHTML:', e);
                }
            }

            // 2. Try ID match (strong signal)
            if (matches.length === 0 && id) {
                const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const pattern = `id\\s*=\\s*['"]${escapedId}['"]`;
                matches = model.findMatches(pattern, false, true, false, null, true);
            }

            // 3. Try InnerText match (if substantial)
            if (matches.length === 0 && innerText && (innerText.length > 20 || ['h1', 'h2', 'h3'].includes(tagName))) {
                const text = innerText.trim();
                if (text) {
                    matches = model.findMatches(text, false, false, false, null, true);
                }
            }

            // 4. Try Class name match (first class)
            if (matches.length === 0 && className) {
                const classes = className.split(/\s+/).filter((c: string) => c.length > 0);
                if (classes.length > 0) {
                    const firstClass = classes[0];
                    const pattern = `class(Name)?\\s*=\\s*['"][^'"]*\\b${firstClass}\\b`;
                    matches = model.findMatches(pattern, false, true, false, null, true);
                }
            }

            if (matches.length > 0) {
                ranges.push(matches[0].range);
            }
        });

        if (ranges.length > 0) {
            editor.revealRangeInCenter(ranges[0]);
            // Convert simple ranges to Selections which Monaco expects for setSelections
            const selections = ranges.map(r => ({
                selectionStartLineNumber: r.startLineNumber,
                selectionStartColumn: r.startColumn,
                positionLineNumber: r.endLineNumber,
                positionColumn: r.endColumn
            }));
            editor.setSelections(selections);
        }
    }, [selectedElements]);

    return (
        <div className="h-full w-full overflow-hidden rounded-md border bg-background">
            <Editor
                height="100%"
                defaultLanguage={language}
                language={language}
                value={code}
                theme={theme === 'dark' ? 'vs-dark' : 'light'}
                onChange={onChange}
                onMount={handleEditorDidMount}
                options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    wordWrap: 'on',
                    automaticLayout: true,
                    padding: { top: 16, bottom: 16 },
                    scrollBeyondLastLine: false,
                }}
            />
        </div>
    );
}
