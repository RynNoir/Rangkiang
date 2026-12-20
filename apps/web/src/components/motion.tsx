"use client";

import { MotionConfig, motion, type HTMLMotionProps } from "motion/react";

/** reducedMotion="user": animasi transform dimatikan bila pengguna memilih reduced motion (PRD §10.2). */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

const list = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" as const } } };

/** Daftar yang muncul bergantian (stagger 80 ms). */
export function Stagger({ children, className, ...rest }: HTMLMotionProps<"ul">) {
  return (
    <motion.ul variants={list} initial="hidden" animate="show" className={className} {...rest}>
      {children}
    </motion.ul>
  );
}

export function StaggerItem({ children, className, ...rest }: HTMLMotionProps<"li">) {
  return (
    <motion.li variants={item} className={className} {...rest}>
      {children}
    </motion.li>
  );
}

export function FadeIn({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay }}>
      {children}
    </motion.div>
  );
}
