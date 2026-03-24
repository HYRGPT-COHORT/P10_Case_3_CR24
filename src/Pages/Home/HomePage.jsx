// Public landing page that links users to login or signup.
import React from "react";
import { Link } from "react-router-dom";
import "../../styles/Home.css";

export default function HomePage() {
  return (
    <main className="home" role="main">
      <div className="home__bg" aria-hidden="true" />
      <section className="home__card" aria-label="Issue Tracker Home">
        <div className="home__brand">
          <div className="home__logo" aria-hidden="true">
            IT
          </div>
          <div>
            <h1 className="home__title">Issue Tracking System</h1>
            <p className="home__subtitle">
              Track bugs, tasks, and releases—fast and simple.
            </p>
          </div>
        </div>

        <div className="home__cta">
          <Link className="home__btn home__btn--primary" to="/login">
            Log In
          </Link>
          <Link className="home__btn home__btn--secondary" to="/signup">
            Sign Up
          </Link>
        </div>

        <p className="home__hint">
          New here? Create an account to start tracking issues in minutes.
        </p>
      </section>
    </main>
  );
}
