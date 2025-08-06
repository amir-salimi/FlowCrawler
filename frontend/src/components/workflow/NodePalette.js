import React from 'react';
import {
  Box,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Chip
} from '@mui/material';
import {
  PlayArrow as StartIcon,
  GetApp as ExtractIcon,
  CallSplit as ConditionIcon,
  Loop as LoopIcon,
  BugReport as TryIcon,
  Error as CatchIcon,
  Output as OutputIcon
} from '@mui/icons-material';
import { NODE_TYPES } from '../../contexts/WorkflowContext';

const NodePalette = () => {
  const nodeTypes = [
    {
      type: NODE_TYPES.START,
      label: 'Start',
      description: 'Starting point of the workflow',
      icon: <StartIcon />,
      color: 'success',
      category: 'Core'
    },
    {
      type: NODE_TYPES.EXTRACT,
      label: 'Extract Data',
      description: 'Extract data from page elements',
      icon: <ExtractIcon />,
      color: 'primary',
      category: 'Data'
    },
    {
      type: NODE_TYPES.CONDITION,
      label: 'If Condition',
      description: 'Conditional logic branching',
      icon: <ConditionIcon />,
      color: 'warning',
      category: 'Logic'
    },
    {
      type: NODE_TYPES.LOOP,
      label: 'Loop',
      description: 'Iterate over elements or data',
      icon: <LoopIcon />,
      color: 'info',
      category: 'Logic'
    },
    {
      type: NODE_TYPES.TRY,
      label: 'Try Block',
      description: 'Handle potential errors',
      icon: <TryIcon />,
      color: 'secondary',
      category: 'Error Handling'
    },
    {
      type: NODE_TYPES.CATCH,
      label: 'Catch Error',
      description: 'Handle caught exceptions',
      icon: <CatchIcon />,
      color: 'error',
      category: 'Error Handling'
    },
    {
      type: NODE_TYPES.OUTPUT,
      label: 'Output',
      description: 'Define workflow output',
      icon: <OutputIcon />,
      color: 'success',
      category: 'Core'
    }
  ];

  const categories = [...new Set(nodeTypes.map(node => node.category))];

  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <Box sx={{ height: '100%', overflow: 'auto' }}>
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="h6" component="h2">
          Node Palette
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Drag nodes to the canvas
        </Typography>
      </Box>

      {categories.map(category => (
        <Box key={category}>
          <Box sx={{ p: 1.5, bgcolor: 'grey.50' }}>
            <Typography variant="subtitle2" color="text.secondary">
              {category}
            </Typography>
          </Box>
          
          <List dense>
            {nodeTypes
              .filter(node => node.category === category)
              .map(node => (
                <ListItem
                  key={node.type}
                  sx={{
                    cursor: 'grab',
                    '&:hover': {
                      backgroundColor: 'action.hover'
                    },
                    border: 1,
                    borderColor: 'transparent',
                    m: 0.5,
                    borderRadius: 1,
                    '&:hover': {
                      borderColor: 'primary.main',
                      backgroundColor: 'primary.light',
                      color: 'primary.contrastText'
                    }
                  }}
                  draggable
                  onDragStart={(event) => onDragStart(event, node.type)}
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    {node.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" fontWeight="medium">
                          {node.label}
                        </Typography>
                        <Chip
                          size="small"
                          label={node.type}
                          color={node.color}
                          variant="outlined"
                          sx={{ height: 20, fontSize: '0.7rem' }}
                        />
                      </Box>
                    }
                    secondary={
                      <Typography variant="caption" color="text.secondary">
                        {node.description}
                      </Typography>
                    }
                  />
                </ListItem>
              ))}
          </List>
          
          {category !== categories[categories.length - 1] && <Divider />}
        </Box>
      ))}

      {/* Help Section */}
      <Box sx={{ p: 2, bgcolor: 'grey.50', mt: 2 }}>
        <Typography variant="caption" color="text.secondary">
          💡 <strong>Tips:</strong>
        </Typography>
        <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5 }}>
          • Drag nodes to the canvas to add them
        </Typography>
        <Typography variant="caption" display="block" color="text.secondary">
          • Connect nodes by dragging from connection points
        </Typography>
        <Typography variant="caption" display="block" color="text.secondary">
          • Click nodes to configure their properties
        </Typography>
      </Box>
    </Box>
  );
};

export default NodePalette; 