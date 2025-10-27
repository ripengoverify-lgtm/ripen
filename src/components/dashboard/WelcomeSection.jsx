const WelcomeSection = ({ userName }) => {
  return (
    <section className="welcome-section">
      <div className="welcome-content">
        <h1>Welcome back, {userName}!</h1>
        <p>Here's what's happening with your agricultural management system today.</p>
      </div>
    </section>
  );
};

export default WelcomeSection;
