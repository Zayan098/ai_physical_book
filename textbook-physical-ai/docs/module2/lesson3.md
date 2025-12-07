---
title: Dynamics and Inertia in Robotic Systems
sidebar_position: 4
description: Understanding dynamics, inertia, and their role in Physical AI applications
---

# Lesson 3: Dynamics and Inertia in Robotic Systems

## Overview

This lesson explores the dynamics of robotic systems, focusing on how forces and torques affect robot motion. Understanding dynamics is crucial for Physical AI applications, especially for humanoid robots that must interact with their environment while maintaining balance and stability.

## Newton-Euler vs Lagrangian Formulation

### Newton-Euler Method

The Newton-Euler method is an iterative approach for computing inverse dynamics, calculating forces and torques required to achieve a desired motion:

```python
import numpy as np

def newton_euler_inverse_dynamics(q, qd, qdd, links):
    """
    Compute inverse dynamics using Newton-Euler method
    q: joint positions
    qd: joint velocities
    qdd: joint accelerations
    links: robot link parameters
    """
    n = len(q)
    tau = np.zeros(n)  # Joint torques

    # Forward pass: compute velocities and accelerations
    v = [np.zeros(3) for _ in range(n+1)]  # Linear velocities
    w = [np.zeros(3) for _ in range(n+1)]  # Angular velocities
    vd = [np.zeros(3) for _ in range(n+1)] # Linear accelerations
    wd = [np.zeros(3) for _ in range(n+1)] # Angular accelerations

    # Set base velocity and acceleration (assuming fixed base)
    v[0] = np.zeros(3)
    w[0] = np.zeros(3)
    vd[0] = np.array([0, 0, -9.81])  # Gravity
    wd[0] = np.zeros(3)

    # Forward iteration
    for i in range(n):
        # Joint transformation
        # Simplified for revolute joints about z-axis
        joint_axis = np.array([0, 0, 1])
        link_transform = np.eye(4)  # Should be computed from DH parameters

        # Compute velocity and acceleration of link i+1
        w[i+1] = w[i] + qd[i] * joint_axis
        wd[i+1] = wd[i] + qdd[i] * joint_axis + np.cross(w[i], qd[i] * joint_axis)

        # Compute linear velocity and acceleration
        r = np.array([0, 0, 0])  # Should be link offset
        v[i+1] = v[i] + np.cross(w[i+1], r)
        vd[i+1] = (vd[i] + np.cross(wd[i+1], r) +
                  np.cross(w[i+1], np.cross(w[i+1], r)))

    # Backward pass: compute forces and torques
    f = [np.zeros(3) for _ in range(n+1)]  # Forces
    n_torque = [np.zeros(3) for _ in range(n+1)]  # Moments

    for i in range(n-1, -1, -1):
        # Compute force and torque on link i
        link = links[i]
        f[i] = link.mass * vd[i]  # Newton's law
        n_torque[i] = (link.inertia @ wd[i] +
                      np.cross(w[i], link.inertia @ w[i]))  # Euler's equation

        # Compute joint torque
        joint_axis = np.array([0, 0, 1])
        tau[i] = np.dot(n_torque[i], joint_axis)

    return tau
```

### Lagrangian Formulation

The Lagrangian formulation uses energy methods to derive equations of motion:

```
d/dt(∂L/∂q̇) - ∂L/∂q = τ
```

Where L = T - V (kinetic energy minus potential energy), q are joint positions, and τ are joint torques.

## The Euler-Lagrange Equation

For a robotic manipulator, the dynamic equation is:

```
M(q)q̈ + C(q,q̇)q̇ + g(q) = τ
```

Where:
- M(q): Mass/inertia matrix
- C(q,q̇): Coriolis and centrifugal forces matrix
- g(q): Gravity vector
- τ: Joint torques

### Mass Matrix Computation

```python
def compute_mass_matrix(q, robot_model):
    """Compute the mass matrix using the unit vector method"""
    n = len(q)
    M = np.zeros((n, n))

    for i in range(n):
        # Apply unit acceleration to joint i
        qdd_unit = np.zeros(n)
        qdd_unit[i] = 1

        # Compute inverse dynamics with zero velocity/acceleration
        # except for joint i
        tau = newton_euler_inverse_dynamics(q, np.zeros(n), qdd_unit, robot_model)

        M[:, i] = tau

    return M
```

## Dynamics in Humanoid Robots

### Center of Mass (CoM) Dynamics

For humanoid robots, CoM dynamics are crucial for balance:

```python
def compute_com_position(q, robot_model):
    """Compute center of mass position given joint angles"""
    total_mass = 0
    weighted_com = np.zeros(3)

    # Forward kinematics to get link positions
    link_positions = forward_kinematics(q, robot_model)

    for i, link in enumerate(robot_model.links):
        total_mass += link.mass
        weighted_com += link.mass * link_positions[i]

    com_position = weighted_com / total_mass
    return com_position

def compute_com_dynamics(q, qd, qdd, robot_model):
    """Compute CoM acceleration and required forces"""
    # Compute CoM position, velocity, and acceleration
    com_pos = compute_com_position(q, robot_model)

    # Use kinematic relationships to compute CoM velocity and acceleration
    # This requires the Jacobian of the CoM
    com_jacobian = compute_com_jacobian(q, robot_model)
    com_vel = com_jacobian @ qd
    com_acc = com_jacobian @ qdd  # Simplified (ignores second-order terms)

    # Apply Newton's law: F = m*a
    total_mass = sum(link.mass for link in robot_model.links)
    required_force = total_mass * (com_acc - np.array([0, 0, -9.81]))  # Subtract gravity

    return required_force, com_pos
```

### Zero Moment Point (ZMP)

ZMP is critical for humanoid robot balance:

```python
def compute_zmp(com_pos, com_acc, cop_z=0.0):
    """
    Compute Zero Moment Point given CoM position and acceleration
    cop_z: height of center of pressure (usually foot height)
    """
    g = 9.81
    z_com = com_pos[2]

    # ZMP equations (simplified for 2D)
    zmp_x = com_pos[0] - (g / (z_com - cop_z)) * (com_acc[0] / (g**2))
    zmp_y = com_pos[1] - (g / (z_com - cop_z)) * (com_acc[1] / (g**2))

    return np.array([zmp_x, zmp_y, cop_z])
```

## Inertial Parameters

### Identifying Inertial Parameters

Inertial parameters include:
- Mass of each link
- Center of mass location
- Inertia tensor components

```python
class InertialParameters:
    def __init__(self, mass, com, inertia_matrix):
        self.mass = mass  # Scalar: mass in kg
        self.com = com    # 3-vector: center of mass in link frame
        self.inertia = inertia_matrix  # 3x3 inertia tensor
```

### Parameter Identification Methods

1. **CAD-Based**: Calculate from 3D models
2. **Experimental**: Use parameter identification techniques
3. **Literature**: Use published values for standard components

## Dynamic Simulation

### Forward Dynamics

Given joint torques, compute accelerations:

```python
def forward_dynamics(q, qd, tau, robot_model):
    """
    Compute forward dynamics: qdd = f(q, qd, tau)
    """
    # Compute mass matrix
    M = compute_mass_matrix(q, robot_model)

    # Compute Coriolis and gravity terms
    C = compute_coriolis_matrix(q, qd, robot_model)
    g = compute_gravity_vector(q, robot_model)

    # Solve M*qdd + C*qd + g = tau for qdd
    qdd = np.linalg.solve(M, tau - C @ qd - g)

    return qdd
```

### Simulation Integration

```python
def simulate_robot_dynamics(initial_state, control_torques, dt, num_steps):
    """Simulate robot dynamics over time"""
    state = initial_state.copy()  # [q, qd]
    n = len(state) // 2
    q = state[:n]
    qd = state[n:]

    trajectory = []

    for step in range(num_steps):
        # Compute accelerations
        qdd = forward_dynamics(q, qd, control_torques[step], robot_model)

        # Integrate: qd_new = qd + qdd*dt, q_new = q + qd*dt
        qd_new = qd + qdd * dt
        q_new = q + qd * dt  # Using simple Euler integration

        # Store state
        trajectory.append(np.concatenate([q_new, qd_new]))

        # Update state
        q = q_new
        qd = qd_new

        state = np.concatenate([q, qd])

    return trajectory
```

## Applications in Physical AI

### 1. Model-Based Control
Accurate dynamic models enable advanced control techniques like computed torque control:

```python
def computed_torque_control(q_desired, qd_desired, qdd_desired, q_actual, qd_actual):
    """
    Computed torque control to linearize system dynamics
    """
    # Compute desired torques using inverse dynamics
    tau_feedforward = newton_euler_inverse_dynamics(
        q_desired, qd_desired, qdd_desired, robot_model)

    # Add PD feedback to correct errors
    q_error = q_desired - q_actual
    qd_error = qd_desired - qd_actual

    Kp = np.diag([100, 100, 100, 100, 100, 100])  # Position gains
    Kd = np.diag([20, 20, 20, 20, 20, 20])        # Velocity gains

    tau_feedback = Kp @ q_error + Kd @ qd_error

    return tau_feedforward + tau_feedback
```

### 2. Trajectory Optimization
Dynamics constraints are essential for trajectory optimization:

```python
def dynamics_constrained_trajectory(waypoints, max_torque):
    """
    Optimize trajectory subject to dynamics constraints
    """
    # Formulate optimization problem with dynamics constraints
    # M(q)qdd + C(q,qd)qd + g(q) <= tau_max
    pass  # Implementation would use optimization libraries
```

### 3. Simulation and Testing
Accurate dynamics models are essential for:
- Controller development and testing
- Safety validation
- Performance prediction

## Best Practices

1. **Model Validation**: Always validate dynamic models against physical systems
2. **Parameter Accuracy**: Use precise inertial parameters for reliable control
3. **Computational Efficiency**: Optimize dynamics calculations for real-time control
4. **Safety Margins**: Account for model uncertainties in control design
5. **Friction Modeling**: Include friction effects for accurate low-speed control

Understanding robot dynamics is fundamental to creating effective Physical AI systems that can interact safely and efficiently with their environment.