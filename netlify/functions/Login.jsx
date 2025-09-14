const { neon } = require('@netlify/neon');
const bcrypt = require('bcryptjs');

const sql = neon();

exports.handler = async (event) => {
  try {
    const { email, password } = JSON.parse(event.body);

    const [user] = await sql`
      SELECT * FROM users WHERE email = ${email}
    `;

    if (!user) {
      return { statusCode: 401, body: JSON.stringify({ error: 'User not found' }) };
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return { statusCode: 401, body: JSON.stringify({ error: 'Invalid credentials' }) };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Login successful', user: { id: user.id, email: user.email } }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};

fetch("/.netlify/functions/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  