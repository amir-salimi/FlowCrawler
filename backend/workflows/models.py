from django.db import models
from django.contrib.auth.models import User
import json


class Project(models.Model):
    """Main project container for crawling workflows"""
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='projects')
    target_url = models.URLField(max_length=2000)
    engine = models.CharField(
        max_length=20,
        choices=[('beautifulsoup', 'BeautifulSoup'), ('selenium', 'Selenium')],
        default='beautifulsoup'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)
    
    # Cookie file for authentication
    cookie_file = models.FileField(upload_to='cookies/', null=True, blank=True)
    
    class Meta:
        ordering = ['-updated_at']
    
    def __str__(self):
        return f"{self.name} ({self.owner.username})"


class Workflow(models.Model):
    """Visual workflow definition with nodes and connections"""
    project = models.OneToOneField(Project, on_delete=models.CASCADE, related_name='workflow')
    
    # Visual workflow data (stored as JSON)
    nodes = models.JSONField(default=list, help_text="Workflow nodes configuration")
    connections = models.JSONField(default=list, help_text="Node connections/edges")
    
    # Workflow metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Workflow for {self.project.name}"
    
    def get_start_node(self):
        """Get the starting node of the workflow"""
        for node in self.nodes:
            if node.get('type') == 'start':
                return node
        return None


class WorkflowNode(models.Model):
    """Individual workflow node definition"""
    NODE_TYPES = [
        ('start', 'Start'),
        ('extract', 'Extract Element'),
        ('loop', 'Loop/Iteration'),
        ('condition', 'Conditional Logic'),
        ('filter', 'Filter'),
        ('transform', 'Transform Data'),
        ('output', 'Output'),
        ('error_handler', 'Error Handler'),
        ('http_request', 'HTTP Request'),
    ]
    
    workflow = models.ForeignKey(Workflow, on_delete=models.CASCADE, related_name='workflow_nodes')
    node_id = models.CharField(max_length=100)  # Unique within workflow
    node_type = models.CharField(max_length=20, choices=NODE_TYPES)
    
    # Node position in visual editor
    position_x = models.IntegerField(default=0)
    position_y = models.IntegerField(default=0)
    
    # Node configuration (stored as JSON)
    config = models.JSONField(default=dict, help_text="Node-specific configuration")
    
    # Node metadata
    label = models.CharField(max_length=255, blank=True)
    description = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['workflow', 'node_id']
    
    def __str__(self):
        return f"{self.get_node_type_display()} - {self.label or self.node_id}"


class WorkflowConnection(models.Model):
    """Connections between workflow nodes"""
    workflow = models.ForeignKey(Workflow, on_delete=models.CASCADE, related_name='workflow_connections')
    
    source_node_id = models.CharField(max_length=100)
    target_node_id = models.CharField(max_length=100)
    
    # Connection type (for conditional logic)
    connection_type = models.CharField(
        max_length=20,
        choices=[
            ('default', 'Default'),
            ('success', 'Success'),
            ('error', 'Error'),
            ('true', 'True'),
            ('false', 'False'),
        ],
        default='default'
    )
    
    # Connection label
    label = models.CharField(max_length=100, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.source_node_id} -> {self.target_node_id}"


class OutputConfiguration(models.Model):
    """Configuration for workflow output options"""
    project = models.OneToOneField(Project, on_delete=models.CASCADE, related_name='output_config')
    
    # Output modes
    show_table = models.BooleanField(default=True)
    show_json = models.BooleanField(default=True)
    enable_csv_download = models.BooleanField(default=True)
    enable_http_request = models.BooleanField(default=False)
    
    # HTTP request configuration
    http_endpoint = models.URLField(max_length=2000, blank=True)
    http_method = models.CharField(
        max_length=10,
        choices=[('GET', 'GET'), ('POST', 'POST'), ('PUT', 'PUT'), ('PATCH', 'PATCH')],
        default='POST'
    )
    http_headers = models.JSONField(default=dict, help_text="Custom HTTP headers")
    http_body_type = models.CharField(
        max_length=20,
        choices=[('json', 'JSON'), ('form', 'Form Data'), ('raw', 'Raw')],
        default='json'
    )
    http_body = models.TextField(blank=True, help_text="Custom HTTP body template")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Output config for {self.project.name}"
