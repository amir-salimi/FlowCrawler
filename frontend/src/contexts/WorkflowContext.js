import React, { createContext, useContext, useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';

const WorkflowContext = createContext();

export const useWorkflow = () => {
  const context = useContext(WorkflowContext);
  if (!context) {
    throw new Error('useWorkflow must be used within a WorkflowProvider');
  }
  return context;
};

// Default node types and their configurations
export const NODE_TYPES = {
  START: 'start',
  EXTRACT: 'extract',
  CONDITION: 'condition',
  LOOP: 'loop',
  TRY: 'try',
  CATCH: 'catch',
  OUTPUT: 'output'
};

export const WorkflowProvider = ({ children }) => {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [isValid, setIsValid] = useState(true);
  const [validationErrors, setValidationErrors] = useState([]);

  // Create a new node
  const createNode = useCallback((type, position = { x: 0, y: 0 }) => {
    const nodeId = uuidv4();
    const baseNode = {
      id: nodeId,
      type,
      position,
      data: {
        label: getDefaultLabel(type),
        config: getDefaultConfig(type)
      }
    };

    return baseNode;
  }, []);

  // Add node to workflow
  const addNode = useCallback((type, position) => {
    const newNode = createNode(type, position);
    setNodes(prev => [...prev, newNode]);
    return newNode;
  }, [createNode]);

  // Update node data
  const updateNode = useCallback((nodeId, updates) => {
    setNodes(prev => 
      prev.map(node => 
        node.id === nodeId 
          ? { ...node, data: { ...node.data, ...updates } }
          : node
      )
    );
  }, []);

  // Delete node
  const deleteNode = useCallback((nodeId) => {
    setNodes(prev => prev.filter(node => node.id !== nodeId));
    setEdges(prev => prev.filter(edge => 
      edge.source !== nodeId && edge.target !== nodeId
    ));
    if (selectedNode?.id === nodeId) {
      setSelectedNode(null);
    }
  }, [selectedNode]);

  // Add edge between nodes
  const addEdge = useCallback((connection) => {
    const edgeId = `edge-${connection.source}-${connection.target}`;
    const newEdge = {
      id: edgeId,
      source: connection.source,
      target: connection.target,
      type: connection.type || 'default',
      label: connection.label || ''
    };
    
    setEdges(prev => [...prev, newEdge]);
  }, []);

  // Delete edge
  const deleteEdge = useCallback((edgeId) => {
    setEdges(prev => prev.filter(edge => edge.id !== edgeId));
  }, []);

  // Validate workflow
  const validateWorkflow = useCallback(() => {
    const errors = [];
    
    // Check for start node
    const startNodes = nodes.filter(node => node.type === NODE_TYPES.START);
    if (startNodes.length === 0) {
      errors.push('Workflow must have a start node');
    } else if (startNodes.length > 1) {
      errors.push('Workflow can only have one start node');
    }

    // Check for output nodes
    const outputNodes = nodes.filter(node => node.type === NODE_TYPES.OUTPUT);
    if (outputNodes.length === 0) {
      errors.push('Workflow must have at least one output node');
    }

    // Check for orphaned nodes
    const connectedNodeIds = new Set();
    edges.forEach(edge => {
      connectedNodeIds.add(edge.source);
      connectedNodeIds.add(edge.target);
    });

    nodes.forEach(node => {
      if (node.type !== NODE_TYPES.START && !connectedNodeIds.has(node.id)) {
        errors.push(`Node "${node.data.label}" is not connected`);
      }
    });

    setValidationErrors(errors);
    setIsValid(errors.length === 0);
    return errors.length === 0;
  }, [nodes, edges]);

  // Clear workflow
  const clearWorkflow = useCallback(() => {
    setNodes([]);
    setEdges([]);
    setSelectedNode(null);
    setValidationErrors([]);
    setIsValid(true);
  }, []);

  // Load workflow from data
  const loadWorkflow = useCallback((workflowData) => {
    setNodes(workflowData.nodes || []);
    setEdges(workflowData.edges || []);
    setSelectedNode(null);
    setValidationErrors([]);
  }, []);

  // Get workflow data for saving
  const getWorkflowData = useCallback(() => {
    return {
      nodes,
      edges,
      metadata: {
        nodeCount: nodes.length,
        edgeCount: edges.length,
        isValid,
        validationErrors
      }
    };
  }, [nodes, edges, isValid, validationErrors]);

  const value = {
    // State
    nodes,
    edges,
    selectedNode,
    isValid,
    validationErrors,
    
    // Actions
    setNodes,
    setEdges,
    setSelectedNode,
    addNode,
    updateNode,
    deleteNode,
    addEdge,
    deleteEdge,
    validateWorkflow,
    clearWorkflow,
    loadWorkflow,
    getWorkflowData
  };

  return (
    <WorkflowContext.Provider value={value}>
      {children}
    </WorkflowContext.Provider>
  );
};

// Helper functions
function getDefaultLabel(type) {
  const labels = {
    [NODE_TYPES.START]: 'Start',
    [NODE_TYPES.EXTRACT]: 'Extract Data',
    [NODE_TYPES.CONDITION]: 'If Condition',
    [NODE_TYPES.LOOP]: 'Loop',
    [NODE_TYPES.TRY]: 'Try',
    [NODE_TYPES.CATCH]: 'Catch Error',
    [NODE_TYPES.OUTPUT]: 'Output'
  };
  return labels[type] || 'Unknown';
}

function getDefaultConfig(type) {
  const configs = {
    [NODE_TYPES.START]: {},
    [NODE_TYPES.EXTRACT]: {
      selector: '',
      xpath: '',
      attribute: 'text',
      key: 'extracted_value',
      multiple: false
    },
    [NODE_TYPES.CONDITION]: {
      condition: '',
      operator: 'equals',
      value: ''
    },
    [NODE_TYPES.LOOP]: {
      type: 'foreach',
      selector: '',
      variable: 'item'
    },
    [NODE_TYPES.TRY]: {},
    [NODE_TYPES.CATCH]: {
      errorType: 'any',
      fallbackValue: ''
    },
    [NODE_TYPES.OUTPUT]: {
      format: 'json'
    }
  };
  return configs[type] || {};
} 