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

const ConditionNodeEditor = () => {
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

  const operatorOptions = [
    { value: 'equals', label: 'Equals (==)' },
    { value: 'not_equals', label: 'Not Equals (!=)' },
    { value: 'contains', label: 'Contains' },
    { value: 'not_contains', label: 'Does Not Contain' },
    { value: 'greater_than', label: 'Greater Than (>)' },
    { value: 'less_than', label: 'Less Than (<)' },
    { value: 'exists', label: 'Element Exists' },
    { value: 'not_exists', label: 'Element Does Not Exist' }
  ];

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Condition Configuration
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

      <TextField
        fullWidth
        label="Condition Variable/Value"
        value={config.condition || ''}
        onChange={(e) => handleConfigChange('condition', e.target.value)}
        placeholder="e.g., extracted_title, page_count"
        helperText="Variable or value to check"
        margin="normal"
        size="small"
      />

      <FormControl fullWidth margin="normal" size="small">
        <InputLabel>Operator</InputLabel>
        <Select
          value={config.operator || 'equals'}
          onChange={(e) => handleConfigChange('operator', e.target.value)}
          label="Operator"
        >
          {operatorOptions.map(option => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <TextField
        fullWidth
        label="Compare Value"
        value={config.value || ''}
        onChange={(e) => handleConfigChange('value', e.target.value)}
        placeholder="e.g., 'Product Name', 100"
        helperText="Value to compare against"
        margin="normal"
        size="small"
      />
    </Box>
  );
};

export default ConditionNodeEditor; 