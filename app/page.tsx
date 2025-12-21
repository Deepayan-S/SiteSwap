'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

import JSZip from 'jszip';
import { saveProject } from '@/lib/storage';

export default function LandingPage() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleClone = async () => {
    if (!url) return;
    setLoading(true);

    let targetUrl = url;
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = 'https://' + targetUrl;
    }

    try {
      const res = await fetch('/api/clone', {
        method: 'POST',
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = await res.json();
      if (data.html) {
        // Store in IndexedDB
        await saveProject(data);
        router.push('/editor');
      } else {
        alert('Failed to clone: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      console.error(error);
      alert('Failed to clone website');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      let html = '';
      if (file.name.endsWith('.html') || file.name.endsWith('.htm')) {
        html = await file.text();
      } else if (file.name.endsWith('.zip')) {
        const zip = await JSZip.loadAsync(file);
        const indexFile = Object.values(zip.files).find(f => f.name.endsWith('index.html') || f.name.endsWith('index.htm'));
        if (indexFile) {
          html = await indexFile.async('string');
          // Note: Full asset resolution for Zips requires creating Blob URLs for all files
          // and replacing paths in HTML. This is a simplified version.
        } else {
          alert('No index.html found in zip');
          setLoading(false);
          return;
        }
      }

      if (html) {
        await saveProject({ html, title: file.name, assets: [] });
        router.push('/editor');
      }
    } catch (error) {
      console.error(error);
      alert('Failed to parse file');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold tracking-tight lg:text-5xl mb-4">PixelTwin Studio</h1>
        <p className="text-muted-foreground">Clone any website and make it yours.</p>
      </div>

      <div className="flex w-full max-w-md items-center space-x-2 mb-4">
        <Input
          type="url"
          placeholder="https://example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="flex-1"
        />
        <Button onClick={handleClone} disabled={loading}>
          {loading ? 'Cloning...' : 'Clone Site'}
        </Button>
      </div>

      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span>Or upload a file:</span>
        <Input
          type="file"
          accept=".html,.htm,.zip"
          onChange={handleFileUpload}
          disabled={loading}
          className="w-auto max-w-[200px]"
        />
      </div>
    </div>
  );
}
