---
title: Simulation and Hardware Integration
sidebar_position: 6
description: Integrating simulation and real hardware for Physical AI systems
---

# Lesson 5: Simulation and Hardware Integration

## Overview

This lesson explores the critical integration between simulation and real hardware in Physical AI systems. Simulation provides a safe and cost-effective environment for developing and testing robotic systems, while hardware integration ensures that simulated behaviors translate to real-world performance.

## Simulation Fundamentals

### Physics Simulation

Physics simulation engines compute realistic interactions between objects, including:
- Collision detection and response
- Rigid body dynamics
- Contact forces and friction
- Joint constraints and limits

```python
class PhysicsSimulator:
    def __init__(self, gravity=[0, 0, -9.81]):
        self.gravity = gravity
        self.objects = []
        self.contacts = []

    def step_simulation(self, dt):
        # Update object states based on physics
        for obj in self.objects:
            # Apply gravity
            obj.linear_velocity += np.array(self.gravity) * dt

            # Update positions
            obj.position += obj.linear_velocity * dt
            obj.orientation += obj.angular_velocity * dt

            # Apply constraints and forces
            self.resolve_collisions(obj)
            self.update_contacts(obj)

    def resolve_collisions(self, obj):
        # Detect and resolve collisions
        for other_obj in self.objects:
            if self.check_collision(obj, other_obj):
                self.apply_collision_response(obj, other_obj)

    def check_collision(self, obj1, obj2):
        # Implement collision detection algorithm
        # Could use bounding volume hierarchies, GJK, etc.
        pass
```

### Robot Simulation

Robot simulation includes:
- Kinematic and dynamic models
- Sensor simulation
- Actuator models
- Environmental interaction

```python
class RobotSimulator:
    def __init__(self, urdf_model):
        self.urdf_model = urdf_model
        self.joint_positions = np.zeros(urdf_model.num_joints)
        self.joint_velocities = np.zeros(urdf_model.num_joints)
        self.joint_efforts = np.zeros(urdf_model.num_joints)

        # Initialize sensors
        self.sensors = self.create_sensors(urdf_model)

    def update_robot_state(self, control_commands, dt):
        # Apply control commands to joints
        for i, cmd in enumerate(control_commands):
            self.joint_efforts[i] = cmd

        # Compute forward dynamics
        joint_accelerations = self.compute_forward_dynamics(
            self.joint_positions,
            self.joint_velocities,
            self.joint_efforts
        )

        # Integrate to get new velocities and positions
        self.joint_velocities += joint_accelerations * dt
        self.joint_positions += self.joint_velocities * dt

        # Update sensor readings
        self.update_sensors()

    def compute_forward_dynamics(self, q, qd, tau):
        """Compute joint accelerations from applied torques"""
        # M(q)qdd + C(q,qd)qd + g(q) = tau
        # Solve for qdd: qdd = M⁻¹(tau - C*qd - g)

        M = self.compute_mass_matrix(q)
        C = self.compute_coriolis_matrix(q, qd)
        g = self.compute_gravity_vector(q)

        qdd = np.linalg.solve(M, tau - C @ qd - g)
        return qdd
```

## Popular Simulation Platforms

### Gazebo

Gazebo is a 3D simulation environment that provides:
- Realistic physics simulation
- High-quality rendering
- Sensor simulation
- ROS integration

Example Gazebo configuration in URDF:

```xml
<gazebo reference="my_link">
  <mu1>0.2</mu1>
  <mu2>0.2</mu2>
  <kp>1000000.0</kp>
  <kd>100.0</kd>
  <material>Gazebo/Blue</material>
  <sensor name="my_camera" type="camera">
    <camera name="head_camera">
      <horizontal_fov>1.3962634</horizontal_fov>
      <image>
        <width>800</width>
        <height>600</height>
        <format>R8G8B8</format>
      </image>
      <clip>
        <near>0.1</near>
        <far>100</far>
      </clip>
    </camera>
  </sensor>
</gazebo>
```

### PyBullet

PyBullet is a physics engine with Python bindings:

```python
import pybullet as p
import pybullet_data

class PyBulletRobot:
    def __init__(self, urdf_path):
        # Connect to physics server
        self.physics_client = p.connect(p.GUI)
        p.setAdditionalSearchPath(pybullet_data.getDataPath())

        # Load robot model
        self.robot_id = p.loadURDF(urdf_path, [0, 0, 1])

        # Set gravity
        p.setGravity(0, 0, -9.81)

        # Get joint information
        self.num_joints = p.getNumJoints(self.robot_id)
        self.joint_indices = list(range(self.num_joints))

    def set_joint_positions(self, positions):
        for i, pos in enumerate(positions):
            p.setJointMotorControl2(
                bodyIndex=self.robot_id,
                jointIndex=i,
                controlMode=p.POSITION_CONTROL,
                targetPosition=pos
            )

    def get_joint_states(self):
        joint_states = p.getJointStates(self.robot_id, self.joint_indices)
        positions = [state[0] for state in joint_states]
        velocities = [state[1] for state in joint_states]
        return positions, velocities
```

## Sensor Simulation

### Camera Simulation

```python
class CameraSimulator:
    def __init__(self, width=640, height=480, fov=1.047):
        self.width = width
        self.height = height
        self.fov = fov  # Field of view in radians
        self.intrinsic_matrix = self.compute_intrinsic_matrix()

    def compute_intrinsic_matrix(self):
        # Compute camera intrinsic matrix
        focal_length = self.width / (2 * np.tan(self.fov / 2))
        cx = self.width / 2
        cy = self.height / 2

        K = np.array([
            [focal_length, 0, cx],
            [0, focal_length, cy],
            [0, 0, 1]
        ])
        return K

    def simulate_image(self, scene_data):
        # Render image based on scene and camera parameters
        # This would typically interface with the graphics engine
        simulated_image = self.render_scene(scene_data)

        # Add noise to simulate real sensor characteristics
        noisy_image = self.add_sensor_noise(simulated_image)

        return noisy_image

    def add_sensor_noise(self, image):
        # Add realistic sensor noise
        noise = np.random.normal(0, 0.01, image.shape)
        noisy_image = np.clip(image + noise, 0, 1)
        return noisy_image
```

### IMU Simulation

```python
class IMUSimulator:
    def __init__(self, noise_params=None):
        self.noise_params = noise_params or {
            'accel_noise_density': 0.017,  # m/s²/√Hz
            'gyro_noise_density': 0.001,   # rad/s/√Hz
            'accel_bias_random_walk': 0.001,  # m/s³/√Hz
            'gyro_bias_random_walk': 0.0001   # rad/s²/√Hz
        }

        self.accel_bias = np.zeros(3)
        self.gyro_bias = np.zeros(3)

    def simulate_imu(self, true_accel, true_gyro, dt):
        # Add bias drift
        self.accel_bias += np.random.normal(0,
            self.noise_params['accel_bias_random_walk'] * np.sqrt(dt), 3)
        self.gyro_bias += np.random.normal(0,
            self.noise_params['gyro_bias_random_walk'] * np.sqrt(dt), 3)

        # Add noise
        accel_noise = np.random.normal(0,
            self.noise_params['accel_noise_density'] / np.sqrt(dt), 3)
        gyro_noise = np.random.normal(0,
            self.noise_params['gyro_noise_density'] / np.sqrt(dt), 3)

        # Combine true values with bias and noise
        measured_accel = true_accel + self.accel_bias + accel_noise
        measured_gyro = true_gyro + self.gyro_bias + gyro_noise

        return measured_accel, measured_gyro
```

## Hardware Integration

### Real Robot Interface

```python
class RealRobotInterface:
    def __init__(self, robot_config):
        self.robot_config = robot_config
        self.joint_handles = {}
        self.sensors = {}
        self.initialize_hardware()

    def initialize_hardware(self):
        # Connect to hardware interface
        # This could be CAN, EtherCAT, serial, etc.
        for joint_name in self.robot_config.joint_names:
            self.joint_handles[joint_name] = self.connect_to_joint(joint_name)

        # Initialize sensors
        for sensor_name in self.robot_config.sensor_names:
            self.sensors[sensor_name] = self.initialize_sensor(sensor_name)

    def get_joint_positions(self):
        positions = []
        for joint_name in self.robot_config.joint_names:
            pos = self.joint_handles[joint_name].get_position()
            positions.append(pos)
        return np.array(positions)

    def set_joint_commands(self, commands):
        for i, joint_name in enumerate(self.robot_config.joint_names):
            self.joint_handles[joint_name].set_command(commands[i])

    def get_sensor_data(self):
        sensor_data = {}
        for sensor_name, sensor in self.sensors.items():
            sensor_data[sensor_name] = sensor.read()
        return sensor_data
```

## Simulation-to-Reality Transfer

### Domain Randomization

Domain randomization helps bridge the sim-to-real gap:

```python
class DomainRandomizer:
    def __init__(self, simulation_params):
        self.base_params = simulation_params
        self.randomization_ranges = {
            'mass_multiplier': [0.8, 1.2],
            'friction_coefficient': [0.1, 0.9],
            'motor_time_constant': [0.01, 0.1],
            'sensor_noise_multiplier': [0.5, 2.0]
        }

    def randomize_parameters(self):
        randomized_params = {}
        for param, range_vals in self.randomization_ranges.items():
            multiplier = np.random.uniform(range_vals[0], range_vals[1])
            randomized_params[param] = self.base_params[param] * multiplier
        return randomized_params

    def train_with_randomization(self, policy_network):
        # Train policy with randomized parameters
        for episode in range(num_episodes):
            params = self.randomize_parameters()
            # Update simulation with new parameters
            self.update_simulation_parameters(params)

            # Train policy with new parameters
            policy_network.train_step()
```

### System Identification

System identification helps tune simulation parameters:

```python
class SystemIdentifier:
    def __init__(self, robot_model):
        self.robot_model = robot_model
        self.simulation = SimulationEnvironment(robot_model)

    def identify_parameters(self, real_robot_data):
        # Define objective function to minimize
        def objective_function(params):
            # Update simulation with parameters
            self.simulation.update_parameters(params)

            # Run simulation with same inputs as real robot
            sim_trajectory = self.simulation.run_trajectory(
                real_robot_data['inputs']
            )

            # Compare with real robot outputs
            error = np.mean((sim_trajectory - real_robot_data['outputs'])**2)
            return error

        # Optimize parameters
        initial_params = self.get_initial_parameters()
        optimized_params = scipy.optimize.minimize(
            objective_function,
            initial_params,
            method='BFGS'
        )

        return optimized_params
```

## Control Architecture for Sim-to-Real

### Shared Control Code

```python
class RobotController:
    def __init__(self, robot_model, is_simulation=True):
        self.robot_model = robot_model
        self.is_simulation = is_simulation
        self.joint_controllers = self.initialize_controllers()

        # Simulation-specific adjustments
        if is_simulation:
            self.time_step = 0.001  # Smaller for simulation stability
        else:
            self.time_step = 0.01   # Larger for real-time constraints

    def compute_control(self, state, desired_state, dt):
        # Same control logic for both sim and real
        error = desired_state - state

        # Compute control commands
        control_commands = self.inverse_dynamics(
            state['positions'],
            state['velocities'],
            desired_state
        )

        # Add safety checks that work in both environments
        control_commands = self.enforce_safety_limits(control_commands)

        return control_commands

    def run_control_loop(self):
        rate = 1.0 / self.time_step
        while True:
            # Get current state
            current_state = self.get_current_state()

            # Compute control
            control_commands = self.compute_control(
                current_state,
                self.desired_state,
                self.time_step
            )

            # Apply control
            self.apply_control_commands(control_commands)

            # Sleep for real-time control
            if not self.is_simulation:
                time.sleep(self.time_step)
```

## Best Practices for Simulation and Integration

### 1. Validation and Verification

- **Model Validation**: Compare simulation outputs with real robot data
- **Parameter Tuning**: Use system identification to match real behavior
- **Sensor Validation**: Verify sensor models match real sensor characteristics

### 2. Safety Considerations

- **Safety Boundaries**: Implement safety limits in both simulation and real systems
- **Emergency Procedures**: Same emergency stop procedures for both environments
- **Limit Checking**: Verify joint limits, velocity limits, and force limits

### 3. Performance Optimization

- **Simulation Speed**: Optimize simulation for faster than real-time execution
- **Real-time Performance**: Ensure control loops meet real-time requirements
- **Resource Management**: Balance accuracy with computational efficiency

### 4. Debugging and Monitoring

- **Unified Logging**: Same logging format for both simulation and real systems
- **Visualization**: Tools to visualize both simulated and real robot states
- **Comparison Tools**: Easy ways to compare simulation vs. real performance

The integration of simulation and real hardware is fundamental to developing robust Physical AI systems that can be safely tested and validated before deployment in real-world scenarios.