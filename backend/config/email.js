import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// ========================================
// GMAIL TRANSPORTER
// ========================================

const transporter = nodemailer.createTransport({
  service: "gmail",

  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },

  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
});

// ========================================
// HELPER FUNCTIONS
// ========================================

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character]
  );
}

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

// ========================================
// SEND OTP EMAIL
// ========================================

export const sendOtpEmail = async (
  email,
  otp,
  purpose = "verification"
) => {
  const subject =
    purpose === "reset"
      ? "Club 7 - Password Reset OTP"
      : "Club 7 - Email Verification OTP";

  const message =
    purpose === "reset"
      ? "Use this OTP to reset your Club 7 password."
      : "Use this OTP to verify your Club 7 email address.";

  try {
    const result = await transporter.sendMail({
      from: `"Club 7" <${process.env.EMAIL_USER}>`,

      to: email,

      subject,

      html: `
        <div style="
          font-family: Arial, sans-serif;
          padding: 25px;
          background: #f5f5f5;
        ">

          <div style="
            max-width: 500px;
            margin: auto;
            background: white;
            padding: 30px;
            border-radius: 12px;
          ">

            <h1 style="color: #222;">
              Club 7
            </h1>

            <h2>${subject}</h2>

            <p>${message}</p>

            <h1 style="
              letter-spacing: 8px;
              color: #2563eb;
            ">
              ${escapeHtml(otp)}
            </h1>

            <p>
              This OTP expires in 5 minutes.
            </p>

            <p>
              If you did not request this,
              please ignore this email.
            </p>

            <hr />

            <p style="color: gray;">
              Club 7 Team
            </p>

          </div>

        </div>
      `,
    });

    console.log(
      "OTP email sent:",
      result.messageId
    );

    return result;

  } catch (error) {
    console.error(
      "Email sending failed:",
      error.message
    );

    throw new Error("Failed to send OTP email");
  }
};

// ========================================
// ORDER EMAIL CONFIGURATION
// ========================================

const ORDER_EMAILS = {

  placed: {
    subject: "Your order has been placed",
    title: "ORDER PLACED.",
    icon: "✓",
    color: "#d4af37",
    description:
      "Thank you for shopping with Club 7. We have received your order and will keep you updated on its journey.",
  },

  confirmed: {
    subject: "Your order is confirmed",
    title: "ORDER CONFIRMED.",
    icon: "✓",
    color: "#22c55e",
    description:
      "Great news! Your Club 7 order has been confirmed and will be prepared for dispatch.",
  },

  processing: {
    subject: "Your order is being prepared",
    title: "PREPARING YOUR ORDER.",
    icon: "◷",
    color: "#d4af37",
    description:
      "Your favourite football jerseys are being prepared for shipment.",
  },

  shipped: {
    subject: "Your order has been shipped",
    title: "YOUR KIT IS ON THE WAY.",
    icon: "↗",
    color: "#60a5fa",
    description:
      "Your Club 7 order has been dispatched and is on its way to your delivery address.",
  },

  delivered: {
    subject: "Your order has been delivered",
    title: "WELCOME TO THE CLUB.",
    icon: "✓",
    color: "#22c55e",
    description:
      "Your order has been delivered. Thank you for choosing Club 7. Wear your passion with pride!",
  },

  cancelled: {
    subject: "Your order has been cancelled",
    title: "ORDER CANCELLED.",
    icon: "×",
    color: "#ef4444",
    description:
      "Your Club 7 order has been cancelled. You can review your order history for more information.",
  },

};

// ========================================
// GENERATE ORDER PRODUCT ROWS
// ========================================

function generateProductRows(items = []) {

  if (!Array.isArray(items)) {
    return "";
  }

  return items.map((item) => {

    const price = Number(item.price) || 0;

    const quantity = Number(item.quantity) || 0;

    return `
      <tr>

        <td style="
          padding: 16px 0;
          border-bottom: 1px solid #333333;
        ">

          <strong style="
            color: #ffffff;
            font-size: 14px;
          ">
            ${escapeHtml(item.name || "Football jersey")}
          </strong>

          <p style="
            color: #aaaaaa;
            font-size: 12px;
            margin: 7px 0 0;
          ">
            ${escapeHtml(item.team || "")}
          </p>

          <p style="
            color: #aaaaaa;
            font-size: 12px;
            margin: 5px 0 0;
          ">
            Size: ${escapeHtml(item.size)}
            &nbsp;|&nbsp;
            Qty: ${quantity}
          </p>

        </td>

        <td style="
          padding: 16px 0 16px 12px;
          text-align: right;
          color: #d4af37;
          font-size: 14px;
          font-weight: bold;
          border-bottom: 1px solid #333333;
        ">

          ${money(price * quantity)}

        </td>

      </tr>
    `;

  }).join("");
}

// ========================================
// GENERATE ORDER EMAIL TEMPLATE
// ========================================

function generateOrderEmail(order, event) {

  const details = ORDER_EMAILS[event];

  const customerName = escapeHtml(
    order.shippingAddress?.name || "Football Fan"
  );

  const orderNumber = escapeHtml(
    order.orderNumber || "Not available"
  );

  const paymentMethod =
    order.paymentMethod === "cod"
      ? "Cash on Delivery"
      : order.paymentMethod === "online"
        ? "Online Payment"
        : "Not available";

  const paymentStatus = escapeHtml(
    order.paymentStatus || "Pending"
  );

  const orderStatus = escapeHtml(
    order.orderStatus || "Pending"
  );

  const productRows = generateProductRows(
    order.items
  );

const trackingNumber = escapeHtml(
  order.trackingNumber || ""
);

  return `

    <!DOCTYPE html>

    <html lang="en">

      <head>

        <meta charset="UTF-8" />

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1"
        />

        <title>Club 7 Order Update</title>

      </head>

      <body style="
        margin: 0;
        padding: 0;
        background: #080808;
        font-family: Arial, Helvetica, sans-serif;
        color: #ffffff;
      ">

        <div style="
          max-width: 620px;
          margin: 0 auto;
          padding: 25px 12px;
        ">

          <!-- BRAND HEADER -->

          <div style="
            text-align: center;
            padding: 30px 15px;
            border-bottom: 1px solid #383124;
          ">

            <span style="
              display: inline-block;
              border: 1px solid #d4af37;
              color: #d4af37;
              font-size: 32px;
              font-weight: bold;
              padding: 8px 16px;
            ">
              7
            </span>

            <h1 style="
              color: #ffffff;
              font-size: 26px;
              letter-spacing: 4px;
              margin: 15px 0 8px;
            ">
              CLUB 7 STORE
            </h1>

            <p style="
              color: #d4af37;
              font-size: 10px;
              letter-spacing: 3px;
              margin: 0;
            ">
              THE FOOTBALL VAULT
            </p>

          </div>

          <!-- ORDER STATUS -->

          <div style="
            background: #111111;
            padding: 35px 20px;
            text-align: center;
            border: 1px solid #383124;
            margin-top: 20px;
          ">

            <div style="
              color: ${details.color};
              font-size: 48px;
              font-weight: bold;
              margin-bottom: 15px;
            ">
              ${details.icon}
            </div>

            <p style="
              color: #d4af37;
              font-size: 10px;
              letter-spacing: 2px;
              font-weight: bold;
            ">
              CLUB 7 / ORDER UPDATE
            </p>

            <h2 style="
              color: #ffffff;
              font-size: 30px;
              margin: 15px 0;
            ">
              ${details.title}
            </h2>

            <p style="
              color: #dddddd;
              font-size: 15px;
            ">
              Hello, ${customerName}.
            </p>

            <p style="
              color: #aaaaaa;
              font-size: 14px;
              line-height: 1.8;
              margin: 20px 0 0;
            ">
              ${details.description}
            </p>

          </div>

          <!-- ORDER REFERENCE -->

          <div style="
            margin-top: 20px;
            padding: 25px 20px;
            background: #141414;
            border: 1px solid #383124;
            text-align: center;
          ">

            <p style="
              font-size: 10px;
              letter-spacing: 2px;
              color: #999999;
            ">
              YOUR ORDER REFERENCE
            </p>

            <h2 style="
              color: #d4af37;
              font-size: 24px;
              overflow-wrap: anywhere;
            ">
              ${orderNumber}
            </h2>

            <p style="
              color: #aaaaaa;
              font-size: 12px;
            ">
              Placed on ${formatDate(order.createdAt)}
            </p>

          </div>

          <!-- ORDER PRODUCTS -->

          <div style="
            margin-top: 20px;
            padding: 25px 20px;
            background: #111111;
            border: 1px solid #383124;
          ">

            <h3 style="
              font-size: 18px;
              color: #ffffff;
              margin: 0 0 20px;
            ">
              YOUR FOOTBALL COLLECTION
            </h3>

            <table
              width="100%"
              cellspacing="0"
              cellpadding="0"
              style="border-collapse: collapse;"
            >

              ${productRows}

            </table>

            <table
              width="100%"
              cellspacing="0"
              cellpadding="0"
              style="margin-top: 25px;"
            >

              <tr>

                <td style="
                  color: #ffffff;
                  font-size: 13px;
                  padding: 10px 0;
                ">
                  ORDER TOTAL
                </td>

                <td style="
                  color: #d4af37;
                  font-size: 23px;
                  font-weight: bold;
                  text-align: right;
                ">
                  ${money(order.totalAmount)}
                </td>

              </tr>

              <tr>

                <td colspan="2" style="
                  color: #999999;
                  font-size: 11px;
                  text-align: right;
                ">
                  Including applicable shipping charges
                </td>

              </tr>

            </table>

          </div>

          <!-- ORDER INFORMATION -->

          <div style="
            margin-top: 20px;
            padding: 25px 20px;
            background: #141414;
            border: 1px solid #383124;
          ">

            <h3 style="
              color: #ffffff;
              font-size: 18px;
              margin-top: 0;
            ">
              ORDER INFORMATION
            </h3>

            <p style="
              color: #aaaaaa;
              font-size: 13px;
              line-height: 1.8;
            ">
              Payment Method:
              <strong style="color: #ffffff;">
                ${paymentMethod}
              </strong>
            </p>

            <p style="
              color: #aaaaaa;
              font-size: 13px;
              line-height: 1.8;
              text-transform: capitalize;
            ">
              Payment Status:
              <strong style="color: #ffffff;">
                ${paymentStatus}
              </strong>
            </p>

            <p style="
              color: #aaaaaa;
              font-size: 13px;
              line-height: 1.8;
              text-transform: capitalize;
            ">
              Order Status:
              <strong style="color: ${details.color};">
                ${orderStatus}
              </strong>
            </p>

          </div>

          <!-- TRACKING INFORMATION -->


          ${trackingNumber &&
  ["shipped", "delivered"].includes(event)
    ? `
      <div style="
        margin-top: 20px;
        padding: 25px 20px;
        background: #141414;
        border: 1px solid #d4af37;
        text-align: center;
      ">

        <p style="
          color: #999999;
          font-size: 11px;
          font-weight: bold;
          letter-spacing: 2px;
        ">
          YOUR SHIPMENT TRACKING NUMBER
        </p>

        <h2 style="
          color: #d4af37;
          font-size: 22px;
          overflow-wrap: anywhere;
        ">
          ${trackingNumber}
        </h2>

        <p style="
          color: #aaaaaa;
          font-size: 12px;
          line-height: 1.7;
        ">
          Keep this tracking number for
          your delivery reference.
        </p>

      </div>
    `
    : ""
}

          <div style="
            margin-top: 20px;
            border: 1px solid #383124;
            padding: 25px 20px;
            text-align: center;
          ">

            <h3 style="
              color: #d4af37;
              font-size: 18px;
            ">
              FOLLOW YOUR ORDER
            </h3>

            <p style="
              color: #aaaaaa;
              font-size: 13px;
              line-height: 1.8;
            ">
              Sign in to your Club 7 account
              and visit My Orders to view your
              order details and latest status.
            </p>

            <p style="
              color: #ffffff;
              font-size: 12px;
            ">
              Keep your order reference available
              when requesting assistance.
            </p>

          </div>

          <!-- FOOTER -->

          <div style="
            text-align: center;
            padding: 35px 15px;
            border-top: 1px solid #383124;
            margin-top: 30px;
          ">

            <h3 style="
              color: #d4af37;
              letter-spacing: 3px;
              font-size: 18px;
            ">
              CLUB 7
            </h3>

            <p style="
              color: #aaaaaa;
              font-size: 12px;
              line-height: 1.8;
            ">
              For the badge. For the memories.
              <br />
              For the love of football.
            </p>

            <p style="
              color: #777777;
              font-size: 11px;
            ">
              This is an automated order notification.
            </p>

            <p style="
              color: #777777;
              font-size: 10px;
            ">
              © ${new Date().getFullYear()} Club 7 Store.
              All rights reserved.
            </p>

          </div>

        </div>

      </body>

    </html>
  `;
}

// ========================================
// SEND ORDER NOTIFICATION EMAIL
// ========================================

export async function sendOrderEmail(
  email,
  order,
  event = "placed"
) {

  if (
    typeof email !== "string" ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(
      email.trim()
    )
  ) {

    console.error(
      "Order email skipped: Invalid recipient."
    );

    return {
      success: false,
    };

  }

  if (!order || !order.orderNumber) {

    console.error(
      "Order email skipped: Invalid order."
    );

    return {
      success: false,
    };

  }

  const details = ORDER_EMAILS[event];

  if (!details) {

    console.error(
      "Order email skipped: Unsupported event."
    );

    return {
      success: false,
    };

  }

  try {

    const orderReference = String(
      order.orderNumber
    ).replace(/[\r\n]/g, "");

    const items = Array.isArray(order.items)
      ? order.items
      : [];

    const textProducts = items
      .map(
        (item) =>
          `${item.name} | Size: ${item.size} | Qty: ${
            item.quantity
          } | ${money(item.price * item.quantity)}`
      )
      .join("\n");

    const result = await transporter.sendMail({

      from:
        `"Club 7 Store" <${process.env.EMAIL_USER}>`,

      to: {
        address: email.trim(),
        name: "",
      },

      subject:
        `Club 7 - ${details.subject} (${orderReference})`,

      text: `
CLUB 7 STORE

${details.title}

Hello, ${order.shippingAddress?.name || "Football Fan"}.

${details.description}

Order Number: ${orderReference}

Order Date: ${formatDate(order.createdAt)}

${textProducts}

Total Amount: ${money(order.totalAmount)}

Payment Method: ${
  order.paymentMethod === "cod"
    ? "Cash on Delivery"
    : order.paymentMethod === "online"
      ? "Online Payment"
      : "Not available"
}

Payment Status: ${order.paymentStatus || "Pending"}

Order Status: ${order.orderStatus || "Pending"}

Tracking Number: ${order.trackingNumber || "Not assigned"}

Visit My Orders in your Club 7 account for updates.

For the love of football.
Club 7 Team
      `.trim(),

      html: generateOrderEmail(order, event),

    });

    console.log(
      `Order email sent [${event}]:`,
      orderReference,
      result.messageId
    );

    return {
      success: true,
      messageId: result.messageId,
    };

  } catch (error) {

    console.error(
      `Order email failed [${event}]:`,
      error.message
    );

    // Email failure must not cancel
    // a successfully placed order.

    return {
      success: false,
    };

  }

}

// ========================================
// EXPORT TRANSPORTER
// ========================================

export default transporter;