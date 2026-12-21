import crypto from "crypto";
import User from "../models/User.js";
import sendEmail from "../configs/nodeMailer.js";

const ACADEMIC = /^[^\s@]+@([a-z0-9-]+\.)*(edu|ac)(\.[a-z]{2})?$/i;
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const hash = (userId, code) => crypto.createHash("sha256").update(`${userId}:${code}`).digest("hex");

export const sendCode = async (req, res) => {
  try {
    const { userId } = req.auth();
    const email = String(req.body.email || "").trim().toLowerCase();

    if (!ACADEMIC.test(email)) {
      return fail(res, 400, "Use your university email (for example name@university.edu.ps)");
    }
    if (await User.exists({ universityEmail: email, _id: { $ne: userId } })) {
      return fail(res, 400, "This email is already used by another account");
    }

    const user = await User.findById(userId).select("+verification.sentAt");
    if (!user) return fail(res, 404, "User not found");
    if (user.verification?.sentAt && Date.now() - user.verification.sentAt < 60 * 1000) {
      return fail(res, 429, "Please wait a minute before requesting another code");
    }

    const code = String(crypto.randomInt(100000, 1000000));
    user.verification = {
      pendingEmail: email,
      codeHash: hash(userId, code),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      sentAt: new Date(),
      attempts: 0,
    };
    await user.save();

    try {
      await sendEmail({
        to: email,
        subject: "Your PeerSpace verification code",
        body: `<p>Your verification code is <b>${code}</b>.</p><p>It expires in 10 minutes.</p>`,
      });
    } catch (error) {
      console.log("Verification email error:", error.message);
      return fail(res, 502, "Could not send the email. Try again later.");
    }
    res.json({ success: true, message: "Code sent. Check your university inbox." });
  } catch (error) {
    console.log(error);
    fail(res, 500, error.message);
  }
};

export const confirmCode = async (req, res) => {
  try {
    const { userId } = req.auth();
    const code = String(req.body.code || "").trim();

    const user = await User.findById(userId).select(
      "+verification.pendingEmail +verification.codeHash +verification.expiresAt +verification.attempts",
    );
    const v = user?.verification;
    if (!v?.codeHash || v.expiresAt < new Date()) return fail(res, 400, "Code expired. Request a new one.");
    if (v.attempts >= 5) return fail(res, 429, "Too many attempts. Request a new code.");

    const given = Buffer.from(hash(userId, code));
    const expected = Buffer.from(v.codeHash);
    if (!crypto.timingSafeEqual(given, expected)) {
      user.verification.attempts += 1;
      await user.save();
      return fail(res, 400, "Wrong code");
    }

    if (await User.exists({ universityEmail: v.pendingEmail, _id: { $ne: userId } })) {
      return fail(res, 400, "This email is already used by another account");
    }

    user.universityEmail = v.pendingEmail;
    user.isVerified = true;
    user.verification = undefined;
    await user.save();

    const fresh = await User.findById(userId);
    res.json({ success: true, user: fresh, message: "Student status verified" });
  } catch (error) {
    console.log(error);
    fail(res, 500, error.message);
  }
};
