---
title: Environment Mapping and Localization
sidebar_position: 5
description: Techniques for mapping environments and localizing robots within them
---

# Lesson 4: Environment Mapping and Localization

## Overview

This lesson covers environment mapping and robot localization, which are fundamental capabilities for autonomous robotic systems. Mapping creates representations of the environment, while localization determines the robot's position within that environment. Together, they enable robots to navigate and operate in unknown or changing environments.

## Occupancy Grid Mapping

### Basic Occupancy Grid

Occupancy grid mapping represents the environment as a 2D grid where each cell contains the probability of being occupied:

```python
import numpy as np
import matplotlib.pyplot as plt

class OccupancyGrid:
    def __init__(self, width, height, resolution=0.1):
        self.resolution = resolution  # meters per cell
        self.width = width  # in meters
        self.height = height  # in meters
        self.grid_width = int(width / resolution)  # in cells
        self.grid_height = int(height / resolution)  # in cells

        # Initialize with unknown probability (log odds)
        self.log_odds = np.zeros((self.grid_height, self.grid_width))
        self.occupancy_threshold = 0  # log odds threshold for occupancy

        # Sensor parameters for update
        self.sensor_range = 5.0  # meters
        self.prob_hit = 0.7  # Probability of hit
        self.prob_miss = 0.4  # Probability of miss
        self.clarity = np.log(self.prob_hit / (1 - self.prob_hit))  # Log odds clarity

    def world_to_grid(self, x_world, y_world):
        """Convert world coordinates to grid coordinates"""
        grid_x = int((x_world + self.width/2) / self.resolution)
        grid_y = int((y_world + self.height/2) / self.resolution)
        return grid_x, grid_y

    def grid_to_world(self, grid_x, grid_y):
        """Convert grid coordinates to world coordinates"""
        x_world = grid_x * self.resolution - self.width/2
        y_world = grid_y * self.resolution - self.height/2
        return x_world, y_world

    def is_valid_cell(self, grid_x, grid_y):
        """Check if grid coordinates are valid"""
        return (0 <= grid_x < self.grid_width and
                0 <= grid_y < self.grid_height)

    def ray_cast(self, start_x, start_y, end_x, end_y):
        """Perform ray casting to find free space along a line"""
        # Convert to grid coordinates
        start_grid_x, start_grid_y = self.world_to_grid(start_x, start_y)
        end_grid_x, end_grid_y = self.world_to_grid(end_x, end_y)

        # Bresenham's line algorithm for ray casting
        dx = abs(end_grid_x - start_grid_x)
        dy = abs(end_grid_y - start_grid_y)
        x_step = 1 if start_grid_x < end_grid_x else -1
        y_step = 1 if start_grid_y < end_grid_y else -1

        error = dx - dy
        x, y = start_grid_x, start_grid_y

        ray_points = []
        while True:
            if not self.is_valid_cell(x, y):
                break
            ray_points.append((x, y))

            if x == end_grid_x and y == end_grid_y:
                break

            error2 = 2 * error
            if error2 > -dy:
                error -= dy
                x += x_step
            if error2 < dx:
                error += dx
                y += y_step

        return ray_points

    def update_cell(self, grid_x, grid_y, log_odds_update):
        """Update a single cell with new log odds"""
        if self.is_valid_cell(grid_x, grid_y):
            self.log_odds[grid_y, grid_x] += log_odds_update

    def update_with_scan(self, robot_pose, scan_ranges, scan_angles):
        """Update map with laser scan data"""
        robot_x, robot_y, robot_theta = robot_pose

        for i, range_reading in enumerate(scan_ranges):
            if range_reading < 0.1 or range_reading > self.sensor_range:
                continue  # Invalid reading

            # Calculate obstacle position in world coordinates
            angle = robot_theta + scan_angles[i]
            obs_x = robot_x + range_reading * np.cos(angle)
            obs_y = robot_y + range_reading * np.sin(angle)

            # Get grid coordinates for obstacle
            obs_grid_x, obs_grid_y = self.world_to_grid(obs_x, obs_y)
            robot_grid_x, robot_grid_y = self.world_to_grid(robot_x, robot_y)

            # Ray cast from robot to obstacle
            ray_points = self.ray_cast(robot_x, robot_y, obs_x, obs_y)

            # Update free space (all points except the last one)
            for grid_x, grid_y in ray_points[:-1]:
                if self.is_valid_cell(grid_x, grid_y):
                    self.update_cell(grid_x, grid_y, -self.clarity)  # Free space

            # Update obstacle location
            if self.is_valid_cell(obs_grid_x, obs_grid_y):
                self.update_cell(obs_grid_x, obs_grid_y, self.clarity)  # Occupied space

    def get_occupancy_probability(self, grid_x, grid_y):
        """Get occupancy probability for a cell"""
        if self.is_valid_cell(grid_x, grid_y):
            odds = np.exp(self.log_odds[grid_y, grid_x])
            return odds / (1 + odds)
        return 0.5  # Unknown

    def get_map_array(self):
        """Get the occupancy grid as a probability array"""
        odds = np.exp(self.log_odds)
        return odds / (1 + odds)
```

### Grid Map Optimization

```python
class OptimizedOccupancyGrid(OccupancyGrid):
    def __init__(self, width, height, resolution=0.1):
        super().__init__(width, height, resolution)

        # Precompute lookup tables for efficiency
        self.max_log_odds = 50  # Prevent overflow
        self.min_log_odds = -50  # Prevent underflow

    def update_with_scan_fast(self, robot_pose, scan_ranges, scan_angles):
        """Optimized version of scan update"""
        robot_x, robot_y, robot_theta = robot_pose

        # Vectorized operations for better performance
        angles = robot_theta + np.array(scan_angles)
        valid_indices = (scan_ranges > 0.1) & (scan_ranges < self.sensor_range)

        if not np.any(valid_indices):
            return

        valid_ranges = scan_ranges[valid_indices]
        valid_angles = angles[valid_indices]

        # Calculate obstacle positions
        obs_x = robot_x + valid_ranges * np.cos(valid_angles)
        obs_y = robot_y + valid_ranges * np.sin(valid_angles)

        # Process each valid reading
        for obs_x_i, obs_y_i in zip(obs_x, obs_y):
            # Get grid coordinates
            obs_grid_x, obs_grid_y = self.world_to_grid(obs_x_i, obs_y_i)
            robot_grid_x, robot_grid_y = self.world_to_grid(robot_x, robot_y)

            # Ray casting and updates (same as before but optimized)
            ray_points = self.ray_cast(robot_x, robot_y, obs_x_i, obs_y_i)

            # Batch update for free space
            free_x_coords = [pt[0] for pt in ray_points[:-1]]
            free_y_coords = [pt[1] for pt in ray_points[:-1]]

            if free_x_coords and free_y_coords:
                self.log_odds[free_y_coords, free_x_coords] -= self.clarity

            # Update obstacle
            if self.is_valid_cell(obs_grid_x, obs_grid_y):
                self.log_odds[obs_grid_y, obs_grid_x] += self.clarity

    def update_bounds(self, grid_x, grid_y):
        """Update bounds to focus computation on relevant areas"""
        # This could be extended to dynamically expand the map
        # as the robot explores new areas
        pass
```

## Simultaneous Localization and Mapping (SLAM)

### Graph-Based SLAM

```python
import scipy.sparse as sp
from scipy.sparse.linalg import spsolve

class GraphSLAM:
    def __init__(self):
        self.poses = {}  # {pose_id: [x, y, theta]}
        self.constraints = []  # [(from_id, to_id, measurement, information_matrix)]
        self.current_pose_id = 0

    def add_pose(self, pose_id, pose):
        """Add a new pose to the graph"""
        self.poses[pose_id] = pose.copy()

    def add_constraint(self, from_id, to_id, measurement, information_matrix):
        """Add a constraint between two poses"""
        self.constraints.append((from_id, to_id, measurement, information_matrix))

    def optimize(self, max_iterations=100, tolerance=1e-6):
        """Optimize the pose graph using Gauss-Newton method"""
        for iteration in range(max_iterations):
            # Build linear system: H * dx = b
            H, b = self.build_linear_system()

            # Solve for pose corrections
            if H.shape[0] > 0:
                dx = spsolve(H, b)

                # Apply corrections
                self.apply_corrections(dx)

                # Check convergence
                if np.linalg.norm(dx) < tolerance:
                    break

    def build_linear_system(self):
        """Build the linear system H*dx = b for optimization"""
        num_poses = len(self.poses)
        if num_poses == 0:
            return sp.csr_matrix((0, 0)), np.array([])

        # Each pose has 3 DOF (x, y, theta) -> 3 * num_poses total
        system_size = 3 * num_poses
        H = sp.lil_matrix((system_size, system_size))
        b = np.zeros(system_size)

        # Add constraints
        for from_id, to_id, measurement, info_matrix in self.constraints:
            from_idx = 3 * from_id
            to_idx = 3 * to_id

            # Calculate error
            pose_from = self.poses[from_id]
            pose_to = self.poses[to_id]

            # Predicted relative transform
            dx = pose_to[0] - pose_from[0]
            dy = pose_to[1] - pose_from[1]
            dtheta = pose_to[2] - pose_from[2]

            # Rotate to local frame
            c = np.cos(pose_from[2])
            s = np.sin(pose_from[2])
            local_dx = c * dx + s * dy
            local_dy = -s * dx + c * dy
            local_dtheta = dtheta

            predicted = np.array([local_dx, local_dy, local_dtheta])
            error = measurement - predicted

            # Linearize the error function
            # Jacobian with respect to from_pose
            J_from = np.array([
                [-c, -s, -(-s * dx + c * dy)],
                [s, -c, -(c * dx + s * dy)],
                [0, 0, -1]
            ])

            # Jacobian with respect to to_pose
            J_to = np.array([
                [c, s, 0],
                [-s, c, 0],
                [0, 0, 1]
            ])

            # Add to system
            H[from_idx:from_idx+3, from_idx:from_idx+3] += J_from.T @ info_matrix @ J_from
            H[to_idx:to_idx+3, to_idx:to_idx+3] += J_to.T @ info_matrix @ J_to
            H[from_idx:from_idx+3, to_idx:to_idx+3] += J_from.T @ info_matrix @ J_to
            H[to_idx:to_idx+3, from_idx:from_idx+3] += J_to.T @ info_matrix @ J_from

            # Add to b vector
            b[from_idx:from_idx+3] += J_from.T @ info_matrix @ error
            b[to_idx:to_idx+3] += J_to.T @ info_matrix @ error

        return H.tocsr(), b

    def apply_corrections(self, dx):
        """Apply pose corrections"""
        for i, pose_id in enumerate(self.poses):
            self.poses[pose_id][:2] += dx[3*i:3*i+2]
            self.poses[pose_id][2] += dx[3*i+2]
            # Normalize angle
            self.poses[pose_id][2] = np.arctan2(
                np.sin(self.poses[pose_id][2]),
                np.cos(self.poses[pose_id][2])
            )
```

### Extended Kalman Filter SLAM (EKF-SLAM)

```python
class EKFSLAM:
    def __init__(self, initial_pose, num_landmarks=100):
        # State: [x, y, theta, landmark_1_x, landmark_1_y, ..., landmark_n_x, landmark_n_y]
        self.state_dim = 3 + 2 * num_landmarks
        self.state = np.zeros(self.state_dim)
        self.state[:3] = initial_pose  # Initialize robot pose

        # Covariance matrix
        self.covariance = np.eye(self.state_dim) * 1000  # High initial uncertainty

        # Process noise
        self.Q = np.diag([0.1, 0.1, 0.01])  # Motion uncertainty

        # Measurement noise
        self.R = np.diag([0.1, 0.05])  # Range and bearing noise

        self.num_landmarks = num_landmarks
        self.landmark_initialized = [False] * num_landmarks

    def prediction_step(self, control_input, dt):
        """Prediction step: update robot pose based on motion model"""
        # Extract robot state
        robot_state = self.state[:3]

        # Motion model (differential drive)
        v, omega = control_input  # Linear and angular velocity
        theta = robot_state[2]

        # Update robot pose
        new_robot_state = robot_state.copy()
        if abs(omega) < 1e-6:  # Straight line motion
            new_robot_state[0] += v * dt * np.cos(theta)
            new_robot_state[1] += v * dt * np.sin(theta)
        else:  # Circular motion
            radius = v / omega
            new_robot_state[0] += radius * (np.sin(theta + omega * dt) - np.sin(theta))
            new_robot_state[1] += radius * (np.cos(theta) - np.cos(theta + omega * dt))
        new_robot_state[2] += omega * dt

        # Normalize angle
        new_robot_state[2] = np.arctan2(
            np.sin(new_robot_state[2]),
            np.cos(new_robot_state[2])
        )

        # Update state vector
        self.state[:3] = new_robot_state

        # Update covariance
        F = self.compute_motion_jacobian(control_input, dt)
        self.covariance = F @ self.covariance @ F.T + self.get_motion_noise()

    def update_step(self, measurements):
        """Update step: incorporate landmark observations"""
        for measurement in measurements:  # Each measurement: (range, bearing, landmark_id)
            range_meas, bearing_meas, landmark_id = measurement

            if landmark_id >= self.num_landmarks:
                continue

            if not self.landmark_initialized[landmark_id]:
                # Initialize new landmark
                self.initialize_landmark(landmark_id, range_meas, bearing_meas)
                continue

            # Predict measurement
            predicted_measurement = self.predict_measurement(landmark_id)

            # Calculate innovation
            innovation = np.array([range_meas, bearing_meas]) - predicted_measurement

            # Normalize bearing difference
            innovation[1] = np.arctan2(
                np.sin(innovation[1]),
                np.cos(innovation[1])
            )

            # Calculate innovation covariance
            H = self.compute_measurement_jacobian(landmark_id)
            innovation_cov = H @ self.covariance @ H.T + self.R

            # Calculate Kalman gain
            K = self.covariance @ H.T @ np.linalg.inv(innovation_cov)

            # Update state and covariance
            self.state += K @ innovation
            I = np.eye(self.covariance.shape[0])
            self.covariance = (I - K @ H) @ self.covariance

    def predict_measurement(self, landmark_id):
        """Predict expected measurement for a landmark"""
        # Robot state
        robot_x, robot_y, robot_theta = self.state[:3]

        # Landmark state
        lm_x = self.state[3 + 2 * landmark_id]
        lm_y = self.state[3 + 2 * landmark_id + 1]

        # Calculate relative position
        dx = lm_x - robot_x
        dy = lm_y - robot_y

        # Predict range and bearing
        predicted_range = np.sqrt(dx**2 + dy**2)
        predicted_bearing = np.arctan2(dy, dx) - robot_theta

        # Normalize bearing
        predicted_bearing = np.arctan2(
            np.sin(predicted_bearing),
            np.cos(predicted_bearing)
        )

        return np.array([predicted_range, predicted_bearing])

    def compute_measurement_jacobian(self, landmark_id):
        """Compute Jacobian of measurement model"""
        # Robot state
        robot_x, robot_y, robot_theta = self.state[:3]

        # Landmark state
        lm_x = self.state[3 + 2 * landmark_id]
        lm_y = self.state[3 + 2 * landmark_id + 1]

        # Relative position
        dx = lm_x - robot_x
        dy = lm_y - robot_y
        q = dx**2 + dy**2

        H = np.zeros((2, self.state_dim))

        if q > 1e-6:
            # Partial derivatives with respect to robot state
            H[0, 0] = -dx / np.sqrt(q)  # ∂range/∂x
            H[0, 1] = -dy / np.sqrt(q)  # ∂range/∂y

            H[1, 0] = dy / q  # ∂bearing/∂x
            H[1, 1] = -dx / q  # ∂bearing/∂y
            H[1, 2] = -1      # ∂bearing/∂theta

            # Partial derivatives with respect to landmark state
            H[0, 3 + 2 * landmark_id] = dx / np.sqrt(q)  # ∂range/∂lm_x
            H[0, 3 + 2 * landmark_id + 1] = dy / np.sqrt(q)  # ∂range/∂lm_y

            H[1, 3 + 2 * landmark_id] = -dy / q  # ∂bearing/∂lm_x
            H[1, 3 + 2 * landmark_id + 1] = dx / q  # ∂bearing/∂lm_y

        return H

    def initialize_landmark(self, landmark_id, range_meas, bearing_meas):
        """Initialize a new landmark"""
        # Robot state
        robot_x, robot_y, robot_theta = self.state[:3]

        # Calculate landmark position in world frame
        world_bearing = robot_theta + bearing_meas
        lm_x = robot_x + range_meas * np.cos(world_bearing)
        lm_y = robot_y + range_meas * np.sin(world_bearing)

        # Set landmark state
        self.state[3 + 2 * landmark_id] = lm_x
        self.state[3 + 2 * landmark_id + 1] = lm_y
        self.landmark_initialized[landmark_id] = True

    def get_motion_noise(self):
        """Get motion noise covariance matrix"""
        # Expand motion noise to full state dimension
        Q_full = np.zeros((self.state_dim, self.state_dim))
        Q_full[:3, :3] = self.Q
        return Q_full
```

## Localization Techniques

### Monte Carlo Localization (Particle Filter)

```python
class MonteCarloLocalization:
    def __init__(self, map_grid, initial_pose, num_particles=1000):
        self.map = map_grid
        self.num_particles = num_particles

        # Initialize particles around initial pose
        self.particles = np.zeros((num_particles, 3))  # x, y, theta
        for i in range(num_particles):
            # Add noise to initial pose
            noise = np.random.normal(0, [0.1, 0.1, 0.05])
            self.particles[i] = initial_pose + noise

        # Normalize particle weights
        self.weights = np.ones(num_particles) / num_particles

    def predict(self, control_input, dt):
        """Predict particle motion based on control input"""
        v, omega = control_input

        for i in range(self.num_particles):
            x, y, theta = self.particles[i]

            # Add noise to control input
            v_noisy = v + np.random.normal(0, 0.05)
            omega_noisy = omega + np.random.normal(0, 0.01)

            # Motion model
            if abs(omega_noisy) < 1e-6:  # Straight line
                x_new = x + v_noisy * dt * np.cos(theta)
                y_new = y + v_noisy * dt * np.sin(theta)
                theta_new = theta
            else:  # Circular motion
                radius = v_noisy / omega_noisy
                x_new = x + radius * (np.sin(theta + omega_noisy * dt) - np.sin(theta))
                y_new = y + radius * (np.cos(theta) - np.cos(theta + omega_noisy * dt))
                theta_new = theta + omega_noisy * dt

            # Normalize angle
            theta_new = np.arctan2(np.sin(theta_new), np.cos(theta_new))

            self.particles[i] = [x_new, y_new, theta_new]

    def update(self, observations):
        """Update particle weights based on sensor observations"""
        for i in range(self.num_particles):
            particle_pose = self.particles[i]

            # Calculate expected observations for this particle
            expected_observations = self.predict_observations(particle_pose)

            # Calculate likelihood of actual observations
            likelihood = self.calculate_observation_likelihood(
                observations, expected_observations)

            self.weights[i] *= likelihood

        # Normalize weights
        total_weight = np.sum(self.weights)
        if total_weight > 0:
            self.weights /= total_weight
        else:
            # Reset if all weights are zero
            self.weights = np.ones(self.num_particles) / self.num_particles

    def predict_observations(self, pose):
        """Predict what sensor would observe from given pose"""
        x, y, theta = pose
        predicted_ranges = []

        # Simulate laser scan from this pose
        for angle in np.linspace(-np.pi, np.pi, 360):  # 360 degree scan
            # Ray cast in this direction
            range_reading = self.ray_cast_range(x, y, theta + angle)
            predicted_ranges.append(range_reading)

        return np.array(predicted_ranges)

    def ray_cast_range(self, x, y, angle):
        """Cast a ray and return distance to nearest obstacle"""
        max_range = 10.0
        step_size = 0.1

        for dist in np.arange(0, max_range, step_size):
            test_x = x + dist * np.cos(angle)
            test_y = y + dist * np.sin(angle)

            # Convert to grid coordinates and check occupancy
            grid_x, grid_y = self.map.world_to_grid(test_x, test_y)
            if self.map.is_valid_cell(grid_x, grid_y):
                occupancy = self.map.get_occupancy_probability(grid_x, grid_y)
                if occupancy > 0.7:  # Considered occupied
                    return dist
            else:
                return max_range  # Out of map bounds

        return max_range

    def calculate_observation_likelihood(self, actual, predicted):
        """Calculate likelihood of actual observations given predictions"""
        # Simple Gaussian likelihood model
        diff = actual - predicted
        variance = 0.1  # Sensor variance
        likelihood = np.exp(-0.5 * np.sum(diff**2) / variance)

        # Avoid zero likelihood
        return max(likelihood, 1e-6)

    def resample(self):
        """Resample particles based on weights"""
        # Systematic resampling
        indices = self.systematic_resample()
        self.particles = self.particles[indices]
        self.weights = np.ones(self.num_particles) / self.num_particles

    def systematic_resample(self):
        """Systematic resampling algorithm"""
        cumulative_sum = np.cumsum(self.weights)
        start = np.random.uniform(0, 1.0 / self.num_particles)
        indices = []
        i, j = 0, 0
        while i < self.num_particles:
            if start + i / self.num_particles < cumulative_sum[j]:
                indices.append(j)
                i += 1
            else:
                j += 1
        return indices

    def estimate_pose(self):
        """Estimate current pose as weighted average of particles"""
        weighted_sum = np.zeros(3)
        for i in range(self.num_particles):
            weighted_sum += self.weights[i] * self.particles[i]

        # Calculate average orientation (accounting for angle wrapping)
        x_avg = weighted_sum[0]
        y_avg = weighted_sum[1]

        # Average orientation using complex numbers to handle wrapping
        sum_cos = sum(w * np.cos(p[2]) for w, p in zip(self.weights, self.particles))
        sum_sin = sum(w * np.sin(p[2]) for w, p in zip(self.weights, self.particles))
        theta_avg = np.arctan2(sum_sin, sum_cos)

        return np.array([x_avg, y_avg, theta_avg])
```

## Advanced Mapping Techniques

### OctoMap (3D Occupancy Mapping)

```python
class OctoMap:
    def __init__(self, resolution=0.1):
        self.resolution = resolution
        self.root = OctreeNode(resolution)
        self.size = resolution  # Size of smallest octree cell

    def insert_point_cloud(self, point_cloud, robot_pose):
        """Insert point cloud data into octree"""
        for point in point_cloud:
            # Transform point to world coordinates if needed
            world_point = self.transform_point(point, robot_pose)
            self.update_node(world_point, True)  # Mark as occupied

    def transform_point(self, point, pose):
        """Transform point from sensor frame to world frame"""
        x, y, z = point
        rx, ry, rz, rtheta = pose  # Simplified 2D pose + height

        # Apply rotation and translation
        cos_theta = np.cos(rtheta)
        sin_theta = np.sin(rtheta)

        world_x = rx + x * cos_theta - y * sin_theta
        world_y = ry + x * sin_theta + y * cos_theta
        world_z = rz + z

        return np.array([world_x, world_y, world_z])

    def update_node(self, point, occupied):
        """Update occupancy probability of node containing point"""
        # Find or create leaf node at point location
        leaf = self.get_leaf_node(point)

        # Update occupancy probability
        if occupied:
            leaf.update_probability(0.7)  # Hit probability
        else:
            leaf.update_probability(0.3)  # Miss probability

    def get_leaf_node(self, point):
        """Get or create leaf node at point location"""
        # This would implement the octree traversal logic
        # For brevity, simplified implementation
        pass

class OctreeNode:
    def __init__(self, resolution):
        self.resolution = resolution
        self.children = [None] * 8  # 8 children for octree
        self.is_leaf = True
        self.occupancy = 0.5  # Initial unknown probability
        self.log_odds = 0.0   # Log odds representation

    def update_probability(self, new_prob):
        """Update occupancy probability using log odds"""
        # Convert to log odds
        new_log_odds = np.log(new_prob / (1 - new_prob))

        # Update
        self.log_odds += new_log_odds

        # Convert back to probability
        odds = np.exp(self.log_odds)
        self.occupancy = odds / (1 + odds)

        # Clamp probability
        self.occupancy = np.clip(self.occupancy, 0.01, 0.99)
```

## Map Management and Optimization

### Dynamic Map Updates

```python
class DynamicMapManager:
    def __init__(self, initial_map_size=100, resolution=0.1):
        self.resolution = resolution
        self.map_data = {}
        self.active_regions = set()
        self.map_update_queue = []

        # Initialize with a basic map
        self.global_map = OccupancyGrid(
            width=initial_map_size,
            height=initial_map_size,
            resolution=resolution
        )

    def update_region(self, center_x, center_y, size, new_data):
        """Update a specific region of the map"""
        # Determine region boundaries
        half_size = size / 2
        x_min, x_max = center_x - half_size, center_x + half_size
        y_min, y_max = center_y - half_size, center_y + half_size

        # Update map with new data
        region_data = self.extract_region_data(new_data, x_min, x_max, y_min, y_max)
        self.apply_region_update(x_min, x_max, y_min, y_max, region_data)

    def extract_region_data(self, full_data, x_min, x_max, y_min, y_max):
        """Extract data for a specific region"""
        # This would process the full sensor data to extract only
        # the data relevant to the specified region
        pass

    def apply_region_update(self, x_min, x_max, y_min, y_max, region_data):
        """Apply updates to a specific map region"""
        # Update the occupancy grid with new region data
        for x in np.arange(x_min, x_max, self.resolution):
            for y in np.arange(y_min, y_max, self.resolution):
                grid_x, grid_y = self.global_map.world_to_grid(x, y)
                if self.global_map.is_valid_cell(grid_x, grid_y):
                    # Update with new sensor data
                    self.global_map.update_cell(grid_x, grid_y, region_data.get((x, y), 0))

    def merge_maps(self, new_map, transform):
        """Merge a new map with the global map"""
        # Apply transformation to align maps
        transformed_map = self.apply_transform(new_map, transform)

        # Merge overlapping regions
        self.global_map = self.fuse_maps(self.global_map, transformed_map)

    def apply_transform(self, map_data, transform):
        """Apply transformation to map data"""
        # This would transform map coordinates according to the pose
        pass

    def fuse_maps(self, map1, map2):
        """Fuse two maps together"""
        # Simple approach: update map1 with map2's data where available
        # More sophisticated approaches would consider sensor uncertainties
        pass

    def get_local_map(self, robot_pose, radius):
        """Get a local map around the robot"""
        robot_x, robot_y = robot_pose[0], robot_pose[1]

        # Calculate boundaries
        x_min = robot_x - radius
        x_max = robot_x + radius
        y_min = robot_y - radius
        y_max = robot_y + radius

        # Extract local region
        local_map = self.extract_map_region(x_min, x_max, y_min, y_max)
        return local_map

    def extract_map_region(self, x_min, x_max, y_min, y_max):
        """Extract a region from the global map"""
        # Convert boundaries to grid coordinates
        grid_x_min, grid_y_min = self.global_map.world_to_grid(x_min, y_min)
        grid_x_max, grid_y_max = self.global_map.world_to_grid(x_max, y_max)

        # Ensure valid coordinates
        grid_x_min = max(0, grid_x_min)
        grid_y_min = max(0, grid_y_min)
        grid_x_max = min(self.global_map.grid_width - 1, grid_x_max)
        grid_y_max = min(self.global_map.grid_height - 1, grid_y_max)

        # Extract region
        region_data = self.global_map.log_odds[grid_y_min:grid_y_max+1,
                                              grid_x_min:grid_x_max+1]

        return region_data
```

## Best Practices for Mapping and Localization

### 1. Data Association
- Implement robust feature matching algorithms
- Use geometric consistency checks
- Handle ambiguous or repetitive environments

### 2. Computational Efficiency
- Use hierarchical maps for large environments
- Implement multi-resolution representations
- Consider GPU acceleration for large datasets

### 3. Robustness
- Handle sensor failures gracefully
- Implement loop closure detection
- Monitor estimation consistency

### 4. Memory Management
- Implement map compression techniques
- Use dynamic map loading/unloading
- Consider octree or other sparse representations

### 5. Validation and Testing
- Test in various environments
- Validate consistency of estimates
- Monitor mapping accuracy over time

Mapping and localization form the foundation of autonomous robot navigation, enabling robots to understand their environment and determine their position within it. These capabilities are essential for Physical AI systems to operate effectively in real-world scenarios.