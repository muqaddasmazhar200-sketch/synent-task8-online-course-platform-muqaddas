import nodemailer from "nodemailer";

// Common function used everywhere in the app to send an email
const sendEmail = async ({ to, subject, html }) => {
  // Console mode (development only): print the email instead of sending it
  if (process.env.EMAIL_MODE === "console") {
    const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

    console.log("\n========== EMAIL (console mode) ==========");
    console.log("To:     ", to);
    console.log("Subject:", subject);
    console.log("Text:   ", text);
    console.log("==========================================\n");
    return;
  }

  const port = Number(process.env.SMTP_PORT);

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465, // true only for port 465
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
  });
};

export default sendEmail;