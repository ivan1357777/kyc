import React from 'react';
import { useNavigate } from 'react-router-dom';
import './about.css';
// eslint-disable-next-line
import SafeImg from '../../utils/SafeImg';

const About = () => {
  const navigate = useNavigate();

  const close = () => {
    navigate('/');
  };

  return (
    <div className="about-page">
      <div className="about-container">
        <span className="close-btn" onClick={close}>
          <span role="img" aria-label="cross mark">❌</span>
        </span>
        <h1>About</h1>
        <h4>Discover Our Vision and Plans</h4>
        <p>
          Welcome to KYC, a groundbreaking initiative in the field of Crypto. Our project aims to gain good deeds.
        </p>
        <p>
          As part of this project, we will develop a nice way to gain a good deeds.
        </p>
        <h3>Future Plans</h3>
        <p>
          We plan to expand our project with new features and innovations, including Shooting game user receive a token on that game.
        </p>
        <p>Our goal is to create a unique experience and add value to our community.</p>
      </div>
    </div>
  );
};

export default About;
