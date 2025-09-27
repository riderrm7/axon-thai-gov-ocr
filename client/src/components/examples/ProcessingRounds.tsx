import { useState, useEffect } from 'react';
import ProcessingRounds from '../ProcessingRounds';
import { Button } from '@/components/ui/button';

const mockRounds = [
  {
    round: 1,
    status: 'completed' as const,
    accuracy: 78.5,
    improvements: ['Upscale 1.5x', 'Threshold adjustment'],
    duration: '45s'
  },
  {
    round: 2,
    status: 'completed' as const,
    accuracy: 84.2,
    improvements: ['Thai digit whitelist', 'Dual-OCR rescue'],
    duration: '52s'
  },
  {
    round: 3,
    status: 'running' as const,
    accuracy: 87.1,
    improvements: ['Dictionary enhancement', 'Deskew correction'],
    duration: undefined
  },
  {
    round: 4,
    status: 'pending' as const,
    accuracy: 0,
    improvements: [],
    duration: undefined
  },
  {
    round: 5,
    status: 'pending' as const,
    accuracy: 0,
    improvements: [],
    duration: undefined
  }
];

export default function ProcessingRoundsExample() {
  const [rounds, setRounds] = useState(mockRounds);
  const [currentRound, setCurrentRound] = useState(3);

  const simulateProgress = () => {
    console.log('Simulating round progression');
    setRounds(prev => prev.map((round, i) => {
      if (i === 2) { // Round 3
        return { ...round, status: 'completed' as const, accuracy: 91.2, duration: '38s' };
      }
      if (i === 3) { // Round 4
        return { ...round, status: 'running' as const, accuracy: 91.2, duration: undefined };
      }
      return round;
    }));
    setCurrentRound(4);
    
    // Complete round 4 after delay
    setTimeout(() => {
      setRounds(prev => prev.map((round, i) => {
        if (i === 3) {
          return { 
            ...round, 
            status: 'completed' as const, 
            accuracy: 93.8, 
            improvements: ['HTML table fallback', 'Final optimization'],
            duration: '29s' 
          };
        }
        return round;
      }));
      setCurrentRound(5);
    }, 3000);
  };

  const resetRounds = () => {
    console.log('Resetting rounds');
    setRounds(mockRounds);
    setCurrentRound(3);
  };

  return (
    <div className="p-6 space-y-6">
      <ProcessingRounds 
        rounds={rounds}
        currentRound={currentRound}
        targetAccuracy={90}
      />
      
      <div className="flex gap-4 justify-center">
        <Button onClick={simulateProgress} data-testid="button-simulate-progress">
          Simulate Progress
        </Button>
        <Button variant="outline" onClick={resetRounds} data-testid="button-reset-rounds">
          Reset
        </Button>
      </div>
    </div>
  );
}