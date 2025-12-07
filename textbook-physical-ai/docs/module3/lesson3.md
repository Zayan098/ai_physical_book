---
title: Sensor Fusion and State Estimation
sidebar_position: 4
description: Techniques for fusing multiple sensor inputs and estimating system state
---

# Lesson 3: Sensor Fusion and State Estimation

## Overview

This lesson covers sensor fusion and state estimation techniques, which are critical for Physical AI systems to maintain accurate knowledge of their state and environment. Sensor fusion combines data from multiple sensors to provide more reliable and accurate estimates than any single sensor could provide.

## Probabilistic Foundations

### Bayes' Rule in State Estimation

Bayes' rule forms the foundation of probabilistic state estimation:

```
P(state|measurements) = P(measurements|state) * P(state) / P(measurements)
```

This allows us to update our belief about the system state based on new measurements.

```python
import numpy as np
from scipy.stats import multivariate_normal

class BayesFilter:
    def __init__(self, state_dim):
        self.state_dim = state_dim
        self.belief_mean = np.zeros(state_dim)
        self.belief_cov = np.eye(state_dim) * 1000  # High initial uncertainty

    def prediction_step(self, motion_model, control_input, dt):
        """Predict next state based on motion model"""
        # Predict mean
        self.belief_mean = motion_model(self.belief_mean, control_input, dt)

        # Predict covariance (linearized motion model)
        F = self.compute_motion_jacobian(control_input, dt)
        motion_noise = self.get_motion_noise_covariance(dt)
        self.belief_cov = F @ self.belief_cov @ F.T + motion_noise

    def update_step(self, measurement, measurement_model, measurement_noise):
        """Update belief based on measurement"""
        # Predicted measurement
        predicted_measurement = measurement_model(self.belief_mean)

        # Innovation (measurement residual)
        innovation = measurement - predicted_measurement

        # Innovation covariance
        H = self.compute_measurement_jacobian()
        innovation_cov = H @ self.belief_cov @ H.T + measurement_noise

        # Kalman gain
        kalman_gain = self.belief_cov @ H.T @ np.linalg.inv(innovation_cov)

        # Update state estimate
        self.belief_mean = self.belief_mean + kalman_gain @ innovation

        # Update covariance
        I = np.eye(self.belief_cov.shape[0])
        self.belief_cov = (I - kalman_gain @ H) @ self.belief_cov

    def compute_motion_jacobian(self, control_input, dt):
        """Compute Jacobian of motion model (linearization)"""
        # This would be specific to the motion model
        # For example, for constant velocity: F = [[1, dt], [0, 1]]
        pass

    def get_motion_noise_covariance(self, dt):
        """Get motion noise covariance matrix"""
        # This would be based on system characteristics
        pass
```

## Kalman Filter Implementation

### Extended Kalman Filter (EKF)

The EKF handles nonlinear systems by linearizing around the current estimate:

```python
class ExtendedKalmanFilter:
    def __init__(self, state_dim, measurement_dim):
        self.state_dim = state_dim
        self.measurement_dim = measurement_dim

        # Initialize state and covariance
        self.state = np.zeros(state_dim)
        self.covariance = np.eye(state_dim) * 1.0

        # Process and measurement noise
        self.Q = np.eye(state_dim) * 0.1  # Process noise
        self.R = np.eye(measurement_dim) * 1.0  # Measurement noise

    def predict(self, control_input, dt):
        """Prediction step for EKF"""
        # Nonlinear motion model
        self.state = self.motion_model(self.state, control_input, dt)

        # Linearize motion model (Jacobian)
        F = self.linearize_motion_model(self.state, control_input, dt)

        # Predict covariance
        self.covariance = F @ self.covariance @ F.T + self.Q

    def update(self, measurement):
        """Update step for EKF"""
        # Predicted measurement using nonlinear model
        predicted_measurement = self.measurement_model(self.state)

        # Linearize measurement model (Jacobian)
        H = self.linearize_measurement_model(self.state)

        # Innovation
        innovation = measurement - predicted_measurement

        # Innovation covariance
        innovation_cov = H @ self.covariance @ H.T + self.R

        # Kalman gain
        kalman_gain = self.covariance @ H.T @ np.linalg.inv(innovation_cov)

        # Update state
        self.state = self.state + kalman_gain @ innovation

        # Update covariance
        I = np.eye(self.state_dim)
        self.covariance = (I - kalman_gain @ H) @ self.covariance

    def motion_model(self, state, control, dt):
        """Nonlinear motion model - example for 2D position with velocity"""
        # State: [x, y, vx, vy]
        new_state = state.copy()
        new_state[0] += state[2] * dt  # x = x + vx*dt
        new_state[1] += state[3] * dt  # y = y + vy*dt
        # Add control effects if applicable
        return new_state

    def measurement_model(self, state):
        """Nonlinear measurement model - example for position measurement"""
        # Return [x, y] position
        return state[:2]

    def linearize_motion_model(self, state, control, dt):
        """Linearize motion model around current state"""
        # Jacobian of motion model with respect to state
        F = np.eye(self.state_dim)
        F[0, 2] = dt  # ∂x/∂vx = dt
        F[1, 3] = dt  # ∂y/∂vy = dt
        return F

    def linearize_measurement_model(self, state):
        """Linearize measurement model around current state"""
        # Jacobian of measurement model with respect to state
        H = np.zeros((self.measurement_dim, self.state_dim))
        H[0, 0] = 1  # ∂meas_x/∂x = 1
        H[1, 1] = 1  # ∂meas_y/∂y = 1
        return H
```

### Unscented Kalman Filter (UKF)

The UKF uses the unscented transform to better handle nonlinearities:

```python
class UnscentedKalmanFilter:
    def __init__(self, state_dim, measurement_dim):
        self.state_dim = state_dim
        self.measurement_dim = measurement_dim

        # Initialize state and covariance
        self.state = np.zeros(state_dim)
        self.covariance = np.eye(state_dim)

        # UKF parameters
        self.alpha = 1e-3  # Spread of sigma points
        self.beta = 2      # Prior knowledge of distribution
        self.kappa = 0     # Secondary scaling parameter

        # Calculate scaling parameters
        self.lmbda = self.alpha**2 * (self.state_dim + self.kappa) - self.state_dim
        self.gamma = np.sqrt(self.state_dim + self.lmbda)

        # Process and measurement noise
        self.Q = np.eye(state_dim) * 0.1
        self.R = np.eye(measurement_dim) * 1.0

    def generate_sigma_points(self):
        """Generate sigma points using current state and covariance"""
        # Calculate weights
        W_m = np.full(2 * self.state_dim + 1, 1 / (2 * (self.state_dim + self.lmbda)))
        W_c = W_m.copy()
        W_m[0] = self.lmbda / (self.state_dim + self.lmbda)
        W_c[0] = self.lmbda / (self.state_dim + self.lmbda) + (1 - self.alpha**2 + self.beta)

        # Generate sigma points
        sigma_points = np.zeros((2 * self.state_dim + 1, self.state_dim))
        sigma_points[0] = self.state

        # Calculate matrix square root
        U = self.gamma * np.linalg.cholesky(self.covariance)

        for i in range(self.state_dim):
            sigma_points[i + 1] = self.state + U[i, :]
            sigma_points[i + 1 + self.state_dim] = self.state - U[i, :]

        return sigma_points, W_m, W_c

    def predict(self, dt):
        """Prediction step for UKF"""
        sigma_points, W_m, W_c = self.generate_sigma_points()

        # Propagate sigma points through motion model
        propagated_points = np.zeros_like(sigma_points)
        for i, point in enumerate(sigma_points):
            propagated_points[i] = self.motion_model(point, dt)

        # Calculate predicted state (weighted mean)
        predicted_state = np.sum(W_m.reshape(-1, 1) * propagated_points, axis=0)

        # Calculate predicted covariance
        predicted_cov = self.Q.copy()
        for i in range(len(sigma_points)):
            diff = (propagated_points[i] - predicted_state).reshape(-1, 1)
            predicted_cov += W_c[i] * diff @ diff.T

        self.state = predicted_state
        self.covariance = predicted_cov

    def update(self, measurement):
        """Update step for UKF"""
        # Generate sigma points from predicted state
        sigma_points, W_m, W_c = self.generate_sigma_points()

        # Transform sigma points through measurement model
        measurement_points = np.zeros((len(sigma_points), self.measurement_dim))
        for i, point in enumerate(sigma_points):
            measurement_points[i] = self.measurement_model(point)

        # Calculate predicted measurement (weighted mean)
        predicted_measurement = np.sum(W_m.reshape(-1, 1) * measurement_points, axis=0)

        # Calculate innovation covariance
        innovation_cov = self.R.copy()
        for i in range(len(sigma_points)):
            diff = (measurement_points[i] - predicted_measurement).reshape(-1, 1)
            innovation_cov += W_c[i] * diff @ diff.T

        # Calculate cross-covariance
        cross_cov = np.zeros((self.state_dim, self.measurement_dim))
        for i in range(len(sigma_points)):
            state_diff = (sigma_points[i] - self.state).reshape(-1, 1)
            meas_diff = (measurement_points[i] - predicted_measurement).reshape(-1, 1)
            cross_cov += W_c[i] * state_diff @ meas_diff.T

        # Calculate Kalman gain
        kalman_gain = cross_cov @ np.linalg.inv(innovation_cov)

        # Update state and covariance
        innovation = measurement - predicted_measurement
        self.state = self.state + kalman_gain @ innovation
        self.covariance = self.covariance - kalman_gain @ innovation_cov @ kalman_gain.T

    def motion_model(self, state, dt):
        """Nonlinear motion model"""
        # Example: constant velocity model
        new_state = state.copy()
        new_state[0] += state[2] * dt  # x += vx*dt
        new_state[1] += state[3] * dt  # y += vy*dt
        return new_state

    def measurement_model(self, state):
        """Nonlinear measurement model"""
        # Example: position measurement
        return state[:2]
```

## Particle Filter Implementation

Particle filters are useful for multimodal distributions and highly nonlinear systems:

```python
class ParticleFilter:
    def __init__(self, state_dim, num_particles=1000):
        self.state_dim = state_dim
        self.num_particles = num_particles

        # Initialize particles
        self.particles = np.random.randn(num_particles, state_dim)
        self.weights = np.ones(num_particles) / num_particles

    def predict(self, control_input, dt):
        """Predict step: propagate particles through motion model"""
        for i in range(self.num_particles):
            # Add process noise
            noise = np.random.normal(0, 0.1, self.state_dim)
            self.particles[i] = self.motion_model(
                self.particles[i], control_input, dt) + noise

    def update(self, measurement):
        """Update step: weight particles based on measurement likelihood"""
        for i in range(self.num_particles):
            # Calculate likelihood of measurement given particle state
            predicted_measurement = self.measurement_model(self.particles[i])
            likelihood = self.calculate_likelihood(measurement, predicted_measurement)
            self.weights[i] *= likelihood

        # Normalize weights
        self.weights = self.weights / np.sum(self.weights)

        # Resample if effective sample size is too low
        if self.calculate_effective_sample_size() < self.num_particles / 2:
            self.resample()

    def motion_model(self, state, control, dt):
        """Motion model for particle propagation"""
        new_state = state.copy()
        # Add motion based on control input and time step
        # This is a simplified example
        new_state[0] += new_state[2] * dt  # x += vx*dt
        new_state[1] += new_state[3] * dt  # y += vy*dt
        return new_state

    def measurement_model(self, state):
        """Measurement model for particle likelihood"""
        # Return expected measurement given state
        return state[:2]  # Example: position measurement

    def calculate_likelihood(self, measurement, predicted_measurement, std=0.5):
        """Calculate likelihood of measurement given prediction"""
        diff = measurement - predicted_measurement
        likelihood = np.exp(-0.5 * np.sum((diff / std)**2))
        return likelihood

    def calculate_effective_sample_size(self):
        """Calculate effective sample size"""
        return 1.0 / np.sum(self.weights**2)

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

    def estimate_state(self):
        """Estimate state as weighted average of particles"""
        return np.average(self.particles, axis=0, weights=self.weights)
```

## Multi-Sensor Fusion

### IMU and Camera Fusion

Fusing IMU and camera data for improved pose estimation:

```python
class IMUCameraFusion:
    def __init__(self):
        self.imu_filter = ExtendedKalmanFilter(state_dim=7, measurement_dim=6)  # pos(3) + orient(4) + vel(3) + bias(6)
        self.camera_tracker = FeatureBasedSLAM()
        self.fusion_filter = ExtendedKalmanFilter(state_dim=13, measurement_dim=6)  # Combined state

    def fuse_imu_camera(self, imu_data, camera_image, dt):
        """Fuse IMU and camera data for pose estimation"""
        # Process IMU data
        imu_state = self.process_imu_data(imu_data, dt)

        # Process camera data
        camera_poses = self.camera_tracker.process_frame(camera_image, dt)

        # Fuse the data using appropriate fusion algorithm
        fused_state = self.fuse_states(imu_state, camera_poses)

        return fused_state

    def process_imu_data(self, imu_data, dt):
        """Process IMU data for state estimation"""
        # Integrate gyroscope for orientation
        orientation_quat = self.integrate_gyro(
            imu_data['gyro'], dt, self.previous_orientation)

        # Integrate accelerometer for position (with gravity compensation)
        position = self.integrate_acceleration(
            imu_data['accel'], orientation_quat, dt, self.previous_position)

        return {
            'position': position,
            'orientation': orientation_quat,
            'linear_velocity': self.estimate_velocity()
        }

    def integrate_gyro(self, angular_velocity, dt, prev_orientation):
        """Integrate gyroscope data"""
        # Convert angular velocity to rotation increment
        angle = np.linalg.norm(angular_velocity) * dt
        if angle < 1e-6:
            return prev_orientation

        axis = angular_velocity / np.linalg.norm(angular_velocity)
        dq = np.array([
            axis[0] * np.sin(angle/2),
            axis[1] * np.sin(angle/2),
            axis[2] * np.sin(angle/2),
            np.cos(angle/2)
        ])

        # Multiply quaternions
        new_orientation = self.quaternion_multiply(prev_orientation, dq)
        return new_orientation / np.linalg.norm(new_orientation)

    def quaternion_multiply(self, q1, q2):
        """Multiply two quaternions"""
        w1, x1, y1, z1 = q1
        w2, x2, y2, z2 = q2

        w = w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2
        x = w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2
        y = w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2
        z = w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2

        return np.array([w, x, y, z])
```

### LIDAR and Vision Fusion

Combining LIDAR and vision data for robust environment perception:

```python
class LIDARVisionFusion:
    def __init__(self):
        self.lidar_detector = LIDARSensor()
        self.vision_detector = DeepObjectDetector()
        self.calibration_data = self.load_calibration()  # Extrinsic calibration

    def load_calibration(self):
        """Load extrinsic calibration between LIDAR and camera"""
        # This would load the transformation matrix between sensors
        # Format: 4x4 transformation matrix
        return np.eye(4)  # Placeholder

    def fuse_detections(self, lidar_scan, image):
        """Fuse LIDAR and vision detections"""
        # Detect objects in LIDAR data
        lidar_detections = self.process_lidar_scan(lidar_scan)

        # Detect objects in image
        vision_detections = self.vision_detector.detect_objects(image)

        # Transform vision detections to 3D using depth
        vision_3d_detections = self.project_vision_to_3d(vision_detections, image)

        # Transform vision detections to LIDAR frame
        vision_in_lidar_frame = self.transform_to_lidar_frame(
            vision_3d_detections, self.calibration_data)

        # Associate and fuse detections
        fused_detections = self.associate_and_fuse(
            lidar_detections, vision_in_lidar_frame)

        return fused_detections

    def project_vision_to_3d(self, vision_detections, image):
        """Project 2D vision detections to 3D using depth information"""
        # This would use depth from stereo, ToF, or monocular depth estimation
        detections_3d = []
        for detection in vision_detections:
            # Get center of bounding box
            center_x = (detection['bbox'][0] + detection['bbox'][2]) / 2
            center_y = (detection['bbox'][1] + detection['bbox'][3]) / 2

            # Get depth at center point
            depth = self.get_depth_at_pixel(center_x, center_y)

            # Convert to 3D coordinates
            x = (center_x - self.camera_cx) * depth / self.camera_fx
            y = (center_y - self.camera_cy) * depth / self.camera_fy
            z = depth

            detection_3d = {
                'position': np.array([x, y, z]),
                'size': self.estimate_size_from_depth(detection, depth),
                'confidence': detection['confidence']
            }
            detections_3d.append(detection_3d)

        return detections_3d

    def associate_and_fuse(self, lidar_dets, vision_dets):
        """Associate and fuse LIDAR and vision detections"""
        associations = []
        fused_detections = []

        # Simple nearest-neighbor association based on distance
        for lidar_det in lidar_dets:
            best_vision_det = None
            min_distance = float('inf')

            for vision_det in vision_dets:
                distance = np.linalg.norm(
                    lidar_det['position'] - vision_det['position'])
                if distance < min_distance and distance < self.association_threshold:
                    min_distance = distance
                    best_vision_det = vision_det

            if best_vision_det:
                # Fuse the detections
                fused_detection = self.fuse_detection_pair(
                    lidar_det, best_vision_det)
                fused_detections.append(fused_detection)
            else:
                # Use LIDAR-only detection
                fused_detections.append(lidar_det)

        # Add unassociated vision detections
        for vision_det in vision_dets:
            associated = False
            for fused_det in fused_detections:
                if (np.linalg.norm(fused_det['position'] - vision_det['position'])
                    < self.association_threshold):
                    associated = True
                    break

            if not associated:
                fused_detections.append(vision_det)

        return fused_detections

    def fuse_detection_pair(self, lidar_det, vision_det):
        """Fuse a pair of associated LIDAR and vision detections"""
        # Weighted average based on confidence
        lidar_conf = lidar_det.get('confidence', 0.7)
        vision_conf = vision_det.get('confidence', 0.8)

        total_weight = lidar_conf + vision_conf
        fused_position = (lidar_conf * lidar_det['position'] +
                         vision_conf * vision_det['position']) / total_weight

        return {
            'position': fused_position,
            'size': self.combine_sizes(lidar_det.get('size'), vision_det.get('size')),
            'confidence': max(lidar_conf, vision_conf)  # Higher of the two
        }
```

## Sensor Management and Scheduling

### Adaptive Sensor Scheduling

```python
class AdaptiveSensorManager:
    def __init__(self, sensors):
        self.sensors = sensors
        self.sensor_states = {name: {'last_read': 0, 'frequency': 10}
                             for name in sensors.keys()}
        self.task_requirements = {}  # Task-specific sensor requirements

    def determine_sensor_schedule(self, current_task, robot_state):
        """Determine optimal sensor schedule based on current task and state"""
        schedule = {}

        # Different tasks require different sensor priorities
        if current_task == 'navigation':
            schedule['lidar'] = {'frequency': 10, 'priority': 1}
            schedule['imu'] = {'frequency': 100, 'priority': 2}
            schedule['camera'] = {'frequency': 5, 'priority': 3}
        elif current_task == 'object_manipulation':
            schedule['camera'] = {'frequency': 30, 'priority': 1}
            schedule['force_torque'] = {'frequency': 100, 'priority': 2}
            schedule['joint_encoders'] = {'frequency': 100, 'priority': 3}
        elif current_task == 'balance_control':
            schedule['imu'] = {'frequency': 200, 'priority': 1}
            schedule['joint_encoders'] = {'frequency': 200, 'priority': 2}
            schedule['force_torque'] = {'frequency': 200, 'priority': 3}

        return schedule

    def adjust_sensor_frequency(self, sensor_name, new_frequency):
        """Dynamically adjust sensor reading frequency"""
        if sensor_name in self.sensor_states:
            self.sensor_states[sensor_name]['frequency'] = new_frequency

    def should_read_sensor(self, sensor_name, current_time):
        """Determine if sensor should be read at current time"""
        sensor_state = self.sensor_states[sensor_name]
        time_since_last_read = current_time - sensor_state['last_read']
        required_interval = 1.0 / sensor_state['frequency']

        return time_since_last_read >= required_interval
```

## Best Practices for Sensor Fusion

### 1. Data Synchronization
- Use hardware triggers or software timestamps for synchronization
- Implement interpolation for time alignment
- Account for sensor latency differences

### 2. Calibration
- Perform regular extrinsic and intrinsic calibration
- Monitor calibration drift over time
- Implement online calibration when possible

### 3. Failure Handling
- Implement sensor health monitoring
- Use graceful degradation when sensors fail
- Maintain backup estimation methods

### 4. Computational Efficiency
- Use appropriate filter complexity for the application
- Implement multi-rate processing when possible
- Consider distributed processing for large systems

### 5. Validation and Testing
- Test fusion algorithms under various conditions
- Validate consistency of estimates
- Monitor filter performance metrics

Effective sensor fusion and state estimation are fundamental to robust Physical AI systems, enabling robots to maintain accurate awareness of their state and environment even when individual sensors are noisy or fail.