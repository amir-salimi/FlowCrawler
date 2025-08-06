import React, { useState } from 'react';
import {
  Box,
  Toolbar,
  Button,
  IconButton,
  Tooltip,
  Chip,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  Save as SaveIcon,
  Refresh as RefreshIcon,
  PlayArrow as RunIcon,
  CheckCircle as ValidateIcon,
  Clear as ClearIcon,
  Visibility as PreviewIcon,
  Download as ExportIcon
} from '@mui/icons-material';
import { useWorkflow } from '../../contexts/WorkflowContext';
import { useApi } from '../../contexts/ApiContext';

const WorkflowToolbar = ({ projectId }) => {
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  
  const {
    nodes,
    edges,
    isValid,
    validationErrors,
    validateWorkflow,
    clearWorkflow,
    getWorkflowData
  } = useWorkflow();
  
  const api = useApi();

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage('');
    
    try {
      const workflowData = getWorkflowData();
      
      // First get the project to find the workflow ID
      const projectResponse = await api.getProject(projectId);
      const project = projectResponse.data;
      
      if (project.workflow && project.workflow.id) {
        // Save to existing workflow
        await api.saveWorkflow(project.workflow.id, {
          nodes: workflowData.nodes,
          connections: workflowData.edges
        });
      } else {
        // This should not happen as workflow is created with project
        // But handle it gracefully
        console.warn('No workflow found for project');
      }
      
      setSaveMessage('Workflow saved successfully!');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      console.error('Error saving workflow:', error);
      setSaveMessage('Error saving workflow');
      setTimeout(() => setSaveMessage(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleValidate = async () => {
    setValidating(true);
    
    try {
      const isValidLocal = validateWorkflow();
      
      // Also validate on backend if valid locally
      if (isValidLocal) {
        const workflowData = getWorkflowData();
        await api.validateWorkflow(projectId, {
          nodes: workflowData.nodes,
          connections: workflowData.edges
        });
      }
    } catch (error) {
      console.error('Error validating workflow:', error);
    } finally {
      setValidating(false);
    }
  };

  const handleClear = () => {
    clearWorkflow();
    setClearDialogOpen(false);
  };

  const handleRun = () => {
    // Navigate to execution with run flag
    window.location.href = `/projects/${projectId}?run=true`;
  };

  const getNodeCount = () => nodes.length;
  const getConnectionCount = () => edges.length;

  return (
    <>
      <Box
        sx={{
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper'
        }}
      >
        <Toolbar variant="dense" sx={{ minHeight: 48 }}>
          {/* Save Actions */}
          <Button
            startIcon={saving ? <CircularProgress size={16} /> : <SaveIcon />}
            onClick={handleSave}
            disabled={saving}
            variant="contained"
            size="small"
          >
            {saving ? 'Saving...' : 'Save'}
          </Button>

          <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

          {/* Validation */}
          <Tooltip title="Validate workflow structure">
            <IconButton
              onClick={handleValidate}
              disabled={validating}
              color={isValid ? 'success' : 'error'}
              size="small"
            >
              {validating ? <CircularProgress size={20} /> : <ValidateIcon />}
            </IconButton>
          </Tooltip>

          <Chip
            label={isValid ? 'Valid' : `${validationErrors.length} errors`}
            color={isValid ? 'success' : 'error'}
            size="small"
            variant="outlined"
          />

          <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

          {/* Run Workflow */}
          <Button
            startIcon={<RunIcon />}
            onClick={handleRun}
            color="primary"
            variant="outlined"
            size="small"
            disabled={!isValid}
          >
            Run Workflow
          </Button>

          <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

          {/* Clear Workflow */}
          <Tooltip title="Clear all nodes and connections">
            <IconButton
              onClick={() => setClearDialogOpen(true)}
              color="error"
              size="small"
              disabled={nodes.length === 0}
            >
              <ClearIcon />
            </IconButton>
          </Tooltip>

          {/* Spacer */}
          <Box sx={{ flexGrow: 1 }} />

          {/* Workflow Stats */}
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Chip
              label={`${getNodeCount()} nodes`}
              size="small"
              variant="outlined"
            />
            <Chip
              label={`${getConnectionCount()} connections`}
              size="small"
              variant="outlined"
            />
          </Box>

          {/* Save Message */}
          {saveMessage && (
            <Box sx={{ ml: 2 }}>
              <Typography
                variant="caption"
                color={saveMessage.includes('Error') ? 'error' : 'success.main'}
              >
                {saveMessage}
              </Typography>
            </Box>
          )}
        </Toolbar>
      </Box>

      {/* Clear Confirmation Dialog */}
      <Dialog
        open={clearDialogOpen}
        onClose={() => setClearDialogOpen(false)}
      >
        <DialogTitle>Clear Workflow</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to clear the entire workflow? This action cannot be undone.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This will remove all {getNodeCount()} nodes and {getConnectionCount()} connections.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setClearDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleClear} color="error" variant="contained">
            Clear Workflow
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default WorkflowToolbar; 