import { useEffect, useState } from 'react';

const STEPS = ['Searching your document…', 'Finding the relevant parts…', 'Writing the answer…'];

/**
 * Status shown while waiting for an answer. The steps advance on a timer;
 * they are not live progress reported by the server.
 */
export function Thinking() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    // Move forward every 1.5 seconds and stay on the last step.
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 1500);
    return () => clearInterval(timer);
  }, []);

  return (
    <p role="status" className="animate-pulse text-gray-600">
      {STEPS[step]}
    </p>
  );
}
