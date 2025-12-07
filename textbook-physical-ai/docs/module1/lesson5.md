---
title: Launch Files and System Composition
sidebar_position: 6
description: Organizing and launching complex ROS 2 systems for Physical AI applications
---

# Lesson 5: Launch Files and System Composition

## Overview

This lesson covers launch files and system composition in ROS 2, essential for managing complex Physical AI systems with multiple interconnected nodes. Launch files allow you to start multiple nodes with specific configurations simultaneously.

## Launch System Fundamentals

Launch files in ROS 2 use Python scripts to define and configure the nodes that make up your robotic system. This is particularly important for Physical AI systems that typically involve many interconnected components.

### Basic Launch File

```python
from launch import LaunchDescription
from launch_ros.actions import Node

def generate_launch_description():
    return LaunchDescription([
        Node(
            package='my_package',
            executable='controller_node',
            name='joint_controller',
            parameters=[
                {'control_frequency': 100},
                {'robot_description': 'path/to/robot.urdf'}
            ],
            remappings=[
                ('/joint_commands', '/robot/joint_commands'),
                ('/joint_states', '/robot/joint_states')
            ]
        )
    ])
```

## Advanced Launch Features

### Conditional Launch

```python
from launch import LaunchDescription, LaunchContext
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration
from launch.conditions import IfCondition

def generate_launch_description():
    # Declare launch arguments
    use_sim_time = LaunchConfiguration('use_sim_time')
    launch_arg = DeclareLaunchArgument(
        'use_sim_time',
        default_value='false',
        description='Use simulation time if true'
    )

    return LaunchDescription([
        launch_arg,
        Node(
            package='my_package',
            executable='physical_ai_node',
            name='physical_ai_node',
            parameters=[{'use_sim_time': use_sim_time}],
            condition=IfCondition(use_sim_time)
        )
    ])
```

### Composable Nodes (Components)

For better performance, ROS 2 allows running multiple nodes in the same process:

```python
from launch import LaunchDescription
from launch_ros.actions import ComposableNodeContainer
from launch_ros.descriptions import ComposableNode

def generate_launch_description():
    container = ComposableNodeContainer(
        name='perception_container',
        namespace='',
        package='rclcpp_components',
        executable='component_container',
        composable_node_descriptions=[
            ComposableNode(
                package='image_proc',
                plugin='image_proc::RectifyNode',
                name='rectify_node'
            ),
            ComposableNode(
                package='my_perception_pkg',
                plugin='my_perception_pkg::FeatureExtraction',
                name='feature_extraction_node'
            )
        ]
    )

    return LaunchDescription([container])
```

## Launch File Best Practices for Physical AI

### 1. Modular Launch Files

Create separate launch files for different system components:

```python
# launch/robot_control.launch.py
from launch import LaunchDescription
from launch.actions import IncludeLaunchDescription
from launch.launch_description_sources import PythonLaunchDescriptionSource
from ament_index_python.packages import get_package_share_directory
import os

def generate_launch_description():
    ld = LaunchDescription()

    # Include other launch files
    control_launch_file = os.path.join(
        get_package_share_directory('robot_control'),
        'launch',
        'controllers.launch.py'
    )

    ld.add_action(IncludeLaunchDescription(
        PythonLaunchDescriptionSource(control_launch_file)
    ))

    return ld
```

### 2. Parameter Organization

```python
# launch/physical_ai_system.launch.py
from ament_index_python.packages import get_package_share_directory
import os

def generate_launch_description():
    # Get parameter file paths
    robot_config = os.path.join(
        get_package_share_directory('physical_ai_bringup'),
        'config',
        'robot.yaml'
    )

    controller_config = os.path.join(
        get_package_share_directory('physical_ai_bringup'),
        'config',
        'controllers.yaml'
    )

    return LaunchDescription([
        Node(
            package='robot_control',
            executable='controller_manager',
            parameters=[robot_config, controller_config]
        )
    ])
```

### 3. Remapping for System Integration

```python
Node(
    package='my_perception_pkg',
    executable='object_detector',
    name='object_detector',
    remappings=[
        ('/camera/image_raw', '/front_camera/image_raw'),
        ('/detected_objects', '/perception/detected_objects')
    ]
)
```

## System Monitoring and Management

### Lifecycle Nodes

For Physical AI systems, lifecycle nodes provide better control over system state:

```python
from launch import LaunchDescription
from launch_ros.actions import LifecycleNode

def generate_launch_description():
    return LaunchDescription([
        LifecycleNode(
            package='my_pkg',
            executable='lifecycle_node',
            name='lifecycle_node',
            namespace='',
            parameters=[{'use_sim_time': False}]
        )
    ])
```

### Launch Event Handlers

```python
from launch.actions import RegisterEventHandler
from launch.event_handlers import OnProcessExit
from launch_ros.actions import Node

def generate_launch_description():
    controller_node = Node(
        package='controller_manager',
        executable='spawner',
        arguments=['joint_trajectory_controller', '-c', '/controller_manager']
    )

    robot_state_publisher_node = Node(
        package='robot_state_publisher',
        executable='robot_state_publisher',
        parameters=[{'robot_description': 'path/to/robot.urdf'}]
    )

    # Start controller after robot state publisher is running
    delay_controller_spawner_after_robot_state_publisher = RegisterEventHandler(
        event_handler=OnProcessExit(
            target_action=robot_state_publisher_node,
            on_exit=[controller_node],
        )
    )

    return LaunchDescription([
        robot_state_publisher_node,
        delay_controller_spawner_after_robot_state_publisher
    ])
```

## Physical AI System Architecture Patterns

### 1. Hierarchical Launch Structure

```
main_system.launch.py
├── perception.launch.py
├── control.launch.py
├── navigation.launch.py
└── safety.launch.py
```

### 2. Mode-based Launch

Different launch files for different operational modes:
- `calibration_mode.launch.py`
- `normal_operation.launch.py`
- `emergency_stop.launch.py`

### 3. Component-based Launch

Separate launch files for different robot components:
- `locomotion.launch.py`
- `manipulation.launch.py`
- `perception.launch.py`

## Debugging and Profiling Launch Files

### Launch File Debugging

```bash
# Launch with debugging output
ros2 launch my_package my_launch_file.launch.py --debug

# Launch with verbose output
ros2 launch my_package my_launch_file.launch.py --log-level info
```

### Performance Considerations

1. **Process Management**: Use composable nodes for components that need low latency
2. **Resource Allocation**: Consider CPU and memory requirements when designing launch files
3. **Startup Order**: Ensure dependencies are started before dependent nodes
4. **Monitoring**: Include diagnostic nodes in launch files

## Safety and Reliability

For Physical AI systems, launch files should include:

1. **Safety Nodes**: Emergency stop, collision detection
2. **Monitoring**: Diagnostic aggregators, health monitors
3. **Fallbacks**: Default configurations if primary systems fail
4. **Logging**: Comprehensive logging for debugging and analysis

This comprehensive approach to launch files ensures that Physical AI systems can be reliably deployed, monitored, and maintained in real-world applications.