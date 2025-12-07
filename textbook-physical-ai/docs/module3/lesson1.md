---
title: Sensor Types and Integration
sidebar_position: 2
description: Overview of different sensor types and their integration in robotic systems
---

# Lesson 1: Sensor Types and Integration

## Overview

This lesson provides a comprehensive overview of the various sensor types used in Physical AI systems and how they are integrated to create robust perception capabilities. Understanding sensor characteristics and integration strategies is fundamental to building effective robotic systems.

## Camera Systems

### RGB Cameras

RGB cameras provide color information and are fundamental for visual perception:

```python
import cv2
import numpy as np

class RGBCamera:
    def __init__(self, camera_id=0, width=640, height=480):
        self.cap = cv2.VideoCapture(camera_id)
        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, width)
        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, height)
        self.cap.set(cv2.CAP_PROP_FPS, 30)

    def capture_image(self):
        ret, frame = self.cap.read()
        if ret:
            return frame
        else:
            raise Exception("Failed to capture image")

    def undistort_image(self, image, camera_matrix, dist_coeffs):
        """Remove lens distortion from image"""
        h, w = image.shape[:2]
        new_camera_matrix, roi = cv2.getOptimalNewCameraMatrix(
            camera_matrix, dist_coeffs, (w, h), 1, (w, h))
        undistorted = cv2.undistort(
            image, camera_matrix, dist_coeffs, None, new_camera_matrix)
        x, y, w, h = roi
        undistorted = undistorted[y:y+h, x:x+w]
        return undistorted
```

### Stereo Vision

Stereo cameras provide depth information by comparing images from two viewpoints:

```python
class StereoCamera:
    def __init__(self, left_camera, right_camera):
        self.left_camera = left_camera
        self.right_camera = right_camera
        self.stereo_matcher = cv2.StereoSGBM_create(
            minDisparity=0,
            numDisparities=16*10,  # Must be divisible by 16
            blockSize=5,
            P1=8 * 3 * 5**2,
            P2=32 * 3 * 5**2,
            disp12MaxDiff=1,
            uniquenessRatio=15,
            speckleWindowSize=0,
            speckleRange=2,
            preFilterCap=63,
            mode=cv2.STEREO_SGBM_MODE_SGBM_3WAY
        )

    def compute_depth_map(self):
        left_img = self.left_camera.capture_image()
        right_img = self.right_camera.capture_image()

        # Convert to grayscale
        left_gray = cv2.cvtColor(left_img, cv2.COLOR_BGR2GRAY)
        right_gray = cv2.cvtColor(right_img, cv2.COLOR_BGR2GRAY)

        # Compute disparity map
        disparity = self.stereo_matcher.compute(left_gray, right_gray)
        disparity = disparity.astype(np.float32) / 16.0

        # Convert disparity to depth
        depth_map = self.disparity_to_depth(disparity)

        return depth_map

    def disparity_to_depth(self, disparity, baseline=0.12, focal_length=700):
        """Convert disparity to depth using triangulation"""
        # Avoid division by zero
        disparity[disparity == 0] = 0.01
        depth = (baseline * focal_length) / disparity
        return depth
```

### Time-of-Flight and Depth Cameras

Depth cameras like Intel RealSense or Kinect provide direct depth measurements:

```python
import pyrealsense2 as rs

class DepthCamera:
    def __init__(self):
        self.pipeline = rs.pipeline()
        self.config = rs.config()
        self.config.enable_stream(rs.stream.depth, 640, 480, rs.format.z16, 30)
        self.config.enable_stream(rs.stream.color, 640, 480, rs.format.bgr8, 30)

        self.pipeline.start(self.config)

    def capture_depth_frame(self):
        frames = self.pipeline.wait_for_frames()
        depth_frame = frames.get_depth_frame()
        color_frame = frames.get_color_frame()

        if not depth_frame or not color_frame:
            return None, None

        depth_image = np.asanyarray(depth_frame.get_data())
        color_image = np.asanyarray(color_frame.get_data())

        return depth_image, color_image

    def get_depth_at_point(self, x, y):
        """Get depth value at specific pixel coordinates"""
        depth_image, _ = self.capture_depth_frame()
        if depth_image is not None:
            return depth_image[y, x]
        return None
```

## Range Sensors

### LIDAR Systems

LIDAR provides precise 3D range measurements and is crucial for navigation and mapping:

```python
import numpy as np

class LIDARSensor:
    def __init__(self, angle_resolution=1.0, max_range=10.0):
        self.angle_resolution = angle_resolution
        self.max_range = max_range
        self.fov = 360  # Field of view in degrees
        self.num_beams = int(self.fov / self.angle_resolution)

    def simulate_scan(self, environment_map, robot_pose):
        """Simulate LIDAR scan in given environment"""
        angles = np.linspace(0, 2*np.pi, self.num_beams, endpoint=False)
        ranges = np.zeros(self.num_beams)

        for i, angle in enumerate(angles):
            # Transform angle to world coordinates
            world_angle = angle + robot_pose[2]  # robot_pose[2] is theta
            ray_direction = np.array([np.cos(world_angle), np.sin(world_angle)])

            # Cast ray to find intersection with obstacles
            range_measurement = self.cast_ray(
                robot_pose[:2], ray_direction, environment_map)
            ranges[i] = min(range_measurement, self.max_range)

        return ranges

    def cast_ray(self, start_pos, direction, environment_map):
        """Cast ray and return distance to nearest obstacle"""
        # Simplified ray casting implementation
        step_size = 0.01  # 1cm steps
        current_pos = start_pos.copy()
        distance = 0

        while distance < self.max_range:
            current_pos += direction * step_size
            distance += step_size

            # Check if current position is in obstacle
            if self.is_obstacle_at(current_pos, environment_map):
                return distance

        return self.max_range

    def is_obstacle_at(self, pos, environment_map):
        """Check if position is occupied by obstacle"""
        # Simplified implementation - would use actual map data
        return False
```

### Ultrasonic Sensors

Ultrasonic sensors provide simple distance measurements:

```python
class UltrasonicSensor:
    def __init__(self, sensor_id, max_range=4.0):
        self.sensor_id = sensor_id
        self.max_range = max_range
        self.min_range = 0.02  # 2cm minimum

    def measure_distance(self):
        """Simulate distance measurement"""
        # In real implementation, this would interface with hardware
        # Simulate some measurement noise
        true_distance = self.get_true_distance()
        noise = np.random.normal(0, 0.01)  # 1cm standard deviation
        measured_distance = max(
            self.min_range,
            min(self.max_range, true_distance + noise)
        )
        return measured_distance

    def get_true_distance(self):
        """Get true distance (in real system, this would come from other sensors or simulation)"""
        # Placeholder - would be implemented based on system context
        return 1.0  # 1 meter
```

## Inertial Sensors

### IMU Integration

IMUs provide orientation and acceleration data essential for balance and navigation:

```python
class IMUSensor:
    def __init__(self, sensor_id):
        self.sensor_id = sensor_id
        self.orientation = np.array([0, 0, 0, 1])  # Quaternion [x, y, z, w]
        self.angular_velocity = np.zeros(3)  # [x, y, z] in rad/s
        self.linear_acceleration = np.zeros(3)  # [x, y, z] in m/s²
        self.magnetic_field = np.zeros(3)  # [x, y, z] in μT

    def read_sensor_data(self):
        """Read current sensor values"""
        # In real implementation, this would interface with IMU hardware
        data = {
            'orientation': self.orientation.copy(),
            'angular_velocity': self.angular_velocity.copy(),
            'linear_acceleration': self.linear_acceleration.copy(),
            'magnetic_field': self.magnetic_field.copy()
        }
        return data

    def integrate_gyro(self, dt):
        """Integrate gyroscope data to estimate orientation"""
        # Convert angular velocity to rotation vector
        rotation_vector = self.angular_velocity * dt

        # Convert to quaternion increment
        rotation_quat = self.rotation_vector_to_quaternion(rotation_vector)

        # Update orientation
        self.orientation = self.quaternion_multiply(
            self.orientation, rotation_quat)
        self.orientation = self.normalize_quaternion(self.orientation)

    def rotation_vector_to_quaternion(self, rotation_vector):
        """Convert rotation vector to quaternion"""
        angle = np.linalg.norm(rotation_vector)
        if angle < 1e-6:
            return np.array([0, 0, 0, 1])

        axis = rotation_vector / angle
        half_angle = angle / 2
        sin_half = np.sin(half_angle)

        return np.array([
            axis[0] * sin_half,
            axis[1] * sin_half,
            axis[2] * sin_half,
            np.cos(half_angle)
        ])

    def quaternion_multiply(self, q1, q2):
        """Multiply two quaternions"""
        w1, x1, y1, z1 = q1
        w2, x2, y2, z2 = q2

        w = w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2
        x = w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2
        y = w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2
        z = w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2

        return np.array([w, x, y, z])

    def normalize_quaternion(self, q):
        """Normalize quaternion"""
        norm = np.linalg.norm(q)
        if norm > 0:
            return q / norm
        return q
```

## Force and Tactile Sensors

### Force/Torque Sensors

Force/torque sensors are crucial for manipulation and interaction:

```python
class ForceTorqueSensor:
    def __init__(self, sensor_id):
        self.sensor_id = sensor_id
        self.force = np.zeros(3)  # [Fx, Fy, Fz] in Newtons
        self.torque = np.zeros(3)  # [Tx, Ty, Tz] in Nm

    def read_wrench(self):
        """Read 6D force/torque measurement"""
        return {
            'force': self.force.copy(),
            'torque': self.torque.copy()
        }

    def detect_contact(self, force_threshold=5.0):
        """Detect if there's contact based on force threshold"""
        return np.linalg.norm(self.force) > force_threshold

    def estimate_contact_location(self, sensor_frame_position):
        """Estimate contact location using force and torque data"""
        # Using the relationship: tau = r x F
        # This is a simplified approach
        if np.linalg.norm(self.force) > 0.1:  # Avoid division by small numbers
            # Cross product relationship: r = (F x tau) / ||F||² + k*F
            # where k is arbitrary (contact could be anywhere along force line)
            cross_product = np.cross(self.force, self.torque)
            force_magnitude_sq = np.dot(self.force, self.force)
            if force_magnitude_sq > 1e-6:
                moment_arm = cross_product / force_magnitude_sq
                contact_location = sensor_frame_position + moment_arm
                return contact_location

        return None
```

## Sensor Fusion

### Kalman Filter for Sensor Fusion

```python
class KalmanFilter:
    def __init__(self, state_dim, measurement_dim):
        self.state_dim = state_dim
        self.measurement_dim = measurement_dim

        # State: [position, velocity]
        self.state = np.zeros(state_dim)
        self.covariance = np.eye(state_dim) * 1000  # Initial uncertainty

        # Process and measurement noise
        self.process_noise = np.eye(state_dim) * 0.1
        self.measurement_noise = np.eye(measurement_dim) * 1.0

        # Observation matrix
        self.H = np.zeros((measurement_dim, state_dim))
        # For position measurement: H = [1, 0] (measure position only)
        self.H[0, 0] = 1

    def predict(self, dt, control_input=None):
        """Predict next state based on motion model"""
        # Simple constant velocity model
        F = np.array([[1, dt],
                      [0, 1]])  # State transition matrix

        B = np.array([[0.5 * dt**2],
                      [dt]])     # Control input matrix (if applicable)

        # Predict state
        if control_input is not None:
            self.state = F @ self.state + B @ control_input
        else:
            self.state = F @ self.state

        # Predict covariance
        self.covariance = F @ self.covariance @ F.T + self.process_noise

    def update(self, measurement):
        """Update state estimate with measurement"""
        # Innovation
        innovation = measurement - self.H @ self.state

        # Innovation covariance
        innovation_cov = self.H @ self.covariance @ self.H.T + self.measurement_noise

        # Kalman gain
        kalman_gain = self.covariance @ self.H.T @ np.linalg.inv(innovation_cov)

        # Update state
        self.state = self.state + kalman_gain @ innovation

        # Update covariance
        I = np.eye(self.state_dim)
        self.covariance = (I - kalman_gain @ self.H) @ self.covariance

    def get_state(self):
        """Get current state estimate"""
        return self.state.copy()
```

## Sensor Integration Best Practices

### 1. Calibration

Sensors must be properly calibrated to provide accurate measurements:

```python
def calibrate_camera_intrinsics(images, checkerboard_size=(9, 6)):
    """Calibrate camera intrinsic parameters"""
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.001)
    obj_points = []  # 3D points in real world space
    img_points = []  # 2D points in image plane

    # Prepare object points
    objp = np.zeros((checkerboard_size[0] * checkerboard_size[1], 3), np.float32)
    objp[:, :2] = np.mgrid[0:checkerboard_size[0], 0:checkerboard_size[1]].T.reshape(-1, 2)

    for img in images:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        ret, corners = cv2.findChessboardCorners(gray, checkerboard_size, None)

        if ret:
            obj_points.append(objp)
            corners2 = cv2.cornerSubPix(
                gray, corners, (11, 11), (-1, -1), criteria)
            img_points.append(corners2)

    if len(obj_points) > 0:
        ret, mtx, dist, rvecs, tvecs = cv2.calibrateCamera(
            obj_points, img_points, gray.shape[::-1], None, None)
        return mtx, dist  # Camera matrix and distortion coefficients
    return None, None
```

### 2. Synchronization

Multiple sensors should be synchronized for coherent perception:

```python
import threading
import time

class SynchronizedSensorSystem:
    def __init__(self):
        self.sensors = {}
        self.sensor_data = {}
        self.lock = threading.Lock()
        self.last_sync_time = time.time()

    def add_sensor(self, name, sensor_object):
        """Add a sensor to the synchronized system"""
        self.sensors[name] = sensor_object
        self.sensor_data[name] = None

    def synchronize_readings(self):
        """Synchronize readings from all sensors"""
        with self.lock:
            timestamp = time.time()
            synchronized_data = {}

            for name, sensor in self.sensors.items():
                synchronized_data[name] = {
                    'data': sensor.read_sensor_data(),
                    'timestamp': timestamp
                }

            self.last_sync_time = timestamp
            return synchronized_data
```

### 3. Data Association

Linking sensor observations across time and sensors:

```python
class DataAssociation:
    def __init__(self):
        self.tracks = {}  # Tracked objects
        self.next_id = 0

    def associate_detections(self, detections, prediction_function):
        """Associate new detections with existing tracks"""
        associations = {}
        unassigned_detections = list(range(len(detections)))

        # For each existing track, find best matching detection
        for track_id, track in self.tracks.items():
            best_match = None
            best_distance = float('inf')

            for det_idx, detection in enumerate(detections):
                if det_idx not in unassigned_detections:
                    continue

                predicted_pos = prediction_function(track)
                distance = self.calculate_distance(predicted_pos, detection)

                if distance < best_distance and distance < self.max_distance:
                    best_distance = distance
                    best_match = det_idx

            if best_match is not None:
                associations[best_match] = track_id
                unassigned_detections.remove(best_match)

        return associations, unassigned_detections

    def calculate_distance(self, predicted, detection):
        """Calculate distance between prediction and detection"""
        # Implement appropriate distance metric
        return np.linalg.norm(predicted[:2] - detection[:2])
```

Proper sensor integration is fundamental to robust Physical AI systems, enabling robots to perceive their environment accurately and respond appropriately to dynamic conditions.