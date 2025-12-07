---
title: ROS 2 Architecture and Concepts
sidebar_position: 2
description: Understanding the core architecture and concepts of ROS 2
---

# Lesson 1: ROS 2 Architecture and Concepts

## Overview

This lesson introduces the fundamental architecture of ROS 2 and explains how it differs from ROS 1. Understanding the architecture is crucial for effectively designing Physical AI systems.

## Key Concepts

### Nodes
In ROS 2, a node is a process that performs computation. Nodes are the fundamental building blocks of a ROS system. In Physical AI applications, nodes might represent:

- Sensor drivers
- Control algorithms
- Perception systems
- Planning modules

### Topics and Messages
Topics enable asynchronous communication between nodes through a publish/subscribe model. Messages are the data structures exchanged between nodes.

```python
# Example: Creating a publisher in ROS 2
import rclpy
from rclpy.node import Node
from std_msgs.msg import String

class MinimalPublisher(Node):
    def __init__(self):
        super().__init__('minimal_publisher')
        self.publisher_ = self.create_publisher(String, 'topic', 10)
        timer_period = 0.5  # seconds
        self.timer = self.create_timer(timer_period, self.timer_callback)
        self.i = 0

    def timer_callback(self):
        msg = String()
        msg.data = 'Hello World: %d' % self.i
        self.publisher_.publish(msg)
        self.get_logger().info('Publishing: "%s"' % msg.data)
        self.i += 1
```

### Services
Services provide synchronous request/response communication between nodes, useful for operations that require immediate responses.

### Actions
Actions are used for long-running tasks that require feedback and the ability to cancel operations.

## DDS (Data Distribution Service)

ROS 2 uses DDS as its underlying communication middleware, providing:

- **Quality of Service (QoS)**: Configurable policies for reliability, durability, and other communication aspects
- **Discovery**: Automatic discovery of nodes in the network
- **Language Independence**: Support for multiple programming languages
- **Platform Independence**: Works across different operating systems and hardware platforms

## Practical Application in Physical AI

In Physical AI and humanoid robotics, this architecture enables:

1. **Modular Design**: Different components (perception, planning, control) can be developed independently
2. **Scalability**: Additional sensors or computational units can be easily integrated
3. **Fault Tolerance**: Components can be restarted independently without affecting the entire system
4. **Distributed Computing**: Processing can be distributed across multiple computers