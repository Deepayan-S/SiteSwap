'use client';

import { Button } from '@/components/ui/button';
import { FileCode, FileJson, FileType } from 'lucide-react';

interface FileExplorerProps {
    files: Record<string, string>;
    activeFile: string;
    onSelectFile: (fileName: string) => void;
}

export function FileExplorer({ files, activeFile, onSelectFile }: FileExplorerProps) {
    const getIcon = (fileName: string) => {
        if (fileName.endsWith('.html')) return <FileCode className="w-4 h-4 text-orange-500" />;
        if (fileName.endsWith('.css')) return <FileType className="w-4 h-4 text-blue-500" />;
        if (fileName.endsWith('.js')) return <FileJson className="w-4 h-4 text-yellow-500" />;
        return <FileCode className="w-4 h-4" />;
    };

    return (
        <div className="flex flex-col h-full border-r bg-muted/20 w-48 shrink-0">
            <div className="p-3 border-b text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Explorer
            </div>
            <div className="flex-1 p-2 space-y-1">
                {Object.keys(files).map((fileName) => (
                    <Button
                        key={fileName}
                        variant={activeFile === fileName ? 'secondary' : 'ghost'}
                        className="w-full justify-start gap-2 h-8 text-sm font-normal"
                        onClick={() => onSelectFile(fileName)}
                    >
                        {getIcon(fileName)}
                        {fileName}
                    </Button>
                ))}
            </div>
        </div>
    );
}
