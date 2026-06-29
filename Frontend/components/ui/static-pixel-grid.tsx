"use client";
import React, { useRef, useEffect, useState, useCallback } from "react";
import { cn } from "@/lib/utils";

type StaticPixelGridProps = {
  /** URL of the static image to pixelate */
  imageSrc: string;
  gridCols?: number;
  gridRows?: number;
  maxElevation?: number;
  elevationSmoothing?: number;
  colorMode?: "image" | "monochrome";
  monochromeColor?: string;
  backgroundColor?: string;
  gapRatio?: number;
  invertColors?: boolean;
  darken?: number;
  borderColor?: string;
  borderOpacity?: number;
  /** Animate a subtle wave / pulse effect */
  animateWave?: boolean;
  className?: string;
};

type PixelData = {
  r: number;
  g: number;
  b: number;
  targetElevation: number;
  currentElevation: number;
};

export const StaticPixelGrid: React.FC<StaticPixelGridProps> = ({
  imageSrc,
  gridCols = 60,
  gridRows = 40,
  maxElevation = 40,
  elevationSmoothing = 0.06,
  colorMode = "image",
  monochromeColor = "#6366f1",
  backgroundColor = "#030303",
  gapRatio = 0.05,
  invertColors = false,
  darken = 0.5,
  borderColor = "#ffffff",
  borderOpacity = 0.06,
  animateWave = true,
  className,
}) => {
  const processingCanvasRef = useRef<HTMLCanvasElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const pixelDataRef = useRef<PixelData[][]>([]);
  const animationRef = useRef<number>(0);
  const [isReady, setIsReady] = useState(false);
  const waveRef = useRef(0);

  // Parse monochrome color
  const monoRGB = React.useMemo(() => {
    const hex = monochromeColor.replace("#", "");
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    };
  }, [monochromeColor]);

  // Parse border color
  const borderRGB = React.useMemo(() => {
    const hex = borderColor.replace("#", "");
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    };
  }, [borderColor]);

  // Initialize pixel data
  useEffect(() => {
    pixelDataRef.current = Array.from({ length: gridRows }, () =>
      Array.from({ length: gridCols }, () => ({
        r: 30,
        g: 30,
        b: 30,
        targetElevation: 0,
        currentElevation: 0,
      }))
    );
  }, [gridCols, gridRows]);

  // Load image into the processing canvas
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = processingCanvasRef.current;
      if (!canvas) return;
      canvas.width = gridCols;
      canvas.height = gridRows;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, gridCols, gridRows);
      const imageData = ctx.getImageData(0, 0, gridCols, gridRows);
      const data = imageData.data;

      for (let row = 0; row < gridRows; row++) {
        for (let col = 0; col < gridCols; col++) {
          const i = (row * gridCols + col) * 4;
          let r = data[i];
          let g = data[i + 1];
          let b = data[i + 2];

          if (invertColors) {
            r = 255 - r;
            g = 255 - g;
            b = 255 - b;
          }

          const pixel = pixelDataRef.current[row]?.[col];
          if (pixel) {
            pixel.r = r;
            pixel.g = g;
            pixel.b = b;
            // Brightness-based elevation
            const brightness = (r + g + b) / 3;
            pixel.targetElevation = (brightness / 255) * maxElevation;
          }
        }
      }
      setIsReady(true);
    };
    img.src = imageSrc;
  }, [imageSrc, gridCols, gridRows, maxElevation, invertColors]);

  // Main render loop
  const render = useCallback(() => {
    const displayCanvas = displayCanvasRef.current;
    if (!displayCanvas) {
      animationRef.current = requestAnimationFrame(render);
      return;
    }

    const dispCtx = displayCanvas.getContext("2d");
    if (!dispCtx) {
      animationRef.current = requestAnimationFrame(render);
      return;
    }

    const containerWidth = displayCanvas.offsetWidth;
    const containerHeight = displayCanvas.offsetHeight;

    if (
      displayCanvas.width !== containerWidth ||
      displayCanvas.height !== containerHeight
    ) {
      displayCanvas.width = containerWidth;
      displayCanvas.height = containerHeight;
    }

    const cellW = containerWidth / gridCols;
    const cellH = containerHeight / gridRows;
    const gap = Math.min(cellW, cellH) * gapRatio;
    const rectW = cellW - gap;
    const rectH = cellH - gap;
    const borderW = 1;

    waveRef.current += 0.02;

    dispCtx.fillStyle = backgroundColor;
    dispCtx.fillRect(0, 0, containerWidth, containerHeight);

    for (let row = 0; row < gridRows; row++) {
      for (let col = 0; col < gridCols; col++) {
        const pixel = pixelDataRef.current[row]?.[col];
        if (!pixel) continue;

        // Subtle wave animation to target elevation
        let targetElev = pixel.targetElevation;
        if (animateWave) {
          const wave = Math.sin(waveRef.current + col * 0.18 + row * 0.12) * 8;
          targetElev = Math.max(0, pixel.targetElevation + wave);
        }

        pixel.currentElevation +=
          (targetElev - pixel.currentElevation) * elevationSmoothing;

        const elevation = pixel.currentElevation;
        const scale = 1 + elevation / (maxElevation * 3);

        let r = colorMode === "monochrome" ? monoRGB.r : pixel.r;
        let g = colorMode === "monochrome" ? monoRGB.g : pixel.g;
        let b = colorMode === "monochrome" ? monoRGB.b : pixel.b;

        // Apply darkening
        const darkFactor = 1 - darken;
        r = Math.round(r * darkFactor);
        g = Math.round(g * darkFactor);
        b = Math.round(b * darkFactor);

        // Boost brightness based on elevation for glow effect
        const elevBoost = (elevation / maxElevation) * 60;
        r = Math.min(255, r + elevBoost);
        g = Math.min(255, g + elevBoost);
        b = Math.min(255, b + elevBoost);

        const x = col * cellW + cellW / 2;
        const y = row * cellH + cellH / 2;
        const drawW = rectW * scale;
        const drawH = rectH * scale;

        // Border
        if (borderOpacity > 0) {
          const ba = borderOpacity * Math.min(1, scale);
          dispCtx.fillStyle = `rgba(${borderRGB.r},${borderRGB.g},${borderRGB.b},${ba})`;
          dispCtx.fillRect(
            x - drawW / 2 - borderW,
            y - drawH / 2 - borderW,
            drawW + borderW * 2,
            drawH + borderW * 2
          );
        }

        dispCtx.fillStyle = `rgb(${r},${g},${b})`;
        dispCtx.fillRect(x - drawW / 2, y - drawH / 2, drawW, drawH);
      }
    }

    animationRef.current = requestAnimationFrame(render);
  }, [
    gridCols,
    gridRows,
    gapRatio,
    backgroundColor,
    colorMode,
    monoRGB,
    darken,
    elevationSmoothing,
    maxElevation,
    borderOpacity,
    borderRGB,
    animateWave,
  ]);

  useEffect(() => {
    if (isReady) {
      animationRef.current = requestAnimationFrame(render);
    }
    return () => cancelAnimationFrame(animationRef.current);
  }, [isReady, render]);

  return (
    <div className={cn("relative h-full w-full", className)}>
      {/* Hidden processing canvas */}
      <canvas
        ref={processingCanvasRef}
        className="pointer-events-none absolute h-0 w-0 opacity-0"
      />
      {/* Display canvas */}
      <canvas
        ref={displayCanvasRef}
        className={cn(
          "h-full w-full transition-opacity duration-1000",
          isReady ? "opacity-100" : "opacity-0"
        )}
        style={{ backgroundColor }}
      />
      {/* Loading shimmer */}
      {!isReady && (
        <div className="absolute inset-0 animate-pulse bg-zinc-950" />
      )}
    </div>
  );
};

export default StaticPixelGrid;
