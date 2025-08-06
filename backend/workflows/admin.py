from django.contrib import admin
from .models import (
    Project, Workflow, WorkflowNode, WorkflowConnection, 
    OutputConfiguration
)


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ['name', 'owner', 'target_url', 'engine', 'is_active', 'created_at']
    list_filter = ['engine', 'is_active', 'created_at']
    search_fields = ['name', 'description', 'target_url']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(Workflow)
class WorkflowAdmin(admin.ModelAdmin):
    list_display = ['id', 'project', 'created_at', 'updated_at']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(WorkflowNode)
class WorkflowNodeAdmin(admin.ModelAdmin):
    list_display = ['workflow', 'node_id', 'node_type', 'label']
    list_filter = ['node_type']
    search_fields = ['node_id', 'label']


@admin.register(WorkflowConnection)
class WorkflowConnectionAdmin(admin.ModelAdmin):
    list_display = ['workflow', 'source_node_id', 'target_node_id', 'connection_type']
    list_filter = ['connection_type']


@admin.register(OutputConfiguration)
class OutputConfigurationAdmin(admin.ModelAdmin):
    list_display = ['project', 'show_table', 'show_json', 'enable_csv_download', 'enable_http_request']
    list_filter = ['show_table', 'show_json', 'enable_csv_download', 'enable_http_request']
