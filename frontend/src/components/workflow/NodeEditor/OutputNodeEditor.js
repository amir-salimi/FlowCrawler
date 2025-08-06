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

const OutputNodeEditor = () => {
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

  const formatOptions = [
    { value: 'json', label: 'JSON' },
    { value: 'csv', label: 'CSV' },
    { value: 'xml', label: 'XML' },
    { value: 'table', label: 'Table View' }
  ];

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Output Configuration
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
        <InputLabel>Output Format</InputLabel>
        <Select
          value={config.format || 'json'}
          onChange={(e) => handleConfigChange('format', e.target.value)}
          label="Output Format"
        >
          {formatOptions.map(option => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        This node will collect all extracted data and format it according to your project's output configuration.
      </Typography>
    </Box>
  );
};

export default OutputNodeEditor; 