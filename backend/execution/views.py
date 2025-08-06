from django.shortcuts import render, get_object_or_404
from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
import csv
import json
import requests
import pickle
import time
from datetime import datetime
from bs4 import BeautifulSoup
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException, NoSuchElementException

from .models import (
    WorkflowExecution, ExecutionStep, CrawledElement, HttpRequestLog
)
from workflows.models import Project, Workflow
from .serializers import (
    WorkflowExecutionListSerializer, WorkflowExecutionDetailSerializer,
    RunWorkflowSerializer, ExportConfigSerializer, SendResultsSerializer,
    ExecutionStatusSerializer
)


class WorkflowExecutionViewSet(viewsets.ModelViewSet):
    """ViewSet for managing workflow executions"""
    queryset = WorkflowExecution.objects.all()
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Users can only see their own executions"""
        return WorkflowExecution.objects.filter(user=self.request.user)
    
    def get_serializer_class(self):
        """Use different serializers for different actions"""
        if self.action == 'list':
            return WorkflowExecutionListSerializer
        return WorkflowExecutionDetailSerializer


class RunWorkflowView(APIView):
    """Execute a workflow"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, project_id):
        """Start workflow execution"""
        project = get_object_or_404(Project, id=project_id, owner=request.user)
        serializer = RunWorkflowSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Get workflow
            workflow = project.workflow
            if not workflow.nodes:
                return Response({
                    'error': 'Workflow has no nodes configured'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Create execution record
            execution = WorkflowExecution.objects.create(
                project=project,
                workflow=workflow,
                user=request.user,
                status='running',
                execution_config={
                    'use_cookies': serializer.validated_data['use_cookies'],
                    'wait_time': serializer.validated_data['wait_time'],
                    'max_results': serializer.validated_data['max_results'],
                    'nodes': workflow.nodes,
                    'connections': workflow.connections
                }
            )
            
            # Start execution
            executor = WorkflowExecutor(execution, serializer.validated_data)
            results = executor.execute()
            
            return Response({
                'execution_id': execution.id,
                'status': execution.status,
                'message': 'Workflow execution completed',
                'result_count': execution.result_count
            })
            
        except Exception as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StopExecutionView(APIView):
    """Stop a running execution"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, execution_id):
        """Stop execution"""
        execution = get_object_or_404(
            WorkflowExecution, 
            id=execution_id, 
            user=request.user
        )
        
        if execution.status == 'running':
            execution.status = 'cancelled'
            execution.completed_at = timezone.now()
            execution.save()
            
            return Response({'message': 'Execution stopped'})
        else:
            return Response({
                'error': 'Execution is not running'
            }, status=status.HTTP_400_BAD_REQUEST)


class ExecutionResultsView(APIView):
    """Get execution results"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, execution_id):
        """Get results for an execution"""
        execution = get_object_or_404(
            WorkflowExecution,
            id=execution_id,
            user=request.user
        )
        
        serializer = WorkflowExecutionDetailSerializer(execution)
        return Response(serializer.data)


class ExportCSVView(APIView):
    """Export execution results as CSV"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, execution_id):
        """Export results as CSV"""
        execution = get_object_or_404(
            WorkflowExecution,
            id=execution_id,
            user=request.user
        )
        
        if not execution.result_data:
            return Response({
                'error': 'No results to export'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Create CSV response
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="execution_{execution_id}_results.csv"'
        
        writer = csv.writer(response)
        
        # Write headers
        if execution.result_data:
            headers = list(execution.result_data[0].keys())
            writer.writerow(headers)
            
            # Write data
            for row in execution.result_data:
                writer.writerow([row.get(header, '') for header in headers])
        
        return response


class ExportJSONView(APIView):
    """Export execution results as JSON"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, execution_id):
        """Export results as JSON"""
        execution = get_object_or_404(
            WorkflowExecution,
            id=execution_id,
            user=request.user
        )
        
        include_metadata = request.GET.get('include_metadata', 'false').lower() == 'true'
        
        result = {
            'execution_id': execution.id,
            'project_name': execution.project.name,
            'executed_at': execution.started_at,
            'status': execution.status,
            'result_count': execution.result_count,
            'data': execution.result_data
        }
        
        if include_metadata:
            result['metadata'] = {
                'project_id': execution.project.id,
                'workflow_id': execution.workflow.id,
                'user': execution.user.username,
                'duration': execution.duration.total_seconds() if execution.duration else None,
                'execution_config': execution.execution_config
            }
        
        return JsonResponse(result)


class SendResultsView(APIView):
    """Send results to external endpoint"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, execution_id):
        """Send results to external endpoint"""
        execution = get_object_or_404(
            WorkflowExecution,
            id=execution_id,
            user=request.user
        )
        
        serializer = SendResultsSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Prepare data
            if serializer.validated_data['include_metadata']:
                payload = {
                    'execution_id': execution.id,
                    'project_name': execution.project.name,
                    'executed_at': execution.started_at.isoformat(),
                    'status': execution.status,
                    'result_count': execution.result_count,
                    'data': execution.result_data
                }
            else:
                payload = execution.result_data
            
            # Prepare request
            url = serializer.validated_data['endpoint_url']
            method = serializer.validated_data['method']
            headers = serializer.validated_data['headers']
            body_type = serializer.validated_data['body_type']
            custom_body = serializer.validated_data.get('custom_body', '')
            
            # Set content type based on body type
            if body_type == 'json':
                headers['Content-Type'] = 'application/json'
                body = json.dumps(payload) if not custom_body else custom_body
            elif body_type == 'form':
                headers['Content-Type'] = 'application/x-www-form-urlencoded'
                body = payload if not custom_body else custom_body
            else:
                body = custom_body or json.dumps(payload)
            
            # Make request
            start_time = time.time()
            if method == 'GET':
                response = requests.get(url, headers=headers, params=payload)
            else:
                response = requests.request(method, url, headers=headers, data=body)
            
            response_time = int((time.time() - start_time) * 1000)
            
            # Log the request
            HttpRequestLog.objects.create(
                execution=execution,
                url=url,
                method=method,
                headers=headers,
                body=body[:1000],  # Limit body size in log
                status_code=response.status_code,
                response_headers=dict(response.headers),
                response_body=response.text[:1000],  # Limit response size
                response_time_ms=response_time
            )
            
            return Response({
                'message': 'Results sent successfully',
                'status_code': response.status_code,
                'response_time_ms': response_time,
                'response_body': response.text[:500]  # Show first 500 chars
            })
            
        except Exception as e:
            # Log the error
            HttpRequestLog.objects.create(
                execution=execution,
                url=url,
                method=method,
                headers=headers,
                body=body[:1000] if 'body' in locals() else '',
                error_message=str(e)
            )
            
            return Response({
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class WorkflowExecutor:
    """Core workflow execution engine"""
    
    def __init__(self, execution, config):
        self.execution = execution
        self.config = config
        self.project = execution.project
        self.workflow = execution.workflow
        self.driver = None
        self.session = None
        self.results = []
        self.logs = []
        
    def execute(self):
        """Execute the workflow"""
        try:
            self.log("Starting workflow execution")
            
            # Initialize browser/session
            self._initialize_engine()
            
            # Load cookies if configured
            if self.config['use_cookies'] and self.project.cookie_file:
                self._load_cookies()
            
            # Execute workflow nodes
            self._execute_workflow()
            
            # Save results
            self.execution.result_data = self.results
            self.execution.result_count = len(self.results)
            self.execution.status = 'success'
            self.execution.completed_at = timezone.now()
            self.execution.logs = '\n'.join(self.logs)
            self.execution.save()
            
            self.log(f"Workflow execution completed. Extracted {len(self.results)} items.")
            
        except Exception as e:
            self.execution.status = 'error'
            self.execution.error_message = str(e)
            self.execution.completed_at = timezone.now()
            self.execution.logs = '\n'.join(self.logs)
            self.execution.save()
            self.log(f"Workflow execution failed: {str(e)}")
            
        finally:
            self._cleanup()
        
        return self.results
    
    def _initialize_engine(self):
        """Initialize the crawling engine"""
        if self.project.engine == 'selenium':
            options = Options()
            options.add_argument('--headless')
            options.add_argument('--no-sandbox')
            options.add_argument('--disable-dev-shm-usage')
            self.driver = webdriver.Chrome(options=options)
            self.driver.get(self.project.target_url)
            time.sleep(self.config['wait_time'])
        else:
            self.session = requests.Session()
    
    def _load_cookies(self):
        """Load cookies from file"""
        try:
            with open(self.project.cookie_file.path, 'rb') as f:
                cookies = pickle.load(f)
            
            if self.project.engine == 'selenium':
                for cookie in cookies:
                    self.driver.add_cookie(cookie)
                self.driver.refresh()
                time.sleep(self.config['wait_time'])
            else:
                for cookie in cookies:
                    self.session.cookies.set(cookie['name'], cookie['value'])
            
            self.log("Cookies loaded successfully")
        except Exception as e:
            self.log(f"Failed to load cookies: {str(e)}")
    
    def _execute_workflow(self):
        """Execute workflow nodes"""
        nodes = {node['id']: node for node in self.workflow.nodes}
        connections = self.workflow.connections
        
        # Find start node
        start_node = None
        for node in self.workflow.nodes:
            if node.get('type') == 'start':
                start_node = node
                break
        
        if not start_node:
            raise Exception("No start node found in workflow")
        
        # Execute from start node
        self._execute_node(start_node, nodes, connections, {})
    
    def _execute_node(self, node, nodes, connections, context):
        """Execute a single node"""
        node_type = node.get('type')
        node_data = node.get('data', {})
        
        self.log(f"Executing node: {node.get('id')} ({node_type})")
        
        try:
            if node_type == 'extract':
                return self._execute_extract_node(node, context)
            elif node_type == 'loop':
                return self._execute_loop_node(node, nodes, connections, context)
            elif node_type == 'condition':
                return self._execute_condition_node(node, nodes, connections, context)
            elif node_type == 'output':
                return self._execute_output_node(node, context)
            else:
                # For other node types, just pass through
                return context
                
        except Exception as e:
            self.log(f"Error in node {node.get('id')}: {str(e)}")
            raise
    
    def _execute_extract_node(self, node, context):
        """Execute element extraction"""
        config = node.get('data', {})
        selector = config.get('selector', '')
        xpath = config.get('xpath', '')
        attribute = config.get('attribute', 'text')
        key = config.get('key', 'extracted_value')
        
        if not selector and not xpath:
            raise Exception("No selector or xpath specified for extract node")
        
        try:
            if self.project.engine == 'selenium':
                elements = self._find_selenium_elements(selector, xpath)
            else:
                elements = self._find_beautifulsoup_elements(selector)
            
            extracted_values = []
            for element in elements:
                if attribute == 'text':
                    value = element.text if hasattr(element, 'text') else element.get_text()
                else:
                    if hasattr(element, 'get_attribute'):
                        value = element.get_attribute(attribute)
                    else:
                        value = element.get(attribute, '')
                
                extracted_values.append(value)
            
            context[key] = extracted_values
            self.log(f"Extracted {len(extracted_values)} values for key '{key}'")
            
            return context
            
        except Exception as e:
            self.log(f"Error extracting elements: {str(e)}")
            return context
    
    def _execute_output_node(self, node, context):
        """Execute output node"""
        # Add context data to results
        self.results.append(dict(context))
        return context
    
    def _find_selenium_elements(self, selector, xpath):
        """Find elements using Selenium"""
        if selector:
            return self.driver.find_elements(By.CSS_SELECTOR, selector)
        else:
            return self.driver.find_elements(By.XPATH, xpath)
    
    def _find_beautifulsoup_elements(self, selector):
        """Find elements using BeautifulSoup"""
        if not hasattr(self, '_soup'):
            response = self.session.get(self.project.target_url)
            self._soup = BeautifulSoup(response.text, 'html.parser')
        
        return self._soup.select(selector)
    
    def _execute_loop_node(self, node, nodes, connections, context):
        """Execute loop node (simplified implementation)"""
        # This is a simplified loop implementation
        # In a full implementation, you'd handle various loop types
        return context
    
    def _execute_condition_node(self, node, nodes, connections, context):
        """Execute condition node (simplified implementation)"""
        # This is a simplified condition implementation
        # In a full implementation, you'd evaluate conditions and choose paths
        return context
    
    def log(self, message):
        """Add log message"""
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        log_entry = f"[{timestamp}] {message}"
        self.logs.append(log_entry)
        print(log_entry)  # Also print to console for debugging
    
    def _cleanup(self):
        """Cleanup resources"""
        if self.driver:
            self.driver.quit()
        if self.session:
            self.session.close()
