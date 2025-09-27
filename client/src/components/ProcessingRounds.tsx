import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { RefreshCw, CheckCircle, Clock, AlertTriangle } from 'lucide-react';

interface ProcessingRound {
  round: number;
  status: 'completed' | 'running' | 'pending' | 'failed';
  accuracy: number;
  improvements: string[];
  duration?: string;
}

interface ProcessingRoundsProps {
  rounds: ProcessingRound[];
  currentRound: number;
  targetAccuracy: number;
}

export default function ProcessingRounds({ rounds, currentRound, targetAccuracy }: ProcessingRoundsProps) {
  const getStatusIcon = (status: ProcessingRound['status']) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4 text-chart-1" />;
      case 'running': return <RefreshCw className="w-4 h-4 text-primary animate-spin" />;
      case 'failed': return <AlertTriangle className="w-4 h-4 text-chart-3" />;
      default: return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: ProcessingRound['status']) => {
    const config = {
      completed: { variant: 'default' as const, text: 'Completed' },
      running: { variant: 'default' as const, text: 'Processing' },
      failed: { variant: 'destructive' as const, text: 'Failed' },
      pending: { variant: 'secondary' as const, text: 'Pending' }
    };
    return config[status];
  };

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= targetAccuracy) return 'text-chart-1';
    if (accuracy >= 75) return 'text-chart-2';
    return 'text-chart-3';
  };

  return (
    <Card data-testid="card-processing-rounds">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Auto-Tuning Rounds</CardTitle>
          <Badge variant="outline" data-testid="badge-current-round">
            Round {currentRound} of {rounds.length}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Iteratively improving accuracy until {targetAccuracy}% threshold is reached
        </p>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {rounds.map((round, index) => (
          <div 
            key={round.round} 
            className={`p-4 rounded-lg border transition-colors ${
              round.status === 'running' ? 'bg-primary/5 border-primary/20' : 'bg-muted/30'
            }`}
            data-testid={`round-${round.round}`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {getStatusIcon(round.status)}
                <span className="font-medium" data-testid={`text-round-${round.round}-title`}>
                  Round {round.round}
                </span>
                {round.duration && (
                  <span className="text-xs text-muted-foreground" data-testid={`text-round-${round.round}-duration`}>
                    ({round.duration})
                  </span>
                )}
              </div>
              
              <div className="flex items-center gap-3">
                <span className={`font-mono font-bold ${getAccuracyColor(round.accuracy)}`} data-testid={`text-round-${round.round}-accuracy`}>
                  {round.accuracy.toFixed(1)}%
                </span>
                <Badge 
                  variant={getStatusBadge(round.status).variant}
                  data-testid={`badge-round-${round.round}-status`}
                >
                  {getStatusBadge(round.status).text}
                </Badge>
              </div>
            </div>
            
            {/* Accuracy Progress */}
            <div className="mb-3">
              <Progress 
                value={round.accuracy} 
                className="h-2" 
                data-testid={`progress-round-${round.round}`}
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>0%</span>
                <span className="text-primary">{targetAccuracy}% target</span>
                <span>100%</span>
              </div>
            </div>
            
            {/* Improvements */}
            {round.improvements.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">Improvements Applied:</p>
                <div className="flex flex-wrap gap-1">
                  {round.improvements.map((improvement, i) => (
                    <Badge 
                      key={i} 
                      variant="outline" 
                      className="text-xs"
                      data-testid={`badge-improvement-${round.round}-${i}`}
                    >
                      {improvement}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}