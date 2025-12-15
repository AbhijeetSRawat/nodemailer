const express = require("express");
const { sendMail } = require("../services/mail.service");

const router = express.Router();

router.post("/send-bulk-mails", async (req, res) => {
  try {
    const { emails } = req.body; // array of emails

    if (!emails || !emails.length) {
      return res.status(400).json({ message: "Email list required" });
    }

    for (let email of emails) {
      await sendMail(
        email,
        "🎉 Congratulations from Puzzle Bite!",
        `
        <h2>Congratulations 🎉</h2>
        <p>You have successfully participated in Puzzle Bite.</p>
        <p>Keep playing games and earn more rewards 🧩🔥</p>
        <br/>
        <b>Team Puzzle Bite</b>
        `
      );
      console.log(`Email sent to ${email}`);
    }

    res.json({
      success: true,
      message: `Congratulations emails sent to ${emails.length} users`,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Email sending failed" });
  }
});

module.exports = router;
