import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { RefreshCw, CheckCircle, Clock, AlertTriangle, Eye, TrendingUp, Settings } from 'lucide-react';
import { useState } from 'react';

interface ProcessingRound {
  round: number;
  status: 'completed' | 'running' | 'pending' | 'failed';
  accuracy: number;
  improvements: string[];
  duration?: string;
  improvementDetails?: {
    preprocessing?: string[];
    ocr_settings?: string[];
    suggestions?: string[];
    accuracy_gain?: number;
    processing_time?: string;
  };
}

interface ProcessingRoundsProps {
  rounds: ProcessingRound[];
  currentRound: number;
  targetAccuracy: number;
}

// Component for displaying improvement details in dialog
function ImprovementDetailsDialog({ round }: { round: ProcessingRound }) {
  const hasDetails = round.improvementDetails || round.improvements.length > 0;
  
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button 
          className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
          data-testid={`button-improvements-${round.round}`}
          disabled={!hasDetails}
        >
          <Eye className="w-3 h-3" />
          View Details
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Round {round.round} - Improvement Details
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Summary */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Accuracy Achieved</p>
              <p className="text-lg font-bold text-primary">{round.accuracy.toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Processing Time</p>
              <p className="text-lg font-bold">{round.duration || round.improvementDetails?.processing_time || 'N/A'}</p>
            </div>
          </div>

          {/* Applied Improvements */}
          {round.improvements.length > 0 && (
            <div>
              <h4 className="flex items-center gap-2 font-medium mb-3">
                <Settings className="w-4 h-4" />
                Applied Improvements
              </h4>
              <div className="flex flex-wrap gap-2">
                {round.improvements.map((improvement, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    {improvement}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Detailed Improvements */}
          {round.improvementDetails && (
            <div className="space-y-4">
              {round.improvementDetails.preprocessing && round.improvementDetails.preprocessing.length > 0 && (
                <div>
                  <h4 className="font-medium text-sm text-muted-foreground mb-2">Preprocessing Adjustments</h4>
                  <ul className="space-y-1">
                    {round.improvementDetails.preprocessing.map((item, i) => (
                      <li key={i} className="text-sm flex items-start gap-2">
                        <span className="w-1 h-1 bg-primary rounded-full mt-2 flex-shrink-0"></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {round.improvementDetails.ocr_settings && round.improvementDetails.ocr_settings.length > 0 && (
                <div>
                  <h4 className="font-medium text-sm text-muted-foreground mb-2">OCR Configuration</h4>
                  <ul className="space-y-1">
                    {round.improvementDetails.ocr_settings.map((item, i) => (
                      <li key={i} className="text-sm flex items-start gap-2">
                        <span className="w-1 h-1 bg-chart-2 rounded-full mt-2 flex-shrink-0"></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {round.improvementDetails.suggestions && round.improvementDetails.suggestions.length > 0 && (
                <div>
                  <h4 className="font-medium text-sm text-muted-foreground mb-2">AI Suggestions Applied</h4>
                  <ul className="space-y-1">
                    {round.improvementDetails.suggestions.map((item, i) => (
                      <li key={i} className="text-sm flex items-start gap-2">
                        <span className="w-1 h-1 bg-chart-3 rounded-full mt-2 flex-shrink-0"></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {round.improvementDetails.accuracy_gain && (
                <div className="p-3 bg-chart-1/10 border border-chart-1/20 rounded-lg">
                  <p className="text-sm font-medium text-chart-1">
                    Accuracy Gain: +{round.improvementDetails.accuracy_gain.toFixed(1)}%
                  </p>
                </div>
              )}
            </div>
          )}

          {!hasDetails && (
            <div className="text-center py-8 text-muted-foreground">
              <p>No improvement details available for this round.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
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
            {(round.improvements.length > 0 || round.improvementDetails) && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">Improvements Applied:</p>
                  <ImprovementDetailsDialog round={round} />
                </div>
                {round.improvements.length > 0 && (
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
                )}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}