---
title: Control Theory Fundamentals
sidebar_position: 2
description: Fundamental concepts in control theory for robotic motion control
---

# Lesson 1: Control Theory Fundamentals

## Overview

This lesson covers the fundamental concepts of control theory that form the basis for robotic motion control. Understanding these principles is essential for designing effective control systems that can make robots move precisely and respond appropriately to disturbances.

## System Modeling

### State-Space Representation

The state-space representation is a mathematical model of a physical system as a set of input, output, and state variables related by first-order differential equations:

```python
import numpy as np
import matplotlib.pyplot as plt

class StateSpaceSystem:
    def __init__(self, A, B, C, D):
        """
        State-space system: dx/dt = Ax + Bu, y = Cx + Du
        A: State matrix
        B: Input matrix
        C: Output matrix
        D: Feedthrough matrix
        """
        self.A = A
        self.B = B
        self.C = C
        self.D = D
        self.state = np.zeros(A.shape[0])

    def update(self, input_vector, dt):
        """Update system state with input over time step dt"""
        # dx/dt = Ax + Bu
        state_derivative = self.A @ self.state + self.B @ input_vector
        self.state = self.state + state_derivative * dt

        # y = Cx + Du
        output = self.C @ self.state + self.D @ input_vector
        return output

# Example: Simple mass-spring-damper system
# m*ẍ + c*ẋ + k*x = F
# State: x = [position, velocity]
m, c, k = 1.0, 0.5, 2.0  # mass, damping, stiffness
A = np.array([[0, 1],
              [-k/m, -c/m]])
B = np.array([[0],
              [1/m]])
C = np.array([[1, 0]])  # Measure position
D = np.array([[0]])

mass_spring_system = StateSpaceSystem(A, B, C, D)
```

### Transfer Functions

Transfer functions represent the input-output relationship in the Laplace domain:

```python
from scipy import signal
import control  # python-control package

class TransferFunctionSystem:
    def __init__(self, num, den):
        """
        Transfer function: H(s) = num(s) / den(s)
        num: Numerator coefficients
        den: Denominator coefficients
        """
        self.system = signal.TransferFunction(num, den)
        self.tf = control.TransferFunction(num, den)

    def impulse_response(self, t):
        """Calculate impulse response"""
        t_out, y_out = signal.impulse(self.system, T=t)
        return t_out, y_out

    def step_response(self, t):
        """Calculate step response"""
        t_out, y_out = signal.step(self.system, T=t)
        return t_out, y_out

    def frequency_response(self, w):
        """Calculate frequency response"""
        w_out, mag, phase = signal.bode(self.system, w=w)
        return w_out, mag, phase

# Example: Second-order system
# H(s) = ωₙ² / (s² + 2ζωₙs + ωₙ²)
wn = 2.0  # Natural frequency
zeta = 0.3  # Damping ratio
num = [wn**2]
den = [1, 2*zeta*wn, wn**2]
second_order_system = TransferFunctionSystem(num, den)
```

## Classical Control Techniques

### PID Control

Proportional-Integral-Derivative (PID) control is one of the most widely used control techniques:

```python
class PIDController:
    def __init__(self, kp=1.0, ki=0.0, kd=0.0, output_limits=(None, None)):
        self.kp = kp  # Proportional gain
        self.ki = ki  # Integral gain
        self.kd = kd  # Derivative gain
        self.output_limits = output_limits  # Min and max output values

        self.reset()

    def reset(self):
        """Reset the PID controller"""
        self.previous_error = 0.0
        self.integral = 0.0
        self.derivative = 0.0
        self.previous_time = None

    def compute(self, setpoint, measurement, dt=None):
        """
        Compute PID output
        setpoint: Desired value
        measurement: Current measured value
        dt: Time step (if None, will calculate from time difference)
        """
        current_time = time.time()

        if dt is None:
            if self.previous_time is not None:
                dt = current_time - self.previous_time
            else:
                dt = 0.01  # Default time step
        self.previous_time = current_time

        # Calculate error
        error = setpoint - measurement

        # Proportional term
        proportional = self.kp * error

        # Integral term
        self.integral += error * dt
        integral = self.ki * self.integral

        # Derivative term
        if dt > 0:
            self.derivative = (error - self.previous_error) / dt
        derivative = self.kd * self.derivative

        # Calculate output
        output = proportional + integral + derivative

        # Apply output limits
        if self.output_limits[0] is not None:
            output = max(output, self.output_limits[0])
        if self.output_limits[1] is not None:
            output = min(output, self.output_limits[1])

        # Store values for next iteration
        self.previous_error = error

        return output

# Example usage
pid = PIDController(kp=1.0, ki=0.1, kd=0.05, output_limits=(-10, 10))
```

### Lead-Lag Compensation

Lead-lag compensators modify system dynamics to improve performance:

```python
class LeadLagCompensator:
    def __init__(self, lead_zero, lead_pole, lag_zero, lag_pole):
        """
        Lead-lag compensator: C(s) = K * (s + z₁)(s + z₂) / [(s + p₁)(s + p₂)]
        lead_zero, lead_pole: Lead compensation (improves phase margin)
        lag_zero, lag_pole: Lag compensation (improves steady-state error)
        """
        self.lead_zero = lead_zero
        self.lead_pole = lead_pole
        self.lag_zero = lag_zero
        self.lag_pole = lag_pole
        self.K = 1.0  # Gain

        # State variables for implementation
        self.state = 0.0
        self.previous_input = 0.0

    def compute(self, error, dt):
        """Compute compensator output"""
        # Discretize the transfer function using bilinear transform
        # For a simple lead-lag: (s + z)/(s + p)
        a = (2/dt + self.lag_zero) / (2/dt + self.lag_pole)
        b = (2/dt - self.lag_zero) / (2/dt + self.lag_pole)
        c = (2/dt + self.lead_zero) / (2/dt + self.lead_pole)
        d = (2/dt - self.lead_zero) / (2/dt + self.lead_pole)

        # Lead-lag filter implementation
        output = (a * error + b * self.previous_input -
                 c * self.state) / d

        # Update state
        self.previous_input = error
        self.state = output

        return self.K * output
```

## Modern Control Techniques

### State Feedback Control

State feedback control uses all state variables for feedback:

```python
class StateFeedbackController:
    def __init__(self, A, B, Q, R):
        """
        State feedback controller using LQR design
        A, B: System matrices (ẋ = Ax + Bu)
        Q: State cost matrix
        R: Control cost matrix
        """
        self.A = A
        self.B = B
        self.Q = Q
        self.R = R
        self.n = A.shape[0]  # Number of states

        # Calculate optimal gain using LQR
        self.K = self.calculate_lqr_gain()

    def calculate_lqr_gain(self):
        """Calculate LQR gain matrix"""
        # Solve Riccati equation: A'P + PA - PBR⁻¹B'P + Q = 0
        # This is a simplified implementation - in practice, use scipy or control toolbox
        try:
            import scipy.linalg as la
            # Solve continuous-time algebraic Riccati equation
            P = la.solve_continuous_are(self.A, self.B, self.Q, self.R)
            # Optimal gain: K = R⁻¹B'P
            K = np.linalg.inv(self.R) @ self.B.T @ P
            return K
        except:
            # Fallback to simple pole placement if LQR fails
            return np.zeros((1, self.n))

    def compute_control(self, state, reference=np.zeros(2)):
        """Compute control input using state feedback"""
        # u = -K(x - x_ref)
        error = state - reference
        control_input = -self.K @ error
        return control_input[0]  # Return scalar control

# Example: LQR controller for mass-spring-damper
A = np.array([[0, 1],
              [-2, -0.5]])
B = np.array([[0],
              [1]])
Q = np.array([[1, 0],
              [0, 1]])  # Weight on states
R = np.array([[0.1]])  # Weight on control effort

lqr_controller = StateFeedbackController(A, B, Q, R)
```

### Observer Design

Observers estimate internal states when not all states are directly measurable:

```python
class StateObserver:
    def __init__(self, A, B, C, L):
        """
        State observer: estimates system states
        A, B, C: System matrices
        L: Observer gain matrix
        """
        self.A = A
        self.B = B
        self.C = C
        self.L = L
        self.n = A.shape[0]  # Number of states
        self.estimated_state = np.zeros(self.n)

    def update(self, input_vector, output_measurement, dt):
        """Update state estimate"""
        # Observer equation: dx̂/dt = Ax̂ + Bu + L(y - ŷ)
        predicted_output = self.C @ self.estimated_state
        output_error = output_measurement - predicted_output

        state_derivative = (self.A @ self.estimated_state +
                           self.B @ input_vector +
                           self.L @ output_error)
        self.estimated_state = self.estimated_state + state_derivative * dt

        return self.estimated_state.copy()

# Combined controller-observer system
class OutputFeedbackSystem:
    def __init__(self, A, B, C, Q, R, L):
        self.controller = StateFeedbackController(A, B, Q, R)
        self.observer = StateObserver(A, B, C, L)

    def compute_control(self, output_measurement, reference_input, dt):
        """Compute control using estimated states"""
        # Update state estimate
        estimated_state = self.observer.update(
            reference_input, output_measurement, dt)

        # Compute control based on estimated state
        control_output = self.controller.compute_control(
            estimated_state, reference_input)

        return control_output
```

## Control System Analysis

### Stability Analysis

```python
def analyze_stability(system_matrix):
    """Analyze stability of linear system"""
    eigenvalues = np.linalg.eigvals(system_matrix)

    # Check if all eigenvalues have negative real parts
    stable = all(np.real(eig) < 0 for eig in eigenvalues)

    return {
        'eigenvalues': eigenvalues,
        'stable': stable,
        'dominant_pole': max(np.real(eigenvalues)),
        'oscillatory_modes': [eig for eig in eigenvalues if np.imag(eig) != 0]
    }

# Example: Analyze closed-loop system stability
A_cl = A - B @ K  # Closed-loop system matrix
stability_info = analyze_stability(A_cl)
```

### Performance Metrics

```python
class ControlPerformanceAnalyzer:
    def __init__(self):
        self.time_history = []
        self.error_history = []
        self.output_history = []

    def add_sample(self, time, error, output):
        """Add a sample to performance history"""
        self.time_history.append(time)
        self.error_history.append(error)
        self.output_history.append(output)

    def calculate_metrics(self):
        """Calculate common performance metrics"""
        errors = np.array(self.error_history)
        outputs = np.array(self.output_history)

        metrics = {
            'settling_time': self.calculate_settling_time(),
            'overshoot': self.calculate_overshoot(),
            'steady_state_error': np.mean(np.abs(errors[-10:])),  # Last 10 samples
            'integral_square_error': np.sum(errors**2),
            'integral_absolute_error': np.sum(np.abs(errors)),
            'control_effort': np.mean(outputs**2)
        }

        return metrics

    def calculate_settling_time(self, threshold=0.02):
        """Calculate time to settle within threshold of final value"""
        errors = np.abs(np.array(self.error_history))
        final_error = errors[-1] if len(errors) > 0 else 0

        # Find when error stays within threshold of final error
        settling_idx = -1
        for i in range(len(errors)-1, -1, -1):
            if abs(errors[i] - final_error) > threshold:
                settling_idx = i + 1
                break

        if settling_idx < len(self.time_history):
            return self.time_history[settling_idx] if settling_idx < len(self.time_history) else 0
        return 0

    def calculate_overshoot(self):
        """Calculate percentage overshoot"""
        errors = np.array(self.error_history)
        if len(errors) == 0:
            return 0

        initial_error = abs(errors[0]) if len(errors) > 0 else 1
        peak_error = max(abs(errors)) if len(errors) > 0 else 0
        final_error = abs(errors[-1]) if len(errors) > 0 else 0

        # Calculate overshoot relative to final value
        overshoot = ((peak_error - final_error) / initial_error) * 100
        return max(0, overshoot)  # Only positive overshoot
```

## Robust Control Concepts

### Uncertainty Modeling

```python
class RobustController:
    def __init__(self, nominal_controller, uncertainty_bounds):
        """
        Robust controller that handles model uncertainty
        uncertainty_bounds: [lower_bound, upper_bound] for each parameter
        """
        self.nominal_controller = nominal_controller
        self.uncertainty_bounds = uncertainty_bounds
        self.adaptive_gain = 1.0

    def compute_robust_control(self, setpoint, measurement, model_params):
        """Compute control considering parameter uncertainty"""
        # Adjust control based on parameter variations
        param_variance = self.calculate_parameter_variance(model_params)

        # Increase gain for higher uncertainty
        robust_gain = self.adaptive_gain * (1 + param_variance)

        # Apply robust gain to nominal control
        nominal_control = self.nominal_controller.compute(setpoint, measurement)
        robust_control = nominal_control * robust_gain

        return robust_control

    def calculate_parameter_variance(self, current_params):
        """Calculate variance from nominal parameters"""
        variance = 0
        for i, (param, (lower, upper)) in enumerate(zip(current_params, self.uncertainty_bounds)):
            nominal = (lower + upper) / 2
            range_val = upper - lower
            if range_val > 0:
                variance += ((param - nominal) / range_val) ** 2
        return variance
```

## Best Practices in Control System Design

### 1. System Identification
- Characterize system dynamics through experiments
- Validate models against real system behavior
- Account for unmodeled dynamics

### 2. Controller Tuning
- Use systematic tuning methods (Ziegler-Nichols, Cohen-Coon)
- Consider trade-offs between performance and robustness
- Test controllers under various operating conditions

### 3. Anti-Windup Protection
- Implement integrator windup protection for PID controllers
- Use conditional integration or back-calculation methods
- Monitor and limit control outputs

### 4. Filtering and Noise Handling
- Apply appropriate filtering to sensor measurements
- Consider the trade-off between noise reduction and phase lag
- Use Kalman filters for optimal estimation

Control theory fundamentals provide the mathematical foundation for designing effective motion control systems in robotics, enabling precise and stable robot behavior.