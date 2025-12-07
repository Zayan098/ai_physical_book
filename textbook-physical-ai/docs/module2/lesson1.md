---
title: Robot Kinematics Fundamentals
sidebar_position: 2
description: Understanding forward and inverse kinematics in robotic systems
---

# Lesson 1: Robot Kinematics Fundamentals

## Overview

This lesson introduces the fundamental concepts of robot kinematics, which describe the motion of robotic systems without considering the forces that cause the motion. Understanding kinematics is essential for controlling robotic systems, especially humanoid robots.

## Forward Kinematics

Forward kinematics calculates the position and orientation of the end-effector (typically the robot's hand or foot) given the joint angles. This is a deterministic problem with a unique solution.

### Mathematical Representation

For a robotic arm with n joints, the forward kinematics can be expressed as:

```
T = f(θ₁, θ₂, ..., θₙ)
```

Where T is the transformation matrix representing the end-effector pose and θᵢ are the joint angles.

### URDF Implementation

In URDF, joint relationships are defined hierarchically:

```xml
<?xml version="1.0"?>
<robot name="simple_arm">
  <!-- Base link -->
  <link name="base_link">
    <visual>
      <geometry>
        <cylinder radius="0.1" length="0.2"/>
      </geometry>
    </visual>
  </link>

  <!-- First joint -->
  <joint name="joint1" type="revolute">
    <parent link="base_link"/>
    <child link="link1"/>
    <origin xyz="0 0 0.1" rpy="0 0 0"/>
    <axis xyz="0 0 1"/>
    <limit lower="-3.14" upper="3.14" effort="100" velocity="1"/>
  </joint>

  <link name="link1">
    <visual>
      <geometry>
        <cylinder radius="0.05" length="0.3"/>
      </geometry>
    </visual>
  </link>

  <!-- Second joint -->
  <joint name="joint2" type="revolute">
    <parent link="link1"/>
    <child link="link2"/>
    <origin xyz="0 0 0.15" rpy="0 0 0"/>
    <axis xyz="0 1 0"/>
    <limit lower="-1.57" upper="1.57" effort="100" velocity="1"/>
  </joint>

  <link name="link2">
    <visual>
      <geometry>
        <sphere radius="0.05"/>
      </geometry>
    </visual>
  </link>
</robot>
```

### Python Implementation

```python
import numpy as np

def dh_transform(a, alpha, d, theta):
    """Calculate Denavit-Hartenberg transformation matrix"""
    ct = np.cos(theta)
    st = np.sin(theta)
    ca = np.cos(alpha)
    sa = np.sin(alpha)

    T = np.array([
        [ct, -st*ca, st*sa, a*ct],
        [st, ct*ca, -ct*sa, a*st],
        [0, sa, ca, d],
        [0, 0, 0, 1]
    ])
    return T

def forward_kinematics(joint_angles):
    """Calculate forward kinematics for a simple 2-DOF arm"""
    # DH parameters for each joint
    dh_params = [
        {'a': 0.1, 'alpha': 0, 'd': 0.1, 'theta': joint_angles[0]},
        {'a': 0.15, 'alpha': 0, 'd': 0, 'theta': joint_angles[1]}
    ]

    T_total = np.eye(4)
    for params in dh_params:
        T = dh_transform(params['a'], params['alpha'], params['d'], params['theta'])
        T_total = T_total @ T

    return T_total
```

## Inverse Kinematics

Inverse kinematics calculates the joint angles required to achieve a desired end-effector position and orientation. This is generally more complex than forward kinematics and may have multiple solutions or no solution.

### Analytical vs Numerical Methods

**Analytical Methods**: Closed-form solutions that work for specific robot geometries (e.g., 6-DOF manipulators with intersecting wrist axes).

**Numerical Methods**: Iterative approaches that work for any robot configuration but may be slower and less reliable.

### Numerical Implementation

```python
from scipy.optimize import fsolve
import numpy as np

def inverse_kinematics_numerical(target_pose, initial_guess):
    """Solve inverse kinematics using numerical methods"""
    def error_function(joint_angles):
        current_pose = forward_kinematics(joint_angles)
        position_error = current_pose[:3, 3] - target_pose[:3, 3]
        # Simplified orientation error (in real applications, use proper rotation error)
        orientation_error = current_pose[:3, :3] - target_pose[:3, :3]
        return np.concatenate([position_error, orientation_error.flatten()[:3]])

    solution = fsolve(error_function, initial_guess)
    return solution
```

## Kinematics in Humanoid Robots

Humanoid robots present unique kinematic challenges:

### 1. Redundancy
Humanoid robots often have more degrees of freedom than necessary to achieve a task, providing flexibility but complicating control.

### 2. Balance Constraints
Unlike manipulators, humanoid robots must maintain balance while moving, requiring whole-body kinematic solutions.

### 3. Multiple End Effectors
Humanoid robots typically have multiple end effectors (hands, feet) that need coordinated control.

## Kinematic Chains and Trees

### Kinematic Chains
A sequence of rigid bodies (links) connected by joints, forming a chain from base to end-effector.

### Kinematic Trees
Multiple kinematic chains that branch from a common base, as in humanoid robots with arms and legs.

```python
class KinematicChain:
    def __init__(self, name):
        self.name = name
        self.joints = []
        self.links = []

    def add_joint(self, joint):
        self.joints.append(joint)

    def calculate_forward_kinematics(self, joint_angles):
        T_total = np.eye(4)
        for i, joint in enumerate(self.joints):
            T = joint.get_transform(joint_angles[i])
            T_total = T_total @ T
        return T_total
```

## Applications in Physical AI

Kinematic understanding is crucial for:
- Motion planning and trajectory generation
- Simulation and visualization
- Sensor fusion and state estimation
- Control system design
- Human-robot interaction safety

## Best Practices

1. **Model Validation**: Always validate kinematic models against physical robots
2. **Singularity Handling**: Identify and handle kinematic singularities
3. **Workspace Analysis**: Understand the reachable workspace of your robot
4. **Efficiency**: Use efficient algorithms for real-time applications
5. **Safety**: Consider joint limits and collision avoidance in kinematic solutions