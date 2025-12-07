# Docusaurus Organization API Contracts

## Content Organization API

### Get Navigation Structure
```
GET /api/navigation/{version?}
```

**Description**: Retrieve the hierarchical navigation structure for the documentation site

**Parameters**:
- version (string, optional): Documentation version (if versioning is enabled)

**Response**:
```json
{
  "version": "1.0.0",
  "navigation": {
    "items": [
      {
        "type": "category",
        "label": "Getting Started",
        "items": [
          {
            "type": "doc",
            "id": "intro",
            "label": "Introduction"
          },
          {
            "type": "category",
            "label": "Setup",
            "items": [
              {
                "type": "doc",
                "id": "getting-started/organization-basics",
                "label": "Organization Basics"
              }
            ]
          }
        ]
      }
    ]
  },
  "metadata": {
    "lastUpdated": "2025-12-07T10:00:00Z",
    "totalSections": 12,
    "totalPages": 45
  }
}
```

### Search with Organization Context
```
GET /api/search?q={query}&context={context?}
```

**Description**: Search content with optional organizational context

**Parameters**:
- q (string, required): Search query
- context (string, optional): Organizational context to narrow search

**Response**:
```json
{
  "query": "sidebar configuration",
  "context": "getting-started",
  "results": [
    {
      "id": "getting-started/sidebar-configuration",
      "title": "Sidebar Configuration",
      "content": "Learn how to configure your sidebar navigation...",
      "url": "/docs/getting-started/sidebar-configuration",
      "breadcrumbs": ["Getting Started", "Organization Basics", "Sidebar Configuration"],
      "relevance": 0.95
    }
  ],
  "metadata": {
    "totalResults": 1,
    "searchTime": 0.023
  }
}
```

### Get Breadcrumb Trail
```
GET /api/breadcrumbs/{docId}
```

**Description**: Get the breadcrumb trail for a specific document

**Parameters**:
- docId (string, required): Document identifier

**Response**:
```json
{
  "docId": "advanced/multi-organization-schemes",
  "breadcrumbs": [
    {
      "label": "Home",
      "url": "/"
    },
    {
      "label": "Advanced",
      "url": "/docs/advanced"
    },
    {
      "label": "Multi-Organization Schemes",
      "url": "/docs/advanced/multi-organization-schemes"
    }
  ]
}
```

### Get Related Content
```
GET /api/related/{docId}
```

**Description**: Get content related to the specified document based on organizational proximity

**Parameters**:
- docId (string, required): Document identifier

**Response**:
```json
{
  "docId": "getting-started/breadcrumbs-setup",
  "related": [
    {
      "id": "getting-started/sidebar-configuration",
      "title": "Sidebar Configuration",
      "url": "/docs/getting-started/sidebar-configuration",
      "relationship": "hierarchical-parent"
    },
    {
      "id": "getting-started/search-optimization",
      "title": "Search Optimization",
      "url": "/docs/getting-started/search-optimization",
      "relationship": "sibling"
    },
    {
      "id": "advanced/redirect-management",
      "title": "Redirect Management",
      "url": "/docs/advanced/redirect-management",
      "relationship": "organizational-context"
    }
  ]
}
```