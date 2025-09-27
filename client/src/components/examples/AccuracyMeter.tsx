import { useState, useEffect } from 'react';
import AccuracyMeter from '../AccuracyMeter';
import { Button } from '@/components/ui/button';

export default function AccuracyMeterExample() {
  const [accuracy, setAccuracy] = useState(87);

  // Simulate accuracy changes for demo
  useEffect(() => {
    const interval = setInterval(() => {
      setAccuracy(prev => {
        const change = (Math.random() - 0.5) * 10;
        return Math.max(0, Math.min(100, prev + change));
      });
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="text-center">
        <h3 className="font-medium mb-4">Document Processing Accuracy</h3>
        <AccuracyMeter accuracy={accuracy} threshold={90} size="lg" />
      </div>
      
      <div className="flex gap-4 justify-center">
        <Button 
          variant="outline" 
          onClick={() => setAccuracy(95)}
          data-testid="button-set-high"
        >
          Set High (95%)
        </Button>
        <Button 
          variant="outline" 
          onClick={() => setAccuracy(82)}
          data-testid="button-set-medium"
        >
          Set Medium (82%)
        </Button>
        <Button 
          variant="outline" 
          onClick={() => setAccuracy(65)}
          data-testid="button-set-low"
        >
          Set Low (65%)
        </Button>
      </div>
    </div>
  );
}