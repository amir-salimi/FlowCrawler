import React from 'react';
import { Handle, Position } from '@xyflow/react';
import {
  Box,
  Paper,
  Typography,
  IconButton,
  Chip
} from '@mui/material';
import {
  PlayArrow as StartIcon,
  GetApp as ExtractIcon,
  CallSplit as ConditionIcon,
  Loop as LoopIcon,
  BugReport as TryIcon,
  Error as CatchIcon,
  Output as OutputIcon,
  Delete as DeleteIcon,
  Settings as SettingsIcon
} from '@mui/icons-material';
import { useWorkflow } from '../../../contexts/WorkflowContext';

const CustomNode = ({ id, type, data, selected }) => {
  const { deleteNode, setSelectedNode } = useWorkflow();

  const getNodeConfig = (type) => {
    const configs = {
      start: {
        icon: <StartIcon />,
        color: '#4caf50',
        bgColor: '#e8f5e8',
        borderColor: '#4caf50',
        handles: { top: false, bottom: true, left: false, right: false }
      },
      extract: {
        icon: <ExtractIcon />,
        color: '#2196f3',
        bgColor: '#e3f2fd',
        borderColor: '#2196f3',
        handles: { top: true, bottom: true, left: false, right: false }
      },
      condition: {
        icon: <ConditionIcon />,
        color: '#ff9800',
        bgColor: '#fff3e0',
        borderColor: '#ff9800',
        handles: { top: true, bottom: false, left: false, right: true }
      },
      loop: {
        icon: <LoopIcon />,
        color: '#00bcd4',
        bgColor: '#e0f2f1',
        borderColor: '#00bcd4',
        handles: { top: true, bottom: true, left: false, right: false }
      },
      try: {
        icon: <TryIcon />,
        color: '#9c27b0',
        bgColor: '#f3e5f5',
        borderColor: '#9c27b0',
        handles: { top: true, bottom: true, left: false, right: true }
      },
      catch: {
        icon: <CatchIcon />,
        color: '#f44336',
        bgColor: '#ffebee',
        borderColor: '#f44336',
        handles: { top: false, bottom: true, left: true, right: false }
      },
      output: {
        icon: <OutputIcon />,
        color: '#4caf50',
        bgColor: '#e8f5e8',
        borderColor: '#4caf50',
        handles: { top: true, bottom: false, left: false, right: false }
      }
    };

    return configs[type] || configs.extract;
  };

  const nodeConfig = getNodeConfig(type);
  const hasError = data.config && Object.keys(data.config).some(key => 
    data.config[key] === '' && key !== 'xpath' // Allow empty xpath as it's optional
  );

  const handleDelete = (e) => {
    e.stopPropagation();
    deleteNode(id);
  };

  const handleSettings = (e) => {
    e.stopPropagation();
    setSelectedNode({ id, type, data });
  };

  return (
    <>
      {/* Connection Handles */}
      {nodeConfig.handles.top && (
        <Handle
          type="target"
          position={Position.Top}
          style={{
            background: nodeConfig.color,
            border: `2px solid ${nodeConfig.color}`,
            width: 12,
            height: 12
          }}
        />
      )}
      
      {nodeConfig.handles.left && (
        <Handle
          type="target"
          position={Position.Left}
          style={{
            background: nodeConfig.color,
            border: `2px solid ${nodeConfig.color}`,
            width: 12,
            height: 12
          }}
        />
      )}

      {/* Node Body */}
      <Paper
        elevation={selected ? 8 : 2}
        sx={{
          minWidth: 200,
          minHeight: 80,
          bgcolor: nodeConfig.bgColor,
          border: 2,
          borderColor: selected ? nodeConfig.color : 'transparent',
          borderRadius: 2,
          cursor: 'pointer',
          position: 'relative',
          '&:hover': {
            elevation: 4,
            borderColor: nodeConfig.color
          }
        }}
      >
        {/* Error indicator */}
        {hasError && (
          <Box
            sx={{
              position: 'absolute',
              top: -4,
              right: -4,
              width: 12,
              height: 12,
              bgcolor: 'error.main',
              borderRadius: '50%',
              zIndex: 10
            }}
          />
        )}

        {/* Node Header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            p: 1.5,
            borderBottom: 1,
            borderColor: 'divider',
            bgcolor: 'rgba(255, 255, 255, 0.8)'
          }}
        >
          <Box sx={{ color: nodeConfig.color }}>
            {nodeConfig.icon}
          </Box>
          <Typography variant="body2" fontWeight="bold" sx={{ flexGrow: 1 }}>
            {data.label}
          </Typography>
          <Chip
            size="small"
            label={type}
            sx={{
              height: 20,
              fontSize: '0.7rem',
              bgcolor: nodeConfig.color,
              color: 'white'
            }}
          />
        </Box>

        {/* Node Content */}
        <Box sx={{ p: 1.5 }}>
          {/* Display key configuration info */}
          {type === 'extract' && (
            <Box>
              <Typography variant="caption" color="text.secondary">
                Selector: {data.config?.selector || data.config?.xpath || 'Not set'}
              </Typography>
              {data.config?.key && (
                <Typography variant="caption" display="block" color="text.secondary">
                  Key: {data.config.key}
                </Typography>
              )}
            </Box>
          )}
          
          {type === 'condition' && (
            <Typography variant="caption" color="text.secondary">
              {data.config?.condition || 'No condition set'}
            </Typography>
          )}
          
          {type === 'loop' && (
            <Typography variant="caption" color="text.secondary">
              Type: {data.config?.type || 'foreach'}
            </Typography>
          )}
          
          {(type === 'start' || type === 'output') && (
            <Typography variant="caption" color="text.secondary">
              {type === 'start' ? 'Workflow entry point' : 'Workflow output'}
            </Typography>
          )}
        </Box>

        {/* Node Actions */}
        {selected && (
          <Box
            sx={{
              position: 'absolute',
              top: -40,
              right: 0,
              display: 'flex',
              gap: 0.5,
              bgcolor: 'background.paper',
              borderRadius: 1,
              boxShadow: 2,
              p: 0.5
            }}
          >
            <IconButton
              size="small"
              onClick={handleSettings}
              sx={{ color: 'primary.main' }}
            >
              <SettingsIcon fontSize="small" />
            </IconButton>
            {type !== 'start' && (
              <IconButton
                size="small"
                onClick={handleDelete}
                sx={{ color: 'error.main' }}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            )}
          </Box>
        )}
      </Paper>

      {/* Output Handles */}
      {nodeConfig.handles.bottom && (
        <Handle
          type="source"
          position={Position.Bottom}
          style={{
            background: nodeConfig.color,
            border: `2px solid ${nodeConfig.color}`,
            width: 12,
            height: 12
          }}
        />
      )}
      
      {nodeConfig.handles.right && (
        <Handle
          type="source"
          position={Position.Right}
          style={{
            background: nodeConfig.color,
            border: `2px solid ${nodeConfig.color}`,
            width: 12,
            height: 12
          }}
        />
      )}
    </>
  );
};

export default CustomNode; 