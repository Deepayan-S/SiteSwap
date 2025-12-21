'use client';

import { Button } from '@/components/ui/button';
import { Image as ImageIcon, Wand2, Palette, FilePlus, Briefcase } from 'lucide-react';
import { useState } from 'react';

interface ToolbarProps {
    onAction: (action: string, value?: any) => void;
}

export function Toolbar({ onAction }: ToolbarProps) {
    const [isOverhaulOpen, setIsOverhaulOpen] = useState(false);
    const [overhaulPrompt, setOverhaulPrompt] = useState('');
    const [isModifyOpen, setIsModifyOpen] = useState(false);
    const [modifyPrompt, setModifyPrompt] = useState('');
    const [isCreatePageOpen, setIsCreatePageOpen] = useState(false);
    const [createPagePrompt, setCreatePagePrompt] = useState('');
    const [isThematicOpen, setIsThematicOpen] = useState(false);
    const [thematicDomain, setThematicDomain] = useState('');
    const [thematicReplacements, setThematicReplacements] = useState('');

    const handleOverhaul = () => {
        if (!overhaulPrompt.trim()) return;
        onAction('overhaul', overhaulPrompt);
        setIsOverhaulOpen(false);
        setOverhaulPrompt('');
    };

    const handleModify = () => {
        if (!modifyPrompt.trim()) return;
        onAction('ai-modify', modifyPrompt);
        setIsModifyOpen(false);
        setModifyPrompt('');
    };

    const handleCreatePage = () => {
        if (!createPagePrompt.trim()) return;
        onAction('create-page', createPagePrompt);
        setIsCreatePageOpen(false);
        setCreatePagePrompt('');
    };

    const handleThematic = () => {
        if (!thematicDomain.trim()) return;
        onAction('thematic-swap', { domain: thematicDomain, replacements: thematicReplacements });
        setIsThematicOpen(false);
        setThematicDomain('');
        setThematicReplacements('');
    };

    return (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-card text-card-foreground shadow-lg rounded-full px-6 py-3 flex items-center gap-2 border border-border z-50">
            <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => {
                    const url = prompt('Enter image URL:');
                    if (url) onAction('updateImage', url);
                }}>
                    <ImageIcon className="w-4 h-4" />
                </Button>
                <div className="relative">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                        onClick={() => setIsModifyOpen(!isModifyOpen)}
                        title="AI Modify Element"
                    >
                        <Wand2 className="w-4 h-4" />
                    </Button>

                    {isModifyOpen && (
                        <div className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 w-72 bg-card text-card-foreground rounded-lg shadow-xl border p-4">
                            <h3 className="font-semibold mb-2 text-sm">AI Element Modifier</h3>
                            <textarea
                                className="w-full text-sm border rounded-md p-2 mb-3 min-h-[80px] bg-background text-foreground"
                                placeholder="How should this element be changed? (e.g., 'Change color to red', 'Make text bigger')..."
                                value={modifyPrompt}
                                onChange={(e) => setModifyPrompt(e.target.value)}
                            />
                            <Button size="sm" className="w-full" onClick={handleModify}>
                                Apply Changes
                            </Button>
                        </div>
                    )}
                </div>

                <div className="relative">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-pink-600 hover:text-pink-700 hover:bg-pink-50"
                        onClick={() => setIsOverhaulOpen(!isOverhaulOpen)}
                    >
                        <Palette className="w-4 h-4" />
                    </Button>

                    {isOverhaulOpen && (
                        <div className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 w-72 bg-card text-card-foreground rounded-lg shadow-xl border p-4">
                            <h3 className="font-semibold mb-2 text-sm">AI Style Overhaul</h3>
                            <textarea
                                className="w-full text-sm border rounded-md p-2 mb-3 min-h-[80px] bg-background text-foreground"
                                placeholder="Describe the new style (e.g., 'Dark mode cyberpunk', 'Minimalist pastel')..."
                                value={overhaulPrompt}
                                onChange={(e) => setOverhaulPrompt(e.target.value)}
                            />
                            <Button size="sm" className="w-full" onClick={handleOverhaul}>
                                Reimagine Site
                            </Button>
                        </div>
                    )}
                </div>

                <div className="relative">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-green-600 hover:text-green-700 hover:bg-green-50"
                        onClick={() => setIsCreatePageOpen(!isCreatePageOpen)}
                        title="Create New Page"
                    >
                        <FilePlus className="w-4 h-4" />
                    </Button>

                    {isCreatePageOpen && (
                        <div className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 w-72 bg-card text-card-foreground rounded-lg shadow-xl border p-4">
                            <h3 className="font-semibold mb-2 text-sm">Create New Page</h3>
                            <textarea
                                className="w-full text-sm border rounded-md p-2 mb-3 min-h-[80px] bg-background text-foreground"
                                placeholder="Describe the new page (e.g., 'A Contact Us page with a form and Google Map', 'About Us page with team photos')..."
                                value={createPagePrompt}
                                onChange={(e) => setCreatePagePrompt(e.target.value)}
                            />
                            <Button size="sm" className="w-full" onClick={handleCreatePage}>
                                Generate Page
                            </Button>
                        </div>
                    )}
                </div>
                <div className="relative">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        onClick={() => setIsThematicOpen(!isThematicOpen)}
                        title="Thematic Content Swap"
                    >
                        <Briefcase className="w-4 h-4" />
                    </Button>

                    {isThematicOpen && (
                        <div className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 w-80 bg-card text-card-foreground rounded-lg shadow-xl border p-4">
                            <h3 className="font-semibold mb-2 text-sm">Thematic Content Swap</h3>
                            <input
                                className="w-full text-sm border rounded-md p-2 mb-2 bg-background text-foreground"
                                placeholder="Target Domain (e.g. Pet Grooming)..."
                                value={thematicDomain}
                                onChange={(e) => setThematicDomain(e.target.value)}
                            />
                            <textarea
                                className="w-full text-sm border rounded-md p-2 mb-3 min-h-[60px] bg-background text-foreground"
                                placeholder="Optional Replacements (e.g. 'Sign Up -> Book Now')..."
                                value={thematicReplacements}
                                onChange={(e) => setThematicReplacements(e.target.value)}
                            />
                            <Button size="sm" className="w-full" onClick={handleThematic}>
                                Adapt Content
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
