---
title: Computer Vision for Robotics
sidebar_position: 3
description: Computer vision techniques and algorithms for robotic perception
---

# Lesson 2: Computer Vision for Robotics

## Overview

This lesson explores computer vision techniques specifically tailored for robotic applications. Computer vision enables robots to interpret visual information from cameras and other optical sensors, forming a crucial component of Physical AI systems.

## Image Processing Fundamentals

### Image Enhancement

Image enhancement improves the quality of input images for subsequent processing:

```python
import cv2
import numpy as np

def enhance_image(image):
    """Enhance image quality for better processing"""
    # Convert to LAB color space for better illumination adjustment
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)

    # Apply CLAHE to the L-channel
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8,8))
    l = clahe.apply(l)

    # Merge the CLAHE enhanced L-channel back with A and B channels
    enhanced_lab = cv2.merge([l, a, b])
    enhanced_image = cv2.cvtColor(enhanced_lab, cv2.COLOR_LAB2BGR)

    return enhanced_image

def remove_noise(image, method='gaussian'):
    """Remove noise from image"""
    if method == 'gaussian':
        return cv2.GaussianBlur(image, (5, 5), 0)
    elif method == 'bilateral':
        return cv2.bilateralFilter(image, 9, 75, 75)
    elif method == 'median':
        return cv2.medianBlur(image, 5)
    else:
        return image
```

### Feature Detection

Feature detection identifies distinctive points in images that can be used for matching and tracking:

```python
class FeatureDetector:
    def __init__(self, method='sift'):
        self.method = method
        if method == 'sift':
            self.detector = cv2.SIFT_create()
        elif method == 'orb':
            self.detector = cv2.ORB_create(nfeatures=1000)
        elif method == 'akaze':
            self.detector = cv2.AKAZE_create()

    def detect_and_compute(self, image):
        """Detect features and compute descriptors"""
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        keypoints, descriptors = self.detector.detectAndCompute(gray, None)
        return keypoints, descriptors

    def match_features(self, desc1, desc2, ratio=0.7):
        """Match features between two sets of descriptors"""
        bf = cv2.BFMatcher()
        matches = bf.knnMatch(desc1, desc2, k=2)

        # Apply Lowe's ratio test
        good_matches = []
        for match_pair in matches:
            if len(match_pair) == 2:
                m, n = match_pair
                if m.distance < ratio * n.distance:
                    good_matches.append(m)

        return good_matches
```

## Object Detection and Recognition

### Template Matching

Template matching is useful for detecting known objects:

```python
class TemplateMatcher:
    def __init__(self, template_image, method=cv2.TM_CCOEFF_NORMED):
        self.template = template_image
        self.method = method

    def find_template(self, image):
        """Find template in image"""
        gray_image = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        gray_template = cv2.cvtColor(self.template, cv2.COLOR_BGR2GRAY)

        # Perform template matching
        result = cv2.matchTemplate(gray_image, gray_template, self.method)

        # Find locations where matching exceeds threshold
        threshold = 0.8
        locations = np.where(result >= threshold)

        # Group nearby matches
        rectangles = []
        for pt in zip(*locations[::-1]):
            rectangles.append([pt[0], pt[1],
                             pt[0] + self.template.shape[1],
                             pt[1] + self.template.shape[0]])

        # Apply non-maximum suppression
        rectangles = np.array(rectangles)
        indices = cv2.dnn.NMSBoxes(
            rectangles.tolist(),
            result[locations].tolist(),
            threshold,
            0.4  # NMS threshold
        )

        return rectangles[indices] if len(indices) > 0 else []
```

### Deep Learning-Based Detection

For more complex object detection, deep learning approaches are often more effective:

```python
import torch
import torchvision.transforms as transforms
from torchvision.models.detection import fasterrcnn_resnet50_fpn

class DeepObjectDetector:
    def __init__(self, model_path=None):
        # Load pre-trained model
        self.model = fasterrcnn_resnet50_fpn(pretrained=True)
        self.model.eval()

        # Define preprocessing transforms
        self.transform = transforms.Compose([
            transforms.ToTensor(),
        ])

        if model_path:
            self.model.load_state_dict(torch.load(model_path))

    def detect_objects(self, image):
        """Detect objects in image using deep learning"""
        # Preprocess image
        input_tensor = self.transform(image)
        input_batch = input_tensor.unsqueeze(0)  # Add batch dimension

        # Perform inference
        with torch.no_grad():
            predictions = self.model(input_batch)

        # Extract results
        boxes = predictions[0]['boxes'].numpy()
        labels = predictions[0]['labels'].numpy()
        scores = predictions[0]['scores'].numpy()

        # Filter by confidence
        confidence_threshold = 0.5
        valid_indices = scores > confidence_threshold

        return {
            'boxes': boxes[valid_indices],
            'labels': labels[valid_indices],
            'scores': scores[valid_indices]
        }

    def draw_detections(self, image, detections):
        """Draw detection results on image"""
        output_image = image.copy()

        for box, label, score in zip(
            detections['boxes'],
            detections['labels'],
            detections['scores']
        ):
            x1, y1, x2, y2 = map(int, box)

            # Draw bounding box
            cv2.rectangle(output_image, (x1, y1), (x2, y2), (0, 255, 0), 2)

            # Add label and confidence
            label_text = f"{label}: {score:.2f}"
            cv2.putText(
                output_image,
                label_text,
                (x1, y1 - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (0, 255, 0),
                1
            )

        return output_image
```

## Visual SLAM (Simultaneous Localization and Mapping)

### Feature-Based SLAM

```python
class FeatureBasedSLAM:
    def __init__(self):
        self.feature_detector = FeatureDetector(method='orb')
        self.current_pose = np.eye(4)  # 4x4 transformation matrix
        self.map_points = []  # 3D points in world coordinates
        self.keyframes = []   # Keyframe poses
        self.previous_features = None
        self.previous_image = None

    def process_frame(self, image, dt):
        """Process a new image frame for SLAM"""
        # Detect features in current image
        keypoints, descriptors = self.feature_detector.detect_and_compute(image)

        if self.previous_features is not None and descriptors is not None:
            # Match features with previous frame
            matches = self.feature_detector.match_features(
                self.previous_features[1], descriptors)

            if len(matches) > 10:  # Need sufficient matches
                # Extract matched points
                src_points = np.float32(
                    [self.previous_features[0][m.queryIdx].pt for m in matches]).reshape(-1, 1, 2)
                dst_points = np.float32(
                    [keypoints[m.trainIdx].pt for m in matches]).reshape(-1, 1, 2)

                # Compute essential matrix and camera motion
                E, mask = cv2.findEssentialMat(
                    src_points, dst_points,
                    focal=500, pp=(320, 240),
                    method=cv2.RANSAC, prob=0.999, threshold=1.0)

                if E is not None:
                    # Recover relative pose
                    _, R, t, _ = cv2.recoverPose(
                        E, src_points, dst_points,
                        focal=500, pp=(320, 240))

                    # Update pose
                    transformation = np.eye(4)
                    transformation[:3, :3] = R
                    transformation[:3, 3] = t.flatten()

                    self.current_pose = self.current_pose @ transformation

        # Store current frame for next iteration
        self.previous_features = (keypoints, descriptors)
        self.previous_image = image

        return self.current_pose.copy(), self.map_points

    def triangulate_points(self, pose1, pose2, points1, points2):
        """Triangulate 3D points from stereo observations"""
        # Convert poses to projection matrices
        P1 = pose1[:3, :4]
        P2 = pose2[:3, :4]

        # Triangulate points
        points_4d = cv2.triangulatePoints(P1, P2, points1.T, points2.T)

        # Convert from homogeneous to 3D
        points_3d = points_4d[:3] / points_4d[3]

        return points_3d.T
```

## Color-Based Segmentation

Color-based segmentation is useful for identifying objects with distinctive colors:

```python
class ColorSegmenter:
    def __init__(self, color_ranges):
        """
        Initialize with color ranges in HSV format
        color_ranges: dict with color names as keys and [(h_min, s_min, v_min), (h_max, s_max, v_max)] as values
        """
        self.color_ranges = color_ranges

    def segment_by_color(self, image):
        """Segment image by color ranges"""
        hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
        segmented_regions = {}

        for color_name, (lower, upper) in self.color_ranges.items():
            lower = np.array(lower)
            upper = np.array(upper)

            # Create mask
            mask = cv2.inRange(hsv, lower, upper)

            # Apply morphological operations to clean up mask
            kernel = np.ones((5, 5), np.uint8)
            mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
            mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)

            # Find contours
            contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

            # Filter contours by area
            filtered_contours = [c for c in contours if cv2.contourArea(c) > 100]

            segmented_regions[color_name] = {
                'mask': mask,
                'contours': filtered_contours,
                'centers': [self.get_contour_center(c) for c in filtered_contours]
            }

        return segmented_regions

    def get_contour_center(self, contour):
        """Get center of contour"""
        M = cv2.moments(contour)
        if M["m00"] != 0:
            cx = int(M["m10"] / M["m00"])
            cy = int(M["m01"] / M["m00"])
            return (cx, cy)
        return None
```

## 3D Vision and Depth Processing

### Point Cloud Processing

```python
class PointCloudProcessor:
    def __init__(self):
        self.points = None

    def depth_to_pointcloud(self, depth_image, camera_matrix):
        """Convert depth image to point cloud"""
        h, w = depth_image.shape
        cx, cy = camera_matrix[0, 2], camera_matrix[1, 2]
        fx, fy = camera_matrix[0, 0], camera_matrix[1, 1]

        # Generate coordinate grids
        x = np.linspace(0, w-1, w)
        y = np.linspace(0, h-1, h)
        xx, yy = np.meshgrid(x, y)

        # Convert to 3D coordinates
        z = depth_image.astype(np.float32)
        x_3d = (xx - cx) * z / fx
        y_3d = (yy - cy) * z / fy

        # Stack to form point cloud
        points = np.stack([x_3d, y_3d, z], axis=-1).reshape(-1, 3)

        # Remove invalid points (depth = 0 or invalid)
        valid_mask = (z.flatten() > 0) & (np.isfinite(points).all(axis=1))
        valid_points = points[valid_mask]

        return valid_points

    def segment_plane(self, points, distance_threshold=0.01, max_iterations=1000):
        """Segment planar surfaces using RANSAC"""
        from sklearn.linear_model import RANSACRegressor
        from sklearn.preprocessing import PolynomialFeatures

        if len(points) < 3:
            return np.array([]), np.array([])

        # Use RANSAC to fit a plane
        ransac = RANSACRegressor(
            residual_threshold=distance_threshold,
            max_trials=max_iterations
        )

        X = points[:, :2]  # x, y coordinates
        y = points[:, 2]   # z coordinate

        ransac.fit(X, y)

        # Identify inliers (points that fit the plane)
        inlier_mask = ransac.inlier_mask_
        inliers = points[inlier_mask]
        outliers = points[~inlier_mask]

        return inliers, outliers

    def cluster_objects(self, points, eps=0.05, min_samples=10):
        """Cluster points into objects using DBSCAN"""
        from sklearn.cluster_analysis import DBSCAN

        clustering = DBSCAN(eps=eps, min_samples=min_samples).fit(points)
        labels = clustering.labels_

        # Group points by cluster
        clusters = {}
        for i, label in enumerate(labels):
            if label not in clusters:
                clusters[label] = []
            clusters[label].append(points[i])

        return clusters
```

## Visual Servoing

Visual servoing uses visual feedback to control robot motion:

```python
class VisualServoController:
    def __init__(self, camera_matrix, feature_type='point'):
        self.camera_matrix = camera_matrix
        self.feature_type = feature_type
        self.previous_features = None
        self.integral_error = np.zeros(2)
        self.previous_error = np.zeros(2)

    def compute_image_jacobian(self, feature_point):
        """Compute image Jacobian for a point feature"""
        u, v = feature_point
        fx, fy = self.camera_matrix[0, 0], self.camera_matrix[1, 1]
        cx, cy = self.camera_matrix[0, 2], self.camera_matrix[1, 2]

        # Image Jacobian for point features
        L = np.zeros((2, 6))  # 2D image velocity, 6D camera velocity
        L[0, 0] = fx  # ∂u/∂x
        L[0, 1] = 0   # ∂u/∂y
        L[0, 2] = -fx * (u - cx) / self.camera_matrix[0, 0]  # ∂u/∂z
        L[0, 3] = (u - cx) * (v - cy) / fy  # ∂u/∂ωx
        L[0, 4] = -(fx**2 + (u - cx)**2) / fx  # ∂u/∂ωy
        L[0, 5] = (u - cx) * (v - cy) / fy  # ∂u/∂ωz

        L[1, 0] = 0   # ∂v/∂x
        L[1, 1] = fy  # ∂v/∂y
        L[1, 2] = -fy * (v - cy) / self.camera_matrix[1, 1]  # ∂v/∂z
        L[1, 3] = (fx**2 + (v - cy)**2) / fy  # ∂v/∂ωx
        L[1, 4] = -(u - cx) * (v - cy) / fx  # ∂v/∂ωy
        L[1, 5] = -(fx**2 + (u - cx)**2) / fx  # ∂v/∂ωz

        return L

    def compute_control(self, current_features, desired_features, dt):
        """Compute visual servo control"""
        if self.previous_features is None:
            self.previous_features = current_features

        # Compute error in image space
        error = desired_features - current_features

        # PID control in image space
        kp = 2.0  # Proportional gain
        ki = 0.1  # Integral gain
        kd = 0.05  # Derivative gain

        self.integral_error += error * dt
        derivative_error = (error - self.previous_error) / dt if dt > 0 else np.zeros_like(error)

        control_signal = (kp * error +
                         ki * self.integral_error +
                         kd * derivative_error)

        self.previous_error = error.copy()

        return control_signal
```

## Real-Time Performance Considerations

### Efficient Processing Pipeline

```python
import time
from collections import deque

class RealTimeVisionProcessor:
    def __init__(self, max_fps=30):
        self.max_fps = max_fps
        self.frame_interval = 1.0 / max_fps
        self.last_processing_time = 0
        self.frame_buffer = deque(maxlen=5)
        self.processing_times = deque(maxlen=10)

    def should_process_frame(self):
        """Determine if current frame should be processed based on timing"""
        current_time = time.time()
        time_since_last = current_time - self.last_processing_time
        return time_since_last >= self.frame_interval

    def process_frame_with_timing(self, image):
        """Process frame with performance monitoring"""
        start_time = time.time()

        # Perform vision processing
        results = self.perform_vision_processing(image)

        end_time = time.time()
        processing_time = end_time - start_time
        self.processing_times.append(processing_time)

        # Update last processing time if we actually processed
        if processing_time <= self.frame_interval:
            self.last_processing_time = end_time

        # Log performance if needed
        avg_processing_time = np.mean(self.processing_times) if self.processing_times else 0
        if avg_processing_time > self.frame_interval * 0.8:  # 80% of frame time
            print(f"Warning: Average processing time ({avg_processing_time:.3f}s) "
                  f"approaching frame interval ({self.frame_interval:.3f}s)")

        return results

    def perform_vision_processing(self, image):
        """Main vision processing pipeline"""
        # Resize image if needed for performance
        if image.shape[0] > 640 or image.shape[1] > 480:
            scale_factor = min(640/image.shape[1], 480/image.shape[0])
            new_width = int(image.shape[1] * scale_factor)
            new_height = int(image.shape[0] * scale_factor)
            image = cv2.resize(image, (new_width, new_height))

        # Apply processing pipeline
        enhanced_image = enhance_image(image)
        # Add more processing steps as needed

        return enhanced_image
```

## Best Practices for Robotic Vision

### 1. Lighting Considerations
- Use consistent lighting when possible
- Implement adaptive thresholding for varying conditions
- Consider using infrared or structured light for challenging conditions

### 2. Robust Feature Detection
- Use multiple feature types for redundancy
- Implement feature tracking across frames
- Handle occlusions and partial views

### 3. Computational Efficiency
- Use image pyramids for multi-scale detection
- Implement early-out mechanisms in processing pipelines
- Consider hardware acceleration (GPUs, FPGAs)

### 4. Calibration and Validation
- Regularly validate camera calibration
- Test vision algorithms under various conditions
- Implement confidence measures for vision outputs

Computer vision systems in Physical AI must be robust, efficient, and capable of real-time operation to enable effective robot perception and interaction with the environment.