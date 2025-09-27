import { Badge } from '@/components/ui/badge';
import ThemeToggle from './ThemeToggle';
import { FileText, Bot } from 'lucide-react';

interface HeaderProps {
  status?: 'idle' | 'processing' | 'completed' | 'error';
  accuracy?: number;
}

export default function Header({ status = 'idle', accuracy }: HeaderProps) {
  const getStatusBadge = () => {
    const statusConfig = {
      idle: { variant: 'secondary' as const, text: 'Ready' },
      processing: { variant: 'default' as const, text: 'Processing' },
      completed: { variant: 'default' as const, text: 'Completed' },
      error: { variant: 'destructive' as const, text: 'Error' }
    };
    return statusConfig[status];
  };

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container flex h-16 items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg text-primary">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-semibold" data-testid="text-app-title">
              Thai GovDocs OCR
            </h1>
            <p className="text-xs text-muted-foreground">
              AI-Powered Document Processing
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Status Indicator */}
          <div className="flex items-center gap-2">
            <Badge 
              variant={getStatusBadge().variant}
              className="flex items-center gap-1"
              data-testid="badge-system-status"
            >
              <div className={`w-2 h-2 rounded-full ${
                status === 'processing' ? 'bg-current animate-pulse' : 'bg-current'
              }`} />
              {getStatusBadge().text}
            </Badge>
            
            {accuracy !== undefined && status === 'completed' && (
              <Badge variant="outline" data-testid="badge-header-accuracy">
                {accuracy.toFixed(1)}% accuracy
              </Badge>
            )}
          </div>
          
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}