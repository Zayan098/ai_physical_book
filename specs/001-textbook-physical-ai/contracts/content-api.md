# Textbook API Contracts

## Content API

### Get Lesson Content
```
GET /api/lessons/{module}/{lesson}
```

**Description**: Retrieve the content of a specific lesson

**Parameters**:
- module (string): Module identifier (module-1-ros, module-2-mechanics, etc.)
- lesson (string): Lesson identifier (lesson-1-ros-foundations, etc.)

**Response**:
```json
{
  "id": "module-1-ros/lesson-1-ros-foundations",
  "title": "ROS 2 Foundations",
  "content": "# ROS 2 Foundations\n\n## Learning Objectives...",
  "objectives": [
    "Understand ROS 2 architecture",
    "Build nodes, topics, services"
  ],
  "codeExamples": [
    {
      "language": "python",
      "code": "import rclpy\nfrom rclpy.node import Node",
      "explanation": "Basic ROS 2 node import"
    }
  ],
  "metadata": {
    "module": "module-1-ros",
    "lessonNumber": 1,
    "estimatedTime": "30 minutes",
    "prerequisites": ["basic-python", "linux-command-line"]
  }
}
```

### Submit Exercise Answer
```
POST /api/exercises/{module}/{lesson}/submit
```

**Description**: Submit an answer to an exercise for validation

**Request**:
```json
{
  "exerciseId": "ros-node-creation",
  "answer": "The correct answer here",
  "userId": "user-123"
}
```

**Response**:
```json
{
  "exerciseId": "ros-node-creation",
  "isCorrect": true,
  "feedback": "Great job! You correctly created a ROS node.",
  "nextSteps": ["Try creating a publisher", "Move to the next lesson"]
}
```

### Get Progress
```
GET /api/users/{userId}/progress
```

**Description**: Get user progress through the textbook

**Response**:
```json
{
  "userId": "user-123",
  "completedLessons": [
    "module-1-ros/lesson-1-ros-foundations",
    "module-1-ros/lesson-2-nodes-topics-services"
  ],
  "currentModule": "module-1-ros",
  "currentLesson": "lesson-3-python-ros-bridge",
  "overallProgress": 0.15,
  "achievements": [
    {
      "id": "first-node",
      "name": "First Node Created",
      "description": "Successfully created your first ROS node",
      "date": "2025-12-07"
    }
  ]
}
```