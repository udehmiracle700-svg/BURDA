import { useState, type FormEvent } from "react";
import { AccountFormBrand, AccountHeader } from "./AccountFlow";
import { SiteFooter } from "./SiteChrome";
import { apiRequest, bookingReturnUrl } from "./data/api";
import "./Subpages.css";
import "./Registration.css";

function RegistrationPage() {
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: {
          firstName: formData.get("firstName"),
          lastName: formData.get("lastName"),
          email: formData.get("email"),
          phone: formData.get("phone"),
          password: formData.get("password"),
          privacyConsent: formData.get("privacyConsent") === "on",
        },
      });
      window.location.assign(bookingReturnUrl());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Account creation could not be completed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="subpage registration-page">
      <AccountHeader />

      <main>
        <section className="subpage-intro registration-intro" aria-labelledby="registration-title">
          <div className="subpage-width">
            <p className="subpage-eyebrow">Your next journey starts here</p>
            <h1 id="registration-title">Make yourself<br className="registration-break" /> at home with BURDA.</h1>
            <p className="subpage-intro__copy">
              Create an account to make arranging your next journey feel that little bit simpler.
            </p>
          </div>
        </section>

        <section className="registration-section" aria-labelledby="registration-form-title">
          <div className="subpage-width registration-layout">
            <div className="registration-copy">
              <p className="subpage-eyebrow">A smoother way to travel</p>
              <h2>Thoughtful journeys, made personal.</h2>
              <p>
                Set up your BURDA profile and keep your travel details together for when you are ready to plan.
              </p>
              <ul>
                <li>Keep your contact details close at hand.</li>
                <li>Tell us what makes a journey work for you.</li>
                <li>Get in touch whenever you need a hand.</li>
              </ul>
              <p className="registration-help">
                Have a question? <a href="/contact.html">Talk to our team <span aria-hidden="true">↗</span></a>
              </p>
            </div>

            <form className="registration-card" onSubmit={handleSubmit}>
              <AccountFormBrand />
              <div className="registration-card__heading">
                <h2 id="registration-form-title">Create your account</h2>
                <p>Use your phone number and password whenever you log in.</p>
              </div>

              <label htmlFor="registration-first-name">First name <span aria-hidden="true">*</span></label>
              <input
                id="registration-first-name"
                name="firstName"
                type="text"
                autoComplete="given-name"
                placeholder="Enter your first name"
                required
              />

              <label htmlFor="registration-last-name">Last name <span aria-hidden="true">*</span></label>
              <input
                id="registration-last-name"
                name="lastName"
                type="text"
                autoComplete="family-name"
                placeholder="Enter your last name"
                required
              />

              <label htmlFor="registration-email">Email address <span aria-hidden="true">*</span></label>
              <input
                id="registration-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
              />

              <label htmlFor="registration-phone">Phone number <span aria-hidden="true">*</span></label>
              <input
                id="registration-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="Include your country code"
                required
              />

              <label htmlFor="registration-password">Password <span aria-hidden="true">*</span></label>
              <input
                id="registration-password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                minLength={8}
                required
              />

              <label className="registration-consent">
                <input name="privacyConsent" required type="checkbox" />
                I agree to have my account details stored so BURDA can manage my booking requests.
              </label>

              <button className="subpage-button subpage-button--primary registration-submit" disabled={isSubmitting} type="submit">
                {isSubmitting ? "Creating account..." : "Create account"} <span aria-hidden="true">↗</span>
              </button>
              <p className="registration-card__switch">
                Already have an account? <a href="/login.html">Log in</a>
              </p>
              <p className="registration-message" aria-live="polite">{message}</p>
            </form>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

export default RegistrationPage;
