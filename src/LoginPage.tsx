import { useState, type FormEvent } from "react";
import { AccountFormBrand, AccountHeader } from "./AccountFlow";
import { SiteFooter } from "./SiteChrome";
import { apiRequest, bookingReturnUrl } from "./data/api";
import "./Subpages.css";
import "./Login.css";

function LoginPage() {
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await apiRequest("/auth/login", {
        method: "POST",
        body: {
          phone: formData.get("phone"),
          password: formData.get("password"),
        },
      });
      window.location.assign(bookingReturnUrl());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Login could not be completed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="subpage login-page">
      <AccountHeader />

      <main>
        <section className="subpage-intro login-intro" aria-labelledby="login-title">
          <div className="subpage-width">
            <p className="subpage-eyebrow">Welcome back</p>
            <h1 id="login-title">Your next journey<br />starts here.</h1>
            <p className="subpage-intro__copy">
              Log in to your BURDA account and pick up where you left off.
            </p>
          </div>
        </section>

        <section className="login-section" aria-labelledby="login-form-title">
          <div className="subpage-width login-layout">
            <div className="login-copy">
              <p className="subpage-eyebrow">A smoother way to travel</p>
              <h2>Good to have you with us.</h2>
              <p>
                Your BURDA account keeps your travel details together, so planning your next journey feels a little simpler.
              </p>
            </div>

            <form className="login-card" onSubmit={handleSubmit}>
              <AccountFormBrand />
              <div className="login-card__heading">
                <h2 id="login-form-title">Log in to your account</h2>
                <p>Use the phone number and password you chose when you signed up.</p>
              </div>

              <label htmlFor="login-phone">Phone number <span aria-hidden="true">*</span></label>
              <input
                id="login-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="Include your country code"
                required
              />

              <label htmlFor="login-password">Password <span aria-hidden="true">*</span></label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                required
              />

              <button className="subpage-button subpage-button--primary login-submit" disabled={isSubmitting} type="submit">
                {isSubmitting ? "Signing in..." : "Log in"} <span aria-hidden="true">↗</span>
              </button>
              <p className="login-card__switch">
                New to BURDA? <a href="/register.html">Create an account</a>
              </p>
              <p className="login-message" aria-live="polite">{message}</p>
            </form>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

export default LoginPage;
