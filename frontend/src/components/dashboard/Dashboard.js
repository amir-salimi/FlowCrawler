import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  Add as AddIcon,
  PlayArrow as PlayArrowIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon
} from '@mui/icons-material';
import { useApi } from '../../contexts/ApiContext';

const Dashboard = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    target_url: '',
    engine: 'beautifulsoup'
  });
  
  const api = useApi();
  const navigate = useNavigate();

  const loadProjects = useCallback(async () => {
    try {
      const response = await api.getProjects();
      setProjects(response.data.results || response.data);
      setError('');
    } catch (error) {
      console.error('Error loading projects:', error);
      setError('Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleCreateProject = async () => {
    try {
      await api.createProject(newProject);
      setCreateDialogOpen(false);
      setNewProject({
        name: '',
        description: '',
        target_url: '',
        engine: 'beautifulsoup'
      });
      loadProjects();
    } catch (error) {
      console.error('Error creating project:', error);
      setError('Failed to create project');
    }
  };

  const handleDeleteProject = async (projectId) => {
    if (window.confirm('Are you sure you want to delete this project?')) {
      try {
        await api.deleteProject(projectId);
        loadProjects();
      } catch (error) {
        console.error('Error deleting project:', error);
        setError('Failed to delete project');
      }
    }
  };

  const getStatusColor = (lastExecution) => {
    if (!lastExecution) return 'default';
    switch (lastExecution.status) {
      case 'success': return 'success';
      case 'error': return 'error';
      case 'running': return 'info';
      default: return 'default';
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          Dashboard
        </Typography>
        <Fab 
          color="primary" 
          aria-label="add"
          onClick={() => setCreateDialogOpen(true)}
        >
          <AddIcon />
        </Fab>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {projects.map((project) => (
          <Grid item xs={12} sm={6} md={4} key={project.id}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ flexGrow: 1 }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                  <Typography variant="h6" component="h2">
                    {project.name}
                  </Typography>
                  <Chip 
                    label={project.engine} 
                    size="small" 
                    color={project.engine === 'selenium' ? 'primary' : 'secondary'}
                  />
                </Box>
                
                <Typography variant="body2" color="text.secondary" mb={2}>
                  {project.description || 'No description'}
                </Typography>
                
                <Typography variant="body2" color="text.secondary" mb={2}>
                  URL: {project.target_url}
                </Typography>

                {project.last_execution && (
                  <Box display="flex" alignItems="center" gap={1}>
                    <Typography variant="body2">Last run:</Typography>
                    <Chip 
                      label={project.last_execution.status}
                      size="small"
                      color={getStatusColor(project.last_execution)}
                    />
                    <Typography variant="body2" color="text.secondary">
                      ({project.last_execution.result_count || 0} items)
                    </Typography>
                  </Box>
                )}
              </CardContent>
              
              <CardActions>
                <Button 
                  size="small" 
                  startIcon={<VisibilityIcon />}
                  onClick={() => navigate(`/projects/${project.id}`)}
                >
                  View
                </Button>
                <Button 
                  size="small" 
                  startIcon={<EditIcon />}
                  onClick={() => navigate(`/projects/${project.id}/workflow`)}
                >
                  Edit
                </Button>
                <Button 
                  size="small" 
                  startIcon={<PlayArrowIcon />}
                  color="primary"
                  onClick={() => navigate(`/projects/${project.id}?run=true`)}
                >
                  Run
                </Button>
                <Button 
                  size="small" 
                  startIcon={<DeleteIcon />}
                  color="error"
                  onClick={() => handleDeleteProject(project.id)}
                >
                  Delete
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
        
        {projects.length === 0 && (
          <Grid item xs={12}>
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 6 }}>
                <Typography variant="h6" color="text.secondary" mb={2}>
                  No projects yet
                </Typography>
                <Typography variant="body2" color="text.secondary" mb={3}>
                  Create your first crawling project to get started
                </Typography>
                <Button 
                  variant="contained" 
                  startIcon={<AddIcon />}
                  onClick={() => setCreateDialogOpen(true)}
                >
                  Create Project
                </Button>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>

      {/* Create Project Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Project</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Project Name"
            fullWidth
            variant="outlined"
            value={newProject.name}
            onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Description"
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            value={newProject.description}
            onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Target URL"
            fullWidth
            variant="outlined"
            value={newProject.target_url}
            onChange={(e) => setNewProject({ ...newProject, target_url: e.target.value })}
            sx={{ mb: 2 }}
          />
          <FormControl fullWidth variant="outlined">
            <InputLabel>Crawling Engine</InputLabel>
            <Select
              value={newProject.engine}
              onChange={(e) => setNewProject({ ...newProject, engine: e.target.value })}
              label="Crawling Engine"
            >
              <MenuItem value="beautifulsoup">BeautifulSoup (Static)</MenuItem>
              <MenuItem value="selenium">Selenium (Dynamic)</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleCreateProject} 
            variant="contained"
            disabled={!newProject.name || !newProject.target_url}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Dashboard; 