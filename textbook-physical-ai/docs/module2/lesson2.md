---
title: URDF Structure and Components
sidebar_position: 3
description: Detailed exploration of URDF (Unified Robot Description Format) structure and components
---

# Lesson 2: URDF Structure and Components

## Overview

This lesson provides a comprehensive look at the Unified Robot Description Format (URDF), the standard XML-based format for representing robot models in ROS. URDF is essential for defining the physical and visual properties of robots in Physical AI applications.

## URDF Fundamentals

URDF (Unified Robot Description Format) is an XML format that describes robots. It contains information about:
- Links: Rigid bodies that make up the robot
- Joints: Connections between links
- Visual and collision properties
- Inertial properties
- Transmission information for actuators

### Basic URDF Structure

```xml
<?xml version="1.0"?>
<robot name="my_robot">
  <!-- Links define rigid bodies -->
  <link name="base_link">
    <!-- Visual properties for display -->
    <visual>
      <origin xyz="0 0 0" rpy="0 0 0"/>
      <geometry>
        <cylinder radius="0.1" length="0.2"/>
      </geometry>
      <material name="blue">
        <color rgba="0 0 1 1"/>
      </material>
    </visual>

    <!-- Collision properties for physics simulation -->
    <collision>
      <origin xyz="0 0 0" rpy="0 0 0"/>
      <geometry>
        <cylinder radius="0.1" length="0.2"/>
      </geometry>
    </collision>

    <!-- Inertial properties for dynamics -->
    <inertial>
      <origin xyz="0 0 0" rpy="0 0 0"/>
      <mass value="1.0"/>
      <inertia ixx="0.1" ixy="0" ixz="0" iyy="0.1" iyz="0" izz="0.1"/>
    </inertial>
  </link>

  <!-- Joints connect links -->
  <joint name="base_to_wheel" type="continuous">
    <parent link="base_link"/>
    <child link="wheel_link"/>
    <origin xyz="0 0.1 0" rpy="0 0 0"/>
    <axis xyz="0 1 0"/>
  </joint>

  <link name="wheel_link">
    <visual>
      <geometry>
        <cylinder radius="0.05" length="0.05"/>
      </geometry>
    </visual>
    <collision>
      <geometry>
        <cylinder radius="0.05" length="0.05"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="0.5"/>
      <inertia ixx="0.01" ixy="0" ixz="0" iyy="0.01" iyz="0" izz="0.02"/>
    </inertial>
  </link>
</robot>
```

## Link Components

### Visual Elements

Visual elements define how the robot appears in simulation and visualization tools:

```xml
<visual>
  <origin xyz="0 0 0.1" rpy="0 0 0"/>
  <geometry>
    <!-- Different geometry types -->
    <box size="0.1 0.1 0.1"/>
    <!-- <cylinder radius="0.05" length="0.1"/> -->
    <!-- <sphere radius="0.05"/> -->
    <!-- <mesh filename="package://my_robot/meshes/link.stl"/> -->
  </geometry>
  <material name="red">
    <color rgba="1 0 0 1"/>
  </material>
</visual>
```

### Collision Elements

Collision elements define the collision geometry used in physics simulation:

```xml
<collision>
  <origin xyz="0 0 0.1" rpy="0 0 0"/>
  <geometry>
    <!-- Often simplified compared to visual geometry for performance -->
    <cylinder radius="0.05" length="0.1"/>
  </geometry>
</collision>
```

### Inertial Elements

Inertial elements define the mass properties needed for dynamics simulation:

```xml
<inertial>
  <origin xyz="0 0 0.1" rpy="0 0 0"/>
  <mass value="0.5"/>
  <inertia ixx="0.01" ixy="0" ixz="0" iyy="0.01" iyz="0" izz="0.02"/>
</inertial>
```

## Joint Components

### Joint Types

URDF supports several joint types:

```xml
<!-- Fixed joint (no movement) -->
<joint name="fixed_joint" type="fixed">
  <parent link="parent_link"/>
  <child link="child_link"/>
  <origin xyz="0.1 0 0" rpy="0 0 0"/>
</joint>

<!-- Revolute joint (rotational) -->
<joint name="revolute_joint" type="revolute">
  <parent link="parent_link"/>
  <child link="child_link"/>
  <origin xyz="0 0 0.1" rpy="0 0 0"/>
  <axis xyz="0 0 1"/>
  <limit lower="-1.57" upper="1.57" effort="100" velocity="1"/>
</joint>

<!-- Continuous joint (unlimited rotation) -->
<joint name="continuous_joint" type="continuous">
  <parent link="parent_link"/>
  <child link="child_link"/>
  <origin xyz="0 0 0.1" rpy="0 0 0"/>
  <axis xyz="0 0 1"/>
</joint>

<!-- Prismatic joint (linear) -->
<joint name="prismatic_joint" type="prismatic">
  <parent link="parent_link"/>
  <child link="child_link"/>
  <origin xyz="0 0 0.1" rpy="0 0 0"/>
  <axis xyz="0 0 1"/>
  <limit lower="0" upper="0.1" effort="100" velocity="1"/>
</joint>
```

## Advanced URDF Features

### Transmissions

Transmissions define how actuators connect to joints:

```xml
<transmission name="wheel_trans">
  <type>transmission_interface/SimpleTransmission</type>
  <joint name="wheel_joint">
    <hardwareInterface>hardware_interface/VelocityJointInterface</hardwareInterface>
  </joint>
  <actuator name="wheel_motor">
    <hardwareInterface>hardware_interface/VelocityJointInterface</hardwareInterface>
    <mechanicalReduction>1</mechanicalReduction>
  </actuator>
</transmission>
```

### Gazebo Extensions

URDF can be extended with Gazebo-specific elements:

```xml
<gazebo reference="link_name">
  <material>Gazebo/Blue</material>
  <mu1>0.2</mu1>
  <mu2>0.2</mu2>
  <kp>1000000.0</kp>
  <kd>100.0</kd>
</gazebo>
```

### Xacro for Complex Models

Xacro is a macro language that extends URDF with features like variables, constants, and simple math:

```xml
<?xml version="1.0"?>
<robot xmlns:xacro="http://www.ros.org/wiki/xacro" name="complex_robot">

  <!-- Define constants -->
  <xacro:property name="M_PI" value="3.1415926535897931" />
  <xacro:property name="wheel_radius" value="0.05" />
  <xacro:property name="wheel_width" value="0.02" />

  <!-- Macro for creating wheels -->
  <xacro:macro name="wheel" params="prefix parent xyz rpy">
    <joint name="${prefix}_joint" type="continuous">
      <parent link="${parent}"/>
      <child link="${prefix}_link"/>
      <origin xyz="${xyz}" rpy="${rpy}"/>
      <axis xyz="0 1 0"/>
    </joint>

    <link name="${prefix}_link">
      <visual>
        <geometry>
          <cylinder radius="${wheel_radius}" length="${wheel_width}"/>
        </geometry>
      </visual>
      <collision>
        <geometry>
          <cylinder radius="${wheel_radius}" length="${wheel_width}"/>
        </geometry>
      </collision>
      <inertial>
        <mass value="0.5"/>
        <inertia ixx="0.01" ixy="0" ixz="0" iyy="0.01" iyz="0" izz="0.02"/>
      </inertial>
    </link>
  </xacro:macro>

  <!-- Use the macro -->
  <xacro:wheel prefix="front_left" parent="base_link" xyz="0.1 0.1 0" rpy="0 0 0"/>
  <xacro:wheel prefix="front_right" parent="base_link" xyz="0.1 -0.1 0" rpy="0 0 0"/>
</robot>
```

## URDF Best Practices for Physical AI

### 1. Proper Scaling
Always ensure your URDF models are properly scaled. Use meters as the unit and verify dimensions match the physical robot.

### 2. Mass and Inertia Properties
Accurate mass and inertia properties are crucial for realistic simulation and control:

```xml
<inertial>
  <!-- For complex shapes, calculate using CAD software or approximation formulas -->
  <mass value="1.234"/>  <!-- Mass in kg -->
  <!-- Inertia tensor (symmetric, so only 6 values needed) -->
  <inertia ixx="0.01234" ixy="0.0" ixz="0.0"
           iyy="0.02345" iyz="0.0" izz="0.03456"/>
</inertial>
```

### 3. Collision vs Visual Geometry
Use simplified collision geometry for better performance while maintaining detailed visual geometry for appearance:

```xml
<!-- Visual: detailed mesh for appearance -->
<visual>
  <geometry>
    <mesh filename="package://my_robot/meshes/detailed_link.stl"/>
  </geometry>
</visual>

<!-- Collision: simple primitive for performance -->
<collision>
  <geometry>
    <cylinder radius="0.05" length="0.1"/>
  </geometry>
</collision>
```

### 4. Joint Limits and Safety
Always specify appropriate joint limits to prevent damage to physical robots:

```xml
<joint name="arm_joint" type="revolute">
  <limit lower="-2.0" upper="2.0" effort="100" velocity="2"/>
  <!-- Include safety margins in limits -->
</joint>
```

## Validation and Debugging

### URDF Validation
Use ROS tools to validate your URDF:

```bash
# Check for XML syntax errors
xmllint --noout my_robot.urdf

# Use check_urdf to validate structure
ros2 run urdf check_urdf my_robot.urdf
```

### Visualization
Visualize your robot in RViz or Gazebo to verify the model:

```bash
# Launch robot state publisher
ros2 run robot_state_publisher robot_state_publisher --ros-args -p robot_description:="`cat my_robot.urdf`"
```

Proper URDF models are fundamental to successful Physical AI implementations, enabling accurate simulation, visualization, and control of robotic systems.