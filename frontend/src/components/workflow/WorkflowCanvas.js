import React, { useCallback, useRef, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useReactFlow
} from '@xyflow/react';
import { Box } from '@mui/material';
import { useWorkflow } from '../../contexts/WorkflowContext';
import CustomNode from './nodes/CustomNode';

// Custom node types
const nodeTypes = {
  start: CustomNode,
  extract: CustomNode,
  condition: CustomNode,
  loop: CustomNode,
  try: CustomNode,
  catch: CustomNode,
  output: CustomNode
};

// Debounce utility for rapid changes
const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

const WorkflowCanvas = () => {
  const reactFlowWrapper = useRef(null);
  const { screenToFlowPosition } = useReactFlow();
  const {
    nodes,
    edges,
    setNodes,
    setEdges,
    setSelectedNode,
    addNode: addWorkflowNode
  } = useWorkflow();

  // Comprehensive ResizeObserver error suppression
  useEffect(() => {
    // Capture and suppress ResizeObserver errors
    const handleError = (event) => {
      if (event.error && 
          (event.error.message.includes('ResizeObserver') ||
           event.message?.includes('ResizeObserver') ||
           event.error.message.includes('loop completed with undelivered notifications'))) {
        event.preventDefault();
        event.stopPropagation();
        return false;
      }
    };

    const handleUnhandledRejection = (event) => {
      if (event.reason?.message?.includes('ResizeObserver')) {
        event.preventDefault();
        return false;
      }
    };

    // Override the global error handler temporarily
    const originalOnError = window.onerror;
    window.onerror = (message, source, lineno, colno, error) => {
      if (typeof message === 'string' && message.includes('ResizeObserver')) {
        return true; // Suppress the error
      }
      return originalOnError ? originalOnError(message, source, lineno, colno, error) : false;
    };

    // Add event listeners
    window.addEventListener('error', handleError, true);
    window.addEventListener('unhandledrejection', handleUnhandledRejection, true);

    // Cleanup
    return () => {
      window.onerror = originalOnError;
      window.removeEventListener('error', handleError, true);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection, true);
    };
  }, []);

  // Handle node drag and drop from palette
  const onDrop = useCallback(
    (event) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');
      if (!type) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      addWorkflowNode(type, position);
    },
    [screenToFlowPosition, addWorkflowNode]
  );

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  // Handle connecting nodes
  const onConnect = useCallback(
    (params) => {
      const newEdge = {
        ...params,
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#1976d2', strokeWidth: 2 }
      };
      setEdges((eds) => addEdge(newEdge, eds));
    },
    [setEdges]
  );

  // Handle node selection
  const onNodeClick = useCallback(
    (event, node) => {
      setSelectedNode(node);
    },
    [setSelectedNode]
  );

  // Debounced node changes to prevent rapid updates
  const debouncedSetNodes = useCallback(
    debounce((nodeChanges) => {
      setNodes((nds) => {
        return nodeChanges.reduce((acc, change) => {
          switch (change.type) {
            case 'position':
              return acc.map((node) =>
                node.id === change.id
                  ? { ...node, position: change.position }
                  : node
              );
            case 'remove':
              return acc.filter((node) => node.id !== change.id);
            default:
              return acc;
          }
        }, nds);
      });
    }, 50), // 50ms debounce
    [setNodes]
  );

  // Handle node changes with debouncing for position updates
  const onNodesChange = useCallback(
    (changes) => {
      // Separate immediate changes from position changes
      const immediateChanges = changes.filter(change => change.type !== 'position');
      const positionChanges = changes.filter(change => change.type === 'position');

      // Apply immediate changes right away
      if (immediateChanges.length > 0) {
        setNodes((nds) => {
          return immediateChanges.reduce((acc, change) => {
            switch (change.type) {
              case 'remove':
                return acc.filter((node) => node.id !== change.id);
              case 'select':
                return acc.map((node) =>
                  node.id === change.id
                    ? { ...node, selected: change.selected }
                    : node
                );
              default:
                return acc;
            }
          }, nds);
        });
      }

      // Debounce position changes to prevent ResizeObserver issues
      if (positionChanges.length > 0) {
        debouncedSetNodes(positionChanges);
      }
    },
    [setNodes, debouncedSetNodes]
  );

  // Handle edge changes
  const onEdgesChange = useCallback(
    (changes) => {
      setEdges((eds) => {
        return changes.reduce((acc, change) => {
          switch (change.type) {
            case 'remove':
              return acc.filter((edge) => edge.id !== change.id);
            default:
              return acc;
          }
        }, eds);
      });
    },
    [setEdges]
  );

  // Handle canvas click (deselect nodes)
  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  return (
    <Box
      ref={reactFlowWrapper}
      sx={{ 
        width: '100%', 
        height: 'calc(100vh - 140px)', // Adjust for header and toolbar
        bgcolor: '#fafafa'
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onDrop={onDrop}
        onDragOver={onDragOver}
        fitView
        fitViewOptions={{
          padding: 0.1,
          minZoom: 0.5,
          maxZoom: 1.5
        }}
        defaultEdgeOptions={{
          type: 'smoothstep',
          animated: true,
          style: { stroke: '#1976d2', strokeWidth: 2 }
        }}
        connectionLineStyle={{ stroke: '#1976d2', strokeWidth: 2 }}
        snapToGrid={true}
        snapGrid={[20, 20]}
        deleteKeyCode={['Backspace', 'Delete']}
        selectNodesOnDrag={false}
        proOptions={{ hideAttribution: true }}
        // Reduce update frequency to prevent ResizeObserver issues
        nodesDraggable={true}
        nodesConnectable={true}
        elementsSelectable={true}
      >
        <Background 
          color="#e0e0e0" 
          gap={20} 
          size={1}
          variant="dots"
        />
        <Controls 
          position="bottom-left"
          showInteractive={false}
        />
        <MiniMap 
          position="bottom-right"
          nodeColor={(node) => {
            switch (node.type) {
              case 'start': return '#4caf50';
              case 'extract': return '#2196f3';
              case 'condition': return '#ff9800';
              case 'loop': return '#00bcd4';
              case 'try': return '#9c27b0';
              case 'catch': return '#f44336';
              case 'output': return '#4caf50';
              default: return '#757575';
            }
          }}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            border: '1px solid #ddd'
          }}
        />
      </ReactFlow>
    </Box>
  );
};

export default WorkflowCanvas; 