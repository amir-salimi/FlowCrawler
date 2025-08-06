import React, { useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Typography, Paper, Grid, Alert } from '@mui/material';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  ReactFlowProvider
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { WorkflowProvider, useWorkflow } from '../../contexts/WorkflowContext';
import { useApi } from '../../contexts/ApiContext';
import { suppressResizeObserverWarnings, restoreErrorHandlers } from '../../utils/suppressWarnings';
import NodePalette from './NodePalette';
import WorkflowToolbar from './WorkflowToolbar';
import NodeEditorPanel from './NodeEditor/NodeEditorPanel';
import WorkflowCanvas from './WorkflowCanvas';

const WorkflowBuilderContent = () => {
  const { id } = useParams();
  const api = useApi();
  const {
    nodes,
    edges,
    selectedNode,
    isValid,
    validationErrors,
    setNodes,
    setEdges,
    setSelectedNode,
    loadWorkflow,
    validateWorkflow
  } = useWorkflow();

  // Suppress ResizeObserver warnings when component mounts
  useEffect(() => {
    suppressResizeObserverWarnings();
    
    return () => {
      restoreErrorHandlers();
    };
  }, []);

  // Load project workflow on mount
  useEffect(() => {
    const loadProjectWorkflow = async () => {
      try {
        const response = await api.getProject(id);
        const project = response.data;
        
        if (project.workflow && project.workflow.nodes) {
          loadWorkflow({
            nodes: project.workflow.nodes,
            edges: project.workflow.connections || []
          });
        } else {
          // Initialize with start node if no workflow exists
          const startNode = {
            id: 'start-1',
            type: 'start',
            position: { x: 100, y: 100 },
            data: { label: 'Start' }
          };
          setNodes([startNode]);
        }
      } catch (error) {
        console.error('Error loading workflow:', error);
      }
    };

    if (id) {
      loadProjectWorkflow();
    }
  }, [id, api, loadWorkflow, setNodes]);

  // Validate workflow when nodes or edges change
  useEffect(() => {
    validateWorkflow();
  }, [nodes, edges, validateWorkflow]);

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="h5" component="h1" gutterBottom>
          Visual Workflow Builder
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Design your data extraction workflow using drag-and-drop nodes
        </Typography>
      </Box>

      {/* Validation Errors */}
      {!isValid && validationErrors.length > 0 && (
        <Alert severity="warning" sx={{ m: 1 }}>
          <Typography variant="body2">
            Workflow has validation errors:
          </Typography>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {validationErrors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </Alert>
      )}

      {/* Main Content */}
      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Panel - Node Palette */}
        <Paper sx={{ width: 250, borderRadius: 0, borderRight: 1, borderColor: 'divider' }}>
          <NodePalette />
        </Paper>

        {/* Center - Workflow Canvas */}
        <Box sx={{ flex: 1, position: 'relative' }}>
          <WorkflowToolbar projectId={id} />
          <WorkflowCanvas />
        </Box>

        {/* Right Panel - Node Editor */}
        {selectedNode && (
          <Paper sx={{ width: 350, borderRadius: 0, borderLeft: 1, borderColor: 'divider' }}>
            <NodeEditorPanel />
          </Paper>
        )}
      </Box>
    </Box>
  );
};

const WorkflowBuilder = () => {
  return (
    <ReactFlowProvider>
      <WorkflowProvider>
        <WorkflowBuilderContent />
      </WorkflowProvider>
    </ReactFlowProvider>
  );
};

export default WorkflowBuilder; 