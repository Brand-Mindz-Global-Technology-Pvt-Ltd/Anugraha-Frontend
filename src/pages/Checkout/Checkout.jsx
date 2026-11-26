import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Checkout.css";

const getCustomerMongoId = (user) => {
  const storedId = localStorage.getItem("customerMongoId");
  if (storedId && storedId !== "undefined" && storedId !== "null") {
    return storedId;
  }

  return user.id || user._id;
};

const Checkout = () => {
  const navigate = useNavigate();

  const [cartItems, setCartItems] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [customer, setCustomer] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("cod");

  const getImageUrl = (img) => {
    if (!img) return "";
    if (img.startsWith("http")) return img;
    const base = import.meta.env.VITE_API_URL
      ? import.meta.env.VITE_API_URL.replace("/api/v1", "")
      : "http://localhost:5000";
    return `${base}${img.startsWith("/") ? "" : "/"}${img}`;
  };

  useEffect(() => {
    const savedCart = JSON.parse(localStorage.getItem("guestCart") || "[]");
    setCartItems(savedCart);

    // Pre-fill customer details from localStorage if logged in
    const user = JSON.parse(localStorage.getItem("customerUser") || "{}");
    if (user.name || user.email || user.phone) {
      setCustomer((prev) => ({
        ...prev,
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
      }));
    }

    // Check for saved addresses in backend
    const customerMongoId = getCustomerMongoId(user);
    if (customerMongoId) {
      api
        .get(`/customers/address/${customerMongoId}`)
        .then((res) => {
          if (res.data && res.data.data && res.data.data.length > 0) {
            const defaultAddr =
              res.data.data.find((a) => a.isDefault) || res.data.data[0];
            setCustomer((prev) => ({
              ...prev,
              name: defaultAddr.fullName || prev.name,
              phone: defaultAddr.phone || prev.phone,
              address: defaultAddr.addressLine1 || "",
              city: defaultAddr.city || "",
              state: defaultAddr.state || "",
              pincode: defaultAddr.pincode || "",
            }));
          }
        })
        .catch((err) => {
          console.warn("Could not fetch addresses:", err);
        });
    }
  }, []);

  const subtotal = cartItems.reduce(
    (total, item) => total + Number(item.price || 0) * (item.quantity || 1),
    0
  );

  const gst = 0;
  const shipping = 0;
  const total = subtotal + gst + shipping;

  const handleChange = (e) => {
    setCustomer({
      ...customer,
      [e.target.name]: e.target.value,
    });
  };

  const getOrCreateAddressId = async (customerMongoId) => {
    try {
      // Check existing addresses
      const addrRes = await api.get(`/customers/address/${customerMongoId}`);
      const existingList = addrRes.data?.data || [];

      if (existingList.length > 0) {
        // Update the first address with latest form details
        const existing = existingList[0];
        const updateRes = await api.put(
          `/customers/address/${customerMongoId}/${existing._id}`,
          {
            fullName: customer.name,
            phone: customer.phone,
            addressLine1: customer.address,
            city: customer.city,
            state: customer.state,
            pincode: customer.pincode,
          }
        );
        return updateRes.data?.data?._id || existing._id;
      } else {
        // Create new address
        const createRes = await api.post("/customers/address/craete-address", {
          customerId: customerMongoId,
          type: "Home",
          fullName: customer.name,
          phone: customer.phone,
          addressLine1: customer.address,
          city: customer.city,
          state: customer.state,
          pincode: customer.pincode,
          isDefault: true,
        });
        return createRes.data?.data?._id;
      }
    } catch (err) {
      console.warn("Address save error:", err);
      return null;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (cartItems.length === 0) {
      alert("Your cart is empty. Please add items to proceed.");
      navigate("/");
      return;
    }

    // Check if user is logged in
    const user = JSON.parse(localStorage.getItem("customerUser") || "{}");
    const customerMongoId = getCustomerMongoId(user);

    if (!customerMongoId) {
      alert("Please log in to your account to complete your order.");
      navigate("/login");
      return;
    }

    try {
      setSubmitting(true);

      // 1. Obtain or create shipping address in MongoDB
      const shippingAddressId = await getOrCreateAddressId(customerMongoId);

      if (!shippingAddressId) {
        throw new Error("Unable to save delivery address. Please verify your details.");
      }

      // Format items to match backend ordercontroller requirements
      const formattedItems = cartItems.map((item) => ({
        productId: item._id,
        name: item.name,
        price: Number(item.price),
        qty: Number(item.quantity || 1),
        image: getImageUrl(item.image),
        slug: item.slug || "",
        ...(item.color ? { color: item.color } : {}),
        ...(item.size ? { size: item.size } : {}),
      }));

      // 2. Handle payment method
      if (paymentMethod === "cod") {
        // Create Cash on Delivery order
        const response = await api.post("/customers/orders/cod/create", {
          customerId: customerMongoId,
          shippingAddressId,
          items: formattedItems,
          subtotal,
          shipping: 0,
          totalAmount: total,
        });

        if (response.data && response.data.success) {
          const orderData = response.data.data;

          // Clear local cart
          localStorage.removeItem("guestCart");
          window.dispatchEvent(new Event("cartUpdated"));

          // Redirect to payment success
          navigate("/payment-success", {
            state: {
              orderId: orderData.orderId,
              totalAmount: orderData.totalAmount || total,
              paymentMethod: "Cash on Delivery",
              customerName: customer.name,
              items: formattedItems,
            },
          });
        } else {
          throw new Error(response.data?.message || "Order creation failed.");
        }
      } else {
        const phonepeItems = cartItems.map((item) => {
          const qty = Number(item.quantity);
          if (!item._id || !Number.isInteger(qty) || qty < 1) {
            throw new Error("A cart item is missing its product ID or quantity.");
          }

          return {
            productId: item._id,
            qty,
            ...(item.color ? { color: item.color } : {}),
            ...(item.size ? { size: item.size } : {}),
          };
        });
        const savedAttempt = JSON.parse(
          sessionStorage.getItem("phonepeCheckoutAttempt") || "null"
        );
        const isSameAttempt =
          savedAttempt?.shippingAddressId === shippingAddressId &&
          savedAttempt?.idempotencyKey &&
          JSON.stringify(savedAttempt.items) === JSON.stringify(phonepeItems);
        const paymentAttempt = {
          ...(isSameAttempt ? savedAttempt : {}),
          shippingAddressId,
          items: phonepeItems,
          idempotencyKey: isSameAttempt
            ? savedAttempt.idempotencyKey
            : crypto.randomUUID(),
          totalAmount: total,
          customerName: customer.name,
        };

        sessionStorage.setItem(
          "phonepeCheckoutAttempt",
          JSON.stringify(paymentAttempt)
        );

        navigate("/payment-processing", {
          state: paymentAttempt,
        });
      }
    } catch (err) {
      console.error("Order submission error:", err);
      setErrorMessage(
        err.response?.data?.message ||
          err.message ||
          "Unable to process your order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <section className="checkout-page">
        <h2>Your cart is empty</h2>
        <p style={{ margin: "14px 0", color: "#666" }}>
          Browse our collections and pick your favorite pieces.
        </p>
        <button className="checkout-place-order" onClick={() => navigate("/")}>
          CONTINUE SHOPPING
        </button>
      </section>
    );
  }

  return (
    <section className="checkout-page">
      <div className="checkout-heading">
        <h1>Checkout</h1>
        <p>Complete your details to place your order</p>
      </div>

      {errorMessage && (
        <div
          style={{
            maxWidth: "1100px",
            margin: "0 auto 20px",
            background: "#fef2f2",
            border: "1px solid #f87171",
            color: "#b91c1c",
            padding: "12px 18px",
            borderRadius: "8px",
            fontSize: "14px",
          }}
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="checkout-layout">
          <div className="checkout-left">
            <div className="checkout-section">
              <h2>Customer Details</h2>

              <div className="checkout-form-grid">
                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  value={customer.name}
                  onChange={handleChange}
                  required
                />

                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={customer.email}
                  onChange={handleChange}
                  required
                />

                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number (10 digits)"
                  value={customer.phone}
                  onChange={handleChange}
                  pattern="[0-9]{10}"
                  maxLength="10"
                  required
                />
              </div>
            </div>

            <div className="checkout-section">
              <h2>Delivery Address</h2>

              <div className="checkout-form-grid">
                <textarea
                  name="address"
                  placeholder="House No, Street, Area"
                  value={customer.address}
                  onChange={handleChange}
                  required
                />

                <input
                  type="text"
                  name="city"
                  placeholder="City"
                  value={customer.city}
                  onChange={handleChange}
                  required
                />

                <input
                  type="text"
                  name="state"
                  placeholder="State"
                  value={customer.state}
                  onChange={handleChange}
                  required
                />

                <input
                  type="text"
                  name="pincode"
                  placeholder="Pincode (6 digits)"
                  value={customer.pincode}
                  onChange={handleChange}
                  pattern="[0-9]{6}"
                  maxLength="6"
                  required
                />
              </div>
            </div>

            <div className="checkout-section">
              <h2>Payment Method</h2>

              <label className="checkout-payment-option phonepe-option">
                <input
                  type="radio"
                  name="payment"
                  value="online"
                  checked={paymentMethod === "online"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
                <div className="phonepe-details">
                  <strong>Online Payment</strong>
                  <span>Pay securely via UPI, Card, Net Banking</span>
                </div>
              </label>

              <label className="checkout-payment-option">
                <input
                  type="radio"
                  name="payment"
                  value="cod"
                  checked={paymentMethod === "cod"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
                <div className="phonepe-details">
                  <strong>Cash on Delivery (COD)</strong>
                  <span>Pay with cash when your jewellery is safely delivered</span>
                </div>
              </label>
            </div>
          </div>

          <div className="checkout-summary">
            <h2>Order Summary</h2>

            {cartItems.map((item) => (
              <div
                className="checkout-product"
                key={`${item._id}-${item.size || ""}-${item.color || ""}`}
              >
                <img
                  src={getImageUrl(item.image)}
                  alt={item.name}
                  onError={(e) => {
                    e.target.src =
                      "https://placehold.co/100x100/f8f5ef/8b642f?text=A";
                  }}
                />

                <div className="checkout-item-info">
                  <h3>{item.name}</h3>
                  <p>Quantity: {item.quantity}</p>
                  {(item.size || item.color) && (
                    <p>
                      {[item.size && `Size: ${item.size}`, item.color && `Colour: ${item.color}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  <strong>
                    ₹{(Number(item.price) * item.quantity).toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>
            ))}

            <div style={{ display: "flex", justifyContent: "space-between", margin: "14px 0 6px" }}>
              <span>Subtotal</span>
              <strong>₹{subtotal.toLocaleString("en-IN")}</strong>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", margin: "6px 0" }}>
              <span>Shipping</span>
              <strong style={{ color: "#15803d" }}>FREE</strong>
            </div>

            <hr style={{ margin: "14px 0", borderColor: "rgba(197, 160, 89, 0.25)" }} />

            <div className="checkout-total">
              <strong>Total Payable</strong>
              <strong>₹{total.toLocaleString("en-IN")}</strong>
            </div>

            <p className="checkout-note" style={{ color: "#7a6e60", fontSize: "12px", marginTop: "10px" }}>
              {paymentMethod === "cod"
                ? "You will pay with cash upon delivery of your items."
                : "Secure encrypted transaction."}
            </p>

            <button
              type="submit"
              className="checkout-place-order"
              disabled={submitting}
            >
              {submitting
                ? "PROCESSING ORDER..."
                : paymentMethod === "online"
                ? "CONTINUE TO PAYMENT"
                : "PLACE ORDER (COD)"}
            </button>

            <button
              type="button"
              className="checkout-back-button"
              onClick={() => navigate("/cart")}
            >
              BACK TO CART
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};

export default Checkout;
