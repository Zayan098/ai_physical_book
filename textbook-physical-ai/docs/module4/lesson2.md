---
title: Trajectory Planning and Generation
sidebar_position: 3
description: Techniques for planning and generating smooth robot trajectories
---

# Lesson 2: Trajectory Planning and Generation

## Overview

This lesson covers trajectory planning and generation, which are essential for creating smooth, feasible, and optimal robot motions. Trajectory planning involves determining the path a robot should follow, while trajectory generation creates the time-parameterized motion that satisfies dynamic constraints.

## Polynomial Trajectory Generation

### Cubic Polynomial Trajectories

Cubic polynomials are commonly used for smooth trajectories with specified position and velocity at start and end points:

```python
import numpy as np
import matplotlib.pyplot as plt

class CubicTrajectory:
    def __init__(self, start_pos, start_vel, end_pos, end_vel, duration):
        """
        Cubic trajectory: q(t) = a₀ + a₁t + a₂t² + a₃t³
        """
        self.start_pos = start_pos
        self.start_vel = start_vel
        self.end_pos = end_pos
        self.end_vel = end_vel
        self.duration = duration

        # Solve for polynomial coefficients using boundary conditions
        # q(0) = start_pos, q'(0) = start_vel
        # q(T) = end_pos, q'(T) = end_vel
        T = duration
        self.a0 = start_pos
        self.a1 = start_vel
        self.a2 = (3 * (end_pos - start_pos) - T * (2 * start_vel + end_vel)) / T**2
        self.a3 = (2 * (start_pos - end_pos) + T * (start_vel + end_vel)) / T**3

    def position(self, t):
        """Calculate position at time t"""
        if t < 0:
            return self.start_pos
        elif t > self.duration:
            return self.end_pos
        else:
            return (self.a0 + self.a1 * t +
                   self.a2 * t**2 + self.a3 * t**3)

    def velocity(self, t):
        """Calculate velocity at time t"""
        if t < 0 or t > self.duration:
            return 0.0
        else:
            return (self.a1 + 2 * self.a2 * t +
                   3 * self.a3 * t**2)

    def acceleration(self, t):
        """Calculate acceleration at time t"""
        if t < 0 or t > self.duration:
            return 0.0
        else:
            return 2 * self.a2 + 6 * self.a3 * t

    def generate_trajectory(self, dt=0.01):
        """Generate full trajectory with specified time step"""
        times = np.arange(0, self.duration + dt, dt)
        positions = [self.position(t) for t in times]
        velocities = [self.velocity(t) for t in times]
        accelerations = [self.acceleration(t) for t in times]

        return {
            'time': times,
            'position': positions,
            'velocity': velocities,
            'acceleration': accelerations
        }

# Example: Plan a trajectory for a single joint
cubic_traj = CubicTrajectory(start_pos=0, start_vel=0,
                           end_pos=np.pi/2, end_vel=0, duration=2.0)
trajectory = cubic_traj.generate_trajectory()
```

### Quintic Polynomial Trajectories

Quintic polynomials provide smoother trajectories with specified position, velocity, and acceleration:

```python
class QuinticTrajectory:
    def __init__(self, start_pos, start_vel, start_acc,
                 end_pos, end_vel, end_acc, duration):
        """
        Quintic trajectory: q(t) = a₀ + a₁t + a₂t² + a₃t³ + a₄t⁴ + a₅t⁵
        Provides continuous position, velocity, and acceleration
        """
        self.start_pos = start_pos
        self.start_vel = start_vel
        self.start_acc = start_acc
        self.end_pos = end_pos
        self.end_vel = end_vel
        self.end_acc = end_acc
        self.duration = duration

        # Solve for coefficients using boundary conditions
        T = duration
        T2, T3, T4, T5 = T**2, T**3, T**4, T**5

        self.a0 = start_pos
        self.a1 = start_vel
        self.a2 = start_acc / 2

        # Solve the system of equations for a3, a4, a5
        # Using the boundary conditions at t=T
        matrix = np.array([
            [T3, T4, T5],
            [3*T2, 4*T3, 5*T4],
            [6*T, 12*T2, 20*T3]
        ])
        b = np.array([
            end_pos - (start_pos + start_vel*T + start_acc*T2/2),
            end_vel - (start_vel + start_acc*T),
            end_acc - start_acc
        ])

        a3, a4, a5 = np.linalg.solve(matrix, b)

        self.a3 = a3
        self.a4 = a4
        self.a5 = a5

    def position(self, t):
        """Calculate position at time t"""
        if t < 0:
            return self.start_pos
        elif t > self.duration:
            return self.end_pos
        else:
            return (self.a0 + self.a1 * t + self.a2 * t**2 +
                   self.a3 * t**3 + self.a4 * t**4 + self.a5 * t**5)

    def velocity(self, t):
        """Calculate velocity at time t"""
        if t < 0 or t > self.duration:
            return 0.0 if t < 0 else self.end_vel
        else:
            return (self.a1 + 2 * self.a2 * t + 3 * self.a3 * t**2 +
                   4 * self.a4 * t**3 + 5 * self.a5 * t**4)

    def acceleration(self, t):
        """Calculate acceleration at time t"""
        if t < 0 or t > self.duration:
            return 0.0 if t < 0 else self.end_acc
        else:
            return (2 * self.a2 + 6 * self.a3 * t + 12 * self.a4 * t**2 +
                   20 * self.a5 * t**3)

    def jerk(self, t):
        """Calculate jerk (derivative of acceleration) at time t"""
        if t < 0 or t > self.duration:
            return 0.0
        else:
            return 6 * self.a3 + 24 * self.a4 * t + 60 * self.a5 * t**2

    def generate_trajectory(self, dt=0.01):
        """Generate full trajectory with specified time step"""
        times = np.arange(0, self.duration + dt, dt)
        positions = [self.position(t) for t in times]
        velocities = [self.velocity(t) for t in times]
        accelerations = [self.acceleration(t) for t in times]
        jerks = [self.jerk(t) for t in times]

        return {
            'time': times,
            'position': positions,
            'velocity': velocities,
            'acceleration': accelerations,
            'jerk': jerks
        }

# Example: Plan a smooth trajectory with zero acceleration at endpoints
quintic_traj = QuinticTrajectory(
    start_pos=0, start_vel=0, start_acc=0,
    end_pos=np.pi/2, end_vel=0, end_acc=0, duration=2.0
)
```

## Spline-Based Trajectories

### B-Spline Trajectories

B-splines provide smooth interpolation through specified waypoints:

```python
from scipy.interpolate import BSpline

class BSplineTrajectory:
    def __init__(self, waypoints, degree=3, duration=None):
        """
        B-spline trajectory through waypoints
        waypoints: List of [time, position] pairs or just positions
        degree: Degree of the spline (cubic=3, quintic=5)
        """
        if isinstance(waypoints[0], (list, tuple)) and len(waypoints[0]) == 2:
            # Waypoints include time: [[t1, q1], [t2, q2], ...]
            times = [wp[0] for wp in waypoints]
            positions = [wp[1] for wp in waypoints]
        else:
            # Waypoints are just positions, evenly spaced in time
            positions = waypoints
            if duration is None:
                duration = len(waypoints) - 1
            times = np.linspace(0, duration, len(waypoints))

        self.times = np.array(times)
        self.positions = np.array(positions)

        # Create knot vector (clamped spline - passes through endpoints)
        n = len(positions)
        k = degree
        # For clamped B-spline, repeat first and last knots k+1 times
        knots = [times[0]] * (k + 1)
        knots += list(times[1:-1])  # Interior knots
        knots += [times[-1]] * (k + 1)
        self.knots = np.array(knots)

        # Compute control points using least squares
        # Create interpolation matrix
        t_interp = np.linspace(times[0], times[-1], max(100, n * 10))
        N = len(t_interp)
        A = np.zeros((N, n))

        for i in range(N):
            for j in range(n):
                A[i, j] = self.basis_function(j, k, t_interp[i])

        # Solve for control points
        self.control_points = np.linalg.lstsq(A, np.interp(t_interp, times, positions), rcond=None)[0]

        # Create BSpline object
        self.spline = BSpline(self.knots, self.control_points, k)

    def basis_function(self, i, k, t):
        """Recursive definition of B-spline basis function"""
        if k == 0:
            return 1.0 if self.knots[i] <= t < self.knots[i+1] else 0.0

        left = 0.0
        if self.knots[i+k] != self.knots[i]:
            left = ((t - self.knots[i]) / (self.knots[i+k] - self.knots[i]) *
                   self.basis_function(i, k-1, t))

        right = 0.0
        if self.knots[i+k+1] != self.knots[i+1]:
            right = ((self.knots[i+k+1] - t) / (self.knots[i+k+1] - self.knots[i+1]) *
                    self.basis_function(i+1, k-1, t))

        return left + right

    def position(self, t):
        """Calculate position at time t"""
        return float(self.spline(t))

    def velocity(self, t):
        """Calculate velocity at time t (first derivative)"""
        deriv = self.spline.derivative(nu=1)
        return float(deriv(t))

    def acceleration(self, t):
        """Calculate acceleration at time t (second derivative)"""
        deriv = self.spline.derivative(nu=2)
        return float(deriv(t))

    def generate_trajectory(self, dt=0.01):
        """Generate full trajectory with specified time step"""
        times = np.arange(self.times[0], self.times[-1] + dt, dt)
        positions = [self.position(t) for t in times]
        velocities = [self.velocity(t) for t in times]
        accelerations = [self.acceleration(t) for t in times]

        return {
            'time': times,
            'position': positions,
            'velocity': velocities,
            'acceleration': accelerations
        }

# Example: Create trajectory through waypoints
waypoints = [0, 1, 0.5, -0.5, 0]  # Position waypoints
bspline_traj = BSplineTrajectory(waypoints, degree=3, duration=4.0)
```

## Multi-Degree-of-Freedom Trajectories

### Joint Space Trajectories

```python
class JointSpaceTrajectory:
    def __init__(self, start_positions, end_positions, duration, trajectory_type='quintic'):
        """
        Generate trajectory for multiple joints simultaneously
        start_positions: List of starting joint positions
        end_positions: List of ending joint positions
        duration: Duration of the trajectory
        trajectory_type: 'cubic', 'quintic', or 'linear'
        """
        self.n_joints = len(start_positions)
        self.start_positions = np.array(start_positions)
        self.end_positions = np.array(end_positions)
        self.duration = duration
        self.trajectory_type = trajectory_type

        # Create individual trajectories for each joint
        self.joint_trajectories = []
        for i in range(self.n_joints):
            if trajectory_type == 'quintic':
                traj = QuinticTrajectory(
                    start_pos=start_positions[i], start_vel=0, start_acc=0,
                    end_pos=end_positions[i], end_vel=0, end_acc=0,
                    duration=duration
                )
            elif trajectory_type == 'cubic':
                traj = CubicTrajectory(
                    start_pos=start_positions[i], start_vel=0,
                    end_pos=end_positions[i], end_vel=0,
                    duration=duration
                )
            else:  # linear
                traj = LinearTrajectory(
                    start_pos=start_positions[i],
                    end_pos=end_positions[i],
                    duration=duration
                )
            self.joint_trajectories.append(traj)

    def position(self, t):
        """Get joint positions at time t"""
        return np.array([traj.position(t) for traj in self.joint_trajectories])

    def velocity(self, t):
        """Get joint velocities at time t"""
        return np.array([traj.velocity(t) for traj in self.joint_trajectories])

    def acceleration(self, t):
        """Get joint accelerations at time t"""
        return np.array([traj.acceleration(t) for traj in self.joint_trajectories])

    def generate_trajectory(self, dt=0.01):
        """Generate full multi-joint trajectory"""
        times = np.arange(0, self.duration + dt, dt)
        positions = np.array([self.position(t) for t in times])
        velocities = np.array([self.velocity(t) for t in times])
        accelerations = np.array([self.acceleration(t) for t in times])

        return {
            'time': times,
            'position': positions,  # Shape: (n_time_steps, n_joints)
            'velocity': velocities,
            'acceleration': accelerations
        }

class LinearTrajectory:
    """Simple linear trajectory"""
    def __init__(self, start_pos, end_pos, duration):
        self.start_pos = start_pos
        self.end_pos = end_pos
        self.duration = duration
        self.slope = (end_pos - start_pos) / duration

    def position(self, t):
        if t < 0:
            return self.start_pos
        elif t > self.duration:
            return self.end_pos
        else:
            return self.start_pos + self.slope * t

    def velocity(self, t):
        if 0 <= t <= self.duration:
            return self.slope
        else:
            return 0.0

    def acceleration(self, t):
        return 0.0
```

## Cartesian Space Trajectories

### Cartesian Path Planning

```python
class CartesianTrajectory:
    def __init__(self, start_pose, end_pose, duration, path_type='linear'):
        """
        Plan trajectory in Cartesian space
        start_pose: [x, y, z, roll, pitch, yaw] or transformation matrix
        end_pose: [x, y, z, roll, pitch, yaw] or transformation matrix
        """
        self.start_pose = self.parse_pose(start_pose)
        self.end_pose = self.parse_pose(end_pose)
        self.duration = duration
        self.path_type = path_type

        # Plan trajectory for position and orientation separately
        self.position_traj = self.plan_position_trajectory()
        self.orientation_traj = self.plan_orientation_trajectory()

    def parse_pose(self, pose):
        """Parse pose representation"""
        if isinstance(pose, (list, tuple, np.ndarray)):
            if len(pose) == 6:  # [x, y, z, r, p, y]
                return pose
            elif len(pose) == 7:  # [x, y, z, qx, qy, qz, qw]
                return pose
        return pose  # Assume it's already the right format

    def plan_position_trajectory(self):
        """Plan trajectory for Cartesian position"""
        start_pos = self.start_pose[:3]
        end_pos = self.end_pose[:3]

        # Create trajectory for each Cartesian dimension
        position_trajectories = []
        for i in range(3):
            traj = QuinticTrajectory(
                start_pos=start_pos[i], start_vel=0, start_acc=0,
                end_pos=end_pos[i], end_vel=0, end_acc=0,
                duration=self.duration
            )
            position_trajectories.append(traj)

        return position_trajectories

    def plan_orientation_trajectory(self):
        """Plan trajectory for orientation (using quaternions)"""
        # Convert Euler angles to quaternions if needed
        start_quat = self.euler_to_quaternion(self.start_pose[3:]) if len(self.start_pose) == 6 else self.start_pose[3:]
        end_quat = self.euler_to_quaternion(self.end_pose[3:]) if len(self.end_pose) == 6 else self.end_pose[3:]

        # Use spherical linear interpolation (SLERP) for smooth orientation
        return self.SLERPTrajectory(start_quat, end_quat, self.duration)

    def position(self, t):
        """Get Cartesian position at time t"""
        pos = [traj.position(t) for traj in self.position_traj]
        return np.array(pos)

    def orientation(self, t):
        """Get orientation at time t"""
        return self.orientation_traj.orientation(t)

    def pose(self, t):
        """Get full pose (position + orientation) at time t"""
        pos = self.position(t)
        quat = self.orientation(t)
        return np.concatenate([pos, quat])

    class SLERPTrajectory:
        def __init__(self, start_quat, end_quat, duration):
            self.start_quat = np.array(start_quat)
            self.end_quat = np.array(end_quat)
            self.duration = duration

            # Ensure quaternions have same hemisphere
            if np.dot(self.start_quat, self.end_quat) < 0:
                self.end_quat = -self.end_quat

        def orientation(self, t):
            """Get orientation quaternion at time t using SLERP"""
            if t <= 0:
                return self.start_quat.copy()
            elif t >= self.duration:
                return self.end_quat.copy()
            else:
                t_norm = t / self.duration
                return self.slerp(self.start_quat, self.end_quat, t_norm)

        def slerp(self, q1, q2, t):
            """Spherical linear interpolation between two quaternions"""
            # Calculate dot product
            dot = np.dot(q1, q2)

            # If dot product is negative, use negated quaternion for shortest path
            if dot < 0.0:
                q2 = -q2
                dot = -dot

            # If quaternions are very close, use linear interpolation
            if dot > 0.9995:
                result = q1 + t * (q2 - q1)
                return result / np.linalg.norm(result)

            # Calculate angle between quaternions
            theta_0 = np.arccos(np.abs(dot))
            sin_theta_0 = np.sin(theta_0)
            theta = theta_0 * t
            sin_theta = np.sin(theta)

            # Calculate slerp
            s0 = np.cos(theta) - dot * sin_theta / sin_theta_0
            s1 = sin_theta / sin_theta_0

            return (s0 * q1) + (s1 * q2)

    def euler_to_quaternion(self, euler):
        """Convert Euler angles (rpy) to quaternion"""
        r, p, y = euler
        cy = np.cos(y * 0.5)
        sy = np.sin(y * 0.5)
        cp = np.cos(p * 0.5)
        sp = np.sin(p * 0.5)
        cr = np.cos(r * 0.5)
        sr = np.sin(r * 0.5)

        w = cr * cp * cy + sr * sp * sy
        x = sr * cp * cy - cr * sp * sy
        y = cr * sp * cy + sr * cp * sy
        z = cr * cp * sy - sr * sp * cy

        return np.array([x, y, z, w])
```

## Path Planning with Constraints

### Velocity and Acceleration Limiting

```python
class ConstrainedTrajectory:
    def __init__(self, trajectory, max_velocity, max_acceleration):
        """
        Wrap an existing trajectory with velocity and acceleration limits
        """
        self.base_trajectory = trajectory
        self.max_velocity = max_velocity
        self.max_acceleration = max_acceleration

    def apply_limits(self, dt=0.001):
        """Apply velocity and acceleration limits to trajectory"""
        # Generate high-frequency trajectory
        times = np.arange(0, self.base_trajectory.duration, dt)
        positions = np.array([self.base_trajectory.position(t) for t in times])

        # Limit velocities
        velocities = np.zeros_like(positions)
        for i in range(1, len(times)):
            vel = (positions[i] - positions[i-1]) / dt
            vel_norm = np.linalg.norm(vel)
            if vel_norm > self.max_velocity:
                vel = vel * self.max_velocity / vel_norm
            velocities[i] = vel

        # Integrate to get position with velocity limits
        limited_positions = np.zeros_like(positions)
        limited_positions[0] = positions[0]
        for i in range(1, len(times)):
            limited_positions[i] = limited_positions[i-1] + velocities[i] * dt

        # Now limit accelerations
        accelerations = np.zeros_like(velocities)
        for i in range(1, len(times)-1):
            acc = (velocities[i+1] - velocities[i-1]) / (2 * dt)
            acc_norm = np.linalg.norm(acc)
            if acc_norm > self.max_acceleration:
                acc = acc * self.max_acceleration / acc_norm
            accelerations[i] = acc

        # Create a new trajectory that follows these constraints
        return self.generate_smoothed_trajectory(
            times, limited_positions, velocities, accelerations)

    def generate_smoothed_trajectory(self, times, positions, velocities, accelerations):
        """Generate a smooth trajectory following the constrained values"""
        # This would typically involve fitting splines or polynomials
        # to the constrained values, but for simplicity we'll return
        # the time series directly
        return {
            'time': times,
            'position': positions,
            'velocity': velocities,
            'acceleration': accelerations
        }
```

## Trajectory Optimization

### Minimum Jerk Trajectory

Minimum jerk trajectories are often preferred for biological and robotic movements:

```python
class MinimumJerkTrajectory:
    def __init__(self, start_pos, end_pos, duration):
        """
        Generate minimum jerk trajectory
        This trajectory minimizes the integral of squared jerk
        """
        self.start_pos = start_pos
        self.end_pos = end_pos
        self.duration = duration
        self.delta = end_pos - start_pos

    def position(self, t):
        """Calculate position at time t"""
        if t < 0:
            return self.start_pos
        elif t > self.duration:
            return self.end_pos
        else:
            tau = t / self.duration
            # Minimum jerk polynomial: s(t) = 10τ³ - 15τ⁴ + 6τ⁵
            scale_factor = 10 * tau**3 - 15 * tau**4 + 6 * tau**5
            return self.start_pos + self.delta * scale_factor

    def velocity(self, t):
        """Calculate velocity at time t"""
        if t < 0 or t > self.duration:
            return 0.0
        else:
            tau = t / self.duration
            # Derivative of minimum jerk polynomial
            vel_scale = (30 * tau**2 - 60 * tau**3 + 30 * tau**4) / self.duration
            return self.delta * vel_scale

    def acceleration(self, t):
        """Calculate acceleration at time t"""
        if t < 0 or t > self.duration:
            return 0.0
        else:
            tau = t / self.duration
            # Second derivative of minimum jerk polynomial
            acc_scale = (60 * tau - 180 * tau**2 + 120 * tau**3) / (self.duration**2)
            return self.delta * acc_scale

    def jerk(self, t):
        """Calculate jerk at time t"""
        if t < 0 or t > self.duration:
            return 0.0
        else:
            tau = t / self.duration
            # Third derivative of minimum jerk polynomial
            jerk_scale = (60 - 360 * tau + 360 * tau**2) / (self.duration**3)
            return self.delta * jerk_scale

    def generate_trajectory(self, dt=0.01):
        """Generate full trajectory with specified time step"""
        times = np.arange(0, self.duration + dt, dt)
        positions = [self.position(t) for t in times]
        velocities = [self.velocity(t) for t in times]
        accelerations = [self.acceleration(t) for t in times]
        jerks = [self.jerk(t) for t in times]

        return {
            'time': times,
            'position': positions,
            'velocity': velocities,
            'acceleration': accelerations,
            'jerk': jerks
        }
```

## Real-Time Trajectory Generation

### On-the-Fly Trajectory Modification

```python
class RealTimeTrajectoryGenerator:
    def __init__(self, initial_trajectory):
        self.current_trajectory = initial_trajectory
        self.current_time = 0.0
        self.current_segment = 0
        self.trajectory_segments = [initial_trajectory]

    def update_trajectory(self, new_waypoint, current_position, look_ahead_time=1.0):
        """
        Update trajectory in real-time based on new information
        """
        # Calculate time to reach new waypoint based on current velocity
        current_vel = self.current_trajectory.velocity(self.current_time)
        estimated_time = look_ahead_time

        # Create blending trajectory from current state to new waypoint
        blending_traj = QuinticTrajectory(
            start_pos=current_position,
            start_vel=current_vel,
            start_acc=self.current_trajectory.acceleration(self.current_time),
            end_pos=new_waypoint,
            end_vel=0,  # Plan to stop at waypoint
            end_acc=0,
            duration=estimated_time
        )

        # Add to trajectory segments
        self.trajectory_segments.append(blending_traj)

        # Update current trajectory to the new segment
        self.current_trajectory = blending_traj
        self.current_time = 0.0  # Reset time for new segment

    def get_reference(self, dt):
        """
        Get next reference point for controller
        """
        self.current_time += dt
        pos = self.current_trajectory.position(self.current_time)
        vel = self.current_trajectory.velocity(self.current_time)
        acc = self.current_trajectory.acceleration(self.current_time)

        return pos, vel, acc

    def is_complete(self):
        """Check if current trajectory segment is complete"""
        return self.current_time >= self.current_trajectory.duration
```

## Best Practices for Trajectory Planning

### 1. Smoothness Considerations
- Use higher-order polynomials (quintic) for smooth acceleration profiles
- Ensure continuity of position, velocity, and acceleration
- Minimize jerk for comfortable human-robot interaction

### 2. Constraint Handling
- Always consider velocity and acceleration limits
- Account for actuator saturation
- Plan for emergency stops

### 3. Computational Efficiency
- Pre-compute trajectories when possible
- Use efficient algorithms for real-time generation
- Consider lookup tables for complex computations

### 4. Safety and Robustness
- Plan backup trajectories for emergency situations
- Include collision checking
- Verify dynamic feasibility

Trajectory planning and generation form the foundation of smooth, controlled robot motion, enabling robots to move efficiently while respecting physical constraints and safety requirements.