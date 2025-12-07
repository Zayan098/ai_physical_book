# Research: Physical AI and Humanoid Robots Textbook

## Decision: Docusaurus Version and Setup
**Rationale**: Using Docusaurus v3 with React components for maximum flexibility and modern features. This version provides excellent support for documentation sites with advanced navigation, search, and theming capabilities.
**Alternatives considered**: Docusaurus v2, GitBook, MkDocs, Hugo - Docusaurus v3 chosen for its superior plugin ecosystem and React component support.

## Decision: Content Organization Structure
**Rationale**: Organizing content in 4 module directories with 5 lessons each as specified in the constitution. This creates a clear learning path while maintaining modularity.
**Alternatives considered**: Single flat structure vs. nested topic-based structure - module-based approach chosen to match the constitution requirements.

## Decision: Code Example Integration
**Rationale**: Including Python and ROS 2 code examples directly in Markdown files using fenced code blocks as specified in the constitution. For more complex examples, separate files in the `/examples` directory will be referenced.
**Alternatives considered**: External code repositories vs. inline code only - inline code with external examples chosen for better learning experience.

## Decision: Diagram and Visualization Approach
**Rationale**: Using Mermaid for simple diagrams and static images for complex visualizations. All diagrams will be embedded directly in the Markdown files or referenced from the `/static/img/diagrams/` directory.
**Alternatives considered**: PlantUML, Draw.io exports - Mermaid chosen for native Docusaurus support and version control compatibility.

## Decision: Build and Deployment Process
**Rationale**: Using Node.js with npm for building the Docusaurus site. The build process will be automated with scripts in the `/scripts` directory.
**Alternatives considered**: Static site generators vs. manual HTML - Docusaurus chosen for its built-in features like search, versioning, and responsive design.

## Decision: Documentation Standards Compliance
**Rationale**: All content will strictly follow the constitution's formatting standards including headings, code blocks, tables, callouts, and terminology consistency.
**Alternatives considered**: Flexible formatting vs. strict standards - Strict standards chosen to ensure consistency as required by the constitution.