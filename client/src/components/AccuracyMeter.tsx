import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, XCircle } from 'lucide-react';

interface AccuracyMeterProps {
  accuracy: number;
  threshold?: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default function AccuracyMeter({ 
  accuracy, 
  threshold = 97, 
  size = 'md',
  showLabel = true 
}: AccuracyMeterProps) {
  const getStatusColor = () => {
    if (accuracy >= threshold) return 'text-chart-1';
    if (accuracy >= 75) return 'text-chart-2';
    return 'text-chart-3';
  };

  const getStatusIcon = () => {
    if (accuracy >= threshold) return <CheckCircle className="w-4 h-4" />;
    if (accuracy >= 75) return <AlertCircle className="w-4 h-4" />;
    return <XCircle className="w-4 h-4" />;
  };

  const getStatusText = () => {
    if (accuracy >= threshold) return 'Excellent';
    if (accuracy >= 75) return 'Good';
    return 'Needs Improvement';
  };

  const sizeClasses = {
    sm: 'w-16 h-16 text-lg',
    md: 'w-24 h-24 text-xl',
    lg: 'w-32 h-32 text-2xl'
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Circular Progress */}
      <div className={`relative ${sizeClasses[size]} flex items-center justify-center`}>
        <div className="absolute inset-0 rounded-full border-4 border-muted"></div>
        <div 
          className={`absolute inset-0 rounded-full border-4 border-transparent transition-all duration-500 ${getStatusColor()}`}
          style={{
            background: `conic-gradient(currentColor ${accuracy * 3.6}deg, transparent ${accuracy * 3.6}deg)`,
            borderRadius: '50%',
            mask: 'radial-gradient(circle at center, transparent 65%, black 65%)'
          }}
        ></div>
        <div className={`font-mono font-bold ${getStatusColor()}`} data-testid="text-accuracy-percentage">
          {Math.round(accuracy)}%
        </div>
      </div>

      {/* Status Badge */}
      {showLabel && (
        <Badge 
          variant={accuracy >= threshold ? "default" : accuracy >= 75 ? "secondary" : "destructive"}
          className="flex items-center gap-1"
          data-testid="badge-accuracy-status"
        >
          {getStatusIcon()}
          {getStatusText()}
        </Badge>
      )}

      {/* Progress Bar for threshold */}
      <div className="w-full max-w-xs">
        <Progress 
          value={accuracy} 
          className="h-2" 
          data-testid="progress-accuracy"
        />
        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>0%</span>
          <span className="text-primary">{threshold}% target</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  );
}