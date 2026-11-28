import { motion } from "framer-motion";
import { useState, useEffect } from "react";

const PHASES = [
  { label: "Breathe In", duration: 4, scale: 1.4 },
  { label: "Hold", duration: 4, scale: 1.4 },
  { label: "Breathe Out", duration: 6, scale: 1 },
  { label: "Hold", duration: 2, scale: 1 },
];

const BreathingExercise = () => {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [countdown, setCountdown] = useState(PHASES[0].duration);

  const phase = PHASES[phaseIndex];

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setPhaseIndex((i) => (i + 1) % PHASES.length);
          return PHASES[(phaseIndex + 1) % PHASES.length].duration;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phaseIndex]);

  return (
    <motion.div
      className="flex flex-col items-center gap-4"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      <p className="text-sm text-muted-foreground">Take a moment to breathe</p>

      <div className="relative w-40 h-40 flex items-center justify-center">
        {/* Outer ring */}
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-primary/20"
          animate={{ scale: phase.scale }}
          transition={{ duration: phase.duration, ease: "easeInOut" }}
        />
        {/* Inner circle */}
        <motion.div
          className="w-24 h-24 rounded-full focus-gradient opacity-40"
          animate={{ scale: phase.scale }}
          transition={{ duration: phase.duration, ease: "easeInOut" }}
        />
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            key={phase.label}
            className="text-sm font-medium text-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {phase.label}
          </motion.span>
          <span className="text-2xl font-serif text-foreground mt-1">{countdown}</span>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">4-4-6-2 breathing pattern</p>
    </motion.div>
  );
};

export default BreathingExercise;
