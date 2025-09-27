import { useState, useEffect } from 'react';
import AgentStatusCard from '../AgentStatusCard';
import { Button } from '@/components/ui/button';

export default function AgentStatusCardExample() {
  const [extractorStatus, setExtractorStatus] = useState<'idle' | 'running' | 'completed' | 'error'>('idle');
  const [verifierStatus, setVerifierStatus] = useState<'idle' | 'running' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState(0);

  const simulateProcessing = () => {
    console.log('Simulating agent processing');
    setExtractorStatus('running');
    setVerifierStatus('idle');
    setProgress(0);

    // Simulate extractor progress
    const extractorInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(extractorInterval);
          setExtractorStatus('completed');
          
          // Start verifier after extractor completes
          setTimeout(() => {
            setVerifierStatus('running');
            setProgress(0);
            
            const verifierInterval = setInterval(() => {
              setProgress(prev => {
                if (prev >= 100) {
                  clearInterval(verifierInterval);
                  setVerifierStatus('completed');
                  return 100;
                }
                return prev + 8;
              });
            }, 200);
          }, 500);
          
          return 100;
        }
        return prev + 5;
      });
    }, 150);
  };

  const resetAgents = () => {
    console.log('Resetting agents');
    setExtractorStatus('idle');
    setVerifierStatus('idle');
    setProgress(0);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <AgentStatusCard
          type="extractor"
          status={extractorStatus}
          progress={extractorStatus === 'running' ? progress : 100}
          message={extractorStatus === 'running' ? 'Processing Thai text and numerals...' : 
                  extractorStatus === 'completed' ? 'Successfully extracted content' : ''}
          confidence={extractorStatus === 'completed' ? 0.92 : undefined}
          lastRun={extractorStatus === 'completed' ? '2 minutes ago' : undefined}
        />
        
        <AgentStatusCard
          type="verifier"
          status={verifierStatus}
          progress={verifierStatus === 'running' ? progress : 100}
          message={verifierStatus === 'running' ? 'Calculating accuracy scores...' : 
                  verifierStatus === 'completed' ? 'Accuracy validation complete' : 'Waiting for extraction'}
          confidence={verifierStatus === 'completed' ? 0.89 : undefined}
          lastRun={verifierStatus === 'completed' ? '1 minute ago' : undefined}
        />
      </div>
      
      <div className="flex gap-4 justify-center">
        <Button onClick={simulateProcessing} data-testid="button-simulate">
          Simulate Processing
        </Button>
        <Button variant="outline" onClick={resetAgents} data-testid="button-reset">
          Reset
        </Button>
      </div>
    </div>
  );
}