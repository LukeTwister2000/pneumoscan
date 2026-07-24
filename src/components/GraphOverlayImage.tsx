import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

interface GraphOverlayImageProps {
  src: string;
  prediction: string | null;
  className?: string;
  isGraphMode?: boolean;
}

const GraphOverlayImage: React.FC<GraphOverlayImageProps> = ({ src, prediction, className, isGraphMode }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!containerRef.current) return;
    
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight
        });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    
    // Also wait for image to load to get correct dimensions if it's dynamic
    const img = containerRef.current.querySelector('img');
    if (img) {
      if (img.complete) {
        updateDimensions();
      } else {
        img.addEventListener('load', updateDimensions);
      }
    }

    return () => {
      window.removeEventListener('resize', updateDimensions);
      if (img) {
        img.removeEventListener('load', updateDimensions);
      }
    };
  }, [src, isGraphMode]);

  useEffect(() => {
    if (!isGraphMode || !svgRef.current || dimensions.width === 0 || dimensions.height === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); // Clear previous

    const width = dimensions.width;
    const height = dimensions.height;

    // We will generate a grid of nodes to simulate image patches used in Vision Graph Neural Networks
    const numCols = 8;
    const numRows = 8;
    const xStep = width / numCols;
    const yStep = height / numRows;

    const nodes: any[] = [];
    const links: any[] = [];

    // Focus center for pneumonia (e.g. right lung/left lung)
    const focusX = width * 0.6;
    const focusY = height * 0.55;
    
    for (let i = 0; i < numCols; i++) {
      for (let j = 0; j < numRows; j++) {
        const x = (i + 0.5) * xStep;
        const y = (j + 0.5) * yStep;
        
        // Calculate distance to focus point if pneumonia
        const dist = Math.sqrt(Math.pow(x - focusX, 2) + Math.pow(y - focusY, 2));
        
        // Activation is higher near the focus point if prediction is positive
        let activation = 0.1;
        if (prediction === 'Pneumonia') {
          activation = Math.max(0, 1 - (dist / (width * 0.4)));
        } else {
          // Random low activation for normal
          activation = Math.random() * 0.2;
        }

        nodes.push({
          id: `${i}-${j}`,
          x: x + (Math.random() - 0.5) * 10, // Slight jitter
          y: y + (Math.random() - 0.5) * 10,
          activation,
          radius: 3 + (activation * 8)
        });
      }
    }

    // Connect K-nearest neighbors to simulate GraphSAGE / KNN graph
    for (let i = 0; i < nodes.length; i++) {
      // Find 4 nearest neighbors
      const distances = nodes.map((n, idx) => ({
        idx,
        dist: Math.sqrt(Math.pow(nodes[i].x - n.x, 2) + Math.pow(nodes[i].y - n.y, 2))
      }));
      
      distances.sort((a, b) => a.dist - b.dist);
      
      // Connect to 3 nearest (excluding self which is at index 0)
      for (let k = 1; k <= 3; k++) {
        const targetIdx = distances[k].idx;
        const targetNode = nodes[targetIdx];
        
        // Weight link by joint activation
        const weight = nodes[i].activation * targetNode.activation;
        
        links.push({
          source: nodes[i],
          target: targetNode,
          weight
        });
      }
    }

    // Draw links
    const link = svg.append("g")
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("x1", d => d.source.x)
      .attr("y1", d => d.source.y)
      .attr("x2", d => d.target.x)
      .attr("y2", d => d.target.y)
      .attr("stroke", d => prediction === 'Pneumonia' ? d3.interpolateReds(d.weight + 0.2) : "rgba(100, 200, 255, 0.2)")
      .attr("stroke-width", d => 1 + (d.weight * 3))
      .attr("opacity", d => 0.4 + (d.weight * 0.6));

    // Draw nodes
    const node = svg.append("g")
      .selectAll("circle")
      .data(nodes)
      .join("circle")
      .attr("cx", d => d.x)
      .attr("cy", d => d.y)
      .attr("r", 0) // Start with 0 for transition
      .attr("fill", d => prediction === 'Pneumonia' ? d3.interpolateReds(d.activation) : "rgba(100, 200, 255, 0.4)")
      .attr("stroke", "white")
      .attr("stroke-width", 0.5)
      .attr("opacity", 0.8);

    // Entrance animation
    node.transition()
      .duration(1000)
      .delay((d, i) => i * 10)
      .attr("r", d => d.radius);

    // Pulsing animation for high activation nodes
    if (prediction === 'Pneumonia') {
      const highActNodes = node.filter(d => d.activation > 0.6);
      
      const pulse = () => {
        highActNodes.transition()
          .duration(1000)
          .attr("r", d => d.radius * 1.5)
          .attr("opacity", 1)
          .transition()
          .duration(1000)
          .attr("r", d => d.radius)
          .attr("opacity", 0.8)
          .on("end", pulse);
      };
      
      pulse();
    }

  }, [dimensions, isGraphMode, prediction]);

  return (
    <div ref={containerRef} className={`relative w-full h-full flex items-center justify-center ${className}`}>
      <img 
        src={src} 
        alt="X-Ray" 
        className="max-h-full max-w-full object-contain filter grayscale contrast-125"
      />
      {/* Heatmap Layer for standard models */}
      {!isGraphMode && prediction === 'Pneumonia' && (
        <div className="absolute inset-x-0 bottom-0 top-[20%] pointer-events-none mix-blend-screen opacity-90 overflow-hidden rounded-lg">
          <div className="w-full h-[150%] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-600/90 via-orange-500/40 to-transparent blur-xl transform scale-125"></div>
        </div>
      )}
      
      {/* SVG Layer for Graph Neural Network Visualization */}
      {isGraphMode && (
        <svg 
          ref={svgRef} 
          className="absolute inset-0 w-full h-full pointer-events-none mix-blend-screen"
          style={{ zIndex: 10 }}
        />
      )}
    </div>
  );
};

export default GraphOverlayImage;
