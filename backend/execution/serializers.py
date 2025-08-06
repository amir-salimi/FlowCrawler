from rest_framework import serializers
from .models import (
    WorkflowExecution, ExecutionStep, CrawledElement, HttpRequestLog
)
from workflows.models import Project, Workflow


class ExecutionStepSerializer(serializers.ModelSerializer):
    """Serializer for execution steps"""
    
    class Meta:
        model = ExecutionStep
        fields = '__all__'
        read_only_fields = ['started_at', 'completed_at']


class CrawledElementSerializer(serializers.ModelSerializer):
    """Serializer for crawled elements"""
    
    class Meta:
        model = CrawledElement
        fields = '__all__'
        read_only_fields = ['created_at']


class HttpRequestLogSerializer(serializers.ModelSerializer):
    """Serializer for HTTP request logs"""
    
    class Meta:
        model = HttpRequestLog
        fields = '__all__'
        read_only_fields = ['sent_at']


class WorkflowExecutionListSerializer(serializers.ModelSerializer):
    """Serializer for execution list view"""
    project_name = serializers.CharField(source='project.name', read_only=True)
    duration_seconds = serializers.SerializerMethodField()
    
    class Meta:
        model = WorkflowExecution
        fields = [
            'id', 'project', 'project_name', 'status', 'started_at', 
            'completed_at', 'result_count', 'duration_seconds'
        ]
        read_only_fields = ['started_at', 'completed_at']
    
    def get_duration_seconds(self, obj):
        """Calculate duration in seconds"""
        if obj.duration:
            return obj.duration.total_seconds()
        return None


class WorkflowExecutionDetailSerializer(serializers.ModelSerializer):
    """Serializer for execution detail view"""
    project_name = serializers.CharField(source='project.name', read_only=True)
    steps = ExecutionStepSerializer(many=True, read_only=True)
    crawled_elements = CrawledElementSerializer(many=True, read_only=True)
    http_requests = HttpRequestLogSerializer(many=True, read_only=True)
    duration_seconds = serializers.SerializerMethodField()
    
    class Meta:
        model = WorkflowExecution
        fields = [
            'id', 'project', 'project_name', 'workflow', 'user', 'status',
            'started_at', 'completed_at', 'logs', 'error_message',
            'result_data', 'result_count', 'execution_config',
            'steps', 'crawled_elements', 'http_requests', 'duration_seconds'
        ]
        read_only_fields = ['started_at', 'completed_at', 'user']
    
    def get_duration_seconds(self, obj):
        """Calculate duration in seconds"""
        if obj.duration:
            return obj.duration.total_seconds()
        return None


class RunWorkflowSerializer(serializers.Serializer):
    """Serializer for running workflow requests"""
    use_cookies = serializers.BooleanField(default=False)
    wait_time = serializers.IntegerField(default=3, min_value=1, max_value=30)
    max_results = serializers.IntegerField(default=100, min_value=1, max_value=1000)
    
    def validate_max_results(self, value):
        """Validate max results limit"""
        if value > 1000:
            raise serializers.ValidationError("Maximum results limit is 1000")
        return value


class ExportConfigSerializer(serializers.Serializer):
    """Serializer for export configuration"""
    format = serializers.ChoiceField(choices=['csv', 'json'], default='json')
    include_metadata = serializers.BooleanField(default=False)
    fields = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        help_text="Specific fields to include in export"
    )


class SendResultsSerializer(serializers.Serializer):
    """Serializer for sending results to external endpoints"""
    endpoint_url = serializers.URLField()
    method = serializers.ChoiceField(
        choices=['GET', 'POST', 'PUT', 'PATCH'],
        default='POST'
    )
    headers = serializers.JSONField(default=dict)
    body_type = serializers.ChoiceField(
        choices=['json', 'form', 'raw'],
        default='json'
    )
    custom_body = serializers.CharField(required=False, allow_blank=True)
    include_metadata = serializers.BooleanField(default=False)
    
    def validate_headers(self, value):
        """Validate headers format"""
        if not isinstance(value, dict):
            raise serializers.ValidationError("Headers must be a JSON object")
        return value


class ExecutionStatusSerializer(serializers.Serializer):
    """Serializer for execution status updates"""
    status = serializers.ChoiceField(
        choices=['pending', 'running', 'success', 'error', 'cancelled']
    )
    logs = serializers.CharField(required=False, allow_blank=True)
    error_message = serializers.CharField(required=False, allow_blank=True)
    result_data = serializers.JSONField(required=False)
    result_count = serializers.IntegerField(required=False) 