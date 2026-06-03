const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT),
  secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const sendEmail = async ({ to, subject, html }) => {
  try {
    await transporter.sendMail({ from: process.env.EMAIL_FROM, to, subject, html });
  } catch (err) {
    console.error("Email send error:", err.message);
    // Don't throw — email failure shouldn't break the API
  }
};

// Registration confirmation email
const sendRegistrationConfirmation = (user, hackathon) =>
  sendEmail({
    to: user.email,
    subject: `You're registered for ${hackathon.title}!`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;background:#0f1117;color:#e2e8f0;border-radius:12px">
        <h2 style="color:#00d4ff;margin-bottom:4px">HackHub</h2>
        <h3 style="margin-top:0">Registration Confirmed 🎉</h3>
        <p>Hey <strong>${user.name}</strong>, you're officially registered for:</p>
        <div style="background:#1a1f2e;border:1px solid #2d3748;border-radius:8px;padding:16px;margin:16px 0">
          <h3 style="margin:0 0 8px;color:#00d4ff">${hackathon.title}</h3>
          <p style="margin:4px 0;color:#94a3b8">📅 ${hackathon.date}</p>
          <p style="margin:4px 0;color:#94a3b8">📍 ${hackathon.location}</p>
          <p style="margin:4px 0;color:#94a3b8">🏆 Prize Pool: <strong style="color:#e2e8f0">${hackathon.prizePool}</strong></p>
          <p style="margin:4px 0;color:#94a3b8">Mode: <strong style="color:#e2e8f0;text-transform:capitalize">${hackathon.mode}</strong></p>
        </div>
        <p style="color:#94a3b8">Good luck! Find your teammates on HackHub and start building something amazing.</p>
        <a href="http://localhost:8080/chat" style="display:inline-block;margin-top:12px;padding:10px 20px;background:#00d4ff;color:#0f1117;border-radius:8px;text-decoration:none;font-weight:600">Open HackHub</a>
      </div>
    `,
  });

// Deadline reminder email
const sendDeadlineReminder = (user, hackathon) =>
  sendEmail({
    to: user.email,
    subject: `Reminder: ${hackathon.title} registration closes soon!`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;background:#0f1117;color:#e2e8f0;border-radius:12px">
        <h2 style="color:#00d4ff;margin-bottom:4px">HackHub</h2>
        <h3 style="margin-top:0">⏰ Registration Closing Soon</h3>
        <p>Hey <strong>${user.name}</strong>, don't miss out!</p>
        <div style="background:#1a1f2e;border:1px solid #f59e0b44;border-radius:8px;padding:16px;margin:16px 0">
          <h3 style="margin:0 0 8px;color:#f59e0b">${hackathon.title}</h3>
          <p style="margin:4px 0;color:#94a3b8">📅 ${hackathon.date}</p>
          <p style="margin:4px 0;color:#94a3b8">📍 ${hackathon.location}</p>
          <p style="margin:4px 0;color:#f59e0b">Registration closes in 24 hours!</p>
        </div>
        <a href="http://localhost:8080/hackathons" style="display:inline-block;margin-top:12px;padding:10px 20px;background:#00d4ff;color:#0f1117;border-radius:8px;text-decoration:none;font-weight:600">Register Now</a>
      </div>
    `,
  });

module.exports = { sendRegistrationConfirmation, sendDeadlineReminder };
