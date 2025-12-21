'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Canvas, CanvasRef } from '@/components/editor/Canvas';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { Toolbar } from '@/components/editor/Toolbar';
import { FileExplorer } from '@/components/editor/FileExplorer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';
import { Moon, Sun, Undo, Redo, Code, Eye, RefreshCw, MousePointer2, X, Settings } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import JSZip from 'jszip';
import { PanelResizeHandle, Panel, PanelGroup } from 'react-resizable-panels';
import { saveProject, loadProject } from '@/lib/storage';

// Basic formatter
const formatCode = (code: string, type: 'html' | 'css' | 'js') => {
    if (!code) return '';
    try {
        // Very basic naive formatting for "human readability"
        if (type === 'css') {
            return code.replace(/\{/g, ' {\n  ').replace(/;/g, ';\n  ').replace(/\}/g, '\n}\n');
        }
        if (type === 'html') {
            // specialized HTML formatting is hard without a parser, but we can do basic
            return code.replace(/>/g, '>\n').replace(/</g, '\n<').replace(/\n\n/g, '\n').trim();
        }
        return code;
    } catch (e) {
        return code;
    }
};

export default function EditorPage() {
    const [project, setProject] = useState<any>(null);
    const [selectedElement, setSelectedElement] = useState<any>(null); // For text selection
    const [selectedElements, setSelectedElements] = useState<any[]>([]); // For DOM element picking
    const [isLoading, setIsLoading] = useState(false);
    const [history, setHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [viewMode, setViewMode] = useState<'split' | 'code' | 'preview'>('split');
    const [codeContent, setCodeContent] = useState<string>(''); // Stores the COMBINED html
    const [isInspecting, setIsInspecting] = useState(false);
    const [isTextEditing, setIsTextEditing] = useState(false);
    const [apiKey, setApiKey] = useState('');
    const [showSettings, setShowSettings] = useState(false);

    useEffect(() => {
        const storedKey = localStorage.getItem('gemini_api_key');
        if (storedKey) setApiKey(storedKey);
    }, []);

    const handleSaveSettings = () => {
        localStorage.setItem('gemini_api_key', apiKey);
        setShowSettings(false);
    };

    // File System State
    const [files, setFiles] = useState<Record<string, string>>({
        'index.html': '',
        'styles.css': '',
        'script.js': ''
    });
    const [activeFile, setActiveFile] = useState('index.html');

    const canvasRef = useRef<CanvasRef>(null);
    const router = useRouter();
    const { theme, setTheme } = useTheme();

    const handleInspectToggle = () => {
        if (isTextEditing) setIsTextEditing(false); // Exclusive
        setIsInspecting(!isInspecting);
    };

    const handleTextEditToggle = () => {
        if (isInspecting) setIsInspecting(false); // Exclusive
        setIsTextEditing(!isTextEditing);
    };

    // Splitting Logic - SIMPLIFIED: Keep everything in HTML for fidelity
    const splitProjectHtml = useCallback((fullHtml: string) => {
        // For high-fidelity cloning, we do NOT strip scripts/styles into separate files
        // as this destroys execution order and attributes.
        // We only populate the separate files if we want to enable "simple" editing,
        // but for now, we prioritize the clone working correctly.

        setFiles({
            'index.html': formatCode(fullHtml || '', 'html'),
            'styles.css': '/* Styles are embedded in index.html to preserve fidelity */',
            'script.js': '// Scripts are embedded in index.html to preserve functionality'
        });
    }, []);

    // Recombine Logic
    const combineProjectHtml = (currentFiles: Record<string, string>) => {
        // Since we are not stripping them, index.html contains everything.
        // However, if the user edits styles.css/script.js (if we let them), we might want to inject them.
        // But with the current "embedded" approach, we primarily trust index.html.
        let html = currentFiles['index.html'] || '';
        return html;
    };

    useEffect(() => {
        const load = async () => {
            const parsed = await loadProject();
            if (parsed) {
                setProject(parsed);
                setHistory([parsed.html]);
                setHistoryIndex(0);
                setCodeContent(parsed.html);
                splitProjectHtml(parsed.html);
            } else {
                router.push('/');
            }
        };
        load();
    }, [router, splitProjectHtml]);

    useEffect(() => {
        if (project?.html) {
            if (codeContent === '' || project.html !== codeContent) {
                setCodeContent(project.html);
                splitProjectHtml(project.html);
            }
        }
    }, [project?.html, splitProjectHtml]);

    const addToHistory = useCallback((html: string) => {
        setHistory(prev => {
            const newHistory = [...prev.slice(0, historyIndex + 1), html];
            if (newHistory.length > 50) return newHistory.slice(newHistory.length - 50);
            return newHistory;
        });
        setHistoryIndex(prev => {
            const newIndex = prev + 1;
            return newIndex >= 50 ? 49 : newIndex;
        });
    }, [historyIndex]);

    const updateProject = (html: string, saveToHistory = true) => {
        setProject((prev: any) => {
            const updated = { ...prev, html };
            saveProject(updated).catch(console.error);
            return updated;
        });
        if (saveToHistory) {
            addToHistory(html);
        }
    };

    const handleUndo = () => {
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setHistoryIndex(newIndex);
            const html = history[newIndex];
            setProject((prev: any) => {
                const updated = { ...prev, html };
                saveProject(updated).catch(console.error);
                return updated;
            });
        }
    };

    const handleRedo = () => {
        if (historyIndex < history.length - 1) {
            const newIndex = historyIndex + 1;
            setHistoryIndex(newIndex);
            const html = history[newIndex];
            setProject((prev: any) => {
                const updated = { ...prev, html };
                saveProject(updated).catch(console.error);
                return updated;
            });
        }
    };

    const handleCodeChange = (value: string | undefined) => {
        if (value !== undefined) {
            const newFiles = { ...files, [activeFile]: value };
            setFiles(newFiles);
            const combined = combineProjectHtml(newFiles);
            setCodeContent(combined);
        }
    };

    const handleManualRefresh = () => {
        updateProject(codeContent);
    };

    const handleCanvasUpdate = (html: string) => {
        updateProject(html, true);
        splitProjectHtml(html);
    };

    const handleSelect = (element: any) => {
        setSelectedElement(element);
    };

    const handleInspectSelect = (data: any[]) => {
        console.log('Parent received inspect-select:', data);
        setSelectedElements(data);
        setActiveFile('index.html');
    };

    const handleClearSelection = () => {
        setSelectedElements([]);
        canvasRef.current?.sendCommand('clearSelection');
    };

    const handleAction = async (action: string, value?: any) => {
        // Enforce API Key for AI actions
        if ((action.startsWith('ai-') || action === 'overhaul' || action === 'create-page' || action === 'thematic-swap') && !apiKey) {
            setShowSettings(true);
            alert('Please enter your Google Gemini API Key in the settings to use AI features.');
            return;
        }

        if (action === 'format' || action === 'align') {
            canvasRef.current?.sendCommand(action, value);
        } else if (action === 'updateImage') {
            canvasRef.current?.sendCommand('updateImage', value);
        } else if (action === 'ai-rewrite') {
            if (!selectedElement || !selectedElement.content) {
                alert('Please select some text to rewrite');
                return;
            }
            setIsLoading(true);
            try {
                const res = await fetch('/api/ai', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-gemini-api-key': apiKey
                    },
                    body: JSON.stringify({
                        type: 'rewrite',
                        content: selectedElement.content,
                        context: 'Rewrite this text to be more engaging and professional.'
                    })
                });
                const data = await res.json();
                if (data.content) {
                    canvasRef.current?.sendCommand('updateText', data.content);
                }
            } catch (error) {
                console.error('AI error:', error);
                alert('Failed to rewrite text');
            } finally {
                setIsLoading(false);
            }
        } else if (action === 'ai-modify') {
            if (selectedElements.length === 0) {
                alert('Please pick elements using the "Pick Element" tool first.');
                return;
            }
            setIsLoading(true);
            try {
                const res = await fetch('/api/ai', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-gemini-api-key': apiKey
                    },
                    body: JSON.stringify({
                        type: 'modify-elements',
                        content: selectedElements,
                        prompt: value,
                        context: files['styles.css'] || ''
                    })
                });
                const data = await res.json();
                if (Array.isArray(data)) {
                    canvasRef.current?.sendCommand('replaceElements', data);
                } else if (data.html) {
                    canvasRef.current?.sendCommand('replaceElements', [{ id: selectedElements[0].id, html: data.html }]);
                } else {
                    alert('AI failed to return valid HTML.');
                }
            } catch (error) {
                console.error('AI Modify error:', error);
                alert('Failed to modify elements');
            } finally {
                setIsLoading(false);
            }
        } else if (action === 'overhaul') {
            setIsLoading(true);
            try {
                const res = await fetch('/api/ai', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-gemini-api-key': apiKey
                    },
                    body: JSON.stringify({
                        type: 'overhaul',
                        prompt: value,
                        currentHtml: project.html.substring(0, 15000),
                        context: files['script.js']
                    })
                });
                const data = await res.json();
                if (data.html) {
                    let newHtml = data.html;
                    if (data.css) {
                        const styleTag = `<style id="ai-overhaul">${data.css}</style>`;
                        if (newHtml.includes('</head>')) {
                            newHtml = newHtml.replace('</head>', `${styleTag}</head>`);
                        } else {
                            newHtml = `<!DOCTYPE html><html><head>${styleTag}</head><body>${newHtml}</body></html>`;
                        }
                    }
                    if (data.js) {
                        const scriptTag = `<script>\n${data.js}\n</script>`;
                        if (newHtml.includes('</body>')) {
                            newHtml = newHtml.replace('</body>', `${scriptTag}\n</body>`);
                        } else {
                            newHtml += scriptTag;
                        }
                    }
                    updateProject(newHtml, true);
                } else if (data.css || data.js) {
                    let newHtml = project.html;
                    if (data.css) {
                        const styleTag = `<style id="ai-overhaul">${data.css}</style>`;
                        newHtml = newHtml.includes('</head>')
                            ? newHtml.replace('</head>', `${styleTag}</head>`)
                            : newHtml + styleTag;
                    }
                    if (data.js) {
                        const scriptTag = `<script>\n${data.js}\n</script>`;
                        newHtml = newHtml.includes('</body>')
                            ? newHtml.replace('</body>', `${scriptTag}\n</body>`)
                            : newHtml + scriptTag;
                    }
                    updateProject(newHtml, true);
                }
            } catch (error) {
                console.error('AI Overhaul error:', error);
                alert('Failed to overhaul website');
            } finally {
                setIsLoading(false);
            }
        } else if (action === 'create-page') {
            setIsLoading(true);
            try {
                const res = await fetch('/api/ai', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-gemini-api-key': apiKey
                    },
                    body: JSON.stringify({
                        type: 'create-page',
                        prompt: value,
                        currentHtml: project.html, // Send full HTML including Head for context
                    })
                });
                const data = await res.json();
                if (data.html) {
                    updateProject(data.html, true);
                } else if (data.fallback) {
                    if (data.content) {
                        alert('AI response structure was incomplete, but received data.');
                        console.log("Fallback content:", data.content);
                    } else {
                        alert('Failed to generate page. Please try again.');
                    }
                } else {
                    alert('Failed to generate page.');
                }
            } catch (error) {
                console.error('Create Page error:', error);
                alert('Failed to create new page');
            } finally {
                setIsLoading(false);
            }
        } else if (action === 'thematic-swap') {
            setIsLoading(true);
            try {
                const res = await fetch('/api/ai', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-gemini-api-key': apiKey
                    },
                    body: JSON.stringify({
                        type: 'thematic-swap',
                        targetDomain: value.domain,
                        replacements: value.replacements,
                        currentHtml: project.html,
                    })
                });
                const data = await res.json();
                if (data.html) {
                    updateProject(data.html, true);
                } else {
                    alert('Failed to adapt content.');
                }
            } catch (error) {
                console.error('Thematic Swap error:', error);
                alert('Failed to adapt content');
            } finally {
                setIsLoading(false);
            }
        }
    };

    const handleExport = async () => {
        if (!project) return;
        const zip = new JSZip();

        let htmlContent = files['index.html'] || '';

        // Inject Link to CSS
        const linkTag = '<link rel="stylesheet" href="styles.css">';
        if (htmlContent.includes('</head>')) {
            htmlContent = htmlContent.replace('</head>', `    ${linkTag}\n</head>`);
        } else {
            // Fallback if no head
            htmlContent = `<!DOCTYPE html>\n<html>\n<head>\n    ${linkTag}\n</head>\n<body>\n${htmlContent}\n</body>\n</html>`;
        }

        // Inject Script Source
        const scriptTag = '<script src="script.js"></script>';
        if (htmlContent.includes('</body>')) {
            htmlContent = htmlContent.replace('</body>', `    ${scriptTag}\n</body>`);
        } else {
            htmlContent += `\n${scriptTag}`;
        }

        zip.file("index.html", htmlContent);
        zip.file("styles.css", files['styles.css']);
        zip.file("script.js", files['script.js']);

        const content = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.title || 'project'}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    if (!project) return <div className="flex items-center justify-center h-screen">Loading editor...</div>;

    return (
        <div className="h-screen flex flex-col bg-background text-foreground">
            <header className="h-14 border-b px-4 flex items-center justify-between bg-card text-card-foreground shrink-0">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="sm" onClick={() => router.push('/')}>← Back</Button>
                    <h1 className="font-semibold truncate max-w-[200px]">{project.title || 'Untitled Project'}</h1>
                    <div className="flex items-center gap-1 border-l pl-4 ml-2">
                        <Button variant="ghost" size="icon" onClick={handleUndo} disabled={historyIndex <= 0}><Undo className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={handleRedo} disabled={historyIndex >= history.length - 1}><Redo className="h-4 w-4" /></Button>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {selectedElements.length > 0 && (
                        <Button variant="ghost" size="sm" onClick={handleClearSelection} className="gap-2 text-muted-foreground hover:text-foreground" title="Clear Selection">
                            <X className="h-4 w-4" /> Clear ({selectedElements.length})
                        </Button>
                    )}
                    <Button variant={isInspecting ? "destructive" : "outline"} size="sm" onClick={handleInspectToggle} className="gap-2" title="Pick Element">
                        <MousePointer2 className="h-4 w-4" /> {isInspecting ? 'Pick Mode' : 'Pick Element'}
                    </Button>
                    <Button variant={isTextEditing ? "default" : "outline"} size="sm" onClick={handleTextEditToggle} className="gap-2" title="Direct Text Edit">
                        <Code className="h-4 w-4" /> {isTextEditing ? 'Editing Text' : 'Edit Text'}
                    </Button>
                    <Button variant={codeContent !== project.html ? "default" : "outline"} size="sm" onClick={handleManualRefresh} className="mr-2 gap-2" title="Refresh Preview">
                        <RefreshCw className={`h-4 w-4 ${codeContent !== project.html ? 'animate-spin' : ''}`} /> Refresh Preview
                    </Button>
                    <div className="flex items-center border rounded-md mr-4">
                        <Button variant={viewMode === 'code' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('code')} className="rounded-r-none"><Code className="h-4 w-4 mr-2" /> Code</Button>
                        <Button variant={viewMode === 'split' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('split')} className="rounded-none border-x">Split</Button>
                        <Button variant={viewMode === 'preview' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('preview')} className="rounded-l-none"><Eye className="h-4 w-4 mr-2" /> Preview</Button>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                        <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                        <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                    </Button>
                    <Button variant="outline" size="sm" disabled={true} title="Feature temporarily disabled">Convert to React</Button>
                    <Button size="sm" onClick={handleExport}>Export ZIP</Button>
                    <Button variant={showSettings ? "default" : "ghost"} size="icon" onClick={() => setShowSettings(!showSettings)} title="AI Settings">
                        <Settings className="h-[1.2rem] w-[1.2rem]" />
                    </Button>
                </div>
            </header>

            {showSettings && (
                <div className="absolute top-14 right-4 z-50 w-80 bg-popover text-popover-foreground shadow-md rounded-md border p-4">
                    <div className="flex flex-col gap-4">
                        <h3 className="font-semibold leading-none tracking-tight">AI Settings</h3>
                        <div className="space-y-2">
                            <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Gemini API Key
                            </label>
                            <Input
                                type="password"
                                placeholder="Enter your Gemini API Key"
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                            />
                            <p className="text-[0.8rem] text-muted-foreground">
                                Leave empty to use the server's default key.
                            </p>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => setShowSettings(false)}>Close</Button>
                            <Button size="sm" onClick={handleSaveSettings}>Save</Button>
                        </div>
                    </div>
                </div>
            )}

            <main className="flex-1 overflow-hidden relative">
                {isLoading && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
                        <div className="flex flex-col items-center gap-4">
                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                            <p className="text-lg font-medium animate-pulse">AI is working on your site...</p>
                        </div>
                    </div>
                )}

                {viewMode === 'split' ? (
                    <PanelGroup direction="horizontal">
                        <Panel defaultSize={50} minSize={20}>
                            <div className="flex h-full">
                                <FileExplorer files={files} activeFile={activeFile} onSelectFile={setActiveFile} />
                                <CodeEditor
                                    code={files[activeFile]}
                                    onChange={handleCodeChange}
                                    language={activeFile.endsWith('.css') ? 'css' : activeFile.endsWith('.js') ? 'javascript' : 'html'}
                                    selectedElements={selectedElements}
                                />
                            </div>
                        </Panel>
                        <PanelResizeHandle className="w-2 bg-border hover:bg-primary/20 transition-colors cursor-col-resize" />
                        <Panel defaultSize={50} minSize={20}>
                            <div className="h-full w-full bg-muted/30 p-4">
                                <div className="w-full h-full bg-white shadow-sm rounded-lg overflow-hidden border">
                                    <Canvas ref={canvasRef} html={project.html} onUpdate={handleCanvasUpdate} onSelect={handleSelect} onInspectSelect={handleInspectSelect} isInspecting={isInspecting} isTextEditing={isTextEditing} />
                                </div>
                            </div>
                            <Toolbar onAction={handleAction} />
                        </Panel>
                    </PanelGroup>
                ) : viewMode === 'code' ? (
                    <div className="flex h-full">
                        <FileExplorer files={files} activeFile={activeFile} onSelectFile={setActiveFile} />
                        <CodeEditor
                            code={files[activeFile]}
                            onChange={handleCodeChange}
                            language={activeFile.endsWith('.css') ? 'css' : activeFile.endsWith('.js') ? 'javascript' : 'html'}
                            selectedElements={selectedElements}
                        />
                    </div>
                ) : (
                    <div className="h-full w-full bg-muted/30 p-4 relative">
                        <div className="w-full h-full max-w-7xl mx-auto bg-white shadow-xl rounded-lg overflow-hidden border">
                            <Canvas ref={canvasRef} html={project.html} onUpdate={handleCanvasUpdate} onSelect={handleSelect} onInspectSelect={handleInspectSelect} isInspecting={isInspecting} isTextEditing={isTextEditing} />
                        </div>
                        <Toolbar onAction={handleAction} />
                    </div>
                )}
            </main>
        </div>
    );
}
