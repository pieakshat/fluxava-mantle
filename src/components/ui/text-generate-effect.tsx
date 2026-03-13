"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";

export const TextGenerateEffect = ({
  words,
  className = "",
}: {
  words: string;
  className?: string;
}) => {
  const [revealed, setRevealed] = useState(Array(words.length).fill(false));

  // Animate in each letter from bottom to top on mount only
  useEffect(() => {
    Array.from({ length: words.length }).forEach((_, i) => {
      setTimeout(() => {
        setRevealed((prev) => {
          const next = [...prev];
          next[i] = true;
          return next;
        });
      }, i * 50);
    });
    // Only run on initial mount
    // eslint-disable-next-line
  }, [words]);

  return (
    <span
      className={className}
      style={{ display: "inline-block" }}
    >
      {Array.from(words).map((char, idx) => (
        <motion.span
          key={idx}
          initial={{ opacity: 0, y: 20 }}
          animate={
            revealed[idx]
              ? { opacity: 1, y: 0, transition: { duration: 0.25 } }
              : { opacity: 0, y: 20, transition: { duration: 0.15 } }
          }
          style={{ display: "inline-block" }}
        >
          {char === " " ? "\u00A0" : char}
        </motion.span>
      ))}
    </span>
  );
};