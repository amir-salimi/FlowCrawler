from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'executions', views.WorkflowExecutionViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('projects/<int:project_id>/run/', views.RunWorkflowView.as_view(), name='run-workflow'),
    path('executions/<int:execution_id>/stop/', views.StopExecutionView.as_view(), name='stop-execution'),
    path('executions/<int:execution_id>/results/', views.ExecutionResultsView.as_view(), name='execution-results'),
    path('executions/<int:execution_id>/csv/', views.ExportCSVView.as_view(), name='export-csv'),
    path('executions/<int:execution_id>/json/', views.ExportJSONView.as_view(), name='export-json'),
    path('executions/<int:execution_id>/send/', views.SendResultsView.as_view(), name='send-results'),
] 