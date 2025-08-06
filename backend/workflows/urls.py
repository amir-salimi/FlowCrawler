from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'projects', views.ProjectViewSet)
router.register(r'workflows', views.WorkflowViewSet)
router.register(r'nodes', views.WorkflowNodeViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('projects/<int:project_id>/preview/', views.PagePreviewView.as_view(), name='page-preview'),
    path('projects/<int:project_id>/elements/', views.ElementInspectorView.as_view(), name='element-inspector'),
    path('projects/<int:project_id>/validate/', views.WorkflowValidationView.as_view(), name='workflow-validation'),
    path('upload-cookies/', views.CookieUploadView.as_view(), name='upload-cookies'),
] 