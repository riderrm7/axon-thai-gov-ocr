import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Eye, Code, Copy, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface MarkdownPreviewProps {
  markdown: string;
  accuracy: number;
  rounds: number;
  filename?: string;
}

export default function MarkdownPreview({ 
  markdown, 
  accuracy, 
  rounds, 
  filename = 'document.md' 
}: MarkdownPreviewProps) {
  const [activeTab, setActiveTab] = useState('preview');
  const { toast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      toast({ 
        title: 'Copied to clipboard',
        description: 'Markdown content has been copied to your clipboard'
      });
      console.log('Markdown copied to clipboard');
    } catch (error) {
      toast({ 
        title: 'Copy failed',
        description: 'Failed to copy markdown to clipboard',
        variant: 'destructive'
      });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({ 
      title: 'Download started',
      description: `${filename} is being downloaded`
    });
    console.log('Markdown download initiated');
  };

  // Simple markdown to HTML converter for preview
  const renderMarkdown = (text: string) => {
    return text
      .replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold mb-4">$1</h1>')
      .replace(/^## (.*$)/gim, '<h2 class="text-xl font-semibold mb-3">$1</h2>')
      .replace(/^### (.*$)/gim, '<h3 class="text-lg font-medium mb-2">$1</h3>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')
      .replace(/^- (.*$)/gim, '<li class="ml-4">• $1</li>')
      .replace(/\n\n/g, '</p><p class="mb-4">')
      .replace(/^(?!<[h|l])/gm, '<p class="mb-4">')
      .replace(/$(?![>])/gm, '</p>');
  };

  return (
    <Card className="h-full flex flex-col" data-testid="card-markdown-preview">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Document Output</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" data-testid="badge-rounds">
              {rounds} rounds
            </Badge>
            <Badge 
              variant={accuracy >= 90 ? "default" : accuracy >= 75 ? "secondary" : "destructive"}
              data-testid="badge-final-accuracy"
            >
              {accuracy.toFixed(1)}% accuracy
            </Badge>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleCopy}
            className="flex items-center gap-1"
            data-testid="button-copy"
          >
            <Copy className="w-4 h-4" />
            Copy
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleDownload}
            className="flex items-center gap-1"
            data-testid="button-download"
          >
            <Download className="w-4 h-4" />
            Download
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 pt-0">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger 
              value="preview" 
              className="flex items-center gap-1"
              data-testid="tab-preview"
            >
              <Eye className="w-4 h-4" />
              Preview
            </TabsTrigger>
            <TabsTrigger 
              value="source" 
              className="flex items-center gap-1"
              data-testid="tab-source"
            >
              <Code className="w-4 h-4" />
              Source
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="preview" className="flex-1 mt-4">
            <div 
              className="h-full overflow-y-auto p-4 border rounded-lg bg-background prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown) }}
              data-testid="preview-content"
            />
          </TabsContent>
          
          <TabsContent value="source" className="flex-1 mt-4">
            <div className="h-full">
              <pre className="h-full overflow-y-auto p-4 text-sm bg-muted rounded-lg font-mono whitespace-pre-wrap" data-testid="source-content">
                {markdown}
              </pre>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}