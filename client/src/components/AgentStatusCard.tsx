import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Bot, Eye, Loader2, CheckCircle, AlertTriangle } from 'lucide-react';

type AgentType = 'extractor' | 'verifier';
type AgentStatus = 'idle' | 'running' | 'completed' | 'error';

interface AgentStatusCardProps {
  type: AgentType;
  status: AgentStatus;
  progress?: number;
  message?: string;
  confidence?: number;
  lastRun?: string;
}

export default function AgentStatusCard({ 
  type, 
  status, 
  progress = 0, 
  message = '',
  confidence,
  lastRun 
}: AgentStatusCardProps) {
  const getAgentIcon = () => {
    if (type === 'extractor') return <Bot className="w-5 h-5" />;
    return <Eye className="w-5 h-5" />;
  };

  const getAgentTitle = () => {
    return type === 'extractor' ? 'Extractor Agent' : 'Verifier Agent';
  };

  const getAgentDescription = () => {
    if (type === 'extractor') {
      return 'OCR processing with Thai language support';
    }
    return 'Accuracy measurement and validation';
  };

  const getStatusBadge = () => {
    const statusConfig = {
      idle: { variant: 'secondary' as const, icon: null, text: 'Idle' },
      running: { variant: 'default' as const, icon: <Loader2 className="w-3 h-3 animate-spin" />, text: 'Running' },
      completed: { variant: 'default' as const, icon: <CheckCircle className="w-3 h-3" />, text: 'Completed' },
      error: { variant: 'destructive' as const, icon: <AlertTriangle className="w-3 h-3" />, text: 'Error' }
    };

    const config = statusConfig[status];
    return (
      <Badge variant={config.variant} className="flex items-center gap-1" data-testid={`badge-${type}-status`}>
        {config.icon}
        {config.text}
      </Badge>
    );
  };

  return (
    <Card className="hover-elevate" data-testid={`card-agent-${type}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              {getAgentIcon()}
            </div>
            <div>
              <CardTitle className="text-base" data-testid={`text-${type}-title`}>
                {getAgentTitle()}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {getAgentDescription()}
              </p>
            </div>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>
      
      <CardContent className="pt-0 space-y-3">
        {/* Progress Bar */}
        {status === 'running' && (
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-mono" data-testid={`text-${type}-progress`}>{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" data-testid={`progress-${type}`} />
          </div>
        )}

        {/* Status Message */}
        {message && (
          <div className="text-sm text-muted-foreground" data-testid={`text-${type}-message`}>
            {message}
          </div>
        )}

        {/* Confidence Score */}
        {confidence !== undefined && status === 'completed' && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Confidence</span>
            <span className="font-mono font-medium" data-testid={`text-${type}-confidence`}>
              {(confidence * 100).toFixed(1)}%
            </span>
          </div>
        )}

        {/* Last Run */}
        {lastRun && status !== 'running' && (
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Last run</span>
            <span data-testid={`text-${type}-lastrun`}>{lastRun}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}