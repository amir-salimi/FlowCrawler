from django.contrib import admin
from .models import (
    WorkflowExecution, ExecutionStep, CrawledElement, HttpRequestLog
)


@admin.register(WorkflowExecution)
class WorkflowExecutionAdmin(admin.ModelAdmin):
    list_display = ['id', 'project', 'user', 'status', 'started_at', 'completed_at', 'result_count']
    list_filter = ['status', 'started_at', 'project__engine']
    search_fields = ['project__name', 'user__username']
    readonly_fields = ['started_at', 'completed_at']


@admin.register(ExecutionStep)
class ExecutionStepAdmin(admin.ModelAdmin):
    list_display = ['execution', 'node_id', 'node_type', 'step_order', 'status']
    list_filter = ['node_type', 'status']
    readonly_fields = ['started_at', 'completed_at']


@admin.register(CrawledElement)
class CrawledElementAdmin(admin.ModelAdmin):
    list_display = ['id', 'execution', 'selector', 'element_type', 'extraction_order']
    list_filter = ['element_type']
    search_fields = ['selector', 'text_content']


@admin.register(HttpRequestLog)
class HttpRequestLogAdmin(admin.ModelAdmin):
    list_display = ['execution', 'method', 'url', 'status_code', 'response_time_ms', 'sent_at']
    list_filter = ['method', 'status_code', 'sent_at']
    search_fields = ['url']
