import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create email transporter
const createTransporter = () => {
  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS || !process.env.SMTP_HOST || !process.env.SMTP_PORT) {
      console.warn('⚠️ Missing email configuration. Check your .env variables.');
      return null;
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10),
      secure: false, // Brevo uses TLS on port 587
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      }
    });

    // Verify transporter
    transporter.verify((error, success) => {
      if (error) {
        console.error('❌ Email transporter verification failed:', error.message);
      } else {
        console.log('✅ Email server is ready to take messages');
      }
    });

    return transporter;
  } catch (error) {
    console.error('❌ Failed to create email transporter:', error.message);
    return null;
  }
};

const transporter = createTransporter();

// Generic email sender
export const sendEmail = async (mailOptions) => {
  if (!transporter) {
    throw new Error('Email transporter not configured');
  }
  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent successfully:', info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Failed to send email:', error.message);
    throw error;
  }
};

// Appointment confirmation helper
export const sendAppointmentConfirmation = async (appointment, user, property) => {
  const mailOptions = {
    from: `"FurniVibe" <${process.env.EMAIL}>`,
    to: user.email,
    subject: `Your Appointment for ${property.title} is Confirmed ✅`,
    html: `
      <h2>Hello ${user.name},</h2>
      <p>Your appointment for <b>${property.title}</b> has been confirmed by our team.</p>
      <p><b>Date:</b> ${new Date(appointment.date).toLocaleDateString()}</p>
      <p><b>Time:</b> ${appointment.time}</p>
      <p><b>Meeting Platform:</b> ${appointment.meetingPlatform}</p>
      <p><b>Meeting Link:</b> <a href="${appointment.meetingLink}">${appointment.meetingLink}</a></p>
      <p><b>Notes:</b> ${appointment.notes || "N/A"}</p>
      <hr/>
      <p>Thank you for choosing FurniVibe!</p>
    `
  };
  return sendEmail(mailOptions);
};

// Health check
export const checkEmailHealth = async () => {
  if (!transporter) {
    return { status: 'error', message: 'Transporter not configured' };
  }
  try {
    await transporter.verify();
    return { status: 'healthy', message: 'Email service is operational' };
  } catch (error) {
    return { status: 'error', message: error.message };
  }
};

export default transporter;
