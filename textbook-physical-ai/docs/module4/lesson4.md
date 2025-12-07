---
title: Advanced Control Methods
sidebar_position: 5
description: Advanced control techniques for complex robotic systems
---

# Lesson 4: Advanced Control Methods

## Overview

This lesson explores advanced control methods that go beyond classical PID control to handle complex robotic systems with multiple degrees of freedom, nonlinear dynamics, and interaction constraints. These techniques are essential for achieving high-performance motion control in Physical AI systems.

## Model-Based Control

### Computed Torque Control

Computed torque control linearizes the robot dynamics to achieve precise tracking:

```python
import numpy as np

class ComputedTorqueController:
    def __init__(self, robot_model, kp_diag=100, kd_diag=20):
        """
        Computed Torque Controller (also known as Inverse Dynamics Controller)
        robot_model: Object with methods for mass matrix, Coriolis, and gravity
        kp_diag, kd_diag: Diagonal gain matrices for PD control
        """
        self.robot_model = robot_model
        self.n_joints = robot_model.n_joints

        # PD gains
        self.Kp = np.diag([kp_diag] * self.n_joints)
        self.Kd = np.diag([kd_diag] * self.n_joints)

    def compute_control(self, q_actual, qd_actual, q_desired, qd_desired, qdd_desired):
        """
        Compute control torques using computed torque method
        q: actual joint positions
        qd: actual joint velocities
        q_desired: desired joint positions
        qd_desired: desired joint velocities
        qdd_desired: desired joint accelerations
        """
        # Compute robot dynamics terms
        M = self.robot_model.mass_matrix(q_actual)
        C = self.robot_model.coriolis_matrix(q_actual, qd_actual)
        g = self.robot_model.gravity_vector(q_actual)

        # Compute tracking errors
        q_error = q_desired - q_actual
        qd_error = qd_desired - qd_actual

        # Compute auxiliary acceleration (desired acceleration + PD feedback)
        qdd_aux = qdd_desired + self.Kp @ q_error + self.Kd @ qd_error

        # Compute control torques: τ = M(q) * qdd_aux + C(q,qd)*qd + g(q)
        tau = M @ qdd_aux + C @ qd_actual + g

        return tau

    def compute_control_with_limits(self, q_actual, qd_actual, q_desired, qd_desired, qdd_desired,
                                   torque_limits=None, velocity_limits=None):
        """
        Compute control with limits enforcement
        """
        tau = self.compute_control(q_actual, qd_actual, q_desired, qd_desired, qdd_desired)

        # Apply torque limits
        if torque_limits is not None:
            tau = np.clip(tau, -torque_limits, torque_limits)

        # Apply velocity limits through reference modification
        if velocity_limits is not None:
            for i in range(len(qd_actual)):
                if abs(qd_actual[i]) > velocity_limits[i]:
                    # Reduce desired acceleration to decrease velocity
                    sign = np.sign(qd_actual[i])
                    tau[i] -= 10 * (abs(qd_actual[i]) - velocity_limits[i]) * sign

        return tau
```

### Operational Space Control

Operational space control allows direct control of task-space variables:

```python
class OperationalSpaceController:
    def __init__(self, robot_model, task_jacobian_func, task_selection_matrix=None):
        """
        Operational Space Controller
        robot_model: Robot dynamics model
        task_jacobian_func: Function that computes task Jacobian Jx
        task_selection_matrix: Selection matrix for task coordinates (default: identity)
        """
        self.robot_model = robot_model
        self.jacobian_func = task_jacobian_func
        self.n_joints = robot_model.n_joints

        if task_selection_matrix is None:
            # Assume full 6-DOF task space (position + orientation)
            self.S = np.eye(6)
        else:
            self.S = task_selection_matrix

    def compute_control(self, q, qd, x_desired, xd_desired, xdd_desired,
                       kp_diag=1000, kd_diag=100):
        """
        Compute operational space control
        q: joint positions
        qd: joint velocities
        x_desired: desired task-space position
        xd_desired: desired task-space velocity
        xdd_desired: desired task-space acceleration
        """
        # Get Jacobian for current configuration
        J = self.jacobian_func(q)

        # Compute task-space error
        x_actual = self.forward_kinematics_task(q)  # This would be implemented
        x_error = x_desired - x_actual
        xd_error = xd_desired - J @ qd

        # Task-space PD gains
        Kp = np.diag([kp_diag] * len(x_desired))
        Kd = np.diag([kd_diag] * len(xd_desired))

        # Compute desired task-space acceleration with feedback
        xdd_cmd = xdd_desired + Kp @ x_error + Kd @ xd_error

        # Get robot dynamics terms
        M = self.robot_model.mass_matrix(q)
        C = self.robot_model.coriolis_matrix(q, qd)
        g = self.robot_model.gravity_vector(q)

        # Compute operational space inertia
        # Λ = (J * M⁻¹ * J^T)⁻¹
        M_inv = np.linalg.inv(M)
        Lambda_inv = J @ M_inv @ J.T
        Lambda = np.linalg.inv(Lambda_inv)

        # Compute operational space Coriolis and gravity terms
        # h_op = J * M⁻¹ * (C*qd + g) - Ȧ * M⁻¹ * (C*qd + g)
        # For simplicity, assuming Ȧ ≈ 0 (slow variation of Jacobian)
        h_op = J @ M_inv @ (C @ qd + g)

        # Compute operational space control
        F_op = Lambda @ xdd_cmd + h_op

        # Map to joint space: τ = J^T * F_op + N * τ_null
        # where N is the null-space projection matrix
        tau = J.T @ F_op

        # Add null-space control for secondary objectives
        tau_null = self.null_space_control(q, qd, M_inv, tau)
        tau = tau + tau_null

        return tau

    def null_space_control(self, q, qd, M_inv, primary_tau, q_null_desired=None,
                          kp_null=10, kd_null=2):
        """
        Null-space control for secondary objectives
        """
        if q_null_desired is None:
            # No null-space objective
            return np.zeros(self.n_joints)

        # Null-space projection matrix: N = I - M⁻¹ * J^T * (J * M⁻¹ * J^T)⁻¹ * J
        J = self.jacobian_func(q)
        M_inv_Jt = M_inv @ J.T
        J_M_inv_Jt = J @ M_inv_Jt
        J_M_inv_Jt_inv = np.linalg.inv(J_M_inv_Jt)
        N = np.eye(self.n_joints) - M_inv_Jt @ J_M_inv_Jt_inv @ J

        # Secondary task control in null space
        q_error = q_null_desired - q
        qd_error = -qd  # Assuming desired null-space velocity is 0

        tau_null = N @ (kp_null * q_error + kd_null * qd_error)

        return tau_null

    def forward_kinematics_task(self, q):
        """
        Forward kinematics for task space (to be implemented based on specific task)
        """
        # This would compute the actual task-space position
        # For example, end-effector position and orientation
        pass
```

## Adaptive Control

### Direct Adaptive Control

Direct adaptive control adjusts controller parameters based on tracking errors:

```python
class DirectAdaptiveController:
    def __init__(self, n_joints, initial_params=None, adaptation_gain=0.01):
        """
        Direct Adaptive Controller
        n_joints: Number of robot joints
        initial_params: Initial controller parameters
        adaptation_gain: Learning rate for parameter adaptation
        """
        self.n_joints = n_joints
        self.adaptation_gain = adaptation_gain

        if initial_params is not None:
            self.params = initial_params.copy()
        else:
            # Initialize with identity parameters (for PD control)
            self.params = np.eye(n_joints) * 10  # Initial Kp values

        # For PD adaptive control
        self.Kp = np.diag([10.0] * n_joints)
        self.Kd = np.diag([2.0] * n_joints)

        # Parameter estimates
        self.theta_hat = np.zeros(n_joints)  # Parameter estimates

    def compute_control(self, q, qd, q_desired, qd_desired, dt):
        """
        Compute adaptive control with parameter updates
        """
        # Tracking errors
        q_error = q_desired - q
        qd_error = qd_desired - qd

        # Sliding surface (for model reference adaptive control)
        s = qd_error + self.Kp @ q_error

        # Compute control input
        tau = self.Kp @ q_error + self.Kd @ qd_error + self.theta_hat

        # Parameter adaptation law
        # θ̇ = -Γ * φ * s^T (for linear in parameters case)
        # For simplicity, using a regressor based on joint positions
        phi = np.sin(q)  # Example regressor (in practice, this would be based on system physics)

        # Update parameter estimates
        self.theta_hat = self.theta_hat + self.adaptation_gain * phi * s

        return tau

    def compute_model_reference_adaptive_control(self, q, qd, q_ref, qd_ref, dt,
                                               reference_model_params=None):
        """
        Model Reference Adaptive Control (MRAC)
        """
        # Reference model (desired closed-loop dynamics)
        if reference_model_params is None:
            A_ref = -np.diag([5.0] * self.n_joints)  # Stable reference model
            B_ref = np.eye(self.n_joints)
        else:
            A_ref, B_ref = reference_model_params

        # Reference state
        qd_ref_next = A_ref @ q_ref + B_ref @ np.zeros(self.n_joints)  # Simplified

        # Tracking error
        q_error = q_ref - q
        qd_error = qd_ref - qd

        # Control law with adaptive parameters
        # u = u_ref + Kx * x_error + θ^T * φ
        u_ref = A_ref @ q_ref + B_ref @ np.zeros(self.n_joints)
        Kx = np.eye(self.n_joints) * 10  # Feedback gain

        # Regressor vector (system dependent)
        phi = np.concatenate([q, qd, q_error, qd_error])

        # Adaptive control component
        adaptive_control = self.theta_hat @ phi[:self.n_joints]

        # Total control
        u = u_ref + Kx @ q_error + adaptive_control

        # Parameter update law
        # θ̇ = -Γ * φ[:n_joints] * s^T
        s = qd_error + Kx @ q_error  # Sliding surface
        self.theta_hat = self.theta_hat + self.adaptation_gain * phi[:self.n_joints] * s

        return u
```

### Indirect Adaptive Control

Indirect adaptive control estimates system parameters and uses them for control:

```python
class IndirectAdaptiveController:
    def __init__(self, robot_model_structure, initial_params=None):
        """
        Indirect Adaptive Controller
        Estimates system parameters and uses them for control
        """
        self.model_structure = robot_model_structure
        self.n_joints = robot_model_structure.n_joints

        if initial_params is not None:
            self.param_estimates = initial_params.copy()
        else:
            # Initialize with reasonable estimates
            self.param_estimates = np.ones(robot_model_structure.n_params)

        # For persistence of excitation
        self.reg_history = []
        self.max_history = 50  # Maximum history length

    def update_parameter_estimates(self, q, qd, qdd, tau, dt):
        """
        Update parameter estimates using least squares
        """
        # Create regression vector Y(q, qd, qdd) such that τ = Y * θ
        Y = self.model_structure.regression_vector(q, qd, qdd)

        # Add to history
        self.reg_history.append((Y, tau))
        if len(self.reg_history) > self.max_history:
            self.reg_history.pop(0)

        # Recursive least squares update
        if len(self.reg_history) > 1:
            # Form data matrices
            Y_matrix = np.array([item[0] for item in self.reg_history])
            tau_matrix = np.array([item[1] for item in self.reg_history])

            # Update parameter estimates
            # θ̂ = (Y^T * Y)^(-1) * Y^T * τ
            try:
                self.param_estimates = np.linalg.lstsq(Y_matrix, tau_matrix, rcond=None)[0]
            except np.linalg.LinAlgError:
                # Use pseudoinverse if matrix is singular
                self.param_estimates = np.linalg.pinv(Y_matrix) @ tau_matrix

    def compute_control(self, q, qd, q_desired, qd_desired, qdd_desired):
        """
        Compute control using estimated parameters
        """
        # Use estimated parameters to compute control
        M_est = self.model_structure.mass_matrix(q, self.param_estimates)
        C_est = self.model_structure.coriolis_matrix(q, qd, self.param_estimates)
        g_est = self.model_structure.gravity_vector(q, self.param_estimates)

        # Standard computed torque control with estimated parameters
        q_error = q_desired - q
        qd_error = qd_desired - qd

        Kp = np.diag([100] * self.n_joints)
        Kd = np.diag([20] * self.n_joints)

        qdd_cmd = qdd_desired + Kp @ q_error + Kd @ qd_error

        tau = M_est @ qdd_cmd + C_est @ qd + g_est

        return tau
```

## Robust Control

### Sliding Mode Control

Sliding mode control provides robustness against uncertainties and disturbances:

```python
class SlidingModeController:
    def __init__(self, n_joints, Kp_diag=100, Kd_diag=20, switching_gain=10):
        """
        Sliding Mode Controller
        n_joints: Number of joints
        Kp_diag, Kd_diag: PD gains
        switching_gain: Gain for discontinuous control term
        """
        self.n_joints = n_joints
        self.Kp = np.diag([Kp_diag] * n_joints)
        self.Kd = np.diag([Kd_diag] * n_joints)
        self.lam = switching_gain  # Switching gain
        self.epsilon = 0.1  # Boundary layer thickness (for continuous approximation)

    def compute_control(self, q, qd, q_desired, qd_desired, qdd_desired):
        """
        Compute sliding mode control
        """
        # Tracking errors
        q_error = q_desired - q
        qd_error = qd_desired - qd

        # Sliding surface: s = q̇_error + λ * q_error
        s = qd_error + self.Kp @ q_error

        # Equivalent control (assuming known dynamics)
        # For simplicity, using a basic model - in practice would use robot dynamics
        M = np.eye(self.n_joints)  # Simplified inertia matrix
        C = np.zeros((self.n_joints, self.n_joints))  # Simplified Coriolis
        g = np.zeros(self.n_joints)  # Simplified gravity

        # Desired acceleration with PD feedback
        qdd_cmd = qdd_desired + self.Kp @ q_error + self.Kd @ qd_error

        # Equivalent control part
        tau_eq = M @ qdd_cmd + C @ qd + g

        # Switching control part (with boundary layer to reduce chattering)
        # sat(s/ε) = sign(s) for |s| > ε, and s/ε for |s| ≤ ε
        sat_s = np.zeros(self.n_joints)
        for i in range(self.n_joints):
            if abs(s[i]) > self.epsilon:
                sat_s[i] = np.sign(s[i])
            else:
                sat_s[i] = s[i] / self.epsilon

        # Switching control
        tau_sw = self.lam * sat_s

        # Total control
        tau = tau_eq + tau_sw

        return tau

    def compute_robust_control(self, q, qd, q_desired, qd_desired, qdd_desired,
                              uncertainty_bound=5.0):
        """
        Robust sliding mode control with uncertainty bound
        """
        q_error = q_desired - q
        qd_error = qd_desired - qd
        s = qd_error + self.Kp @ q_error

        # Estimate needed switching gain based on uncertainty bound
        adaptive_gain = uncertainty_bound + 1.0  # Add margin

        # Continuous approximation using saturation function
        tau_sw = np.zeros(self.n_joints)
        for i in range(self.n_joints):
            if abs(s[i]) > self.epsilon:
                tau_sw[i] = adaptive_gain * np.sign(s[i])
            else:
                tau_sw[i] = adaptive_gain * s[i] / self.epsilon

        # Simplified equivalent control (in practice, use full robot dynamics)
        qdd_cmd = qdd_desired + self.Kp @ q_error + self.Kd @ qd_error
        tau_eq = qdd_cmd  # Simplified

        return tau_eq + tau_sw
```

### H-infinity Control

H-infinity control optimizes robustness to disturbances:

```python
class HInfinityController:
    def __init__(self, A, B1, B2, C1, C2, D11, D12, D21, D22, gamma=1.0):
        """
        H-infinity controller design
        A, B1, B2, C1, C2, D11, D12, D21, D22: State-space matrices
        gamma: Performance bound
        """
        self.A = A
        self.B1 = B1  # Disturbance input matrix
        self.B2 = B2  # Control input matrix
        self.C1 = C1  # Performance output matrix
        self.C2 = C2  # Measurement output matrix
        self.D11 = D11
        self.D12 = D12
        self.D21 = D21
        self.D22 = D22
        self.gamma = gamma

        # Solve H-infinity Riccati equations
        self.P, self.Q = self.solve_riccati_equations()

        # Compute controller gains
        self.K = self.compute_controller_gains()

    def solve_riccati_equations(self):
        """
        Solve the H-infinity Riccati equations
        This is a simplified version - full implementation requires
        numerical solution of cross-coupled Riccati equations
        """
        try:
            import scipy.linalg as la
            # This would involve solving the full H-infinity Riccati equations
            # which is complex and typically done with specialized tools
            # For demonstration, returning identity matrices
            n = self.A.shape[0]
            P = np.eye(n)  # Solution to state-feedback Riccati equation
            Q = np.eye(n)  # Solution to estimator Riccati equation
            return P, Q
        except ImportError:
            # If scipy not available, return simple approximation
            n = self.A.shape[0]
            return np.eye(n), np.eye(n)

    def compute_controller_gains(self):
        """
        Compute H-infinity controller gains
        """
        # Simplified gain calculation
        # In practice, this involves complex algebraic manipulations
        A, B2, C2 = self.A, self.B2, self.C2

        # For a simple case, return LQR-like gains
        Q = np.eye(A.shape[0])
        R = np.eye(B2.shape[1])
        K = np.linalg.inv(R) @ B2.T @ self.P
        return K

    def compute_control(self, state, reference, disturbance_estimate=0):
        """
        Compute H-infinity control input
        """
        # State feedback control
        control = -self.K @ state

        # Add feedforward for reference tracking
        # In H-infinity, this would involve additional terms for disturbance rejection
        control += 0.1 * reference  # Simplified feedforward

        return control
```

## Impedance Control

Impedance control allows robots to behave like springs, dampers, and masses:

```python
class ImpedanceController:
    def __init__(self, n_dof, stiffness_diag=1000, damping_diag=100, mass_diag=1):
        """
        Impedance Controller
        Creates virtual spring-damper system in task space
        """
        self.n_dof = n_dof
        self.M_d = np.diag([mass_diag] * n_dof)      # Desired mass matrix
        self.D_d = np.diag([damping_diag] * n_dof)   # Desired damping matrix
        self.K_d = np.diag([stiffness_diag] * n_dof) # Desired stiffness matrix

        # For force control
        self.force_history = []
        self.max_history = 100

    def compute_impedance_control(self, x_actual, xd_actual, x_desired, xd_desired, xdd_desired,
                                 f_ext=None):
        """
        Compute impedance control law
        x: actual position
        xd: actual velocity
        x_desired: desired position (equilibrium position)
        xd_desired: desired velocity
        xdd_desired: desired acceleration
        f_ext: external forces (if available)
        """
        # Position and velocity errors
        x_error = x_actual - x_desired
        xd_error = xd_actual - xd_desired

        # Impedance control law: M_d*ẍ_d + D_d*ẋ_d + K_d*x_d = F
        # Where F is the interaction force
        if f_ext is None:
            # If no external force, we create the desired impedance behavior
            # M_d*ẍ_cmd + D_d*ẋ_cmd + K_d*x_cmd = 0 (for regulation around x_desired)
            xdd_impedance = -np.linalg.inv(self.M_d) @ (self.D_d @ xd_error + self.K_d @ x_error)
        else:
            # With external forces: M_d*ẍ = F_ext
            xdd_impedance = np.linalg.inv(self.M_d) @ f_ext

        # Total desired acceleration
        xdd_desired_total = xdd_desired + xdd_impedance

        return xdd_desired_total

    def compute_admittance_control(self, f_ext, x_desired, xd_desired, xdd_desired):
        """
        Admittance control (dual of impedance control)
        Robot motion is proportional to applied forces
        """
        # Admittance: v = Y * F (velocity proportional to force)
        # In discrete form: Δx = A * F * Δt
        admittance_matrix = np.diag([0.001] * self.n_dof)  # Small admittance for stability

        # Desired motion due to external forces
        dx_admittance = admittance_matrix @ f_ext

        # Total desired motion
        x_desired_total = x_desired + dx_admittance

        return x_desired_total

    def hybrid_force_position_control(self, x_actual, f_actual, x_desired, f_desired,
                                   selection_matrix=None):
        """
        Hybrid force/position control
        Controls position in unconstrained directions,
        force in constrained directions
        """
        if selection_matrix is None:
            # Default: position control for first half, force for second half
            selection_matrix = np.zeros((self.n_dof, self.n_dof))
            mid_point = self.n_dof // 2
            selection_matrix[mid_point:, mid_point:] = np.eye(self.n_dof - mid_point)

        # Position error for position-controlled directions
        pos_error = x_desired - x_actual
        pos_control = self.K_d @ pos_error

        # Force error for force-controlled directions
        force_error = f_desired - f_actual
        force_control = force_error  # Pure force error feedback

        # Combine using selection matrix
        # This is a simplified version - full implementation is more complex
        control_output = pos_control + selection_matrix @ force_control

        return control_output
```

## Optimal Control

### Linear Quadratic Regulator (LQR)

```python
class LQRController:
    def __init__(self, A, B, Q, R):
        """
        Linear Quadratic Regulator
        A, B: System matrices (ẋ = Ax + Bu)
        Q: State cost matrix
        R: Control cost matrix
        """
        self.A = A
        self.B = B
        self.Q = Q
        self.R = R
        self.n = A.shape[0]  # State dimension
        self.m = B.shape[1]  # Input dimension

        # Solve Riccati equation to get optimal gain
        self.K = self.solve_lqr()

    def solve_lqr(self):
        """
        Solve the Algebraic Riccati Equation for LQR
        """
        try:
            import scipy.linalg as la
            # Solve: A^T*P + P*A - P*B*R^(-1)*B^T*P + Q = 0
            P = la.solve_continuous_are(self.A, self.B, self.Q, self.R)
            # Optimal gain: K = R^(-1)*B^T*P
            K = np.linalg.inv(self.R) @ self.B.T @ P
            return K
        except ImportError:
            # If scipy not available, use simple approximation
            # This is not the true LQR solution but provides stabilizing control
            return np.linalg.pinv(self.R) @ self.B.T

    def compute_control(self, state, reference=np.zeros(0)):
        """
        Compute LQR control input
        """
        if len(reference) == 0:
            reference = np.zeros(self.n)

        # u = -K(x - x_ref)
        error = state - reference
        control = -self.K @ error
        return control

    def discrete_lqr(self, A_d, B_d, Q, R):
        """
        Discrete-time LQR
        """
        try:
            import scipy.linalg as la
            # Solve discrete-time Riccati equation
            P = la.solve_discrete_are(A_d, B_d, Q, R)
            # Optimal gain: K = (R + B^T*P*B)^(-1)*B^T*P*A
            K = np.linalg.inv(R + B_d.T @ P @ B_d) @ B_d.T @ P @ A_d
            return K
        except ImportError:
            # Simple approximation
            return np.linalg.pinv(R) @ B_d.T
```

### Model Predictive Control (MPC)

```python
class ModelPredictiveController:
    def __init__(self, A, B, Q, R, prediction_horizon=10, control_horizon=5):
        """
        Model Predictive Controller
        A, B: Linear system matrices
        Q, R: State and control weighting matrices
        prediction_horizon: Number of steps to predict
        control_horizon: Number of control moves to optimize
        """
        self.A = A
        self.B = B
        self.Q = Q
        self.R = R
        self.prediction_horizon = prediction_horizon
        self.control_horizon = min(control_horizon, prediction_horizon)

        self.n = A.shape[0]  # State dimension
        self.m = B.shape[1]  # Input dimension

        # Pre-compute prediction matrices
        self.compute_prediction_matrices()

    def compute_prediction_matrices(self):
        """
        Pre-compute matrices for prediction
        x(k+1) = A*x(k) + B*u(k)
        X = F*x(0) + G*U
        """
        # State prediction matrix F
        self.F = np.zeros((self.n * self.prediction_horizon, self.n))
        A_power = np.eye(self.n)
        for i in range(self.prediction_horizon):
            if i > 0:
                A_power = A_power @ self.A
            self.F[i*self.n:(i+1)*self.n, :] = A_power

        # Input prediction matrix G
        self.G = np.zeros((self.n * self.prediction_horizon,
                          self.m * self.control_horizon))

        for i in range(self.prediction_horizon):
            for j in range(min(i+1, self.control_horizon)):
                if i - j == 0:
                    coeff = self.B
                else:
                    coeff = np.linalg.matrix_power(self.A, i-j) @ self.B
                self.G[i*self.n:(i+1)*self.n, j*self.m:(j+1)*self.m] = coeff

    def solve_mpc(self, current_state, reference_trajectory):
        """
        Solve MPC optimization problem
        """
        from scipy.optimize import minimize
        import scipy.sparse as sparse

        # Quadratic cost matrices
        # Cost = X^T * (I ⊗ Q) * X + U^T * (I ⊗ R) * U
        Q_block = sparse.kron(sparse.eye(self.prediction_horizon), self.Q)
        R_block = sparse.kron(sparse.eye(self.control_horizon), self.R)

        # Combined state-cost matrix
        H_state = self.G.T @ Q_block @ self.G
        H_control = R_block
        H = H_state + H_control

        # Linear term
        f = -2 * self.G.T @ Q_block @ (reference_trajectory.flatten() - self.F @ current_state)

        # Constraints (simplified - in practice, would include state and input constraints)
        # For now, just input limits
        input_limits = 10.0  # Example input limits
        bounds = [(-input_limits, input_limits) for _ in range(self.m * self.control_horizon)]

        # Solve QP problem
        result = minimize(lambda u: 0.5 * u.T @ H @ u + f.T @ u,
                         x0=np.zeros(self.m * self.control_horizon),
                         bounds=bounds,
                         method='SLSQP')

        if result.success:
            # Return first control move
            return result.x[:self.m]
        else:
            # Return zero control if optimization fails
            return np.zeros(self.m)

    def compute_control(self, current_state, desired_state):
        """
        Compute MPC control input
        """
        # Create reference trajectory (go to desired state)
        reference_trajectory = np.tile(desired_state, (self.prediction_horizon, 1))

        # Solve MPC problem
        control_sequence = self.solve_mpc(current_state, reference_trajectory)

        return control_sequence
```

## Best Practices for Advanced Control

### 1. Controller Selection
- Choose control method based on system requirements and constraints
- Consider computational complexity vs. performance trade-offs
- Account for system nonlinearities and uncertainties

### 2. Parameter Tuning
- Use systematic tuning methods rather than trial-and-error
- Consider multiple performance criteria
- Validate controllers under various operating conditions

### 3. Safety and Robustness
- Implement safety limits and protection mechanisms
- Test controllers under disturbance conditions
- Include fault detection and accommodation

### 4. Implementation Considerations
- Account for sampling time and discretization effects
- Consider sensor noise and delay
- Implement proper filtering and conditioning

Advanced control methods enable Physical AI systems to achieve high-performance motion control while handling complex dynamics, uncertainties, and interaction requirements.