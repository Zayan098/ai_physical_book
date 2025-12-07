---
title: Parameter Management and Configuration
sidebar_position: 5
description: Managing parameters and configuration in ROS 2 for Physical AI systems
---

# Lesson 4: Parameter Management and Configuration

## Overview

This lesson covers parameter management in ROS 2, which is crucial for configuring Physical AI systems. Parameters allow runtime configuration of nodes without recompilation, enabling flexible and adaptable robotic systems.

## Parameter Basics

Parameters in ROS 2 are key-value pairs that can be set at runtime. They support various data types including integers, floats, strings, booleans, and lists.

### Declaring Parameters

```python
import rclpy
from rclpy.node import Node

class ParameterNode(Node):
    def __init__(self):
        super().__init__('parameter_node')

        # Declare parameters with default values
        self.declare_parameter('control_frequency', 100)
        self.declare_parameter('max_velocity', 1.0)
        self.declare_parameter('robot_name', 'humanoid_robot')
        self.declare_parameter('safety_limits', [1.0, 2.0, 3.0])

        # Get parameter values
        self.freq = self.get_parameter('control_frequency').value
        self.max_vel = self.get_parameter('max_velocity').value
```

### Setting Parameters at Launch

Parameters can be set when launching nodes using launch files:

```python
from launch import LaunchDescription
from launch_ros.actions import Node

def generate_launch_description():
    return LaunchDescription([
        Node(
            package='my_package',
            executable='parameter_node',
            name='parameter_node',
            parameters=[
                {'control_frequency': 200},
                {'max_velocity': 2.0},
                {'robot_name': 'advanced_humanoid'},
                {'safety_limits': [2.0, 3.0, 4.0]}
            ]
        )
    ])
```

## YAML Parameter Files

Parameters can be organized in YAML files for better management:

```yaml
# config/robot_params.yaml
parameter_node:
  ros__parameters:
    control_frequency: 100
    max_velocity: 1.0
    robot_name: "humanoid_robot"
    safety_limits: [1.0, 2.0, 3.0]
    pid_gains:
      kp: 1.5
      ki: 0.5
      kd: 0.2
```

Loading parameters from YAML:

```python
from ament_index_python.packages import get_package_share_directory
import os

config = os.path.join(
    get_package_share_directory('my_package'),
    'config',
    'robot_params.yaml'
)

return LaunchDescription([
    Node(
        package='my_package',
        executable='parameter_node',
        name='parameter_node',
        parameters=[config]
    )
])
```

## Parameter Callbacks

Nodes can respond to parameter changes using callbacks:

```python
from rclpy.parameter import Parameter

class DynamicParameterNode(Node):
    def __init__(self):
        super().__init__('dynamic_parameter_node')
        self.declare_parameter('control_mode', 'position')

        # Set up parameter callback
        self.add_on_set_parameters_callback(self.parameter_callback)

        self.control_mode = self.get_parameter('control_mode').value

    def parameter_callback(self, params):
        for param in params:
            if param.name == 'control_mode' and param.type_ == Parameter.Type.STRING:
                self.get_logger().info(f'Control mode changed to: {param.value}')
                self.control_mode = param.value
                self.update_control_strategy()

        return SetParametersResult(successful=True)
```

## Parameter Namespaces

Parameters can be organized using namespaces for better organization:

```python
# Using parameter namespaces for different robot components
self.declare_parameter('left_leg.joint_limits', [0.5, 1.0])
self.declare_parameter('right_leg.joint_limits', [0.5, 1.0])
self.declare_parameter('head.pan_limits', [-1.57, 1.57])
```

## Advanced Parameter Management

### Parameter Validation

```python
def validate_and_set_parameter(self, name, value, min_val, max_val):
    if min_val <= value <= max_val:
        self.set_parameters([Parameter(name, Parameter.Type.DOUBLE, value)])
        return True
    else:
        self.get_logger().error(f'Parameter {name} value {value} out of range [{min_val}, {max_val}]')
        return False
```

### Parameter Synchronization

For Physical AI systems, it's often important to synchronize parameters across multiple nodes:

```python
# Publisher to notify other nodes of parameter changes
self.param_change_pub = self.create_publisher(String, 'parameter_changes', 10)

def notify_parameter_change(self, param_name, param_value):
    msg = String()
    msg.data = f"{param_name}={param_value}"
    self.param_change_pub.publish(msg)
```

## Best Practices for Physical AI Systems

1. **Safety Limits**: Always parameterize safety limits and validate them
2. **Default Values**: Provide sensible default values for all parameters
3. **Documentation**: Document all parameters with their units and ranges
4. **Validation**: Implement parameter validation to prevent unsafe configurations
5. **Persistence**: Consider persisting critical parameters across restarts
6. **Grouping**: Group related parameters logically using namespaces
7. **Monitoring**: Monitor parameter changes for debugging and safety

## Configuration Management Strategies

### 1. Hierarchical Configuration
- Default parameters in code
- Robot-specific parameters in YAML files
- Runtime parameters set via command line or services

### 2. Profile-based Configuration
Different parameter sets for different operational modes:
- Calibration mode parameters
- Normal operation parameters
- Emergency mode parameters

### 3. Component-based Configuration
Separate parameter files for different robot components:
- Locomotion parameters
- Manipulation parameters
- Perception parameters

This approach allows for flexible and maintainable configuration of complex Physical AI systems.