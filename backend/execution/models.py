from django.db import models
from django.contrib.auth.models import User
from workflows.models import Project, Workflow
import json


class WorkflowExecution(models.Model):
    """Track workflow execution instances"""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('running', 'Running'),
        ('success', 'Success'),
        ('error', 'Error'),
        ('cancelled', 'Cancelled'),
    ]
    
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='executions')
    workflow = models.ForeignKey(Workflow, on_delete=models.CASCADE, related_name='executions')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='workflow_executions')
    
    # Execution metadata
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    # Execution logs and errors
    logs = models.TextField(blank=True)
    error_message = models.TextField(blank=True)
    
    # Results storage
    result_data = models.JSONField(default=list, help_text="Extracted data from workflow")
    result_count = models.IntegerField(default=0, help_text="Number of extracted items")
    
    # Execution configuration snapshot
    execution_config = models.JSONField(default=dict, help_text="Workflow config at execution time")
    
    class Meta:
        ordering = ['-started_at']
    
    def __str__(self):
        return f"Execution {self.id} - {self.project.name} ({self.status})"
    
    @property
    def duration(self):
        """Calculate execution duration"""
        if self.completed_at and self.started_at:
            return self.completed_at - self.started_at
        return None


class ExecutionStep(models.Model):
    """Track individual step execution within a workflow"""
    execution = models.ForeignKey(WorkflowExecution, on_delete=models.CASCADE, related_name='steps')
    
    # Step identification
    node_id = models.CharField(max_length=100)
    node_type = models.CharField(max_length=20)
    step_order = models.IntegerField()
    
    # Step execution details
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=[
            ('pending', 'Pending'),
            ('running', 'Running'),
            ('success', 'Success'),
            ('error', 'Error'),
            ('skipped', 'Skipped'),
        ],
        default='pending'
    )
    
    # Step results and logs
    input_data = models.JSONField(default=dict, help_text="Input data for this step")
    output_data = models.JSONField(default=dict, help_text="Output data from this step")
    logs = models.TextField(blank=True)
    error_message = models.TextField(blank=True)
    
    class Meta:
        ordering = ['step_order']
    
    def __str__(self):
        return f"Step {self.step_order}: {self.node_type} ({self.status})"


class CrawledElement(models.Model):
    """Store individual crawled elements for debugging and preview"""
    execution = models.ForeignKey(WorkflowExecution, on_delete=models.CASCADE, related_name='crawled_elements')
    
    # Element identification
    selector = models.CharField(max_length=500)
    xpath = models.CharField(max_length=500, blank=True)
    element_type = models.CharField(max_length=50)
    
    # Element data
    text_content = models.TextField(blank=True)
    attributes = models.JSONField(default=dict)
    html_content = models.TextField(blank=True)
    
    # Extraction metadata
    parent_selector = models.CharField(max_length=500, blank=True)
    extraction_order = models.IntegerField(default=0)
    node_id = models.CharField(max_length=100)  # Which workflow node extracted this
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['extraction_order']
    
    def __str__(self):
        return f"Element {self.id}: {self.selector[:50]}..."


class HttpRequestLog(models.Model):
    """Log HTTP requests made by workflows"""
    execution = models.ForeignKey(WorkflowExecution, on_delete=models.CASCADE, related_name='http_requests')
    
    # Request details
    url = models.URLField(max_length=2000)
    method = models.CharField(max_length=10)
    headers = models.JSONField(default=dict)
    body = models.TextField(blank=True)
    
    # Response details
    status_code = models.IntegerField(null=True, blank=True)
    response_headers = models.JSONField(default=dict)
    response_body = models.TextField(blank=True)
    
    # Timing
    sent_at = models.DateTimeField(auto_now_add=True)
    response_time_ms = models.IntegerField(null=True, blank=True)
    
    # Error handling
    error_message = models.TextField(blank=True)
    
    def __str__(self):
        return f"{self.method} {self.url} - {self.status_code or 'Error'}"
