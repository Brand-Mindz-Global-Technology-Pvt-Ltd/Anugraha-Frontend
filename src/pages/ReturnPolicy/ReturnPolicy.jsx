
import React from "react";

const ReturnPolicy = () => {
  const sectionStyle = { marginBottom: "24px" };

  return (
    <div style={{ maxWidth: "900px", margin: "50px auto", padding: "20px", color: "#333", lineHeight: "1.8" }}>
      <h1 style={{ color: "#9b7835", marginBottom: "10px" }}>Return & Refund Policy</h1>
      <p><strong>Last Updated:</strong> 26 November 2026</p>

      <p>
        At Anugraha Fashions, customer satisfaction is important to us.
        Please read this policy carefully before placing an order.
      </p>

      <div style={sectionStyle}>
        <h3>1. Return Requests</h3>
        <p>
          Customers who wish to return a product should contact our customer
          support team with their order details and the reason for the return.
          Return requests will be reviewed according to the applicable product
          and order conditions.
        </p>
      </div>

      <div style={sectionStyle}>
        <h3>2. Product Condition</h3>
        <p>
          Products submitted for return may be inspected before a return or
          refund decision is made. Customers should retain the original
          packaging, invoice, and product accessories until the request is
          resolved.
        </p>
      </div>

      <div style={sectionStyle}>
        <h3>3. Damaged or Incorrect Products</h3>
        <p>
          If you receive a damaged, defective, or incorrect product, contact us
          with your order details and clear photographs of the product and
          packaging so that our team can review the issue.
        </p>
      </div>

      <div style={sectionStyle}>
        <h3>4. Refunds</h3>
        <p>
          Approved refunds will be processed through the applicable payment
          method or another mutually agreed method. The processing time may
          depend on the payment provider or bank.
        </p>
      </div>

      <div style={sectionStyle}>
        <h3>5. Return Shipping</h3>
        <p>
          Return shipping arrangements and applicable charges will be
          communicated by our customer support team after reviewing the
          return request.
        </p>
      </div>

      <div style={sectionStyle}>
        <h3>6. Contact Us</h3>
        <p>For return or refund assistance, contact us:</p>
        <p><strong>Anugraha Fashions</strong></p>
        <p>Email: support@anugrahafashions.com</p>
        <p>Phone / WhatsApp: +91 98765 43210</p>
        <p>Address: 123, Anna Salai, Chennai, Tamil Nadu - 600002, India</p>
      </div>
    </div>
  );
};

export default ReturnPolicy;
