import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  Typography,
  Button,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  Alert,
  Divider
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  Preview as PreviewIcon,
  Help as HelpIcon
} from '@mui/icons-material';
import { useWorkflow } from '../../../contexts/WorkflowContext';

const ExtractNodeEditor = () => {
  const { selectedNode, updateNode } = useWorkflow();
  const [config, setConfig] = useState(selectedNode?.data?.config || {});
  const [preview, setPreview] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    if (selectedNode?.data?.config) {
      setConfig(selectedNode.data.config);
    }
  }, [selectedNode]);

  const handleConfigChange = (field, value) => {
    const newConfig = { ...config, [field]: value };
    setConfig(newConfig);
    
    // Update the node immediately
    updateNode(selectedNode.id, { config: newConfig });
  };

  const handlePreview = async () => {
    setPreviewLoading(true);
    try {
      // In a real implementation, this would call the backend API
      // to preview extraction with current selector
      setTimeout(() => {
        setPreview([
          { text: 'Sample extracted text 1', element: 'div.example' },
          { text: 'Sample extracted text 2', element: 'div.example' }
        ]);
        setPreviewLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Preview error:', error);
      setPreviewLoading(false);
    }
  };

  const attributeOptions = [
    { value: 'text', label: 'Text Content' },
    { value: 'href', label: 'Link URL (href)' },
    { value: 'src', label: 'Image/Source URL (src)' },
    { value: 'alt', label: 'Alt Text' },
    { value: 'title', label: 'Title Attribute' },
    { value: 'class', label: 'CSS Classes' },
    { value: 'id', label: 'Element ID' },
    { value: 'innerHTML', label: 'Inner HTML' },
    { value: 'outerHTML', label: 'Outer HTML' }
  ];

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Extract Configuration
      </Typography>
      
      {/* Label */}
      <TextField
        fullWidth
        label="Node Label"
        value={selectedNode.data.label}
        onChange={(e) => updateNode(selectedNode.id, { label: e.target.value })}
        margin="normal"
        size="small"
      />

      <Divider sx={{ my: 2 }} />

      {/* Selector Configuration */}
      <Accordion defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="subtitle1">Element Selection</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* CSS Selector */}
            <TextField
              fullWidth
              label="CSS Selector"
              value={config.selector || ''}
              onChange={(e) => handleConfigChange('selector', e.target.value)}
              placeholder="e.g., .product-title, #main-content h1"
              helperText="CSS selector to find elements"
              size="small"
            />

            {/* XPath (Alternative) */}
            <TextField
              fullWidth
              label="XPath (Alternative)"
              value={config.xpath || ''}
              onChange={(e) => handleConfigChange('xpath', e.target.value)}
              placeholder="e.g., //div[@class='title']"
              helperText="Use XPath instead of CSS selector"
              size="small"
            />

            {!config.selector && !config.xpath && (
              <Alert severity="warning" sx={{ mt: 1 }}>
                Please provide either a CSS selector or XPath to extract data.
              </Alert>
            )}
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Extraction Configuration */}
      <Accordion defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="subtitle1">Extraction Settings</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* Attribute to Extract */}
            <FormControl fullWidth size="small">
              <InputLabel>Extract Attribute</InputLabel>
              <Select
                value={config.attribute || 'text'}
                onChange={(e) => handleConfigChange('attribute', e.target.value)}
                label="Extract Attribute"
              >
                {attributeOptions.map(option => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Output Key */}
            <TextField
              fullWidth
              label="Output Key"
              value={config.key || ''}
              onChange={(e) => handleConfigChange('key', e.target.value)}
              placeholder="e.g., title, price, description"
              helperText="Key name for the extracted data"
              size="small"
            />

            {/* Multiple Elements */}
            <FormControlLabel
              control={
                <Switch
                  checked={config.multiple || false}
                  onChange={(e) => handleConfigChange('multiple', e.target.checked)}
                />
              }
              label="Extract from multiple elements"
            />

            {config.multiple && (
              <Alert severity="info" sx={{ mt: 1 }}>
                When enabled, this will extract data from all matching elements and return an array.
              </Alert>
            )}
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Preview Section */}
      <Accordion>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="subtitle1">
            Preview Extraction
            {preview.length > 0 && (
              <Chip 
                size="small" 
                label={`${preview.length} results`} 
                sx={{ ml: 1 }} 
              />
            )}
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Button
              variant="outlined"
              startIcon={<PreviewIcon />}
              onClick={handlePreview}
              disabled={previewLoading || (!config.selector && !config.xpath)}
              fullWidth
            >
              {previewLoading ? 'Previewing...' : 'Preview Extraction'}
            </Button>

            {preview.length > 0 && (
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Preview Results:
                </Typography>
                <Box sx={{ maxHeight: 200, overflow: 'auto' }}>
                  {preview.map((item, index) => (
                    <Box 
                      key={index}
                      sx={{ 
                        p: 1, 
                        border: 1, 
                        borderColor: 'divider', 
                        borderRadius: 1, 
                        mb: 1,
                        bgcolor: 'grey.50'
                      }}
                    >
                      <Typography variant="body2">
                        <strong>{config.key || 'extracted_value'}:</strong> {item.text}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Element: {item.element}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            )}
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Help Section */}
      <Accordion>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="subtitle1">
            <HelpIcon sx={{ mr: 1, fontSize: 'inherit' }} />
            Help & Examples
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Typography variant="subtitle2">CSS Selector Examples:</Typography>
            <Box sx={{ pl: 2 }}>
              <Typography variant="body2">• <code>.class-name</code> - Select by class</Typography>
              <Typography variant="body2">• <code>#element-id</code> - Select by ID</Typography>
              <Typography variant="body2">• <code>h1, h2, h3</code> - Select multiple elements</Typography>
              <Typography variant="body2">• <code>div.container p</code> - Nested selection</Typography>
              <Typography variant="body2">• <code>a[href*="example"]</code> - Attribute contains</Typography>
            </Box>

            <Typography variant="subtitle2">XPath Examples:</Typography>
            <Box sx={{ pl: 2 }}>
              <Typography variant="body2">• <code>//div[@class='title']</code> - By class</Typography>
              <Typography variant="body2">• <code>//a[contains(@href, 'product')]</code> - Contains text</Typography>
              <Typography variant="body2">• <code>//p[position()=1]</code> - First paragraph</Typography>
            </Box>
          </Box>
        </AccordionDetails>
      </Accordion>
    </Box>
  );
};

export default ExtractNodeEditor; 