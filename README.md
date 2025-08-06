# Visual Web Crawling Platform

A comprehensive web application that allows users with no programming knowledge to visually create, edit, execute, and manage advanced data extraction (crawling) workflows for external websites.

## 🚀 Features

### Core Functionality
- **Visual Workflow Builder**: Drag-and-drop interface for creating extraction workflows
- **Dual Engine Support**: Choose between BeautifulSoup (static) and Selenium (dynamic) engines
- **Interactive Element Selection**: Click on page elements to select and extract data
- **Real-time Preview**: See extracted data at every stage of the workflow
- **Conditional Logic**: Visual `if`, `else`, `try`, `except` nodes for robust workflows
- **Loop Support**: For-each and while loops for iterating over data
- **Error Handling**: Built-in error handling with fallback options

### Authentication & User Management
- **Secure Authentication**: Django-based user authentication and authorization
- **User-specific Projects**: Each user can create and manage their own projects
- **Project Dashboard**: Overview of all projects with execution history

### Advanced Features
- **Cookie Support**: Upload and use `.pkl` cookie files for authenticated sessions
- **Multiple Output Formats**: 
  - Interactive data table view
  - JSON API endpoint
  - CSV file download
  - Custom HTTP requests to external endpoints
- **Execution Monitoring**: Real-time execution status and detailed logs
- **Result Management**: Store, view, and export execution results

## 🏗️ System Architecture

```
┌─────────────────┐    REST API    ┌─────────────────┐
│   React SPA     │◄──────────────►│  Django Backend │
│                 │                │                 │
│ • Material-UI   │                │ • REST Framework│
│ • React Router  │                │ • Authentication│
│ • Axios         │                │ • PostgreSQL    │
│ • React Flow    │                │ • Celery        │
└─────────────────┘                └─────────────────┘
                                           │
                                           ▼
                                   ┌─────────────────┐
                                   │ Crawling Engine │
                                   │                 │
                                   │ • BeautifulSoup │
                                   │ • Selenium      │
                                   │ • Chrome Driver │
                                   └─────────────────┘
```

## 📋 Prerequisites

- **Python 3.8+**
- **Node.js 14+**
- **Chrome/Chromium** (for Selenium)
- **ChromeDriver** (automatically managed)

## 🛠️ Installation

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd crawling
   ```

2. **Set up Python virtual environment**
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install Python dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up the database**
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

5. **Create a superuser**
   ```bash
   python manage.py createsuperuser
   ```

6. **Start the Django development server**
   ```bash
   python manage.py runserver 0.0.0.0:8000
   ```

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd ../frontend
   ```

2. **Install Node.js dependencies**
   ```bash
   npm install
   ```

3. **Start the React development server**
   ```bash
   npm start
   ```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000/api
- **Django Admin**: http://localhost:8000/admin

## 🎯 Usage Guide

### 1. Getting Started

1. **Register/Login**: Create a new account or login with existing credentials
2. **Create Project**: Click the "+" button to create a new crawling project
3. **Configure Project**: 
   - Enter project name and description
   - Set target URL
   - Choose crawling engine (BeautifulSoup or Selenium)

### 2. Building Workflows

1. **Open Workflow Editor**: Click "Edit" on a project card
2. **Visual Builder**: Use the drag-and-drop interface to:
   - Add extraction nodes
   - Configure selectors (CSS or XPath)
   - Set up conditional logic
   - Add loops and iterations
   - Define output formats

### 3. Running Workflows

1. **Execute**: Click "Run" on any project
2. **Monitor**: Watch real-time execution status
3. **View Results**: See extracted data in multiple formats
4. **Export**: Download as CSV or JSON
5. **Send Data**: Configure HTTP requests to send results to external APIs

### 4. Advanced Features

#### Cookie Authentication
- Upload `.pkl` cookie files for authenticated sessions
- Useful for accessing login-protected content

#### Element Inspection
- Click on page elements to automatically generate selectors
- Preview extraction results before running full workflow

#### Error Handling
- Add try/catch blocks to handle extraction errors
- Define fallback actions for failed extractions

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the backend directory:

```env
SECRET_KEY=your-secret-key-here
DEBUG=True
DATABASE_URL=sqlite:///db.sqlite3
SELENIUM_HEADLESS=True
SELENIUM_WEBDRIVER_PATH=/usr/bin/chromedriver
```

### Frontend Configuration

Create a `.env` file in the frontend directory:

```env
REACT_APP_API_URL=http://localhost:8000/api
```

## 📁 Project Structure

```
crawling/
├── backend/                 # Django backend
│   ├── authentication/     # User authentication app
│   ├── workflows/          # Workflow management app
│   ├── execution/          # Workflow execution app
│   ├── crawling_backend/   # Django project settings
│   └── requirements.txt    # Python dependencies
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── contexts/       # React contexts (Auth, API)
│   │   └── App.js         # Main App component
│   └── package.json       # Node.js dependencies
└── README.md              # This file
```

## 🔌 API Documentation

### Authentication Endpoints
- `POST /api/auth/register/` - User registration
- `POST /api/auth/login/` - User login
- `POST /api/auth/logout/` - User logout
- `GET /api/auth/profile/` - Get user profile

### Project Management
- `GET /api/workflows/projects/` - List projects
- `POST /api/workflows/projects/` - Create project
- `GET /api/workflows/projects/{id}/` - Get project details
- `PUT /api/workflows/projects/{id}/` - Update project
- `DELETE /api/workflows/projects/{id}/` - Delete project

### Workflow Execution
- `POST /api/execution/projects/{id}/run/` - Run workflow
- `GET /api/execution/executions/` - List executions
- `GET /api/execution/executions/{id}/results/` - Get results
- `GET /api/execution/executions/{id}/csv/` - Export CSV
- `GET /api/execution/executions/{id}/json/` - Export JSON

## 🧪 Testing

### Backend Tests
```bash
cd backend
python manage.py test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 🐛 Troubleshooting

### Common Issues

1. **Chrome Driver Issues**
   ```bash
   # Install ChromeDriver
   sudo apt-get install chromium-chromedriver
   ```

2. **Port Already in Use**
   ```bash
   # Kill process on port 8000
   sudo lsof -t -i:8000 | xargs kill -9
   ```

3. **Node.js Version Issues**
   ```bash
   # Use Node Version Manager
   nvm install 18
   nvm use 18
   ```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support, please open an issue on GitHub or contact the development team.

---

**Built with ❤️ using Django and React** 