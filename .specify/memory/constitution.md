<!--
Sync Impact Report:
Version change: N/A → 1.0.0 (initial version)
Added sections: All sections for Physical AI and Humanoid Robotics textbook constitution
Removed sections: Original template placeholders
Templates requiring updates: N/A (this is the initial constitution)
Follow-up TODOs: None
-->
# Physical AI and Humanoid Robots Textbook Constitution

## Purpose of This Constitution

This constitution ensures that the textbook is:

Consistent in structure

Readable in Markdown

Compatible with Docusaurus

Modular and expandable

Technically accurate

Safe and ethical

Every contributor must strictly follow the standards below.

## Book Purpose & Scope

### Purpose

To provide a complete, modern, and practical learning pathway for understanding Physical AI, humanoid robotics, robot simulations, and the AI–robot interaction stack.

### Scope

ROS 2 and robot middleware

Humanoid modeling, URDF, simulation

Digital twins in Gazebo & Unity

Vision, sensors, perception

NVIDIA Isaac Sim for AI-robot training

Vision-Language-Action robot pipelines

Voice-driven humanoid control

A full robotic capstone system

## Overall Learning Outcomes

Learners completing the textbook will be able to:

### Technical Skills

Build and run humanoid robotics software using ROS 2

Simulate physics and environments using Gazebo/Unity

Run photoreal simulations and synthetic training in Isaac Sim

Use voice + LLMs to generate robotic actions

### Cognitive Skills

Understand Physical AI principles

Connect perception → reasoning → robot action

### Practical Skills

Deploy a full Vision-Language-Action system

Complete a humanoid robot task end-to-end

## Standard Book Structure

The book must contain:

4 Modules
Each module = 5 lessons
Each lesson = explanation + examples + diagrams + code

## Module Structure Template

Each module must include:

1. Module Purpose

A short paragraph describing the goal of the module.

2. Module Learning Outcomes

3–6 bullet points.

3. Five Lessons

Each lesson must include:

Lesson Title

1–2 paragraph explanation

Code examples (Python/ROS 2)

Tables or diagrams if needed

Mini practical recommendation

## The Four Modules (Official Structure)

Below is the exact module + lesson structure that all contributors must follow.

### 📦 Module 1: The Robotic Nervous System (ROS 2)

#### Module Purpose

Teach the fundamentals of ROS 2 as the middleware layer that powers humanoid robot communication and control.

#### Module Learning Outcomes

Understand ROS 2 architecture

Build nodes, topics, services

Connect AI agents using rclpy

Describe humanoid robots using URDF

#### Lessons

Middleware for Robot Control

ROS 2 Nodes, Topics, and Services

Bridging Python Agents to ROS Controllers (rclpy)

Understanding URDF for Humanoids

Sensor & Actuator Integration in ROS 2

### 📦 Module 2: The Digital Twin (Gazebo & Unity)

#### Module Purpose

Teach physics simulation, environment creation, and digital twin development.

#### Module Learning Outcomes

Build simulation environments

Run physics, gravity, collisions

Integrate high-fidelity Unity rendering

Simulate sensors

#### Lessons

Physics Simulation & Environment Building

Simulating Gravity & Collisions in Gazebo

High-Fidelity Rendering & HRI in Unity

Simulating LiDAR, Depth Cameras, IMUs

Synchronizing Digital Twins With ROS 2

### 📦 Module 3: The AI-Robot Brain (NVIDIA Isaac™)

#### Module Purpose

Introduce advanced robotics AI training and perception using NVIDIA Isaac.

#### Module Learning Outcomes

Run photoreal Isaac Sim

Generate synthetic data

Use Isaac ROS for VSLAM

Implement navigation for humanoids

#### Lessons

Advanced Perception & Training (Overview)

Isaac Sim & Synthetic Data Generation

Isaac ROS: VSLAM & Navigation

Nav2: Path Planning for Humanoids

Behavior Trees for Task Execution

### 📦 Module 4: Vision–Language–Action (VLA)

#### Module Purpose

Combine voice, vision, and AI planning into a robotic execution pipeline.

#### Module Learning Outcomes

Use Whisper for voice commands

Translate language into robot actions

Build a VLA robot pipeline

Complete an end-to-end humanoid task

#### Lessons

Convergence of LLMs & Robotics

Voice-to-Action (OpenAI Whisper)

Cognitive Planning With LLMs

Vision + Action Execution Pipelines

Capstone: Autonomous Humanoid Task

## Markdown Formatting Standards (Required)

### Headings
# Module Title
## Lesson Title
### Subsection
#### Minor Subsection

### Code Blocks

Use fenced blocks:

```python
import rclpy
```

### Tables
| Term | Definition |
|------|------------|

### Callouts (Docusaurus)
:::info
Helpful note here.
:::

### Diagrams

Encouraged using Mermaid:

```mermaid
flowchart TD
A[Sensors] --> B[ROS Node]
```

## Humanoid Robotics Terminology Standards

Use consistent terms:

| Correct Term | Use |
|--------------|-----|
| Humanoid robot | Always (avoid "android") |
| URDF | XML robot model |
| Digital twin | Simulation mirror of robot |
| VLA | Vision-Language-Action system |
| Nodes | ROS 2 compute units |

Do not mix synonyms.

## Ethical, Safety & Compliance Standards

Never encourage unsafe robot operation

Mention robot safety rules when discussing control

Follow ISO 10218 & ISO/TS 15066 guidelines

Treat AI responsibly

Avoid harmful or dual-use designs

## Citation & Reference Rules

Use APA 7th Edition:

Example Book:

Katz, D. (2020). Modern Robotics. MIT Press.


In-text:

(Katz, 2020)

## Docusaurus Folder & File Naming Rules

### Folder Structure
```
docs/
  constitution.md
  module-1/
  module-2/
  module-3/
  module-4/
static/
```

### File Naming

Use kebab-case:

middleware-for-robot-control.md
rclpy-bridge.md
digital-twin-sensors.md
vla-capstone.md

## Version Control Policy

### Git Branching

main → stable

dev → work-in-progress

### Commit Style
type: short description


Example:

docs: added URDF chapter

### Reviews

All major updates require peer review.

## Final Requirements for Contributors

Every contributor must follow:

✔ The module & lesson structure
✔ Markdown formatting standards
✔ Terminology consistency
✔ Ethical & safety rules
✔ Docusaurus file naming rules
✔ Code accuracy and tested examples

## Governance

This constitution supersedes all other practices. All contributors must verify compliance with these standards. Complexity must be justified. Use this constitution as the primary guidance for all textbook development.

**Version**: 1.0.0 | **Ratified**: 2025-12-07 | **Last Amended**: 2025-12-07