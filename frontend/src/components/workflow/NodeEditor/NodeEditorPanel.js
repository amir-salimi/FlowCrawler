import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Divider,
  IconButton,
  Chip
} from '@mui/material';
import {
  Close as CloseIcon,
  PlayArrow as StartIcon,
  GetApp as ExtractIcon,
  CallSplit as ConditionIcon,
  Loop as LoopIcon,
  BugReport as TryIcon,
  Error as CatchIcon,
  Output as OutputIcon
} from '@mui/icons-material';
import { useWorkflow } from '../../../contexts/WorkflowContext';
import ExtractNodeEditor from './ExtractNodeEditor';
import ConditionNodeEditor from './ConditionNodeEditor';
import LoopNodeEditor from './LoopNodeEditor';
import OutputNodeEditor from './OutputNodeEditor';

const NodeEditorPanel = () => {
  const { selectedNode, setSelectedNode } = useWorkflow();

  if (!selectedNode) {
    return null;
  }

  const getNodeIcon = (type) => {
    const icons = {
      start: <StartIcon />,
      extract: <ExtractIcon />,
      condition: <ConditionIcon />,
      loop: <LoopIcon />,
      try: <TryIcon />,
      catch: <CatchIcon />,
      output: <OutputIcon />
    };
    return icons[type] || <ExtractIcon />;
  };

  const getNodeColor = (type) => {
    const colors = {
      start: '#4caf50',
      extract: '#2196f3',
      condition: '#ff9800',
      loop: '#00bcd4',
      try: '#9c27b0',
      catch: '#f44336',
      output: '#4caf50'
    };
    return colors[type] || '#2196f3';
  };

  const renderNodeEditor = () => {
    switch (selectedNode.type) {
      case 'extract':
        return <ExtractNodeEditor />;
      case 'condition':
        return <ConditionNodeEditor />;
      case 'loop':
        return <LoopNodeEditor />;
      case 'output':
        return <OutputNodeEditor />;
      case 'start':
        return (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              The Start node marks the beginning of your workflow.
              It doesn't require any configuration.
            </Typography>
          </Box>
        );
      case 'try':
        return (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Try block configuration coming soon...
            </Typography>
          </Box>
        );
      case 'catch':
        return (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Catch block configuration coming soon...
            </Typography>
          </Box>
        );
      default:
        return (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Node configuration not available
            </Typography>
          </Box>
        );
    }
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box
        sx={{
          p: 2,
          borderBottom: 1,
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          bgcolor: 'grey.50'
        }}
      >
        <Box sx={{ color: getNodeColor(selectedNode.type) }}>
          {getNodeIcon(selectedNode.type)}
        </Box>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h6" component="h3">
            {selectedNode.data.label}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
            <Chip
              size="small"
              label={selectedNode.type}
              sx={{
                height: 20,
                fontSize: '0.7rem',
                bgcolor: getNodeColor(selectedNode.type),
                color: 'white'
              }}
            />
            <Typography variant="caption" color="text.secondary">
              ID: {selectedNode.id}
            </Typography>
          </Box>
        </Box>
        <IconButton
          size="small"
          onClick={() => setSelectedNode(null)}
          sx={{ color: 'text.secondary' }}
        >
          <CloseIcon />
        </IconButton>
      </Box>

      {/* Content */}
      <Box sx={{ flex: 1, overflow: 'auto' }}>
        {renderNodeEditor()}
      </Box>

      {/* Footer */}
      <Box
        sx={{
          p: 1.5,
          borderTop: 1,
          borderColor: 'divider',
          bgcolor: 'grey.50'
        }}
      >
        <Typography variant="caption" color="text.secondary">
          💡 Changes are saved automatically when you modify the fields above.
        </Typography>
      </Box>
    </Box>
  );
};

export default NodeEditorPanel; 