---
title: Services and Actions in Robotic Systems
sidebar_position: 4
description: Understanding services and actions for synchronous and long-running operations
---

# Lesson 3: Services and Actions in Robotic Systems

## Overview

This lesson covers services and actions, two important communication patterns in ROS 2 that complement the publish/subscribe model. These are essential for Physical AI systems where certain operations require synchronous communication or long-running tasks with feedback.

## Services

Services provide synchronous request/response communication between nodes. Unlike topics, services guarantee that a response will be received for each request.

### Service Definition

Services are defined using `.srv` files that specify the request and response message types:

```
# Request (before the --- separator)
string goal_pose
---
# Response (after the --- separator)
bool success
string message
```

### Service Client Example

```python
import rclpy
from rclpy.node import Node
from example_interfaces.srv import AddTwoInts

class ServiceClient(Node):
    def __init__(self):
        super().__init__('service_client')
        self.cli = self.create_client(AddTwoInts, 'add_two_ints')
        while not self.cli.wait_for_service(timeout_sec=1.0):
            self.get_logger().info('Service not available, waiting again...')
        self.req = AddTwoInts.Request()

    def send_request(self, a, b):
        self.req.a = a
        self.req.b = b
        self.future = self.cli.call_async(self.req)
        rclpy.spin_until_future_complete(self, self.future)
        return self.future.result()
```

### Service Server Example

```python
from example_interfaces.srv import AddTwoInts

class ServiceServer(Node):
    def __init__(self):
        super().__init__('service_server')
        self.srv = self.create_service(AddTwoInts, 'add_two_ints', self.add_callback)

    def add_callback(self, request, response):
        response.sum = request.a + request.b
        self.get_logger().info(f'Returning: {request.a} + {request.b} = {response.sum}')
        return response
```

## Actions

Actions are used for long-running tasks that require:
- Feedback during execution
- The ability to cancel operations
- Goal status reporting

### Action Definition

Actions are defined using `.action` files with three parts:

```
# Goal definition
float64[] target_pose
---
# Result definition
bool reached_goal
float64[] final_pose
---
# Feedback definition
float64[] current_pose
float64[] remaining_distance
```

### Action Client Example

```python
import rclpy
from rclpy.action import ActionClient
from rclpy.node import Node
from control_msgs.action import FollowJointTrajectory

class TrajectoryActionClient(Node):
    def __init__(self):
        super().__init__('trajectory_action_client')
        self._action_client = ActionClient(
            self,
            FollowJointTrajectory,
            'follow_joint_trajectory'
        )

    def send_goal(self, trajectory_points):
        goal_msg = FollowJointTrajectory.Goal()
        goal_msg.trajectory = trajectory_points

        self._action_client.wait_for_server()
        self._send_goal_future = self._action_client.send_goal_async(
            goal_msg,
            feedback_callback=self.feedback_callback
        )
        self._send_goal_future.add_done_callback(self.goal_response_callback)

    def feedback_callback(self, feedback_msg):
        self.get_logger().info(f'Feedback: {feedback_msg.feedback}')
```

### Action Server Example

```python
from rclpy.action import ActionServer
from rclpy.node import Node
from control_msgs.action import FollowJointTrajectory

class TrajectoryActionServer(Node):
    def __init__(self):
        super().__init__('trajectory_action_server')
        self._action_server = ActionServer(
            self,
            FollowJointTrajectory,
            'follow_joint_trajectory',
            self.execute_callback
        )

    def execute_callback(self, goal_handle):
        self.get_logger().info('Executing trajectory...')

        # Execute the trajectory with feedback
        for i, point in enumerate(goal_handle.request.trajectory.points):
            if goal_handle.is_cancel_requested:
                goal_handle.canceled()
                return FollowJointTrajectory.Result()

            # Send feedback
            feedback_msg = FollowJointTrajectory.Feedback()
            feedback_msg.desired = point
            goal_handle.publish_feedback(feedback_msg)

        goal_handle.succeed()
        result = FollowJointTrajectory.Result()
        return result
```

## Applications in Physical AI and Humanoid Robots

### Services Applications:
1. **Calibration**: Request sensor or actuator calibration
2. **State Queries**: Get current robot state or configuration
3. **Mode Switching**: Change operational modes (idle, active, maintenance)
4. **Emergency Stop**: Trigger safety procedures

### Actions Applications:
1. **Motion Planning**: Execute complex trajectories with feedback
2. **Walking Patterns**: Generate and execute walking gaits
3. **Object Manipulation**: Perform complex manipulation tasks
4. **Navigation**: Execute navigation goals with progress feedback

## Choosing Between Communication Patterns

| Pattern | Use Case | Characteristics |
|---------|----------|-----------------|
| Topics | Continuous data flow | Asynchronous, many-to-many |
| Services | Request/response | Synchronous, one-to-one |
| Actions | Long-running tasks | Asynchronous with feedback/cancel |

## Best Practices

1. **Service Design**: Keep service calls short; use actions for long operations
2. **Error Handling**: Always handle service call failures gracefully
3. **Action Feedback**: Provide meaningful feedback during long operations
4. **Timeouts**: Implement appropriate timeouts for all communication
5. **Security**: Consider authentication for critical services/actions