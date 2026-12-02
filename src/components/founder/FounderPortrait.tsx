"use client";

import { useEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { animate, motion, useMotionValue, useScroll, useTransform } from "framer-motion";
import { Brackets } from "@/components/ui/GridLines";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

/** Inclinação da "barra" YAW (em % da largura do retrato) e largura da faixa verde. */
const SLANT = 24;
const BAND = 7;
const TRAIL = 14;

/**
 * Retrato do fundador: a preto e branco por omissão. Ao passar o rato (ou ao
 * tocar, no telemóvel) a barra verde da YAW atravessa a fotografia e deixa-a a
 * cores. Um toque/clique fixa a cor; outro devolve o preto e branco.
 */
export function FounderPortrait({
  src,
  alt,
  sizes,
  position = "50% 50%",
}: {
  src: StaticImageData;
  alt: string;
  sizes: string;
  position?: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduce = usePrefersReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const revealed = hovered || pinned;

  // Parallax subtil com o scroll
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  // Progresso da revelação (0 = P&B, 1 = cor)
  const progress = useMotionValue(0);
  useEffect(() => {
    const controls = animate(progress, revealed ? 1 : 0, {
      duration: reduce ? 0 : revealed ? 1.05 : 0.8,
      ease: [0.76, 0, 0.24, 1],
    });
    return () => controls.stop();
  }, [revealed, reduce, progress]);

  // Aresta inclinada: topo em `t`, base em `t - SLANT` (mesmo ângulo da barra do logótipo)
  const edge = (v: number) => {
    const t = -BAND + v * (100 + SLANT + BAND);
    return { t, b: t - SLANT };
  };
  const colourClip = useTransform(progress, (v) => {
    const { t, b } = edge(v);
    return `polygon(0% 0%, ${t}% 0%, ${b}% 100%, 0% 100%)`;
  });
  const bandClip = useTransform(progress, (v) => {
    const { t, b } = edge(v);
    return `polygon(${t}% 0%, ${t + BAND}% 0%, ${b + BAND}% 100%, ${b}% 100%)`;
  });
  const trailClip = useTransform(progress, (v) => {
    const { t, b } = edge(v);
    return `polygon(${t - TRAIL}% 0%, ${t}% 0%, ${b}% 100%, ${b - TRAIL}% 100%)`;
  });

  return (
    <div className="relative">
      <Brackets
        className={cn(
          "-inset-3 transition-colors duration-700",
          revealed ? "text-brand-400" : "text-white/25",
        )}
      />
      <button
        ref={ref}
        type="button"
        aria-pressed={pinned}
        aria-label={`${alt}. Ver a cores`}
        onClick={() => setPinned((v) => !v)}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
        className="relative block aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-[1.5rem] bg-ink-raised outline-offset-4 [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-brand-400 sm:rounded-[2rem]"
      >
        <motion.div className="absolute inset-x-0 -inset-y-[8%]" style={reduce ? undefined : { y }}>
          {/* Base a preto e branco */}
          <Image
            src={src}
            alt=""
            fill
            placeholder="blur"
            sizes={sizes}
            className="object-cover brightness-[0.92] contrast-[1.06] grayscale"
            style={{ objectPosition: position }}
          />

          {/* Camada a cores, revelada pela barra */}
          <motion.div aria-hidden className="absolute inset-0" style={{ clipPath: colourClip }}>
            <Image
              src={src}
              alt=""
              fill
              sizes={sizes}
              className="object-cover"
              style={{ objectPosition: position }}
            />
          </motion.div>

          {/* A barra verde YAW e o seu rasto */}
          {!reduce && (
            <>
              <motion.div
                aria-hidden
                className="absolute inset-0 bg-brand-500/20 mix-blend-screen"
                style={{ clipPath: trailClip }}
              />
              <motion.div
                aria-hidden
                className="absolute inset-0 bg-brand-500"
                style={{ clipPath: bandClip }}
              />
            </>
          )}
        </motion.div>

        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_60%,rgb(11_11_11/0.55))]"
        />
      </button>
    </div>
  );
}
