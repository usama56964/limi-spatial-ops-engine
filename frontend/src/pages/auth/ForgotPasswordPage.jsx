//src/pages/auth/ForgotPasswordPage.jsx
import { useState } from "react";
import { forgotPassword } from "../../api/auth.api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setErrorMessage("Email is required.");
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await forgotPassword({ email: trimmedEmail });

      setSuccessMessage(
        response?.message ||
          "If the email exists in the system, a reset link has been sent."
      );
      setEmail("");
    } catch (error) {
      setErrorMessage(
        error?.data?.message ||
          error?.message ||
          "Unable to process your request right now."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-page__header">
        <h1>Forgot Password</h1>
        <p>Enter your email to receive a password reset link.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting}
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
          disabled={isSubmitting}
        >
          {isSubmitting ? "Sending..." : "Send Reset Link"}
        </button>
      </form>
    </div>
  );
}