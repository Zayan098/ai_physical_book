---
title: Inverse Kinematics and Motion Planning
sidebar_position: 4
description: Inverse kinematics and motion planning for robotic systems
---

# Lesson 3: Inverse Kinematics and Motion Planning

## Overview

This lesson covers inverse kinematics (IK) and motion planning, which are essential for determining how a robot should move its joints to achieve desired end-effector positions and navigate through environments. Inverse kinematics solves for joint angles given end-effector poses, while motion planning finds collision-free paths through configuration space.

## Mathematical Foundations

### Forward Kinematics Review

Forward kinematics maps joint angles to end-effector pose:

```python
import numpy as np

def dh_transform(a, alpha, d, theta):
    """Denavit-Hartenberg transformation matrix"""
    ct, st = np.cos(theta), np.sin(theta)
    ca, sa = np.cos(alpha), np.sin(alpha)

    T = np.array([
        [ct, -st*ca, st*sa, a*ct],
        [st, ct*ca, -ct*sa, a*st],
        [0, sa, ca, d],
        [0, 0, 0, 1]
    ])
    return T

class RobotKinematics:
    def __init__(self, dh_params):
        """
        dh_params: List of [a, alpha, d, theta] for each joint
        """
        self.dh_params = dh_params
        self.n_joints = len(dh_params)

    def forward_kinematics(self, joint_angles):
        """Calculate end-effector pose from joint angles"""
        T_total = np.eye(4)

        for i, (a, alpha, d, _) in enumerate(self.dh_params):
            theta = joint_angles[i] if i < len(joint_angles) else 0
            T_link = dh_transform(a, alpha, d, theta)
            T_total = T_total @ T_link

        return T_total

    def jacobian(self, joint_angles):
        """Calculate geometric Jacobian matrix"""
        J = np.zeros((6, self.n_joints))

        # Get transformation matrices for each frame
        T_cumulative = []
        T_current = np.eye(4)

        for i, (a, alpha, d, _) in enumerate(self.dh_params):
            theta = joint_angles[i] if i < len(joint_angles) else 0
            T_link = dh_transform(a, alpha, d, theta)
            T_current = T_current @ T_link
            T_cumulative.append(T_current)

        # End-effector position
        p_end = T_cumulative[-1][:3, 3]

        for i in range(self.n_joints):
            if i == 0:
                z_prev = np.array([0, 0, 1])  # Base frame z-axis
                p_prev = np.array([0, 0, 0])  # Base frame origin
            else:
                z_prev = T_cumulative[i-1][:3, 2]  # Previous frame z-axis
                p_prev = T_cumulative[i-1][:3, 3]  # Previous frame origin

            # Calculate Jacobian column
            J[:3, i] = np.cross(z_prev, p_end - p_prev)  # Linear velocity part
            J[3:, i] = z_prev  # Angular velocity part

        return J
```

## Inverse Kinematics Solutions

### Analytical IK (Geometric Approach)

Analytical solutions work for specific robot geometries like 6-DOF arms with spherical wrist:

```python
class AnalyticalIK:
    def __init__(self, robot_params):
        """
        Analytical IK for a 6-DOF robot with spherical wrist
        Assumes first 3 joints determine position, last 3 determine orientation
        """
        self.a2 = robot_params.get('a2', 0.1)  # Link length
        self.a3 = robot_params.get('a3', 0.1)  # Link length
        self.d3 = robot_params.get('d3', 0.1)  # Link offset
        self.d4 = robot_params.get('d4', 0.1)  # Wrist offset

    def solve_position(self, target_position, wrist_center_offset):
        """
        Solve for first 3 joints that position the wrist center
        target_position: Desired end-effector position
        wrist_center_offset: Offset from end-effector to wrist center
        """
        # Calculate wrist center position
        R = self.calculate_orientation_matrix()  # This would come from orientation part
        wrist_center = target_position - wrist_center_offset * R[:, 2]  # R[:, 2] is approach vector

        # Extract wrist center coordinates
        xc, yc, zc = wrist_center

        # Solve for theta1 (first joint angle)
        # Two solutions possible due to shoulder left/right configuration
        theta1_1 = np.arctan2(yc, xc)
        theta1_2 = theta1_1 + np.pi

        # Solve for theta2 and theta3 using geometric approach
        # Distance from joint 1 to wrist center projection
        r = np.sqrt(xc**2 + yc**2)
        d = zc - self.d3  # Height relative to joint 2

        # Distance from joint 2 to wrist center
        D = (r**2 + d**2 - self.a2**2 - self.a3**2) / (2 * self.a2 * self.a3)

        # Check if solution exists
        if abs(D) > 1:
            return None  # No solution (out of reach)

        # Two solutions for elbow up/down
        theta3_1 = np.arctan2(np.sqrt(1 - D**2), D)
        theta3_2 = np.arctan2(-np.sqrt(1 - D**2), D)

        # Calculate theta2 for each combination
        solutions = []
        for t1 in [theta1_1, theta1_2]:
            for t3 in [theta3_1, theta3_2]:
                # Calculate intermediate values
                num = (self.a2 + self.a3 * np.cos(t3)) * d - self.a3 * np.sin(t3) * r
                den = (self.a2 + self.a3 * np.cos(t3)) * r + self.a3 * np.sin(t3) * d
                theta2 = np.arctan2(num, den)

                solutions.append([t1, theta2, t3])

        return solutions

    def solve_orientation(self, target_orientation, thetas_position):
        """
        Solve for last 3 joints that achieve desired orientation
        given the first 3 joints that position the wrist correctly
        """
        # This would implement the orientation part of analytical IK
        # using the fact that the last 3 axes intersect (spherical wrist)
        pass

    def solve_6dof_analytical(self, target_pose):
        """
        Complete analytical solution for 6-DOF manipulator
        target_pose: 4x4 transformation matrix
        """
        # Extract position and orientation
        target_position = target_pose[:3, 3]
        target_orientation = target_pose[:3, :3]

        # Solve position part (first 3 joints)
        position_solutions = self.solve_position(target_position, self.d4)

        if not position_solutions:
            return []  # No solutions found

        # For each position solution, solve orientation
        all_solutions = []
        for pos_solution in position_solutions:
            # Calculate transformation up to wrist center
            # This would continue the analytical solution...
            pass

        return all_solutions
```

### Numerical IK Methods

For complex robots without analytical solutions, numerical methods are used:

```python
from scipy.optimize import fsolve

class NumericalIK:
    def __init__(self, robot_kinematics):
        self.kinematics = robot_kinematics
        self.n_joints = robot_kinematics.n_joints

    def ik_objective(self, joint_angles, target_pose):
        """
        Objective function for IK optimization
        Returns error between current and target pose
        """
        current_pose = self.kinematics.forward_kinematics(joint_angles)

        # Calculate position error
        pos_error = target_pose[:3, 3] - current_pose[:3, 3]

        # Calculate orientation error (using rotation matrix difference)
        R_current = current_pose[:3, :3]
        R_target = target_pose[:3, :3]

        # Convert to rotation error vector
        R_error = R_target @ R_current.T
        angle_axis = self.rotation_matrix_to_angle_axis(R_error)

        # Combine position and orientation errors
        error = np.concatenate([pos_error, angle_axis])

        return error

    def rotation_matrix_to_angle_axis(self, R):
        """Convert rotation matrix to angle-axis representation"""
        angle = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))

        if angle < 1e-6:
            return np.zeros(3)  # No rotation

        # Calculate rotation axis
        axis = np.array([R[2, 1] - R[1, 2],
                         R[0, 2] - R[2, 0],
                         R[1, 0] - R[0, 1]]) / (2 * np.sin(angle))

        return angle * axis

    def solve(self, target_pose, initial_guess=None):
        """
        Solve IK using numerical optimization
        """
        if initial_guess is None:
            initial_guess = np.zeros(self.n_joints)

        # Solve using fsolve
        solution = fsolve(self.ik_objective, initial_guess, args=(target_pose,))

        # Verify solution
        final_pose = self.kinematics.forward_kinematics(solution)
        position_error = np.linalg.norm(target_pose[:3, 3] - final_pose[:3, 3])
        orientation_error = self.rotation_matrix_to_angle_axis(
            target_pose[:3, :3] @ final_pose[:3, :3].T
        )
        orientation_error = np.linalg.norm(orientation_error)

        return {
            'joint_angles': solution,
            'position_error': position_error,
            'orientation_error': orientation_error,
            'success': position_error < 0.001 and orientation_error < 0.01
        }
```

### Jacobian-Based Methods

#### Pseudoinverse Method

```python
class JacobianIK:
    def __init__(self, robot_kinematics, step_size=0.01, max_iterations=1000):
        self.kinematics = robot_kinematics
        self.step_size = step_size
        self.max_iterations = max_iterations

    def solve(self, target_pose, initial_joints, tolerance=1e-4):
        """
        Solve IK using Jacobian pseudoinverse method
        """
        joints = initial_joints.copy()

        for iteration in range(self.max_iterations):
            current_pose = self.kinematics.forward_kinematics(joints)

            # Calculate error
            pos_error = target_pose[:3, 3] - current_pose[:3, 3]

            # Calculate orientation error
            R_current = current_pose[:3, :3]
            R_target = target_pose[:3, :3]
            R_error = R_target @ R_current.T
            angle_axis = self.rotation_matrix_to_angle_axis(R_error)

            # Combine errors
            error = np.concatenate([pos_error, angle_axis])

            # Check convergence
            error_norm = np.linalg.norm(error)
            if error_norm < tolerance:
                return {
                    'joint_angles': joints,
                    'iterations': iteration,
                    'error': error_norm,
                    'success': True
                }

            # Calculate Jacobian
            J = self.kinematics.jacobian(joints)

            # Calculate joint updates using pseudoinverse
            dq = np.linalg.pinv(J) @ error * self.step_size
            joints = joints + dq

        return {
            'joint_angles': joints,
            'iterations': self.max_iterations,
            'error': error_norm,
            'success': False
        }

    def rotation_matrix_to_angle_axis(self, R):
        """Convert rotation matrix to angle-axis representation"""
        angle = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))

        if angle < 1e-6:
            return np.zeros(3)

        axis = np.array([R[2, 1] - R[1, 2],
                         R[0, 2] - R[2, 0],
                         R[1, 0] - R[0, 1]]) / (2 * np.sin(angle))

        return angle * axis
```

#### Damped Least Squares (DLS)

```python
class DLSIK:
    def __init__(self, robot_kinematics, damping_factor=0.01, step_size=0.01):
        self.kinematics = robot_kinematics
        self.damping_factor = damping_factor
        self.step_size = step_size

    def solve(self, target_pose, initial_joints, tolerance=1e-4, max_iterations=1000):
        """
        Solve IK using Damped Least Squares method
        Better behaved near singularities than pseudoinverse
        """
        joints = initial_joints.copy()

        for iteration in range(max_iterations):
            current_pose = self.kinematics.forward_kinematics(joints)

            # Calculate errors
            pos_error = target_pose[:3, 3] - current_pose[:3, 3]
            R_current = current_pose[:3, :3]
            R_target = target_pose[:3, :3]
            R_error = R_target @ R_current.T
            angle_axis = self.rotation_matrix_to_angle_axis(R_error)
            error = np.concatenate([pos_error, angle_axis])

            # Check convergence
            error_norm = np.linalg.norm(error)
            if error_norm < tolerance:
                return {
                    'joint_angles': joints,
                    'iterations': iteration,
                    'error': error_norm,
                    'success': True
                }

            # Calculate Jacobian
            J = self.kinematics.jacobian(joints)

            # Damped least squares: dq = J^T * (J * J^T + λ² * I)^(-1) * dx
            lambda_squared = self.damping_factor ** 2
            damped_matrix = J @ J.T + lambda_squared * np.eye(6)

            try:
                dq = J.T @ np.linalg.inv(damped_matrix) @ error * self.step_size
            except np.linalg.LinAlgError:
                # If matrix is singular, use SVD-based solution
                U, s, Vt = np.linalg.svd(J)
                s_damped = s / (s**2 + lambda_squared)
                dq = Vt.T @ np.diag(s_damped) @ U.T @ error * self.step_size

            joints = joints + dq

        return {
            'joint_angles': joints,
            'iterations': max_iterations,
            'error': error_norm,
            'success': False
        }

    def rotation_matrix_to_angle_axis(self, R):
        """Convert rotation matrix to angle-axis representation"""
        angle = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))

        if angle < 1e-6:
            return np.zeros(3)

        axis = np.array([R[2, 1] - R[1, 2],
                         R[0, 2] - R[2, 0],
                         R[1, 0] - R[0, 1]]) / (2 * np.sin(angle))

        return angle * axis
```

## Motion Planning Algorithms

### Configuration Space

```python
class ConfigurationSpace:
    def __init__(self, robot_limits):
        """
        robot_limits: List of [min, max] for each joint
        """
        self.limits = np.array(robot_limits)
        self.n_joints = len(robot_limits)

    def is_valid_configuration(self, joints):
        """Check if joint configuration is within limits"""
        joints = np.array(joints)
        return np.all(joints >= self.limits[:, 0]) and np.all(joints <= self.limits[:, 1])

    def distance(self, joints1, joints2):
        """Calculate distance between two configurations"""
        return np.linalg.norm(np.array(joints1) - np.array(joints2))

    def interpolate(self, start_joints, end_joints, t):
        """Linearly interpolate between two configurations"""
        start_joints = np.array(start_joints)
        end_joints = np.array(end_joints)
        return start_joints + t * (end_joints - start_joints)
```

### Sampling-Based Motion Planning

#### Rapidly-exploring Random Trees (RRT)

```python
class RRT:
    def __init__(self, config_space, step_size=0.1):
        self.config_space = config_space
        self.step_size = step_size
        self.nodes = []  # List of [joint_config, parent_index]
        self.collision_checker = None

    def set_collision_checker(self, collision_checker):
        """Set collision checking function"""
        self.collision_checker = collision_checker

    def plan(self, start_config, goal_config, max_iterations=10000, goal_bias=0.05):
        """
        Plan path from start to goal using RRT
        """
        # Initialize tree with start configuration
        self.nodes = [(start_config, -1)]  # -1 indicates root

        for iteration in range(max_iterations):
            # Sample random configuration (with bias toward goal)
            if np.random.random() < goal_bias:
                random_config = goal_config
            else:
                random_config = self.sample_free_space()

            if not self.config_space.is_valid_configuration(random_config):
                continue

            # Find nearest node in tree
            nearest_idx = self.nearest_node(random_config)
            nearest_config = self.nodes[nearest_idx][0]

            # Extend toward random configuration
            new_config = self.extend_toward(nearest_config, random_config)

            if new_config is None:
                continue  # Extension failed (collision or invalid config)

            # Add new node to tree
            self.nodes.append((new_config, nearest_idx))

            # Check if goal is reached
            if self.config_space.distance(new_config, goal_config) < self.step_size:
                # Extract path
                return self.extract_path(len(self.nodes) - 1)

        return None  # Failed to find path

    def sample_free_space(self):
        """Sample a random configuration in joint space"""
        random_joints = []
        for limit in self.config_space.limits:
            random_joints.append(np.random.uniform(limit[0], limit[1]))
        return np.array(random_joints)

    def nearest_node(self, config):
        """Find index of nearest node in tree"""
        min_dist = float('inf')
        nearest_idx = 0

        for i, (node_config, _) in enumerate(self.nodes):
            dist = self.config_space.distance(config, node_config)
            if dist < min_dist:
                min_dist = dist
                nearest_idx = i

        return nearest_idx

    def extend_toward(self, from_config, to_config):
        """Extend from_config toward to_config by step_size"""
        direction = to_config - from_config
        distance = np.linalg.norm(direction)

        if distance <= self.step_size:
            new_config = to_config
        else:
            direction = direction / distance  # Normalize
            new_config = from_config + self.step_size * direction

        # Check if path is collision-free
        if self.collision_checker:
            if self.check_path_collision(from_config, new_config):
                return None  # Collision detected

        # Check if configuration is valid
        if not self.config_space.is_valid_configuration(new_config):
            return None

        return new_config

    def check_path_collision(self, start_config, end_config):
        """Check if path between configs has collision"""
        # Sample intermediate points along path
        num_samples = max(10, int(self.config_space.distance(start_config, end_config) / 0.05))

        for i in range(1, num_samples + 1):
            t = i / num_samples
            config = self.config_space.interpolate(start_config, end_config, t)

            if self.collision_checker(config):
                return True  # Collision detected

        return False

    def extract_path(self, goal_node_idx):
        """Extract path from goal node back to start"""
        path = []
        current_idx = goal_node_idx

        while current_idx != -1:
            config, parent_idx = self.nodes[current_idx]
            path.append(config)
            current_idx = parent_idx

        return path[::-1]  # Reverse to get start-to-goal path
```

### Potential Field Methods

```python
class PotentialFieldPlanner:
    def __init__(self, config_space, attractive_gain=1.0, repulsive_gain=1.0,
                 obstacle_influence_radius=1.0):
        self.config_space = config_space
        self.attractive_gain = attractive_gain
        self.repulsive_gain = repulsive_gain
        self.obstacle_influence_radius = obstacle_influence_radius
        self.obstacles = []

    def add_obstacle(self, position, radius):
        """Add spherical obstacle to the environment"""
        self.obstacles.append({'position': np.array(position), 'radius': radius})

    def attractive_force(self, current_pos, goal_pos):
        """Calculate attractive force toward goal"""
        direction = goal_pos - current_pos
        distance = np.linalg.norm(direction)

        if distance < 1e-6:  # At goal
            return np.zeros_like(current_pos)

        direction = direction / distance  # Normalize
        return self.attractive_gain * distance * direction

    def repulsive_force(self, current_pos):
        """Calculate repulsive forces from obstacles"""
        total_force = np.zeros_like(current_pos)

        for obstacle in self.obstacles:
            obs_pos = obstacle['position']
            obs_radius = obstacle['radius']

            direction = current_pos - obs_pos
            distance = np.linalg.norm(direction)

            if distance < self.obstacle_influence_radius + obs_radius:
                if distance < obs_radius:
                    # Inside obstacle - huge repulsive force
                    force_magnitude = float('inf')
                else:
                    # Outside but within influence
                    direction = direction / distance  # Normalize
                    influence = self.obstacle_influence_radius + obs_radius - distance
                    force_magnitude = self.repulsive_gain * (1/distance - 1/self.obstacle_influence_radius) * (1/distance**2)

                total_force += force_magnitude * direction

        return total_force

    def plan(self, start_pos, goal_pos, dt=0.01, max_steps=10000, tolerance=0.1):
        """Plan path using potential field method"""
        path = [start_pos.copy()]
        current_pos = start_pos.copy()

        for step in range(max_steps):
            # Calculate total force
            attractive = self.attractive_force(current_pos, goal_pos)
            repulsive = self.repulsive_force(current_pos)
            total_force = attractive + repulsive

            # Normalize and apply
            force_norm = np.linalg.norm(total_force)
            if force_norm > 0:
                total_force = total_force / force_norm  # Normalize
                current_pos = current_pos + total_force * dt

            path.append(current_pos.copy())

            # Check if reached goal
            if np.linalg.norm(current_pos - goal_pos) < tolerance:
                return path

        return None  # Failed to reach goal
```

## Advanced Motion Planning

### Task Space Planning with Constraints

```python
class ConstrainedMotionPlanner:
    def __init__(self, robot_kinematics):
        self.kinematics = robot_kinematics

    def plan_with_ik_constraints(self, start_pose, goal_pose,
                               constraint_function=None,
                               constraint_jacobian=None):
        """
        Plan motion in task space with constraints
        constraint_function: Function that returns constraint violations
        constraint_jacobian: Jacobian of constraints with respect to joint angles
        """
        # Discretize path in task space
        steps = 50
        path = []

        for i in range(steps + 1):
            t = i / steps
            # Linear interpolation in task space
            current_pose = self.interpolate_poses(start_pose, goal_pose, t)

            # Solve IK with constraints
            solution = self.ik_with_constraints(
                current_pose,
                constraint_function,
                constraint_jacobian
            )

            if solution['success']:
                path.append({
                    'pose': current_pose,
                    'joints': solution['joint_angles'],
                    'error': solution['error']
                })
            else:
                # Try alternative solution or return partial path
                print(f"Warning: IK failed at step {i}")
                break

        return path

    def interpolate_poses(self, start_pose, goal_pose, t):
        """Interpolate between two poses"""
        # Position interpolation
        pos_start = start_pose[:3, 3]
        pos_goal = goal_pose[:3, 3]
        pos_interp = pos_start + t * (pos_goal - pos_start)

        # Rotation interpolation using Slerp
        rot_start = start_pose[:3, :3]
        rot_goal = goal_pose[:3, :3]
        # Convert to quaternions for interpolation
        quat_start = self.rotation_matrix_to_quaternion(rot_start)
        quat_goal = self.rotation_matrix_to_quaternion(rot_goal)
        quat_interp = self.slerp_quaternions(quat_start, quat_goal, t)
        rot_interp = self.quaternion_to_rotation_matrix(quat_interp)

        # Construct interpolated pose
        pose_interp = np.eye(4)
        pose_interp[:3, :3] = rot_interp
        pose_interp[:3, 3] = pos_interp

        return pose_interp

    def ik_with_constraints(self, target_pose, constraint_func, constraint_jacobian):
        """Solve IK with additional constraints using constrained optimization"""
        # This would typically use scipy.optimize.minimize with constraints
        # For simplicity, showing the concept:
        from scipy.optimize import minimize

        def objective(joint_angles):
            # Minimize IK error
            current_pose = self.kinematics.forward_kinematics(joint_angles)
            pos_error = np.linalg.norm(target_pose[:3, 3] - current_pose[:3, 3])
            # Add orientation error...
            return pos_error**2

        # Define constraints
        constraints = []
        if constraint_func and constraint_jacobian:
            constraints.append({
                'type': 'eq',
                'fun': constraint_func,
                'jac': constraint_jacobian
            })

        # Use initial guess and solve
        initial_guess = np.zeros(self.kinematics.n_joints)
        result = minimize(objective, initial_guess,
                         constraints=constraints, method='SLSQP')

        return {
            'joint_angles': result.x,
            'success': result.success,
            'error': result.fun
        }

    def rotation_matrix_to_quaternion(self, R):
        """Convert rotation matrix to quaternion"""
        trace = np.trace(R)
        if trace > 0:
            s = np.sqrt(trace + 1.0) * 2  # s = 4 * qw
            qw = 0.25 * s
            qx = (R[2, 1] - R[1, 2]) / s
            qy = (R[0, 2] - R[2, 0]) / s
            qz = (R[1, 0] - R[0, 1]) / s
        else:
            if R[0, 0] > R[1, 1] and R[0, 0] > R[2, 2]:
                s = np.sqrt(1.0 + R[0, 0] - R[1, 1] - R[2, 2]) * 2
                qw = (R[2, 1] - R[1, 2]) / s
                qx = 0.25 * s
                qy = (R[0, 1] + R[1, 0]) / s
                qz = (R[0, 2] + R[2, 0]) / s
            elif R[1, 1] > R[2, 2]:
                s = np.sqrt(1.0 + R[1, 1] - R[0, 0] - R[2, 2]) * 2
                qw = (R[0, 2] - R[2, 0]) / s
                qx = (R[0, 1] + R[1, 0]) / s
                qy = 0.25 * s
                qz = (R[1, 2] + R[2, 1]) / s
            else:
                s = np.sqrt(1.0 + R[2, 2] - R[0, 0] - R[1, 1]) * 2
                qw = (R[1, 0] - R[0, 1]) / s
                qx = (R[0, 2] + R[2, 0]) / s
                qy = (R[1, 2] + R[2, 1]) / s
                qz = 0.25 * s

        return np.array([qx, qy, qz, qw])

    def quaternion_to_rotation_matrix(self, q):
        """Convert quaternion to rotation matrix"""
        qx, qy, qz, qw = q
        norm = np.linalg.norm(q)
        if norm > 0:
            qx, qy, qz, qw = q / norm
        else:
            return np.eye(3)

        R = np.array([
            [1 - 2*(qy**2 + qz**2), 2*(qx*qy - qw*qz), 2*(qx*qz + qw*qy)],
            [2*(qx*qy + qw*qz), 1 - 2*(qx**2 + qz**2), 2*(qy*qz - qw*qx)],
            [2*(qx*qz - qw*qy), 2*(qy*qz + qw*qx), 1 - 2*(qx**2 + qy**2)]
        ])

        return R

    def slerp_quaternions(self, q1, q2, t):
        """Spherical linear interpolation between quaternions"""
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
```

## Best Practices for IK and Motion Planning

### 1. Solution Selection
- Use multiple solutions and select based on criteria (closest to current, least joint movement)
- Consider joint limits and singularity avoidance
- Implement redundancy resolution for robots with excess DOF

### 2. Computational Efficiency
- Pre-compute Jacobians when possible
- Use analytical solutions when available
- Implement caching for repeated calculations

### 3. Robustness
- Handle singularities gracefully
- Implement collision checking
- Verify solution feasibility

### 4. Integration with Control
- Plan trajectories that are dynamically feasible
- Consider actuator limitations
- Implement smooth transitions between waypoints

Inverse kinematics and motion planning are fundamental to robotic manipulation and navigation, enabling robots to achieve desired positions and move safely through complex environments.