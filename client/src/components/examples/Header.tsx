import { useState } from 'react';
import Header from '../Header';
import { Button } from '@/components/ui/button';

export default function HeaderExample() {
  const [status, setStatus] = useState<'idle' | 'processing' | 'completed' | 'error'>('idle');
  const [accuracy, setAccuracy] = useState<number | undefined>(undefined);

  const simulateStates = () => {
    console.log('Simulating header states');
    setStatus('processing');
    setAccuracy(undefined);
    
    setTimeout(() => {
      setStatus('completed');
      setAccuracy(91.5);
    }, 3000);
  };

  const resetState = () => {
    console.log('Resetting header state');
    setStatus('idle');
    setAccuracy(undefined);
  };

  return (
    <div className="space-y-4">
      <Header status={status} accuracy={accuracy} />
      
      <div className="p-6 flex gap-4 justify-center">
        <Button onClick={simulateStates} data-testid="button-simulate-states">
          Simulate Processing
        </Button>
        <Button variant="outline" onClick={resetState} data-testid="button-reset-state">
          Reset
        </Button>
        <Button 
          variant="outline" 
          onClick={() => setStatus('error')}
          data-testid="button-set-error"
        >
          Set Error
        </Button>
      </div>
    </div>
  );
}