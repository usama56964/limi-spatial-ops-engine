//src/pages/auth/ResetPasswordPage.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword } from "../../api/auth.api";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = useMemo(() => searchParams.get("token") || "", [searchParams]);

  const [form, setForm] = useState({
    password: "",
    confirmPassword: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setErrorMessage("Reset token is missing or invalid.");
    }
  }, [token]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function validateForm() {
    if (!token) {
      return "Reset token is missing or invalid.";
    }

    if (!form.password || !form.confirmPassword) {
      return "Both password fields are required.";
    }

    if (form.password.length < 6) {
      return "Password must be at least 6 characters long.";
    }

    if (form.password !== form.confirmPassword) {
      return "Passwords do not match.";
    }

    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");

    const validationError = validateForm();

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await resetPassword({
        token,
        password: form.password,
        confirmPassword: form.confirmPassword,
      });

      setSuccessMessage(
        response?.message || "Password reset successful. Redirecting to login..."
      );

      setForm({
        password: "",
        confirmPassword: "",
      });

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (error) {
      setErrorMessage(
        error?.data?.message ||
          error?.message ||
          "Unable to reset password. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-page__header">
        <h1>Reset Password</h1>
        <p>Enter your new password to regain access to your account.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="password">New Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Enter new password"
            value={form.password}
            onChange={handleChange}
            disabled={isSubmitting || !token}
          />
        </div>

        <div className="form-field">
          <label htmlFor="confirmPassword">Confirm New Password</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Confirm new password"
            value={form.confirmPassword}
            onChange={handleChange}
            disabled={isSubmitting || !token}
          />
        </div>

        {successMessage ? (
          <div className="form-success" role="status">
            {successMessage}
          </div>
        ) : null}

        {errorMessage ? (
          <div className="form-error" role="alert">
            {errorMessage}
          </div>
        ) : null}

        <button
          type="submit"
          className="auth-submit-btn"
          disabled={isSubmitting || !token}
        >
          {isSubmitting ? "Resetting..." : "Reset Password"}
        </button>

        <div className="auth-page__footer">
          <Link to="/login" className="text-link">
            Back to login
          </Link>
        </div>
      </form>
    </div>
  );
}