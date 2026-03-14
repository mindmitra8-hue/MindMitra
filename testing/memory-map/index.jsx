import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ForceGraph2D from 'react-force-graph-2d';
import * as d3 from 'd3-force';
import './style.css';

// ─── 1. Fake AI Graph Data ───────────────────────────────────────────────────
const gData = {
  nodes: [
    { id: 'User', group: 0, size: 20, color: '#f8fafc', label: 'You', desc: 'The center of your emotional ecosystem.' },
    
    // Moods (Group 1)
    { id: 'Anxiety', group: 1, size: 15, color: '#ef4444', label: 'Anxiety', desc: 'A feeling of worry, nervousness, or unease about an imminent event or something with an uncertain outcome.' },
    { id: 'Calm', group: 1, size: 15, color: '#22c55e', label: 'Calm', desc: 'A state of tranquility, free from agitation or strong emotion.' },
    { id: 'Joy', group: 1, size: 15, color: '#10b981', label: 'Joy', desc: 'A feeling of great pleasure and happiness.' },
    { id: 'Stress', group: 1, size: 15, color: '#f59e0b', label: 'Stress', desc: 'A state of mental or emotional strain or tension resulting from adverse or very demanding circumstances.' },
    { id: 'Fatigue', group: 1, size: 15, color: '#8b5cf6', label: 'Fatigue', desc: 'Extreme tiredness resulting from mental or physical exertion or illness.' },
    { id: 'Focus', group: 1, size: 15, color: '#3b82f6', label: 'Focus', desc: 'The center of interest or activity; intense clarity and mental grip.' },

    // Triggers / Activities (Group 2)
    { id: 'Work', group: 2, size: 10, color: '#94a3b8', label: 'Work', desc: 'Professional duties and tasks.' },
    { id: 'Sleep (<5hr)', group: 2, size: 10, color: '#94a3b8', label: 'Low Sleep', desc: 'Getting less than the recommended 7-9 hours of restorative sleep.' },
    { id: 'Reading', group: 2, size: 10, color: '#a855f7', label: 'Reading', desc: 'Engaging with a book or prolonged text.' },
    { id: 'Exercise', group: 2, size: 10, color: '#a855f7', label: 'Exercise', desc: 'Physical activity meant to sustain or improve health.' },
    { id: 'Nature Walk', group: 2, size: 10, color: '#a855f7', label: 'Nature Walk', desc: 'Spending time moving through natural green spaces.' },
    { id: 'Coffee', group: 2, size: 10, color: '#94a3b8', label: 'Coffee', desc: 'Consumption of caffeinated beverages.' },
    { id: 'Meditation', group: 2, size: 10, color: '#a855f7', label: 'Meditation', desc: 'A practice of focused attention and deep breathing.' },
    { id: 'Scrolling', group: 2, size: 10, color: '#94a3b8', label: 'Scrolling📱', desc: 'Prolonged unstructured time on social media or digital feeds.' }
  ],
  links: [
    { source: 'User', target: 'Anxiety', value: 1, type: 'neutral' },
    { source: 'User', target: 'Calm', value: 1, type: 'neutral' },
    { source: 'User', target: 'Stress', value: 1, type: 'neutral' },
    { source: 'User', target: 'Joy', value: 1, type: 'neutral' },
    { source: 'User', target: 'Fatigue', value: 1, type: 'neutral' },
    { source: 'User', target: 'Focus', value: 1, type: 'neutral' },
    
    { source: 'User', target: 'Work', value: 0.5, type: 'neutral' },
    { source: 'User', target: 'Sleep (<5hr)', value: 0.5, type: 'neutral' },
    { source: 'User', target: 'Reading', value: 0.5, type: 'neutral' },
    { source: 'User', target: 'Exercise', value: 0.5, type: 'neutral' },
    { source: 'User', target: 'Nature Walk', value: 0.5, type: 'neutral' },
    { source: 'User', target: 'Coffee', value: 0.5, type: 'neutral' },
    { source: 'User', target: 'Meditation', value: 0.5, type: 'neutral' },
    { source: 'User', target: 'Scrolling', value: 0.5, type: 'neutral' },

    { source: 'Work', target: 'Stress', value: 6, type: 'negative' },
    { source: 'Work', target: 'Anxiety', value: 3, type: 'negative' },
    { source: 'Work', target: 'Fatigue', value: 4, type: 'negative' },
    
    { source: 'Sleep (<5hr)', target: 'Fatigue', value: 8, type: 'negative' },
    { source: 'Sleep (<5hr)', target: 'Anxiety', value: 5, type: 'negative' },
    
    { source: 'Coffee', target: 'Anxiety', value: 4, type: 'negative' },
    { source: 'Coffee', target: 'Focus', value: 3, type: 'positive' },
    
    { source: 'Scrolling', target: 'Anxiety', value: 5, type: 'negative' },
    { source: 'Scrolling', target: 'Fatigue', value: 3, type: 'negative' },

    { source: 'Exercise', target: 'Joy', value: 5, type: 'positive' },
    { source: 'Exercise', target: 'Focus', value: 4, type: 'positive' },
    { source: 'Exercise', target: 'Stress', value: 1, type: 'neutral' },
    
    { source: 'Reading', target: 'Calm', value: 6, type: 'positive' },
    
    { source: 'Nature Walk', target: 'Calm', value: 7, type: 'positive' },
    { source: 'Nature Walk', target: 'Joy', value: 4, type: 'positive' },
    
    { source: 'Meditation', target: 'Calm', value: 8, type: 'positive' },
    { source: 'Meditation', target: 'Focus', value: 5, type: 'positive' },
  ]
};

// ─── 2. Main Component ───────────────────────────────────────────────────────
const App = () => {
  const fgRef = useRef();
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [hoverNode, setHoverNode] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const handleResize = () => setDimensions({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (fgRef.current && !isReady) {
        const fg = fgRef.current;
        fg.d3Force('link').distance(link => 150 - (link.value * 10)); 
        fg.d3Force('charge', d3.forceManyBody().strength(-300));
        
        // Pin the 'User' node exactly to the center
        const userNode = gData.nodes.find(n => n.id === 'User');
        if (userNode) {
            userNode.fx = 0;
            userNode.fy = 0;
        }

        // Add a radial force to pull everything generally toward the center (the User)
        fg.d3Force('radial', d3.forceRadial(150, 0, 0).strength(0.05));
        
        setIsReady(true);
    }
  }, [dimensions, isReady]);

  const handleNodeClick = (node) => {
    if (!node) {
      setSelectedNode(null);
      return;
    }

    // Find relationships
    const relatedLinks = gData.links.filter(l => 
        (l.source.id || l.source) === node.id || (l.target.id || l.target) === node.id
    );

    const connections = relatedLinks.map(link => {
       const isSource = (link.source.id || link.source) === node.id;
       const linkedNodeId = isSource ? (link.target.id || link.target) : (link.source.id || link.source);
       const linkedNode = gData.nodes.find(n => n.id === linkedNodeId);
       
       return {
           node: linkedNode,
           strength: link.value,
           type: link.type,
           direction: isSource ? 'outgoing' : 'incoming'
       };
    }).filter(c => c.node.id !== 'User'); // Ignore base "User" connection

    setSelectedNode({
        ...node,
        connections
    });

    // Zoom and center to node
    if (fgRef.current) {
      fgRef.current.centerAt(node.x, node.y, 1000);
      fgRef.current.zoom(1.8, 1000);
    }
  };

  return (
    <div className="memory-map-container" onClick={(e) => {
        // Deselect if clicking exactly on the canvas background
        if(e.target.tagName === 'CANVAS') setSelectedNode(null);
    }}>
      {/* Overlay UI */}
      <div className="ui-overlay">
        <h1>AI Memory Map 🧠</h1>
        <p>A relational graph showing how your activities and habits connect to your emotional states.</p>
        <p className="subtitle">Extracted from your journal entries and check-ins.</p>
        
        <div className="legend">
          <h3>Link Types</h3>
          <div className="legend-item">
             <span className="line positive"></span>
             <span>Positive Connection</span>
          </div>
          <div className="legend-item">
             <span className="line negative"></span>
             <span>Negative Trigger</span>
          </div>
        </div>
        
        <div className="hint">
          <span>💡</span> Click on any node to analyze its triggers and relationships.
        </div>
      </div>

      {/* Detail Panel */}
      <div className={`detail-panel ${selectedNode ? 'active' : ''}`}>
        {selectedNode && (
            <div className="detail-content">
                <button className="close-btn" onClick={() => setSelectedNode(null)}>×</button>
                <div className="detail-header">
                    <span className="node-dot" style={{ backgroundColor: selectedNode.color }}></span>
                    <h2>{selectedNode.label}</h2>
                </div>
                <p className="detail-desc">{selectedNode.desc}</p>
                
                {selectedNode.connections.length > 0 ? (
                    <div className="detail-connections">
                        <h3>AI Analysis & Triggers</h3>
                        <div className="connection-list">
                            {selectedNode.connections
                                .sort((a, b) => b.strength - a.strength)
                                .map((conn, idx) => (
                                <div key={idx} className="connection-item">
                                    <div className={`conn-indicator ${conn.type}`}></div>
                                    <div className="conn-info">
                                        <div className="conn-title">
                                            {conn.direction === 'incoming' ? 'Triggered by ' : 'Leads to '}
                                            <strong>{conn.node.label}</strong>
                                        </div>
                                        <div className="conn-strength">
                                            Correlation Strength: {conn.strength * 10}%
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="detail-connections">
                        <p className="no-data">Not enough data to determine correlations yet.</p>
                    </div>
                )}
            </div>
        )}
      </div>

      {/* 2D Force Graph */}
      <ForceGraph2D
        ref={fgRef}
        width={dimensions.width}
        height={dimensions.height}
        graphData={gData}
        backgroundColor="#050505"
        nodeLabel="label"
        nodeColor={node => node.color}
        nodeVal={node => node.size}
        onNodeClick={handleNodeClick}
        // Custom Node Rendering
        nodeCanvasObject={(node, ctx, globalScale) => {
          const label = node.label;
          const isSelected = selectedNode && selectedNode.id === node.id;
          const isConnected = selectedNode && selectedNode.connections.some(c => c.node.id === node.id);
          
          let opacity = 1;
          if (selectedNode) {
              if (!isSelected && !isConnected && node.id !== 'User') opacity = 0.15;
          }

          const fontSize = Math.max(12 / globalScale, 4);
          ctx.globalAlpha = opacity;
          
          // Outer Selection Ring
          if (isSelected) {
              ctx.beginPath();
              ctx.arc(node.x, node.y, (node.size / globalScale) + 6, 0, 2 * Math.PI, false);
              ctx.strokeStyle = node.color;
              ctx.lineWidth = 1 / globalScale;
              ctx.setLineDash([4/globalScale, 4/globalScale]);
              ctx.stroke();
              ctx.setLineDash([]);
          }

          // Node Circle
          ctx.beginPath();
          ctx.arc(node.x, node.y, (node.size / globalScale), 0, 2 * Math.PI, false);
          ctx.fillStyle = node.color;
          
          if (hoverNode === node.id || isSelected) {
             ctx.shadowColor = node.color;
             ctx.shadowBlur = isSelected ? 30 : 20;
          } else {
             ctx.shadowBlur = 0;
          }
          
          ctx.fill();

          // Text Label directly below (No pill)
          ctx.shadowBlur = 0;
          ctx.font = `${isSelected ? '500' : '400'} ${fontSize}px "Inter", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(237, 237, 237, 0.8)';
          
          // Subtle text shadow for readability
          ctx.shadowColor = '#000000';
          ctx.shadowBlur = 4;
          ctx.fillText(label, node.x, node.y + (node.size / globalScale) + 4);
          
          ctx.shadowBlur = 0;
          ctx.globalAlpha = 1;
        }}
        linkColor={link => {
            let color = 'rgba(148, 163, 184, 0.2)';
            if (link.type === 'positive') color = 'rgba(34, 197, 94, 0.6)';
            if (link.type === 'negative') color = 'rgba(239, 68, 68, 0.6)';

            // Highlight connections for selected node
            if (selectedNode) {
                const sId = link.source.id || link.source;
                const tId = link.target.id || link.target;
                if (sId === selectedNode.id || tId === selectedNode.id) {
                    if (link.type === 'positive') return 'rgba(34, 197, 94, 1)';
                    if (link.type === 'negative') return 'rgba(239, 68, 68, 1)';
                    return 'rgba(255, 255, 255, 0.8)';
                } else if (sId !== 'User' && tId !== 'User') {
                    // Fade out unrelated links
                    return 'rgba(255, 255, 255, 0.05)';
                }
            }
            return color;
        }}
        linkWidth={link => {
            let w = Math.max(Math.sqrt(link.value), 1);
            if (selectedNode) {
                const sId = link.source.id || link.source;
                const tId = link.target.id || link.target;
                if (sId === selectedNode.id || tId === selectedNode.id) {
                    w *= 1.5;
                }
            }
            return w;
        }}
        linkDirectionalParticles={link => (hoverNode === link.source.id || hoverNode === link.target.id || (selectedNode && (link.source.id === selectedNode.id || link.target.id === selectedNode.id))) ? link.value : 0}
        linkDirectionalParticleSpeed={d => d.value * 0.002}
        linkDirectionalParticleWidth={3}
        onNodeHover={node => {
            // Only allow hover effect if no node is actively selected
            if (!selectedNode) {
                setHoverNode(node ? node.id : null);
            }
        }}
      />
    </div>
  );
};

const root = createRoot(document.getElementById('root'));
root.render(<App />);
