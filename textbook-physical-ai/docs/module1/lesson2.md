---
title: Nodes, Topics, and Communication Patterns
sidebar_position: 3
description: Deep dive into ROS 2 communication mechanisms and patterns
---

# Lesson 2: Nodes, Topics, and Communication Patterns

## Overview

This lesson explores the fundamental communication mechanisms in ROS 2: nodes, topics, and their patterns. Understanding these concepts is essential for building effective Physical AI systems.

## Nodes in Depth

A node in ROS 2 is an instance of a computational process that uses ROS for communication. In Physical AI systems, nodes often represent:

- **Sensor Nodes**: Handle data acquisition from various sensors (cameras, LiDAR, IMU, etc.)
- **Processing Nodes**: Perform computations like perception, planning, or control
- **Actuator Nodes**: Interface with physical hardware to control robot movements

### Creating Nodes

```python
import rclpy
from rclpy.node import Node

class PhysicalAINode(Node):
    def __init__(self):
        super().__init__('physical_ai_node')
        # Initialize node components
        self.get_logger().info('Physical AI Node initialized')
```

## Topics and Publishers/Subscribers

Topics are named buses over which nodes exchange messages. The publish/subscribe pattern enables loose coupling between nodes.

### Publisher Example

```python
from sensor_msgs.msg import JointState
import math

class JointStatePublisher(Node):
    def __init__(self):
        super().__init__('joint_state_publisher')
        self.publisher_ = self.create_publisher(JointState, 'joint_states', 10)
        self.timer = self.create_timer(0.1, self.publish_joint_states)

    def publish_joint_states(self):
        msg = JointState()
        msg.name = ['hip_joint', 'knee_joint', 'ankle_joint']
        msg.position = [math.radians(0), math.radians(0), math.radians(0)]
        msg.header.stamp = self.get_clock().now().to_msg()
        self.publisher_.publish(msg)
```

### Subscriber Example

```python
from std_msgs.msg import Float64MultiArray

class JointController(Node):
    def __init__(self):
        super().__init__('joint_controller')
        self.subscription = self.create_subscription(
            Float64MultiArray,
            'joint_commands',
            self.listener_callback,
            10)

    def listener_callback(self, msg):
        # Process joint commands
        self.get_logger().info(f'Received joint commands: {msg.data}')
```

## Communication Patterns in Physical AI

### 1. Sensor Fusion Pattern
Multiple sensor nodes publish to a central fusion node:

```
Camera Node →
              → Fusion Node
LiDAR Node  →
```

### 2. Control Loop Pattern
Planning nodes publish commands to control nodes:

```
Trajectory Planner → Controller → Hardware Interface
```

### 3. Feedback Pattern
Sensors provide feedback to controllers:

```
Controller → Actuator → Robot → Sensor → Controller
```

## Quality of Service (QoS) Settings

QoS settings are crucial for Physical AI applications:

```python
from rclpy.qos import QoSProfile, ReliabilityPolicy, DurabilityPolicy

# For critical control messages
control_qos = QoSProfile(
    depth=1,
    reliability=ReliabilityPolicy.RELIABLE,
    durability=DurabilityPolicy.VOLATILE
)

# For sensor data where latest is most important
sensor_qos = QoSProfile(
    depth=5,
    reliability=ReliabilityPolicy.BEST_EFFORT,
    durability=DurabilityPolicy.VOLATILE
)
```

## Best Practices for Physical AI

1. **Modularity**: Design nodes to perform single, well-defined functions
2. **Latency**: Use appropriate QoS settings for real-time requirements
3. **Safety**: Implement proper error handling and node monitoring
4. **Scalability**: Design communication patterns that can handle increased loads
5. **Debugging**: Include appropriate logging and diagnostic topics