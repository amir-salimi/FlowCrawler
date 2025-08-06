from rest_framework import serializers
from .models import (
    Project, Workflow, WorkflowNode, WorkflowConnection, 
    OutputConfiguration
)


class OutputConfigurationSerializer(serializers.ModelSerializer):
    """Serializer for output configuration"""
    
    class Meta:
        model = OutputConfiguration
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']


class WorkflowConnectionSerializer(serializers.ModelSerializer):
    """Serializer for workflow connections"""
    
    class Meta:
        model = WorkflowConnection
        fields = '__all__'
        read_only_fields = ['created_at']


class WorkflowNodeSerializer(serializers.ModelSerializer):
    """Serializer for workflow nodes"""
    
    class Meta:
        model = WorkflowNode
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']


class WorkflowSerializer(serializers.ModelSerializer):
    """Serializer for workflows"""
    workflow_nodes = WorkflowNodeSerializer(many=True, read_only=True)
    workflow_connections = WorkflowConnectionSerializer(many=True, read_only=True)
    
    class Meta:
        model = Workflow
        fields = ['id', 'project', 'nodes', 'connections', 'workflow_nodes', 
                 'workflow_connections', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']


class ProjectListSerializer(serializers.ModelSerializer):
    """Serializer for project list view"""
    execution_count = serializers.SerializerMethodField()
    last_execution = serializers.SerializerMethodField()
    
    class Meta:
        model = Project
        fields = ['id', 'name', 'description', 'target_url', 'engine', 
                 'created_at', 'updated_at', 'is_active', 'execution_count', 'last_execution']
        read_only_fields = ['created_at', 'updated_at']
    
    def get_execution_count(self, obj):
        """Get number of executions for this project"""
        return obj.executions.count()
    
    def get_last_execution(self, obj):
        """Get last execution info"""
        last_execution = obj.executions.first()
        if last_execution:
            return {
                'id': last_execution.id,
                'status': last_execution.status,
                'started_at': last_execution.started_at,
                'completed_at': last_execution.completed_at,
                'result_count': last_execution.result_count
            }
        return None


class ProjectDetailSerializer(serializers.ModelSerializer):
    """Serializer for project detail view"""
    workflow = WorkflowSerializer(read_only=True)
    output_config = OutputConfigurationSerializer(read_only=True)
    owner_username = serializers.CharField(source='owner.username', read_only=True)
    
    class Meta:
        model = Project
        fields = ['id', 'name', 'description', 'owner', 'owner_username', 'target_url', 
                 'engine', 'created_at', 'updated_at', 'is_active', 'cookie_file', 
                 'workflow', 'output_config']
        read_only_fields = ['owner', 'created_at', 'updated_at']


class ProjectCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating projects"""
    
    class Meta:
        model = Project
        fields = ['name', 'description', 'target_url', 'engine']
    
    def create(self, validated_data):
        """Create project with owner set by the view"""
        project = Project.objects.create(**validated_data)
        
        # Create default workflow
        Workflow.objects.create(project=project)
        
        # Create default output configuration
        OutputConfiguration.objects.create(project=project)
        
        return project


class CookieUploadSerializer(serializers.Serializer):
    """Serializer for cookie file upload"""
    project_id = serializers.IntegerField()
    cookie_file = serializers.FileField()
    
    def validate_cookie_file(self, value):
        """Validate cookie file format"""
        if not value.name.endswith('.pkl'):
            raise serializers.ValidationError("Cookie file must be a .pkl file")
        return value


class ElementInspectorSerializer(serializers.Serializer):
    """Serializer for element inspection requests"""
    selector = serializers.CharField(required=False)
    xpath = serializers.CharField(required=False)
    
    def validate(self, attrs):
        """Validate that at least one selector type is provided"""
        if not attrs.get('selector') and not attrs.get('xpath'):
            raise serializers.ValidationError("Either CSS selector or XPath must be provided")
        return attrs


class PagePreviewSerializer(serializers.Serializer):
    """Serializer for page preview requests"""
    use_cookies = serializers.BooleanField(default=False)
    wait_time = serializers.IntegerField(default=3, min_value=1, max_value=30)


class WorkflowValidationSerializer(serializers.Serializer):
    """Serializer for workflow validation"""
    nodes = serializers.JSONField()
    connections = serializers.JSONField()
    
    def validate_nodes(self, value):
        """Validate nodes structure"""
        if not isinstance(value, list):
            raise serializers.ValidationError("Nodes must be a list")
        
        # Check for required start node
        start_nodes = [node for node in value if node.get('type') == 'start']
        if len(start_nodes) != 1:
            raise serializers.ValidationError("Workflow must have exactly one start node")
        
        return value
    
    def validate_connections(self, value):
        """Validate connections structure"""
        if not isinstance(value, list):
            raise serializers.ValidationError("Connections must be a list")
        return value 