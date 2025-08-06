from django.shortcuts import render, get_object_or_404
from django.http import JsonResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
import requests
import pickle
from bs4 import BeautifulSoup
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
import json
import time

from .models import (
    Project, Workflow, WorkflowNode, WorkflowConnection, 
    OutputConfiguration
)
from .serializers import (
    ProjectListSerializer, ProjectDetailSerializer, ProjectCreateSerializer,
    WorkflowSerializer, WorkflowNodeSerializer, CookieUploadSerializer,
    ElementInspectorSerializer, PagePreviewSerializer, WorkflowValidationSerializer
)


class ProjectViewSet(viewsets.ModelViewSet):
    """ViewSet for managing projects"""
    queryset = Project.objects.all()
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Users can only see their own projects"""
        return Project.objects.filter(owner=self.request.user)
    
    def get_serializer_class(self):
        """Use different serializers for different actions"""
        if self.action == 'list':
            return ProjectListSerializer
        elif self.action == 'create':
            return ProjectCreateSerializer
        return ProjectDetailSerializer
    
    def perform_create(self, serializer):
        """Set the project owner to the current user"""
        serializer.save(owner=self.request.user)


class WorkflowViewSet(viewsets.ModelViewSet):
    """ViewSet for managing workflows"""
    queryset = Workflow.objects.all()
    serializer_class = WorkflowSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Users can only see workflows for their projects"""
        return Workflow.objects.filter(project__owner=self.request.user)
    
    @action(detail=True, methods=['post'])
    def save_workflow(self, request, pk=None):
        """Save workflow configuration"""
        workflow = self.get_object()
        
        # Update workflow nodes and connections
        nodes = request.data.get('nodes', [])
        connections = request.data.get('connections', [])
        
        workflow.nodes = nodes
        workflow.connections = connections
        workflow.save()
        
        # Update individual nodes in database
        WorkflowNode.objects.filter(workflow=workflow).delete()
        WorkflowConnection.objects.filter(workflow=workflow).delete()
        
        for node in nodes:
            WorkflowNode.objects.create(
                workflow=workflow,
                node_id=node.get('id'),
                node_type=node.get('type'),
                position_x=node.get('position', {}).get('x', 0),
                position_y=node.get('position', {}).get('y', 0),
                config=node.get('data', {}),
                label=node.get('data', {}).get('label', '')
            )
        
        for connection in connections:
            WorkflowConnection.objects.create(
                workflow=workflow,
                source_node_id=connection.get('source'),
                target_node_id=connection.get('target'),
                connection_type=connection.get('type', 'default'),
                label=connection.get('label', '')
            )
        
        return Response({'message': 'Workflow saved successfully'})


class WorkflowNodeViewSet(viewsets.ModelViewSet):
    """ViewSet for managing workflow nodes"""
    queryset = WorkflowNode.objects.all()
    serializer_class = WorkflowNodeSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Users can only see nodes for their workflows"""
        return WorkflowNode.objects.filter(workflow__project__owner=self.request.user)


class PagePreviewView(APIView):
    """Generate page preview for workflow building"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, project_id):
        """Generate page preview"""
        project = get_object_or_404(Project, id=project_id, owner=request.user)
        serializer = PagePreviewSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        use_cookies = serializer.validated_data['use_cookies']
        wait_time = serializer.validated_data['wait_time']
        
        try:
            if project.engine == 'selenium':
                html_content = self._get_selenium_preview(
                    project.target_url, project.cookie_file, use_cookies, wait_time
                )
            else:
                html_content = self._get_beautifulsoup_preview(
                    project.target_url, project.cookie_file, use_cookies
                )
            
            return Response({
                'html': html_content,
                'url': project.target_url,
                'engine': project.engine
            })
            
        except Exception as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def _get_selenium_preview(self, url, cookie_file, use_cookies, wait_time):
        """Get page content using Selenium"""
        options = Options()
        options.add_argument('--headless')
        options.add_argument('--no-sandbox')
        options.add_argument('--disable-dev-shm-usage')
        
        driver = webdriver.Chrome(options=options)
        
        try:
            driver.get(url)
            
            # Load cookies if available
            if use_cookies and cookie_file:
                cookies = self._load_cookies(cookie_file)
                for cookie in cookies:
                    driver.add_cookie(cookie)
                driver.refresh()
            
            # Wait for page to load
            time.sleep(wait_time)
            
            return driver.page_source
            
        finally:
            driver.quit()
    
    def _get_beautifulsoup_preview(self, url, cookie_file, use_cookies):
        """Get page content using requests and BeautifulSoup"""
        session = requests.Session()
        
        # Load cookies if available
        if use_cookies and cookie_file:
            cookies = self._load_cookies(cookie_file)
            for cookie in cookies:
                session.cookies.set(cookie['name'], cookie['value'])
        
        response = session.get(url)
        response.raise_for_status()
        
        return response.text
    
    def _load_cookies(self, cookie_file):
        """Load cookies from pickle file"""
        try:
            with open(cookie_file.path, 'rb') as f:
                return pickle.load(f)
        except Exception:
            return []


class ElementInspectorView(APIView):
    """Inspect elements on the page"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, project_id):
        """Inspect element and return details"""
        project = get_object_or_404(Project, id=project_id, owner=request.user)
        serializer = ElementInspectorSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        selector = serializer.validated_data.get('selector')
        xpath = serializer.validated_data.get('xpath')
        
        try:
            if project.engine == 'selenium':
                elements = self._inspect_selenium_elements(
                    project.target_url, project.cookie_file, selector, xpath
                )
            else:
                elements = self._inspect_beautifulsoup_elements(
                    project.target_url, project.cookie_file, selector, xpath
                )
            
            return Response({
                'elements': elements,
                'count': len(elements)
            })
            
        except Exception as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def _inspect_selenium_elements(self, url, cookie_file, selector, xpath):
        """Inspect elements using Selenium"""
        options = Options()
        options.add_argument('--headless')
        options.add_argument('--no-sandbox')
        options.add_argument('--disable-dev-shm-usage')
        
        driver = webdriver.Chrome(options=options)
        elements = []
        
        try:
            driver.get(url)
            
            # Find elements
            if selector:
                web_elements = driver.find_elements(By.CSS_SELECTOR, selector)
            else:
                web_elements = driver.find_elements(By.XPATH, xpath)
            
            for element in web_elements[:10]:  # Limit to first 10 elements
                elements.append({
                    'tag': element.tag_name,
                    'text': element.text[:200],  # Limit text length
                    'attributes': {
                        attr: element.get_attribute(attr)
                        for attr in ['id', 'class', 'href', 'src', 'alt', 'title']
                        if element.get_attribute(attr)
                    },
                    'selector': self._generate_css_selector(element),
                    'xpath': self._generate_xpath(element)
                })
            
        finally:
            driver.quit()
        
        return elements
    
    def _inspect_beautifulsoup_elements(self, url, cookie_file, selector, xpath):
        """Inspect elements using BeautifulSoup"""
        session = requests.Session()
        response = session.get(url)
        soup = BeautifulSoup(response.text, 'html.parser')
        
        elements = []
        
        if selector:
            soup_elements = soup.select(selector)
        else:
            # BeautifulSoup doesn't support XPath, use CSS selector instead
            return []
        
        for element in soup_elements[:10]:  # Limit to first 10 elements
            elements.append({
                'tag': element.name,
                'text': element.get_text()[:200],  # Limit text length
                'attributes': dict(element.attrs),
                'selector': selector,
                'xpath': ''  # Cannot generate XPath with BeautifulSoup
            })
        
        return elements
    
    def _generate_css_selector(self, element):
        """Generate CSS selector for Selenium element"""
        # This is a simplified implementation
        return f"{element.tag_name}#{element.get_attribute('id')}" if element.get_attribute('id') else element.tag_name
    
    def _generate_xpath(self, element):
        """Generate XPath for Selenium element"""
        # This is a simplified implementation
        return f"//{element.tag_name}"


class WorkflowValidationView(APIView):
    """Validate workflow configuration"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, project_id):
        """Validate workflow"""
        project = get_object_or_404(Project, id=project_id, owner=request.user)
        serializer = WorkflowValidationSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        nodes = serializer.validated_data['nodes']
        connections = serializer.validated_data['connections']
        
        validation_errors = []
        warnings = []
        
        # Validate workflow structure
        node_ids = {node['id'] for node in nodes}
        
        # Check connections reference valid nodes
        for connection in connections:
            if connection['source'] not in node_ids:
                validation_errors.append(f"Connection references invalid source node: {connection['source']}")
            if connection['target'] not in node_ids:
                validation_errors.append(f"Connection references invalid target node: {connection['target']}")
        
        # Check for unreachable nodes
        connected_nodes = set()
        for connection in connections:
            connected_nodes.add(connection['source'])
            connected_nodes.add(connection['target'])
        
        start_nodes = [node for node in nodes if node.get('type') == 'start']
        if start_nodes:
            connected_nodes.add(start_nodes[0]['id'])
        
        for node in nodes:
            if node['id'] not in connected_nodes and node.get('type') != 'start':
                warnings.append(f"Node '{node.get('label', node['id'])}' is not connected to the workflow")
        
        return Response({
            'valid': len(validation_errors) == 0,
            'errors': validation_errors,
            'warnings': warnings
        })


class CookieUploadView(APIView):
    """Handle cookie file uploads"""
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    def post(self, request):
        """Upload cookie file"""
        serializer = CookieUploadSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        project_id = serializer.validated_data['project_id']
        cookie_file = serializer.validated_data['cookie_file']
        
        try:
            project = Project.objects.get(id=project_id, owner=request.user)
            
            # Validate pickle file
            try:
                cookie_file.seek(0)
                pickle.load(cookie_file)
                cookie_file.seek(0)
            except Exception:
                return Response({
                    'error': 'Invalid pickle file format'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            project.cookie_file = cookie_file
            project.save()
            
            return Response({
                'message': 'Cookie file uploaded successfully',
                'filename': cookie_file.name
            })
            
        except Project.DoesNotExist:
            return Response({
                'error': 'Project not found'
            }, status=status.HTTP_404_NOT_FOUND)
