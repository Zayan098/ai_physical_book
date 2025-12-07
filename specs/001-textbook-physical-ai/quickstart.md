# Quickstart Guide: Physical AI and Humanoid Robots Textbook

## Prerequisites

Before you begin developing content for the Physical AI and Humanoid Robots textbook, ensure you have the following installed:

- Node.js (version 18 or higher)
- npm or yarn package manager
- Git for version control
- A code editor (VS Code recommended)
- Basic knowledge of Markdown syntax
- Understanding of ROS 2 concepts (for technical content)

## Setup Instructions

### 1. Clone the Repository
```bash
git clone <repository-url>
cd <repository-name>
```

### 2. Install Dependencies
```bash
npm install
# or
yarn install
```

### 3. Verify Docusaurus Installation
```bash
npx docusaurus --version
```

## Development Workflow

### 1. Create a New Branch
```bash
git checkout -b feature/module1-lesson1
```

### 2. Start the Development Server
```bash
npm run start
# or
yarn start
```

### 3. Create New Lesson Content
Create a new Markdown file in the appropriate module directory:
```text
docs/module-1-ros/lesson-1-ros-foundations.md
```

### 4. Follow the Lesson Template
Each lesson must contain:

```markdown
---
title: Lesson Title
description: Brief description of the lesson
tags: [ros2, python, fundamentals]
---

# Lesson Title

## Learning Objectives
- Objective 1
- Objective 2
- Objective 3

## Introduction
1-2 paragraph explanation of the lesson topic.

## Main Content
Detailed explanation with:
- Code examples (using Python/ROS 2)
- Tables for important information
- Diagrams (Mermaid or static images)
- Mini practical recommendations

## Hands-on Exercise
Practical activity for students to reinforce learning.

## Summary
Key takeaways from the lesson.

## Quiz
Multiple choice questions to test understanding.
```

## Content Standards

### Markdown Formatting
- Use `#` for module titles
- Use `##` for lesson titles
- Use `###` for subsections
- Use `####` for minor subsections

### Code Examples
```python
import rclpy
from rclpy.node import Node

class MinimalPublisher(Node):
    def __init__(self):
        super().__init__('minimal_publisher')
        # Code content here
```

### Tables
```markdown
| Term | Definition |
|------|------------|
| ROS 2 | Robot Operating System version 2 |
```

### Callouts
```markdown
:::info
Helpful note here.
:::

:::caution
Safety warning here.
:::
```

### Diagrams
```mermaid
flowchart TD
A[Sensors] --> B[ROS Node]
B --> C[Actuators]
```

## File Naming Convention
- Use lowercase letters
- Use hyphens to separate words (kebab-case)
- Follow the pattern: `lesson-{number}-{topic}.md`

Examples:
- `lesson-1-ros-foundations.md`
- `lesson-3-python-ros-bridge.md`
- `lesson-5-full-urdf-build.md`

## Building the Site
To build the static site for deployment:
```bash
npm run build
# or
yarn build
```

## Deployment
After building, the site can be deployed to GitHub Pages, Netlify, or any static hosting service.

## Contributing Guidelines
1. Follow the module and lesson structure specified in the constitution
2. Maintain terminology consistency
3. Include safety and ethical considerations
4. Test all code examples
5. Follow commit style: `docs: added lesson on {topic}`