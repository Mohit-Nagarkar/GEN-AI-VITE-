import React from 'react';
import './Roadmapdisplay.css'; // We'll create this CSS file

const Roadmapdisplay = () => {
  // Sample roadmap data - in a real app this would come from props or state
  const roadmapData = {
    topic: "Web Development",
    level: "Intermediate",
    score: 4,
    totalQuestions: 5,
    weakConcepts: ["React Hooks", "State Management"],
    timeline: {
      duration: 6,
      unit: "weeks"
    },
    steps: [
      {
        week: 1,
        title: "Advanced JavaScript Concepts",
        description: "Deep dive into modern JavaScript features including ES6+ syntax, async/await, and functional programming concepts.",
        concepts: ["ES6+ Features", "Async/Await", "Functional Programming"],
        resources: [
          "https://javascript.info/",
          "https://developer.mozilla.org/en-US/docs/Web/JavaScript"
        ],
        milestone: "Build a complex JavaScript application using modern patterns"
      },
      {
        week: 2,
        title: "React Deep Dive",
        description: "Master React fundamentals and advanced concepts including hooks, context API, and performance optimization.",
        concepts: ["React Hooks", "Context API", "Performance Optimization"],
        resources: [
          "https://reactjs.org/docs/getting-started.html",
          "https://beta.reactjs.org/"
        ],
        milestone: "Create a React application with optimized performance"
      },
      {
        week: 3,
        title: "State Management Solutions",
        description: "Learn different state management approaches including Redux, Zustand, and React Query for server state.",
        concepts: ["Redux", "Zustand", "React Query"],
        resources: [
          "https://redux.js.org/",
          "https://tanstack.com/query/v3/"
        ],
        milestone: "Implement a complex state management solution in your project"
      },
      {
        week: 4,
        title: "Advanced CSS and Styling",
        description: "Explore advanced CSS techniques, CSS-in-JS solutions, and design systems for consistent UI.",
        concepts: ["CSS-in-JS", "Design Systems", "CSS Grid/Flexbox"],
        resources: [
          "https://css-tricks.com/",
          "https://styled-components.com/"
        ],
        milestone: "Create a reusable component library with consistent styling"
      },
      {
        week: 5,
        title: "Backend Integration",
        description: "Learn how to connect frontend applications to backend services, handle authentication, and manage API calls.",
        concepts: ["REST APIs", "Authentication", "GraphQL"],
        resources: [
          "https://graphql.org/",
          "https://developer.mozilla.org/en-US/docs/Web/HTTP"
        ],
        milestone: "Build a full-stack application with secure authentication"
      },
      {
        week: 6,
        title: "Deployment and DevOps",
        description: "Understand deployment strategies, CI/CD pipelines, and performance monitoring for production applications.",
        concepts: ["CI/CD", "Docker", "Performance Monitoring"],
        resources: [
          "https://docs.docker.com/",
          "https://vercel.com/docs"
        ],
        milestone: "Deploy your application with a CI/CD pipeline"
      }
    ]
  };

  const getTimelineIcon = (index) => {
    const icons = ["lightbulb", "school", "assignment", "check_circle", "psychology"];
    return icons[index % icons.length];
  };

  const getTimelineColor = (index) => {
    const colors = ['primary', 'secondary', 'success', 'warning', 'info'];
    return colors[index % colors.length];
  };

  return (
    <div className="roadmap-display-container">
      <header className="roadmap-header">
        <div className="container">
          <h1>Your Personalized Learning Roadmap for {roadmapData.topic}</h1>
          <p className="subtitle">
            A {roadmapData.timeline.duration} {roadmapData.timeline.unit} journey to master {roadmapData.topic} at {roadmapData.level} level
          </p>
        </div>
      </header>

      <div className="container">
        <div className="roadmap-summary-card">
          <div className="summary-item">
            <span className="summary-label">Your Score</span>
            <span className="summary-value">{roadmapData.score} out of {roadmapData.totalQuestions}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Timeline</span>
            <span className="summary-value">{roadmapData.timeline.duration} {roadmapData.timeline.unit}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Skill Level</span>
            <span className="summary-value">{roadmapData.level}</span>
          </div>
        </div>

        {roadmapData.weakConcepts.length > 0 && (
          <div className="weak-concepts-card">
            <h3>Areas to Focus On</h3>
            <div className="concepts-list">
              {roadmapData.weakConcepts.map((concept, index) => (
                <span key={index} className="concept-tag">
                  {concept}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="roadmap-timeline">
          <h2 className="timeline-title">Your Learning Path</h2>
          
          <div className="timeline">
            {roadmapData.steps.map((step, index) => (
              <div key={index} className={`timeline-item ${index % 2 === 0 ? 'left' : 'right'}`}>
                <div className="timeline-marker">
                  <span className="timeline-icon material-icons">{getTimelineIcon(index)}</span>
                </div>
                <div className="timeline-content">
                  <div className="timeline-header">
                    <h3>{step.title}</h3>
                    <span className="timeline-date">{step[roadmapData.timeline.unit]} {roadmapData.timeline.unit}</span>
                  </div>
                  <p>{step.description}</p>
                  
                  {step.concepts && step.concepts.length > 0 && (
                    <div className="concepts-section">
                      <h4>Key Concepts:</h4>
                      <div className="concepts-list">
                        {step.concepts.map((concept, i) => (
                          <span key={i} className="concept-tag small">
                            {concept}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {step.milestone && (
                    <div className="milestone-section">
                      <h4>Milestone:</h4>
                      <p className="milestone-text">{step.milestone}</p>
                    </div>
                  )}
                  
                  {step.resources && step.resources.length > 0 && (
                    <div className="resources-section">
                      <h4>Resources:</h4>
                      <ul>
                        {step.resources.map((resource, i) => (
                          <li key={i}>
                            <a href={resource} target="_blank" rel="noopener noreferrer">
                              {resource}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="action-buttons">
          <button className="btn btn-primary">
            <i className="material-icons">download</i>
            Download Roadmap
          </button>
          <button className="btn btn-secondary">
            <i className="material-icons">share</i>
            Share Roadmap
          </button>
        </div>
      </div>
    </div>
  );
};

export default Roadmapisplay;