"use client";
import React from "react";

interface CardSpotlightProps {
  children: React.ReactNode;
  className?: string;
}

export const CardSpotlight = ({ children, className = "" }: CardSpotlightProps) => {
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-card border border-border/60 hover:bg-card-hover transition-colors duration-200 ${className}`}
    >
      {children}
    </div>
  );
};