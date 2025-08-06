import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Divider
} from '@mui/material';
import { useWorkflow } from '../../../contexts/WorkflowContext';

const LoopNodeEditor = () => {
  const { selectedNode, updateNode } = useWorkflow();
  const [config, setConfig] = useState(selectedNode?.data?.config || {});

  useEffect(() => {
    if (selectedNode?.data?.config) {
      setConfig(selectedNode.data.config);
    }
  }, [selectedNode]);

  const handleConfigChange = (field, value) => {
    const newConfig = { ...config, [field]: value };
    setConfig(newConfig);
    updateNode(selectedNode.id, { config: newConfig });
  };

  const loopTypes = [
    { value: 'foreach', label: 'For Each Element' },
    { value: 'while', label: 'While Condition' },
    { value: 'range', label: 'Range (Count)' }
  ];

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Loop Configuration
      </Typography>
      
      <TextField
        fullWidth
        label="Node Label"
        value={selectedNode.data.label}
        onChange={(e) => updateNode(selectedNode.id, { label: e.target.value })}
        margin="normal"
        size="small"
      />

      <Divider sx={{ my: 2 }} />

      <FormControl fullWidth margin="normal" size="small">
        <InputLabel>Loop Type</InputLabel>
        <Select
          value={config.type || 'foreach'}
          onChange={(e) => handleConfigChange('type', e.target.value)}
          label="Loop Type"
        >
          {loopTypes.map(option => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {config.type === 'foreach' && (
        <TextField
          fullWidth
          label="Element Selector"
          value={config.selector || ''}
          onChange={(e) => handleConfigChange('selector', e.target.value)}
          placeholder="e.g., .product-item, li.result"
          helperText="CSS selector for elements to iterate over"
          margin="normal"
          size="small"
        />
      )}

      <TextField
        fullWidth
        label="Loop Variable Name"
        value={config.variable || ''}
        onChange={(e) => handleConfigChange('variable', e.target.value)}
        placeholder="e.g., item, element, row"
        helperText="Variable name for current iteration"
        margin="normal"
        size="small"
      />
    </Box>
  );
};

export default LoopNodeEditor; 