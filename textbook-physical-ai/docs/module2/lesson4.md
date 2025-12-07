---
title: Robot Control and Actuation Systems
sidebar_position: 5
description: Understanding control systems and actuation in robotic applications
---

# Lesson 4: Robot Control and Actuation Systems

## Overview

This lesson covers the fundamentals of robot control and actuation systems, which are essential for transforming desired motions into actual robot behavior. Control systems bridge the gap between high-level planning and physical robot execution in Physical AI applications.

## Control System Fundamentals

### Feedback Control Loop

The basic feedback control loop in robotics consists of:
1. **Desired State**: Reference trajectory or goal
2. **Controller**: Computes control commands based on error
3. **Plant**: The physical robot system
4. **Sensor**: Measures actual state
5. **Error Calculation**: Difference between desired and actual states

```python
class FeedbackController:
    def __init__(self, kp=1.0, ki=0.0, kd=0.0):
        self.kp = kp  # Proportional gain
        self.ki = ki  # Integral gain
        self.kd = kd  # Derivative gain
        self.error_integral = 0
        self.previous_error = 0

    def compute_control(self, desired, actual, dt):
        # Calculate error
        error = desired - actual
        self.error_integral += error * dt
        error_derivative = (error - self.previous_error) / dt if dt > 0 else 0

        # PID control law
        control_output = (self.kp * error +
                         self.ki * self.error_integral +
                         self.kd * error_derivative)

        self.previous_error = error
        return control_output
```

### Control Architecture Hierarchy

Robot control typically operates at multiple levels:

```
High-Level Planner (Path Planning)
         ↓
Trajectory Generator (Motion Planning)
         ↓
Low-Level Controller (Joint Control)
         ↓
Hardware Interface (Motor Drivers)
```

## Joint-Level Control

### PID Control for Joints

```python
class JointController:
    def __init__(self, joint_name, kp=100.0, ki=10.0, kd=5.0):
        self.joint_name = joint_name
        self.pid = FeedbackController(kp, ki, kd)

    def update(self, desired_position, current_position, dt):
        control_effort = self.pid.compute_control(desired_position, current_position, dt)
        return control_effort
```

### Feedforward Control

For better performance, combine feedback with feedforward terms:

```python
class FeedforwardFeedbackController:
    def __init__(self, kp=1.0, ki=0.0, kd=0.0):
        self.feedback_controller = FeedbackController(kp, ki, kd)

    def compute_control(self, desired_pos, desired_vel, desired_acc,
                       current_pos, current_vel, dt):
        # Feedback term
        feedback = self.feedback_controller.compute_control(
            desired_pos, current_pos, dt)

        # Feedforward terms (model-based)
        gravity_compensation = self.estimate_gravity_torque(current_pos)
        coriolis_compensation = self.estimate_coriolis_torque(current_vel)
        inertial_compensation = self.estimate_inertial_torque(desired_acc)

        total_control = (feedback +
                        gravity_compensation +
                        coriolis_compensation +
                        inertial_compensation)

        return total_control
```

## Operational Space Control

Operational space control allows controlling the end-effector directly in Cartesian space:

```python
import numpy as np

class OperationalSpaceController:
    def __init__(self, robot_model):
        self.robot_model = robot_model

    def compute_cartesian_control(self, desired_pose, current_pose,
                                 desired_twist, current_twist):
        # Calculate pose error
        pos_error = desired_pose[:3, 3] - current_pose[:3, 3]
        rot_error = self.rotation_error(desired_pose[:3, :3], current_pose[:3, :3])

        # Calculate twist error
        twist_error = desired_twist - current_twist

        # Get Jacobian
        jacobian = self.robot_model.get_jacobian()

        # Compute operational space mass matrix
        M_inv = np.linalg.inv(self.robot_model.get_mass_matrix())
        lambda_inv = jacobian @ M_inv @ jacobian.T
        lambda_op = np.linalg.inv(lambda_inv)

        # Operational space control law
        F_op = (lambda_op @ (pos_error +
                2*np.sqrt(lambda_op) @ twist_error[:3]))  # Simplified

        # Transform to joint space
        tau = jacobian.T @ F_op

        return tau

    def rotation_error(self, R_desired, R_current):
        # Compute rotation error vector
        R_error = R_desired @ R_current.T
        angle_axis = self.rotation_matrix_to_angle_axis(R_error)
        return angle_axis

    def rotation_matrix_to_angle_axis(self, R):
        # Convert rotation matrix to angle-axis representation
        angle = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))
        if angle < 1e-6:
            return np.zeros(3)

        axis = np.array([R[2, 1] - R[1, 2],
                         R[0, 2] - R[2, 0],
                         R[1, 0] - R[0, 1]]) / (2 * np.sin(angle))

        return angle * axis
```

## Actuation Systems

### Types of Actuators

1. **Servo Motors**: Precise position control with integrated feedback
2. **Stepper Motors**: Open-loop position control with high holding torque
3. **Brushless DC Motors**: High efficiency, used with external controllers
4. **Hydraulic/Pneumatic**: High force/torque for heavy-duty applications

### Motor Control Interfaces

```python
class MotorController:
    def __init__(self, motor_id, control_mode='position'):
        self.motor_id = motor_id
        self.control_mode = control_mode
        self.current_position = 0
        self.current_velocity = 0
        self.current_effort = 0

    def set_position(self, position):
        # Send position command to motor
        self._send_command('position', position)

    def set_velocity(self, velocity):
        # Send velocity command to motor
        self._send_command('velocity', velocity)

    def set_effort(self, effort):
        # Send torque/effort command to motor
        self._send_command('effort', effort)

    def _send_command(self, mode, value):
        # Implementation depends on hardware interface
        # Could be CAN, EtherCAT, serial, etc.
        pass

    def get_feedback(self):
        # Get current position, velocity, effort from motor
        return self.current_position, self.current_velocity, self.current_effort
```

## Advanced Control Techniques

### Adaptive Control

Adaptive control adjusts parameters based on system behavior:

```python
class AdaptiveController:
    def __init__(self, initial_params):
        self.params = initial_params
        self.param_adaptation_rate = 0.01

    def update_params(self, error, state):
        # Update parameters based on tracking error
        # Example: update mass estimate based on position error
        self.params['mass'] += self.param_adaptation_rate * error * state['velocity']

    def compute_control(self, desired, actual, dt):
        # Use updated parameters in control law
        control = self.feedback_controller(desired, actual, dt, self.params)
        return control
```

### Impedance Control

Impedance control allows robots to behave like springs, dampers, and masses:

```python
class ImpedanceController:
    def __init__(self, stiffness=1000, damping=100, mass=1):
        self.stiffness = stiffness  # Spring constant
        self.damping = damping      # Damping coefficient
        self.mass = mass           # Virtual mass

    def compute_impedance_force(self, position_error, velocity_error):
        # F = M⁻¹(Kp + Dv + M*a_desired)
        force = (self.stiffness * position_error +
                self.damping * velocity_error)
        return force
```

## Safety and Limitations

### Safety Controllers

```python
class SafetyController:
    def __init__(self, robot_model):
        self.robot_model = robot_model
        self.joint_limits = robot_model.joint_limits
        self.velocity_limits = robot_model.velocity_limits
        self.torque_limits = robot_model.torque_limits

    def enforce_limits(self, control_commands):
        # Apply joint position limits
        limited_commands = np.clip(control_commands,
                                  self.joint_limits['min'],
                                  self.joint_limits['max'])

        # Check for potential collisions
        if self.check_collision_risk():
            limited_commands *= 0.5  # Reduce commands by 50%

        return limited_commands

    def check_collision_risk(self):
        # Implementation depends on collision detection system
        return False
```

### Emergency Stop Systems

```python
class EmergencyStopSystem:
    def __init__(self):
        self.emergency_stop = False
        self.safety_monitor = SafetyMonitor()

    def check_safety_conditions(self, robot_state):
        # Check various safety conditions
        if (self.safety_monitor.check_joint_limits(robot_state) or
            self.safety_monitor.check_velocity_limits(robot_state) or
            self.safety_monitor.check_external_force(robot_state)):

            self.trigger_emergency_stop()
            return True

        return False

    def trigger_emergency_stop(self):
        self.emergency_stop = True
        # Send zero torque commands to all joints
        # Activate mechanical brakes if available
```

## Control in Humanoid Robots

### Balance Control

Humanoid robots require specialized balance control:

```python
class BalanceController:
    def __init__(self):
        self.zmp_controller = ZMPController()
        self.com_controller = CoMController()

    def compute_balance_control(self, desired_com, current_state):
        # Calculate required CoM adjustment for balance
        com_correction = self.com_controller.compute_control(
            desired_com, current_state['com'])

        # Adjust foot placement if needed
        zmp_correction = self.zmp_controller.compute_zmp_control(
            current_state['zmp'], current_state['support_polygon'])

        return com_correction, zmp_correction
```

### Walking Pattern Generation

```python
class WalkingPatternGenerator:
    def __init__(self, step_length=0.3, step_height=0.05, step_time=1.0):
        self.step_length = step_length
        self.step_height = step_height
        self.step_time = step_time

    def generate_walking_trajectory(self, num_steps):
        # Generate footstep locations
        footsteps = []
        for i in range(num_steps):
            x = i * self.step_length
            y = 0.1 if i % 2 == 0 else -0.1  # Alternate feet
            footsteps.append([x, y, 0])

        # Generate center of mass trajectory using inverted pendulum model
        com_trajectory = self.generate_com_trajectory(footsteps)

        return com_trajectory, footsteps
```

## Real-Time Considerations

### Real-Time Control Requirements

- **Control Frequency**: Typically 100Hz-1000Hz for robot control
- **Determinism**: Predictable timing for safety-critical systems
- **Jitter**: Minimize variation in control loop timing

### Implementation Tips

1. **Use Real-Time Operating Systems**: For critical applications
2. **Minimize Computational Complexity**: Optimize algorithms for real-time execution
3. **Buffer Management**: Use double buffering for sensor data
4. **Watchdog Timers**: Monitor control loop execution

Effective control systems are fundamental to Physical AI applications, enabling robots to execute complex tasks safely and efficiently while adapting to environmental changes and uncertainties.