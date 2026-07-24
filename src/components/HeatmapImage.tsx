import React, { useEffect, useRef, useState } from 'react';

interface HeatmapImageProps {
  src: string;
  prediction: string;
  className?: string;
}

export default function HeatmapImage({ src, prediction, className = '' }: HeatmapImageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!loaded || !canvasRef.current || !imgRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = imgRef.current;

    if (!ctx) return;

    canvas.width = img.width;
    canvas.height = img.height;

    // Draw original image
    ctx.drawImage(img, 0, 0, img.width, img.height);

    if (prediction.toLowerCase() === 'pneumonia' || prediction.toLowerCase().includes('detectada')) {
      // Create a fake heatmap effect
      // Add a semi-transparent overlay
      ctx.fillStyle = 'rgba(0, 50, 150, 0.2)'; // cooler baseline
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Random "hotspots" in the lungs area
      const hotspots = [
        { x: canvas.width * 0.3, y: canvas.height * 0.6, r: canvas.width * 0.2, intensity: 0.6 },
        { x: canvas.width * 0.7, y: canvas.height * 0.55, r: canvas.width * 0.25, intensity: 0.8 },
        { x: canvas.width * 0.25, y: canvas.height * 0.4, r: canvas.width * 0.15, intensity: 0.5 }
      ];

      hotspots.forEach(spot => {
        const gradient = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, spot.r);
        gradient.addColorStop(0, `rgba(255, 0, 0, ${spot.intensity})`);
        gradient.addColorStop(0.3, `rgba(255, 165, 0, ${spot.intensity * 0.8})`);
        gradient.addColorStop(0.6, `rgba(255, 255, 0, ${spot.intensity * 0.4})`);
        gradient.addColorStop(1, 'rgba(0, 0, 255, 0)');
        
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      });
      
      // Reset composition
      ctx.globalCompositeOperation = 'source-over';
    }
  }, [loaded, src, prediction]);

  return (
    <div className={`relative ${className}`}>
      <img
        ref={imgRef}
        src={src}
        alt="Original X-ray"
        crossOrigin="anonymous"
        onLoad={() => setLoaded(true)}
        className="opacity-0 absolute inset-0 w-full h-full object-cover"
        style={{ pointerEvents: 'none' }}
      />
      <canvas
        ref={canvasRef}
        className="w-full h-full object-cover rounded-lg shadow-lg"
      />
    </div>
  );
}
