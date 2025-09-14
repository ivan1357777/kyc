const { neon } = require('@netlify/neon');
const bcrypt = require('bcryptjs');

const sql = neon(); // Uses env var NETLIFY_DATABASE_URL

exports.handler = async (event) => {
  try {
    const { email, password } = JSON.parse(event.body);
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await sql`
      INSERT INTO users (email, password)
      VALUES (${email}, ${hashedPassword})
      RETURNING id, email
    `;

    return {
      statusCode: 201,
      body: JSON.stringify({ user: result[0] }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};

fetch("/.netlify/functions/signup", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password })
});
