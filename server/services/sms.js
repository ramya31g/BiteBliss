const crypto = require('node:crypto');

function hashOtp(otp, mobile) {
  const secret = process.env.JWT_SECRET || 'bitebliss-otp-secret';
  return crypto.createHmac('sha256', secret).update(`${mobile}:${otp}`).digest('hex');
}

function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

async function sendOtpSms(mobile, otp) {
  const provider = (process.env.SMS_PROVIDER || '').toLowerCase();
  const normalizedMobile = mobile.replace(/\D/g, '').slice(-10);
  const e164 = mobile.startsWith('+') ? mobile : `+91${normalizedMobile}`;

  if (provider === 'msg91' && process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID) {
    const url = 'https://control.msg91.com/api/v5/otp';
    const params = new URLSearchParams({
      template_id: process.env.MSG91_TEMPLATE_ID,
      mobile: `91${normalizedMobile}`,
      otp,
    });
    const res = await fetch(`${url}?${params.toString()}`, {
      method: 'POST',
      headers: {
        authkey: process.env.MSG91_AUTH_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ OTP: otp }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`MSG91 OTP send failed (${res.status}): ${text}`);
    }
    return { provider: 'msg91', sent: true };
  }

  if (
    provider === 'twilio' &&
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_FROM_NUMBER
  ) {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const body = new URLSearchParams({
      To: e164,
      From: process.env.TWILIO_FROM_NUMBER,
      Body: `Your BiteBliss login OTP is ${otp}. Valid for 5 minutes. Do not share this code with anyone.`,
    });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Twilio OTP send failed (${res.status}): ${text}`);
    }
    return { provider: 'twilio', sent: true };
  }

  // Strictly block console fallback in production
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SMS provider is not configured. Set MSG91 or Twilio credentials in environment.');
  }

  // Development console delivery (no hardcoded OTP; real cryptographically random code)
  console.log(`\n[BiteBliss DEV OTP] Mobile: ${e164} | Code: ${otp} | Expires in 5 minutes\n`);
  return { provider: 'console', sent: true, devNotice: 'OTP dispatched to server console (configure MSG91 or Twilio for live SMS).' };
}

function sendOrderConfirmationNotice(order) {
  // Extensible notification hook (SMS / WhatsApp / Email)
  console.log(
    `[BiteBliss Order Notification] Order ${order.order_number} confirmed for ${order.customer_name} (${order.customer_mobile}) | Total: INR ${order.total_amount} | Method: ${order.payment_method}`
  );
}

module.exports = { hashOtp, generateOtpCode, sendOtpSms, sendOrderConfirmationNotice };
