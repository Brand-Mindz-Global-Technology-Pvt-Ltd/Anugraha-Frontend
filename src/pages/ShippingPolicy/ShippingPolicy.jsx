
import React from "react";

const ShippingPolicy = () => {
  const sectionStyle = { marginBottom: "24px" };

  return (
    <div style={{ maxWidth: "900px", margin: "50px auto", padding: "20px", color: "#333", lineHeight: "1.8" }}>
      <h1 style={{ color: "#9b7835", marginBottom: "10px" }}>Shipping & Delivery Policy</h1>
      <p><strong>Last Updated:</strong> 26 November 2026</p>

      <p>
        Welcome to Anugraha Fashions. We aim to deliver your jewellery orders
        safely and efficiently. This policy explains how orders are processed
        and delivered.
      </p>

      <div style={sectionStyle}>
        <h3>1. Order Processing</h3>
        <p>
          Orders are processed after successful order confirmation and payment
          verification, where applicable. Processing may take additional time
          during holidays, promotions, or high-demand periods.
        </p>
      </div>

      <div style={sectionStyle}>
        <h3>2. Shipping & Delivery</h3>
        <p>
          Delivery availability and estimated delivery timelines may vary
          depending on the delivery address, product availability, and courier
          service. The estimated delivery details, where available, will be
          communicated during or after order confirmation.
        </p>
      </div>

      <div style={sectionStyle}>
        <h3>3. Shipping Address</h3>
        <p>
          Customers are responsible for providing a complete and accurate
          shipping address and contact number. Anugraha Fashions cannot be
          responsible for delays caused by incorrect or incomplete address
          details.
        </p>
      </div>

      <div style={sectionStyle}>
        <h3>4. Delivery Delays</h3>
        <p>
          Delivery may be delayed due to weather conditions, courier issues,
          public holidays, or circumstances beyond our control. We will assist
          customers with available shipment updates.
        </p>
      </div>

      <div style={sectionStyle}>
        <h3>5. Damaged or Missing Packages</h3>
        <p>
          If your package appears damaged or an item is missing, please contact
          us as soon as possible with your order details and supporting
          photographs, if available.
        </p>
      </div>

      <div style={sectionStyle}>
        <h3>6. Contact Us</h3>
        <p>For shipping-related questions, contact us:</p>
        <p><strong>Anugraha Fashions</strong></p>
        <p>Email: support@anugrahafashions.com</p>
        <p>Phone / WhatsApp: +91 98765 43210</p>
        <p>Address: 123, Anna Salai, Chennai, Tamil Nadu - 600002, India</p>
      </div>
    </div>
  );
};

export default ShippingPolicy;
