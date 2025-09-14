// src/pages/HelpPage.jsx
import React from 'react';
import './HelpPage.css';
// eslint-disable-next-line
import SafeImg from '../../utils/SafeImg';

const HelpPage = () => {
  const goBack = () => window.history.back();
  return (
    <div className="help-page">
      <div className="help-container">
        <button className="close-btn" onClick={goBack} aria-label="Close Help">
          ❌
        </button>
        <h1>SNV2 Token Policy</h1>
        <div className="effective-date">Effective Date: [To be confirmed before launch]</div>

        {/* … all the existing policy sections … */}

        {/* Token Policy Integration Guide */}
        <div className="policy-section">
          <h2>Token Policy Integration Guide</h2>
          <p>This guide is for developers responsible for implementing the SNV2 Token Policy on the mysin.io platform. It details where and how the policy should be presented, ensuring compliance, transparency, and accessibility for all users.</p>
          <ul>
            <li>✅ <strong>1. Placement of Token Policy</strong>
              <ul>
                <li><strong>a) Main Placement: Help/Legal Center</strong>
                  <ul>
                    <li>Add a new page or section in the platform's Help Center or under <code>/legal</code>.</li>
                    <li>Title: "Token Policy (SNV2)"</li>
                    <li>Suggested URL: <code>/legal/token-policy</code></li>
                  </ul>
                </li>
                <li><strong>b) Footer Link (Recommended)</strong>
                  <ul>
                    <li>Include a persistent link to the Token Policy in the global website footer.</li>
                    <li>Label: Token Policy</li>
                  </ul>
                </li>
                <li><strong>c) Optional Placement (Onboarding)</strong>
                  <ul>
                    <li>If the user engages with presale, XP, or token rewards, show a short statement: “By participating, you agree to the Token Policy.”</li>
                  </ul>
                </li>
              </ul>
            </li>
            <li>🧾 <strong>2. File Format and Accessibility</strong>
              <ul>
                <li>Display the policy as an HTML page, not just a downloadable PDF.</li>
                <li>Ensure SEO indexing and accessibility (WCAG compliance, mobile responsive).</li>
                <li>Add a "Download PDF" button at the top-right of the HTML page for offline access.
                  <ul>
                    <li>Format: <code>token_policy_snv2.pdf</code></li>
                  </ul>
                </li>
              </ul>
            </li>
            <li>🧠 <strong>3. Styling & Layout Guidelines</strong>
              <ul>
                <li>Match design with other legal documents (Privacy, Terms).</li>
                <li>Use clean headings, proper spacing, and anchor links to each section (e.g., <code>#distribution</code>, <code>#burn-mechanism</code>).</li>
                <li>Add a "Last Updated" timestamp at the top of the page.</li>
              </ul>
            </li>
            <li>🛡 <strong>4. Technical Notes</strong>
              <ul>
                <li>Policy content should load client-side or be rendered statically for speed.</li>
                <li>Must be accessible before presale begins and from all major user flows.</li>
                <li>Download link should trigger automatic download (with fallback to open in browser).</li>
              </ul>
            </li>
            <li>✅ <strong>5. Summary for Developers</strong>
              <p>Proper integration of the Token Policy is essential for user trust, legal safety, and ecosystem clarity.</p>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default HelpPage;
