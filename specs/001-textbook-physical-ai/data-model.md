# Data Model: Physical AI and Humanoid Robots Textbook

## Content Entities

### Module
- **name**: String (required) - The module title following the constitution structure
- **description**: String (required) - Brief paragraph describing the module purpose
- **learningOutcomes**: Array<String> (required) - 3-6 bullet points of learning outcomes
- **lessons**: Array<Lesson> (required) - Collection of 5 lessons
- **order**: Integer (required) - Module sequence (1-4)

### Lesson
- **title**: String (required) - Lesson name in kebab-case for file naming
- **description**: String (required) - 1-2 paragraph explanation of the lesson content
- **objectives**: Array<String> (required) - Specific learning objectives
- **content**: String (required) - Main lesson content in Markdown format
- **codeExamples**: Array<CodeExample> (optional) - Code examples for the lesson
- **diagrams**: Array<Diagram> (optional) - Diagrams and visualizations
- **exercises**: Array<Exercise> (optional) - Hands-on mini exercises
- **quiz**: Quiz (optional) - Assessment with 3-5 MCQs

### CodeExample
- **language**: String (required) - Programming language (python, bash, etc.)
- **code**: String (required) - The actual code content
- **explanation**: String (optional) - Explanation of the code functionality
- **file**: String (optional) - Path to external code file

### Diagram
- **type**: String (required) - Diagram type (mermaid, image, table)
- **content**: String (required) - Diagram definition or image path
- **caption**: String (optional) - Description of the diagram

### Exercise
- **title**: String (required) - Exercise name
- **description**: String (required) - Detailed exercise instructions
- **difficulty**: String (required) - Level (beginner, intermediate, advanced)
- **expectedOutcome**: String (required) - What the student should achieve

### Quiz
- **questions**: Array<Question> (required) - Collection of 3-5 questions
- **passingScore**: Integer (required) - Minimum correct answers needed

### Question
- **type**: String (required) - Question type (multiple-choice, true-false, short-answer)
- **questionText**: String (required) - The actual question
- **options**: Array<String> (for multiple-choice) - Possible answers
- **correctAnswer**: String (required) - The correct answer
- **explanation**: String (optional) - Explanation of the correct answer

## Validation Rules

### Module Validation
- Must have exactly 4 modules as per constitution
- Each module must have 3-6 learning outcomes
- Each module must contain exactly 5 lessons
- Module names must match constitution specifications

### Lesson Validation
- Each lesson must contain learning objectives
- Each lesson must include code examples (Python/ROS 2 as specified)
- Each lesson must have 1-2 paragraphs of explanation
- Each lesson must include tables, diagrams, or other visual elements
- Each lesson must have a mini practical recommendation
- File names must follow kebab-case convention

### Content Validation
- All content must be in Markdown format
- All terminology must follow the constitution standards
- All code examples must be in Python or ROS 2 as specified
- All safety and ethical guidelines must be included

## Relationships

```
Textbook (1) -> (4) Modules
Module (1) -> (5) Lessons
Lesson (1) -> (0..n) CodeExamples
Lesson (1) -> (0..n) Diagrams
Lesson (1) -> (0..n) Exercises
Lesson (1) -> (0..1) Quiz
Quiz (1) -> (3..5) Questions
```